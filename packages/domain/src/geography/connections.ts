export type GeographyLevel = 'cell' | 'sector';
export type GeographyNode = Readonly<{
  id: string;
  campaignId: string;
  level: GeographyLevel;
  column: number;
  row: number;
}>;
export type GeographyConnection = Readonly<{ from: string; to: string }>;
export type GeographyGraphInput = {
  campaignId: string;
  level: GeographyLevel;
  nodes: readonly GeographyNode[];
  connections: readonly GeographyConnection[];
};
export type GeographyConnections = Readonly<{
  campaignId: string;
  level: GeographyLevel;
  nodes: readonly GeographyNode[];
  connections: readonly GeographyConnection[];
  neighbors(id: string): readonly string[];
  route(from: string, to: string): readonly string[] | null;
}>;
const compareIds = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
function validateId(id: string) {
  if (typeof id !== 'string' || !id.trim() || id.includes('\0'))
    throw new Error('Geography IDs must be nonblank text without NUL');
}

/** Explicit bidirectional cardinal edges; no implicit adjacency or terrain policy. */
export function createGeographyConnections(input: GeographyGraphInput): GeographyConnections {
  validateId(input.campaignId);
  if (input.level !== 'cell' && input.level !== 'sector')
    throw new Error('Graph level must be cell or sector');
  const nodes = new Map<string, GeographyNode>();
  const positions = new Set<string>();
  for (const node of input.nodes) {
    validateId(node.id);
    if (node.campaignId !== input.campaignId || node.level !== input.level)
      throw new Error('Graph nodes must share campaign and level');
    if (!Number.isSafeInteger(node.column) || !Number.isSafeInteger(node.row))
      throw new Error('Graph positions must be safe integer coordinates');
    const position = JSON.stringify([node.column, node.row]);
    if (nodes.has(node.id) || positions.has(position))
      throw new Error('Duplicate graph node ID or position');
    nodes.set(
      node.id,
      Object.freeze({
        id: node.id,
        campaignId: node.campaignId,
        level: node.level,
        column: node.column,
        row: node.row
      })
    );
    positions.add(position);
  }
  const requireNode = (id: string) => {
    const node = nodes.get(id);
    if (!node) throw new Error(`Unknown geography node: ${String(id)}`);
    return node;
  };
  const adjacent = new Map<string, string[]>([...nodes.keys()].map((id) => [id, []]));
  const seen = new Set<string>();
  const connections: GeographyConnection[] = [];
  for (const edge of input.connections) {
    const from = requireNode(edge.from);
    const to = requireNode(edge.to);
    if (from.id === to.id) throw new Error('Self connections are not allowed');
    if (Math.abs(from.column - to.column) + Math.abs(from.row - to.row) !== 1)
      throw new Error(
        'Connections must join cardinal neighbors; diagonal and distant edges are not allowed'
      );
    const [a, b] = [from.id, to.id].sort(compareIds);
    const key = JSON.stringify([a, b]);
    if (seen.has(key)) throw new Error('Duplicate geography connection');
    seen.add(key);
    connections.push(Object.freeze({ from: a, to: b }));
    adjacent.get(a)!.push(b);
    adjacent.get(b)!.push(a);
  }
  const neighbors = new Map(
    [...adjacent].map(([id, values]) => [id, Object.freeze(values.sort(compareIds))])
  );
  return Object.freeze({
    campaignId: input.campaignId,
    level: input.level,
    nodes: Object.freeze([...nodes.values()].sort((a, b) => compareIds(a.id, b.id))),
    connections: Object.freeze(
      connections.sort((a, b) => compareIds(a.from, b.from) || compareIds(a.to, b.to))
    ),
    neighbors(id: string) {
      requireNode(id);
      return neighbors.get(id)!;
    },
    route(from: string, to: string): readonly string[] | null {
      requireNode(from);
      requireNode(to);
      const queue = [from];
      const parents = new Map<string, string | null>([[from, null]]);
      for (let head = 0; head < queue.length; head++) {
        const current = queue[head];
        if (current === to) {
          const path: string[] = [];
          for (let step: string | null = to; step !== null; step = parents.get(step)!)
            path.push(step);
          return Object.freeze(path.reverse());
        }
        for (const next of neighbors.get(current)!) {
          if (!parents.has(next)) {
            parents.set(next, current);
            queue.push(next);
          }
        }
      }
      return null;
    }
  });
}
