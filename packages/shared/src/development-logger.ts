export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogContext = {
  readonly campaignId?: string;
  readonly day?: number;
  readonly gameTime?: string;
  readonly entityId?: string;
  readonly system?: string;
  readonly phase?: string;
  readonly seed?: bigint;
  readonly streamKeys?: readonly string[];
  readonly simulationVersion?: string;
  readonly rngVersion?: string;
};

export type DevelopmentLogRecord = {
  readonly level: LogLevel;
  readonly message: string;
  readonly context: Omit<LogContext, 'seed'> & { readonly seed?: string };
  readonly error?: { readonly name: string; readonly message: string; readonly stack?: string };
};

export interface DevelopmentLogger {
  log(level: LogLevel, message: string, error?: unknown): void;
  child(context: LogContext): DevelopmentLogger;
}

/** Caller owns the output destination. A sink receives exactly one JSON line per call. */
export function createDevelopmentLogger(
  writeLine: (line: string) => void,
  context: LogContext = {}
): DevelopmentLogger {
  const snapshot = {
    ...context,
    ...(context.streamKeys === undefined ? {} : { streamKeys: [...context.streamKeys] })
  };
  return {
    log(level, message, error) {
      const record: DevelopmentLogRecord = {
        level,
        message,
        context: { ...snapshot, seed: snapshot.seed?.toString() },
        ...(error === undefined
          ? {}
          : {
              error:
                error instanceof Error
                  ? { name: error.name, message: error.message, stack: error.stack }
                  : { name: 'NonErrorThrown', message: String(error) }
            })
      };
      writeLine(`${JSON.stringify(record)}\n`);
    },
    child: (additionalContext) =>
      createDevelopmentLogger(writeLine, { ...snapshot, ...additionalContext })
  };
}
