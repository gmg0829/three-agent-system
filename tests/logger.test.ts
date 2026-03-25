import { describe, expect, test, beforeEach } from 'bun:test';
import { Logger, type LogLevel } from '../src/utils/logger';

describe('Logger', () => {
  let logger: Logger;

  beforeEach(() => {
    logger = new Logger('info');
    logger.clearLogs();
  });

  describe('Logger instantiation', () => {
    test('should create an instance with default level', () => {
      const defaultLogger = new Logger();
      expect(defaultLogger).toBeInstanceOf(Logger);
    });

    test('should create an instance with custom level', () => {
      const errorLogger = new Logger('error');
      expect(errorLogger).toBeInstanceOf(Logger);
    });
  });

  describe('Logging methods', () => {
    test('should accept debug message', () => {
      expect(() => logger.debug('debug message')).not.toThrow();
    });

    test('should accept info message', () => {
      expect(() => logger.info('info message')).not.toThrow();
    });

    test('should accept warn message', () => {
      expect(() => logger.warn('warn message')).not.toThrow();
    });

    test('should accept error message', () => {
      expect(() => logger.error('error message')).not.toThrow();
    });

    test('should accept messages with context', () => {
      const context = { key: 'value', count: 42 };
      expect(() => logger.info('message with context', context)).not.toThrow();
    });
  });

  describe('Log filtering', () => {
    test('should filter debug logs when minLevel is info', () => {
      logger.debug('debug message');
      logger.info('info message');
      const logs = logger.getLogs();
      expect(logs.filter(l => l.level === 'debug').length).toBe(0);
      expect(logs.filter(l => l.level === 'info').length).toBe(1);
    });

    test('should not filter logs at or above minLevel', () => {
      logger.info('info message');
      logger.warn('warn message');
      logger.error('error message');
      const logs = logger.getLogs();
      expect(logs.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('getLogs', () => {
    test('should return a copy of logs array', () => {
      logger.info('message 1');
      logger.info('message 2');
      const logs = logger.getLogs();
      expect(logs.length).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(logs)).toBe(true);
    });

    test('should return separate arrays on each call', () => {
      logger.info('message');
      const logs1 = logger.getLogs();
      const logs2 = logger.getLogs();
      expect(logs1).not.toBe(logs2);
    });
  });

  describe('clearLogs', () => {
    test('should clear all logs', () => {
      logger.info('message 1');
      logger.info('message 2');
      logger.clearLogs();
      const logs = logger.getLogs();
      expect(logs.length).toBe(0);
    });
  });

  describe('LogLevel type', () => {
    test('should accept all valid log levels', () => {
      const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
      for (const level of levels) {
        expect(() => new Logger(level)).not.toThrow();
      }
    });
  });
});
