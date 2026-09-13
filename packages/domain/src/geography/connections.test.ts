import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  createGeographyConnections,
  type GeographyGraphInput,
  type GeographyNode
} from './connections';
const node = (id: string, column: number, row: number): GeographyNode => ({
  id,
  column,
  row,
  campaignId: 'campaign',
  level: 'cell'
});
const square: GeographyGraphInput = {
  campaignId: 'campaign',
  level: 'cell',
  nodes: [node('a', 0, 0), node('b', 1, 0), node('c', 0, 1), node('d', 1, 1)],
  connections: [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'd' },
    { from: 'a', to: 'c' },
    { from: 'c', to: 'd' }
  ]
};
describe('Geography connections', () => {
  it('routes diagonal destinations through explicit cardinal steps in both directions', () => {
    const graph = createGeographyConnections(square);
    expect(graph.route('a', 'd')).toEqual(['a', 'b', 'd']);
    expect(graph.route('d', 'a')).toEqual(['d', 'b', 'a']);
    expect(graph.neighbors('a')).toEqual(['b', 'c']);
    expect(graph.route('a', 'a')).toEqual(['a']);
  });
  it('does not infer edges or cut blocked corners and reports unreachable targets', () => {
    const graph = createGeographyConnections({ ...square, connections: [{ from: 'a', to: 'b' }] });
    expect(graph.route('a', 'd')).toBeNull();
    expect(graph.route('a', 'c')).toBeNull();
    expect(graph.neighbors('c')).toEqual([]);
    const around = createGeographyConnections({
      ...square,
      connections: [
        { from: 'a', to: 'c' },
        { from: 'c', to: 'd' }
      ]
    });
    expect(around.route('a', 'd')).toEqual(['a', 'c', 'd']);
  });
  it('rejects diagonal, distant, self, missing and duplicate connections', () => {
    for (const connections of [
      [{ from: 'a', to: 'd' }],
      [{ from: 'a', to: 'a' }],
      [{ from: 'a', to: 'missing' }],
      [{ from: 'missing', to: 'b' }],
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'a' }
      ],
      [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'b' }
      ]
    ])
      expect(() => createGeographyConnections({ ...square, connections })).toThrow();
    expect(() =>
      createGeographyConnections({
        ...square,
        nodes: [node('a', 0, 0), node('b', 2, 0)],
        connections: [{ from: 'a', to: 'b' }]
      })
    ).toThrow('cardinal');
  });
  it('rejects invalid identities, coordinate overlaps and mixed campaigns or levels', () => {
    for (const invalid of ['', ' ', 'bad\0id', null as never]) {
      expect(() => createGeographyConnections({ ...square, campaignId: invalid })).toThrow('IDs');
      expect(() =>
        createGeographyConnections({ ...square, nodes: [node(invalid, 0, 0)], connections: [] })
      ).toThrow('IDs');
    }
    expect(() => createGeographyConnections({ ...square, level: 'region' as never })).toThrow(
      'level'
    );
    for (const invalid of [
      { ...node('x', 2, 0), campaignId: 'other' },
      { ...node('x', 2, 0), level: 'sector' as const },
      node('a', 2, 0),
      node('x', 0, 0),
      node('x', 0.5, 0),
      node('x', 0, NaN),
      node('x', Infinity, 0),
      node('x', Number.MAX_SAFE_INTEGER + 1, 0)
    ])
      expect(() =>
        createGeographyConnections({ ...square, nodes: [...square.nodes, invalid] })
      ).toThrow();
  });
  it('keeps sector graphs separate and allows explicit edges across parent boundaries', () => {
    const graph = createGeographyConnections({
      campaignId: 'campaign',
      level: 'sector',
      nodes: [
        { ...node('country-a/sector', -1, 0), level: 'sector' },
        { ...node('country-b/sector', 0, 0), level: 'sector' }
      ],
      connections: [{ from: 'country-a/sector', to: 'country-b/sector' }]
    });
    expect(graph.route('country-a/sector', 'country-b/sector')).toEqual([
      'country-a/sector',
      'country-b/sector'
    ]);
    expect(() => graph.route('missing', 'country-a/sector')).toThrow('Unknown');
    expect(() => graph.route('country-a/sector', 'missing')).toThrow('Unknown');
    expect(() => graph.neighbors('missing')).toThrow('Unknown');
    const empty = createGeographyConnections({ ...square, nodes: [], connections: [] });
    expect(empty.nodes).toEqual([]);
    expect(() => empty.route('missing', 'missing')).toThrow('Unknown');
  });
  it('detaches immutable graph data from mutable caller inputs', () => {
    const input = {
      ...square,
      nodes: square.nodes.map((n) => ({ ...n })),
      connections: square.connections.map((e) => ({ ...e }))
    };
    const graph = createGeographyConnections(input);
    input.nodes[0].id = 'changed';
    input.connections.length = 0;
    expect(graph.route('a', 'd')).toEqual(['a', 'b', 'd']);
    for (const value of [
      graph,
      graph.nodes,
      graph.nodes[0],
      graph.connections,
      graph.connections[0],
      graph.neighbors('a'),
      graph.route('a', 'd')
    ])
      expect(Object.isFrozen(value)).toBe(true);
  });
  it('returns stable shortest paths regardless of node order and edge direction/order', () => {
    const expected = createGeographyConnections(square);
    fc.assert(
      fc.property(
        fc.shuffledSubarray([...square.nodes], { minLength: 4, maxLength: 4 }),
        fc.shuffledSubarray([...square.connections], { minLength: 4, maxLength: 4 }),
        fc.boolean(),
        (nodes, edges, reverse) => {
          const graph = createGeographyConnections({
            ...square,
            nodes,
            connections: edges.map((e) => (reverse ? { from: e.to, to: e.from } : e))
          });
          expect(graph.nodes).toEqual(expected.nodes);
          expect(graph.connections).toEqual(expected.connections);
          expect(graph.route('a', 'd')).toEqual(expected.route('a', 'd'));
        }
      )
    );
  });
  it('finds minimum-hop paths on rectangular grids with only cardinal steps', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 8 }),
        fc.integer({ min: 1, max: 8 }),
        (columns, rows) => {
          const nodes = [];
          const connections = [];
          const id = (x: number, y: number) => `${x},${y}`;
          for (let y = 0; y < rows; y++)
            for (let x = 0; x < columns; x++) {
              nodes.push(node(id(x, y), x, y));
              if (x > 0) connections.push({ from: id(x - 1, y), to: id(x, y) });
              if (y > 0) connections.push({ from: id(x, y - 1), to: id(x, y) });
            }
          const graph = createGeographyConnections({ ...square, nodes, connections });
          const path = graph.route(id(0, 0), id(columns - 1, rows - 1))!;
          expect(path).toHaveLength(columns + rows - 1);
          for (let i = 1; i < path.length; i++)
            expect(graph.neighbors(path[i - 1])).toContain(path[i]);
        }
      )
    );
  });
});
