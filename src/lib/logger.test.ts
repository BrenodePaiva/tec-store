import { afterEach, describe, expect, it, vi } from 'vitest';

import { createStructuredLogger, setErrorReporter } from './logger';

afterEach(() => {
  setErrorReporter(undefined);
});

describe('structured logger', () => {
  it('emits one JSON line with service, flow and context fields', () => {
    const lines: string[] = [];
    const log = createStructuredLogger({ service: 'tec-store' }, (_level, line) => {
      lines.push(line);
    }).with({ flow: 'checkout' });

    log.info('session created', { orderId: 'order-1', amount: 1999 });

    expect(lines).toHaveLength(1);
    const record = JSON.parse(lines[0] ?? '{}') as Record<string, unknown>;
    expect(record).toMatchObject({
      level: 'info',
      message: 'session created',
      service: 'tec-store',
      flow: 'checkout',
      orderId: 'order-1',
      amount: 1999,
    });
    expect(typeof record.timestamp).toBe('string');
  });

  it('serializes errors and notifies the registered error reporter', () => {
    const lines: string[] = [];
    const reporter = vi.fn();
    setErrorReporter(reporter);
    const log = createStructuredLogger({}, (_level, line) => {
      lines.push(line);
    });

    log.error('webhook failed', { flow: 'webhook', error: new Error('db down') });

    const record = JSON.parse(lines[0] ?? '{}') as {
      level: string;
      error: { name: string; message: string };
    };
    expect(record.level).toBe('error');
    expect(record.error).toMatchObject({ name: 'Error', message: 'db down' });
    expect(reporter).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'webhook failed',
        context: expect.objectContaining({ flow: 'webhook' }),
      }),
    );
  });

  it('does not break logging when the reporter throws', () => {
    const lines: string[] = [];
    const consoleError = vi.spyOn(console, 'error').mockImplementation((line: unknown) => {
      lines.push(String(line));
    });
    setErrorReporter(() => {
      throw new Error('reporter down');
    });
    const log = createStructuredLogger();

    log.error('failed', { error: new Error('boom') });

    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[1] ?? '{}')).toMatchObject({
      message: '[logger] error reporter failed',
    });
    consoleError.mockRestore();
  });
});
