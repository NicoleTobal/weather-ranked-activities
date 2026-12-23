import { Logger } from '@nestjs/common';
import { z } from 'zod';
import type { AppConfig } from '../core/config.js';
import {
  type Fetch,
  OpenMeteoHttpClient,
  OpenMeteoRequestError,
  OpenMeteoResponseError,
  OpenMeteoUnavailableError,
} from './open-meteo-http.client.js';

const url = new URL('https://api.open-meteo.com/v1/forecast?latitude=1');
const schema = z.object({ ok: z.boolean() });

function clientWith(fetchFn: Fetch, timeoutMs = 1000) {
  const config = {
    openMeteo: { timeoutMs, maxRetries: 2, retryBaseDelayMs: 0 },
  } as AppConfig;
  return new OpenMeteoHttpClient(fetchFn, config);
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe('OpenMeteoHttpClient', () => {
  beforeEach(() => {
    // Retries log a warning; expected here.
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  it('returns the validated body', async () => {
    const fetchFn = vi.fn<Fetch>().mockResolvedValue(json({ ok: true }));
    await expect(clientWith(fetchFn).getJson(url, schema)).resolves.toEqual({
      ok: true,
    });
  });

  it.each([500, 503, 429])('retries a %s answer', async (status) => {
    const fetchFn = vi
      .fn<Fetch>()
      .mockResolvedValueOnce(json({}, status))
      .mockResolvedValueOnce(json({ ok: true }));
    await expect(clientWith(fetchFn).getJson(url, schema)).resolves.toEqual({
      ok: true,
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('gives up after the last retry', async () => {
    const fetchFn = vi
      .fn<Fetch>()
      .mockRejectedValue(new TypeError('fetch failed'));
    await expect(clientWith(fetchFn).getJson(url, schema)).rejects.toThrow(
      OpenMeteoUnavailableError,
    );
    // The first attempt plus 2 retries.
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it('retries a request that times out', async () => {
    // Never answers: only the timeout signal ends the request.
    const fetchFn = vi.fn<Fetch>(
      (_, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(init.signal?.reason),
          );
        }),
    );
    await expect(clientWith(fetchFn, 5).getJson(url, schema)).rejects.toThrow(
      OpenMeteoUnavailableError,
    );
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it('does not retry a 400, which means the request itself is wrong', async () => {
    const fetchFn = vi
      .fn<Fetch>()
      .mockResolvedValue(
        json({ error: true, reason: 'Location ID not found.' }, 400),
      );
    const error = await clientWith(fetchFn)
      .getJson(url, schema)
      .catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(OpenMeteoRequestError);
    expect(error).toMatchObject({
      status: 400,
      reason: 'Location ID not found.',
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('rejects a body that does not match the schema, without retrying', async () => {
    const fetchFn = vi.fn<Fetch>().mockResolvedValue(json({ ok: 'yes' }));
    await expect(clientWith(fetchFn).getJson(url, schema)).rejects.toThrow(
      OpenMeteoResponseError,
    );
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
