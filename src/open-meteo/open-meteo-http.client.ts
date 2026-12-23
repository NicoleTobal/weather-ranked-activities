import { Inject, Injectable, Logger } from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';
import { z } from 'zod';
import { APP_CONFIG, type AppConfig } from '../core/config.js';

/** The fetch implementation, injected so tests can stand in for Open-Meteo. */
export const FETCH = Symbol('FETCH');
export type Fetch = typeof globalThis.fetch;

/** Open-Meteo rejected the request (4xx other than 429), so retrying would not help. */
export class OpenMeteoRequestError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string,
  ) {
    super(`Open-Meteo answered ${status}: ${reason}`);
  }
}

/** The response body does not match the format we expect from the docs. */
export class OpenMeteoResponseError extends Error {}

/** Network errors, timeouts, 5xx or 429 that were still failing after every retry. */
export class OpenMeteoUnavailableError extends Error {}

export function isOpenMeteoError(error: unknown): boolean {
  return (
    error instanceof OpenMeteoRequestError ||
    error instanceof OpenMeteoResponseError ||
    error instanceof OpenMeteoUnavailableError
  );
}

class RetryableStatusError extends Error {
  constructor(status: number) {
    super(`Open-Meteo answered ${status}`);
  }
}

@Injectable()
export class OpenMeteoHttpClient {
  private readonly logger = new Logger(OpenMeteoHttpClient.name);

  constructor(
    @Inject(FETCH) private readonly fetchFn: Fetch,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /**
   * GETs a JSON resource and validates it against `schema`. Network errors, timeouts,
   * 5xx and 429 are retried with exponential backoff. Other 4xx answers (Open-Meteo
   * uses 400 when the request itself is wrong) and invalid bodies are not.
   */
  async getJson<S extends z.ZodType>(
    url: URL,
    schema: S,
  ): Promise<z.output<S>> {
    const { maxRetries, retryBaseDelayMs } = this.config.openMeteo;
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.fetchOnce(url, schema);
      } catch (error) {
        if (
          error instanceof OpenMeteoRequestError ||
          error instanceof OpenMeteoResponseError
        ) {
          throw error;
        }
        if (attempt >= maxRetries) {
          throw new OpenMeteoUnavailableError(
            `${describe(url)} failed after ${attempt + 1} attempts: ${messageOf(error)}`,
            { cause: error },
          );
        }
        const delayMs = backoffDelay(retryBaseDelayMs, attempt);
        this.logger.warn(
          `${describe(url)} failed (${messageOf(error)}), retrying in ${delayMs} ms`,
        );
        await sleep(delayMs);
      }
    }
  }

  private async fetchOnce<S extends z.ZodType>(
    url: URL,
    schema: S,
  ): Promise<z.output<S>> {
    const response = await this.fetchFn(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(this.config.openMeteo.timeoutMs),
    });
    if (response.status >= 500 || response.status === 429) {
      await response.body?.cancel();
      throw new RetryableStatusError(response.status);
    }
    if (!response.ok) {
      throw new OpenMeteoRequestError(
        response.status,
        await readReason(response),
      );
    }
    const parsed = schema.safeParse(await response.json());
    if (!parsed.success) {
      throw new OpenMeteoResponseError(
        `${describe(url)} returned an unexpected body:\n${z.prettifyError(parsed.error)}`,
      );
    }
    return parsed.data;
  }
}

/** About base, 2 × base, 4 × base..., with jitter so retries from many requests spread out. */
function backoffDelay(baseMs: number, attempt: number): number {
  const delay = baseMs * 2 ** attempt;
  return Math.round(delay / 2 + (Math.random() * delay) / 2);
}

/** Open-Meteo errors look like `{"error": true, "reason": "Location ID not found."}`. */
async function readReason(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { reason?: unknown };
    return typeof body.reason === 'string' ? body.reason : response.statusText;
  } catch {
    return response.statusText;
  }
}

/** Leaves out the query string, which can contain what the user typed. */
function describe(url: URL): string {
  return `GET ${url.origin}${url.pathname}`;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
