/**
 * Log severity levels supported by the SDK logger.
 * @public
 */
export type LogLevel = 'info' | 'error' | 'warn' | 'debug';

/**
 * Internal logging service for the Cercalia SDK.
 * @internal
 */
class LogService {
  private isDebugEnabled: boolean = false;

  /**
   * Enables or disables debug logging.
   * @param enabled - Whether debug mode should be enabled.
   */
  public setDebug(enabled: boolean): void {
    this.isDebugEnabled = enabled;
  }

  private formatMessage(level: LogLevel, message: string): string {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    return `${timestamp} [${level.toUpperCase()}]: ${message}`;
  }

  /**
   * Logs an informational message.
   * @param message - The message to log.
   * @param meta - Additional metadata to log.
   */
  public info(message: string, ...meta: unknown[]): void {
    console.info(this.formatMessage('info', message), ...meta);
  }

  /**
   * Logs an error message.
   * @param message - The message to log.
   * @param meta - Additional metadata to log.
   */
  public error(message: string, ...meta: unknown[]): void {
    console.error(this.formatMessage('error', message), ...meta);
  }

  /**
   * Logs a warning message.
   * @param message - The message to log.
   * @param meta - Additional metadata to log.
   */
  public warn(message: string, ...meta: unknown[]): void {
    console.warn(this.formatMessage('warn', message), ...meta);
  }

  /**
   * Logs a debug message (only when debug mode is enabled).
   * @param message - The message to log.
   * @param meta - Additional metadata to log.
   */
  public debug(message: string, ...meta: unknown[]): void {
    if (this.isDebugEnabled) {
      console.debug(this.formatMessage('debug', message), ...meta);
    }
  }
}

/**
 * Singleton logger instance for the Cercalia SDK.
 * @public
 */
export const logger = new LogService();
