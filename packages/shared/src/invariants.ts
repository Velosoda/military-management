export type InvariantIssue = {
  readonly message: string;
  readonly entityId?: string;
  readonly path?: string;
};

export type Invariant<State> = {
  readonly id: string;
  readonly description: string;
  readonly check: (state: Readonly<State>) => readonly InvariantIssue[];
};

export type InvariantResult = {
  readonly id: string;
  readonly description: string;
} & (
  | { readonly status: 'passed' }
  | { readonly status: 'failed'; readonly issues: readonly InvariantIssue[] }
  | { readonly status: 'error'; readonly message: string }
);

export type InvariantReport = {
  readonly passed: boolean;
  readonly results: readonly InvariantResult[];
};

/** Pure synchronous checks over a caller-owned snapshot; no global registry or I/O. */
export function createInvariantRegistry<State>(definitions: readonly Invariant<State>[]) {
  if (definitions.length === 0) throw new Error('An invariant registry must contain checks');
  const ids = new Set<string>();
  const checks = definitions.map((definition) => {
    if (!definition.id.trim() || !definition.description.trim()) {
      throw new Error('Invariant IDs and descriptions must not be blank');
    }
    if (ids.has(definition.id)) throw new Error(`Duplicate invariant ID: ${definition.id}`);
    ids.add(definition.id);
    return { ...definition };
  });

  return {
    list: () => checks.map(({ id, description }) => ({ id, description })),
    run(state: Readonly<State>): InvariantReport {
      const results = checks.map(({ id, description, check }): InvariantResult => {
        try {
          const issues = check(state).map((issue) => ({ ...issue }));
          return issues.length === 0
            ? { id, description, status: 'passed' }
            : { id, description, status: 'failed', issues };
        } catch (error) {
          return {
            id,
            description,
            status: 'error',
            message: error instanceof Error ? error.message : String(error)
          };
        }
      });
      return { passed: results.every((result) => result.status === 'passed'), results };
    }
  };
}

export class InvariantViolationError extends Error {
  constructor(readonly report: InvariantReport) {
    super(
      report.results
        .filter((result) => result.status !== 'passed')
        .map((result) =>
          result.status === 'failed'
            ? `${result.id}: ${result.issues.map((issue) => issue.message).join('; ')}`
            : result.status === 'error'
              ? `${result.id}: check error: ${result.message}`
              : ''
        )
        .join('\n')
    );
    this.name = 'InvariantViolationError';
  }
}

export function assertInvariants(report: InvariantReport): void {
  if (!report.passed) throw new InvariantViolationError(report);
}
