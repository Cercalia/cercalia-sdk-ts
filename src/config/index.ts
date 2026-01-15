import { logger } from '../utils/logger.js';
import type { CercaliaConfig } from '../types.js';

/**
 * SDK configuration interface.
 * @public
 */
export interface SDKConfig {
  /** Cercalia API configuration. */
  cercalia: CercaliaConfig;
  /** Enable debug logging (default: false). */
  debug?: boolean;
}

/**
 * Global SDK configuration instance.
 * @public
 */
export const config: SDKConfig = {
  cercalia: {
    apiKey: (typeof process !== 'undefined' && process?.env?.CERCALIA_API_KEY) || '',
    baseUrl: (typeof process !== 'undefined' && process?.env?.CERCALIA_BASE_URL) || 'https://lb.cercalia.com/services/v2/json',
  },
  debug: false,
};

/**
 * Updates the SDK configuration.
 *
 * @remarks
 * Can be used in both Node.js and browser environments.
 * Environment variables take precedence if set.
 *
 * @param newConfig - Configuration options to update.
 * @public
 */
export function setConfig(newConfig: Partial<SDKConfig>): void {
  if (newConfig.cercalia) {
    config.cercalia = { ...config.cercalia, ...newConfig.cercalia };
  }
  if (newConfig.debug !== undefined) {
    config.debug = newConfig.debug;
    logger.setDebug(config.debug);
  }
}

/**
 * Validates the current SDK configuration.
 *
 * @remarks
 * Checks if the API key is set and enables debug mode if configured.
 * @public
 */
export function validateConfig(): void {
  if (config.debug) {
    logger.setDebug(true);
  }

  if (!config.cercalia.apiKey) {
    logger.warn('Warning: CERCALIA_API_KEY is not set');
  }
}
