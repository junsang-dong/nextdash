/**
 * lib/logger.ts - Structured logging
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logsDir = path.join(__dirname, '..', 'logs');

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

class Logger {
  private logLevel: LogLevel = (process.env.LOG_LEVEL || 'info') as LogLevel;
  private logFile: string = path.join(logsDir, 'nxpai.log');

  private levels = { debug: 0, info: 1, warn: 2, error: 3 };

  constructor() {
    this.ensureLogsDir();
  }

  private async ensureLogsDir() {
    try {
      await fs.mkdir(logsDir, { recursive: true });
    } catch (error) {
      // Directory already exists
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return this.levels[level] >= this.levels[this.logLevel];
  }

  private async writeToFile(message: string) {
    try {
      await fs.appendFile(this.logFile, message + '\n');
    } catch (error) {
      console.error('Failed to write log file', error);
    }
  }

  private format(level: LogLevel, msg: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const dataStr = data ? ' ' + JSON.stringify(data) : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${msg}${dataStr}`;
  }

  debug(msg: string, data?: any) {
    if (this.shouldLog('debug')) {
      const formatted = this.format('debug', msg, data);
      console.log(formatted);
      this.writeToFile(formatted);
    }
  }

  info(msg: string, data?: any) {
    if (this.shouldLog('info')) {
      const formatted = this.format('info', msg, data);
      console.log(formatted);
      this.writeToFile(formatted);
    }
  }

  warn(msg: string, data?: any) {
    if (this.shouldLog('warn')) {
      const formatted = this.format('warn', msg, data);
      console.warn(formatted);
      this.writeToFile(formatted);
    }
  }

  error(msg: string, data?: any) {
    const formatted = this.format('error', msg, data);
    console.error(formatted);
    this.writeToFile(formatted);
  }
}

export const logger = new Logger();