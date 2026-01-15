import { logger } from './logger.js';

/**
 * Configuration options for retry behavior.
 * @public
 */
export interface RetryOptions {
  /** Maximum number of retry attempts (default: 3). */
  maxAttempts?: number;
  /** Delay between retries in milliseconds (default: 500). */
  delayMs?: number;
  /** Whether to log retry attempts (default: true). */
  logRetries?: boolean;
  /** Operation name for logging purposes. */
  operationName?: string;
}

/**
 * Executes an async function with automatic retries.
 *
 * @remarks
 * Implements exponential backoff between retry attempts.
 * Errors are silently retried up to maxAttempts times before being thrown.
 *
 * @param fn - The async function to execute.
 * @param options - Retry configuration options.
 * @returns The result of the function if successful.
 * @throws The last error if all attempts fail.
 * @public
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    delayMs = 500,
    logRetries = true,
    operationName = 'operation',
  } = options;

  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (logRetries) {
        logger.info(`[Retry] ${operationName} attempt ${attempt}/${maxAttempts} failed: ${lastError.message}`);
      }

      if (attempt < maxAttempts) {
        const waitTime = delayMs * Math.pow(1.5, attempt - 1);
        await sleep(waitTime);
      }
    }
  }

  throw lastError;
}

/**
 * Executes multiple async functions in sequence with retries.
 *
 * @remarks
 * If the first attempt fails or returns null, tries alternative functions.
 * Useful for fallback strategies (e.g., different search parameters).
 *
 * @param attempts - Array of async functions to try in order.
 * @param options - Retry configuration options.
 * @returns The result of the first successful function, or null if all fail.
 * @throws The last error if all attempts fail with an error.
 * @public
 */
export async function withRetryAlternatives<T>(
  attempts: Array<() => Promise<T | null>>,
  options: RetryOptions = {}
): Promise<T | null> {
  const {
    logRetries = true,
    operationName = 'operation',
  } = options;

  let lastError: Error | undefined;

  for (let i = 0; i < attempts.length; i++) {
    try {
      const result = await attempts[i]();
      if (result !== null) {
        return result;
      }
      if (logRetries && i < attempts.length - 1) {
        logger.info(`[Retry] ${operationName} attempt ${i + 1}/${attempts.length} returned null, trying alternative`);
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (logRetries) {
        logger.info(`[Retry] ${operationName} attempt ${i + 1}/${attempts.length} failed: ${lastError.message}`);
      }
    }
  }

  if (lastError) {
    throw lastError;
  }
  return null;
}

/**
 * Sleep utility for introducing delays between retry attempts.
 * @param ms - Number of milliseconds to sleep.
 * @internal
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Wrapper that converts null results to errors for retry logic.
 * @param fn - The async function to execute.
 * @param errorMessage - Error message if the function returns null.
 * @returns The result of the function if not null.
 * @throws Error if the function returns null.
 * @public
 */
export async function requireNonNull<T>(
  fn: () => Promise<T | null>,
  errorMessage: string
): Promise<T> {
  const result = await fn();
  if (result === null) {
    throw new Error(errorMessage);
  }
  return result;
}
