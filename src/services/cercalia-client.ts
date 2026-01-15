import { logger } from '../utils/logger.js';
import type { CercaliaConfig } from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';
import { withRetry } from '../utils/retry.js';

/**
 * Internal error response structure from Cercalia API.
 * @internal
 */
interface CercaliaError {
  "@id": string;
  value: string;
}

/**
 * Internal generic response wrapper from Cercalia API.
 * @internal
 */
interface CercaliaResponse<T = unknown> {
  cercalia: {
    "@version"?: string;
    "@cmd"?: string;
    error?: CercaliaError;
  } & T;
}

/**
 * Abstract base class for all Cercalia API services.
 *
 * @remarks
 * This class handles:
 * - HTTP request execution with retry logic
 * - JSON parsing and error handling
 * - API authentication via API key
 *
 * @public
 */
export abstract class CercaliaClient {
  /** Configuration for the Cercalia API connection. */
  protected config: CercaliaConfig;

  /**
   * Creates a new Cercalia client instance.
   * @param config - The Cercalia API configuration.
   */
  constructor(config: CercaliaConfig) {
    this.config = config;
  }

  /**
   * Executes a generic request to the Cercalia API.
   *
   * @param params - Query parameters for the API request.
   * @param operationName - Human-readable name for logging and debugging.
   * @param baseUrl - Optional override for the base API URL.
   * @returns A promise resolving to the parsed API response.
   * @throws Error with code '30006' when no results are found.
   * @throws Error for HTTP errors or invalid JSON responses.
   *
   * @example
   * ```typescript
   * const response = await this.request<MyResponse>(
   *   { cmd: 'cand', adr: 'Gran Via 1' },
   *   'Geocoding'
   * );
   * ```
   */
  protected async request<T>(
    params: Record<string, string>,
    operationName: string = 'Cercalia Request',
    baseUrl?: string
  ): Promise<T> {
    const searchParams = new URLSearchParams({
      key: this.config.apiKey,
      ...params
    });

    const url = `${baseUrl || this.config.baseUrl}?${searchParams.toString()}`;
    logger.debug(`[${operationName}] Request URL: ${url}`);

    try {
      return await withRetry(async () => {
        const response = await fetch(url);

        if (!response.ok) {
          const errorText = await response.text();
          logger.error(`[${operationName}] HTTP Error ${response.status}: ${errorText}`);
          throw new Error(`Cercalia API error: ${response.status} ${response.statusText}`);
        }

        const rawData = await response.text();
        logger.debug(`[${operationName}] Response: ${rawData.substring(0, 500)}...`);

        let data: CercaliaResponse<T>;
        try {
          data = JSON.parse(rawData);
        } catch (e) {
          logger.error(`[${operationName}] Invalid JSON response: ${rawData}`);
          if (e instanceof Error) {
            logger.error(`Error details: ${e.message}`);
          }
          throw new Error('Invalid JSON response from Cercalia API');
        }

        const cercalia = data.cercalia;
        if (!cercalia) {
            throw new Error('Invalid response format: missing "cercalia" root property');
        }

        if (cercalia.error) {
          const errorCode = getCercaliaAttr(cercalia.error, 'id');
          const errorMsg = getCercaliaValue(cercalia.error);

          const error = new Error(`Cercalia error [${errorCode}]: ${errorMsg}`);
          (error as Error & { code?: string }).code = errorCode;
          throw error;
        }

        return cercalia as unknown as T;
      }, {
        operationName,
        logRetries: true,
        maxAttempts: 3
      });
    } catch (error) {
      logger.error(`[${operationName}] Failed:`, error);
      throw error;
    }
  }
}
