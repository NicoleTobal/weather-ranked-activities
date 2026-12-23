/**
 * Errors the API reports to clients. The GraphQL exception filter turns each one
 * into a GraphQL error with its `code` in `extensions.code`.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
}

/** The id does not exist in the Geocoding API, or it is not a city or town. */
export class LocationNotFoundError extends DomainError {
  readonly code = 'LOCATION_NOT_FOUND';

  constructor() {
    super('Location not found.');
  }
}

/** Open-Meteo failed after retries and there is no stored data to answer with. */
export class UpstreamUnavailableError extends DomainError {
  readonly code = 'UPSTREAM_UNAVAILABLE';

  constructor() {
    super('Open-Meteo is not available right now. Please try again later.');
  }
}
