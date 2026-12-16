import type { LogContext, Logger } from '@/shared/ports/logger';

export type LogLevel = 'info' | 'warn' | 'error';

export type ErrorReporter = (input: {
  message: string;
  context: LogContext;
  error?: unknown;
}) => void;

let errorReporter: ErrorReporter | undefined;

/**
 * Registers an external error reporter (e.g. Sentry/OTel) for `logger.error`
 * calls. Kept as a small hook so financial flows can be observed without
 * coupling modules to a vendor SDK.
 */
export function setErrorReporter(reporter: ErrorReporter | undefined) {
  errorReporter = reporter;
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    const extra = error as Error & { digest?: string; code?: string };
    return {
      name: error.name,
      message: error.message,
      ...(extra.code ? { code: extra.code } : {}),
      ...(extra.digest ? { digest: extra.digest } : {}),
      stack: process.env.NODE_ENV === 'production' ? undefined : error.stack,
    };
  }

  return { message: String(error) };
}

function normalizeContext(context?: LogContext): LogContext | undefined {
  if (!context) return undefined;

  const normalized: LogContext = {};
  for (const [key, value] of Object.entries(context)) {
    normalized[key] = key === 'error' && value !== undefined ? serializeError(value) : value;
  }
  return normalized;
}

function defaultSink(level: LogLevel, line: string) {
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}

function emit(
  level: LogLevel,
  message: string,
  context: LogContext | undefined,
  base: LogContext,
  sink: (level: LogLevel, line: string) => void,
) {
  const mergedContext = { ...base, ...normalizeContext(context) };
  const record = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...mergedContext,
  };

  sink(level, JSON.stringify(record));

  if (level === 'error' && errorReporter) {
    try {
      errorReporter({ message, context: mergedContext, error: context?.error });
    } catch (reporterError) {
      defaultSink(
        'error',
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level: 'error',
          message: '[logger] error reporter failed',
          error: serializeError(reporterError),
        }),
      );
    }
  }
}

export interface StructuredLogger extends Logger {
  with(context: LogContext): StructuredLogger;
}

export function createStructuredLogger(
  base: LogContext = {},
  sink: (level: LogLevel, line: string) => void = defaultSink,
): StructuredLogger {
  return {
    info(message, context) {
      emit('info', message, context, base, sink);
    },
    warn(message, context) {
      emit('warn', message, context, base, sink);
    },
    error(message, context) {
      emit('error', message, context, base, sink);
    },
    with(context) {
      return createStructuredLogger({ ...base, ...context }, sink);
    },
  };
}

export const logger = createStructuredLogger({ service: 'tec-store' });
