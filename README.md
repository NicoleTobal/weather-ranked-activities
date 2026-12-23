# Weather ranked activities

Backend service that takes a city or town and ranks how good the next 7 days will be for the following activities:

- surfing
- skiing
- outdoor sightseeing
- indoor sightseeing

In the docs folder, the following files can be found:

- [Spike.md](docs/Spike.md) -> contains the results of the investigation regarding which are the optimal conditions for the different activities, as well as what relevant information is offered by Open Meteo API for this. This spike was created in the following Claude session: [https://claude.ai/share/600e281d-750f-43cc-99df-5caac63b256c](https://claude.ai/share/600e281d-750f-43cc-99df-5caac63b256c)
- [ADR_draft.txt](docs/ADR_draft.txt) -> the initial version of the ADR, containing many ideas I brainstormed and main decisions I thought, with the intention of iterating and improving it with Claude.
- [ADR.md](docs/ADR.md) -> final version of the ADR, based on the following session with Claude: [https://claude.ai/share/6d7b02f3-0673-4339-81d7-3aa36fb48837](https://claude.ai/share/6d7b02f3-0673-4339-81d7-3aa36fb48837)

From these three files, plus the exercise doc, the first version of the code was done, as well as following iterations, using Claude Code with Opus 5.5 Max. The session was exported to [claude-code-session.md](docs/claude-code-session.md).

## What it does

A NestJS GraphQL service, with Prisma and PostgreSQL, that implements [ADR.md](docs/ADR.md). It has two queries:

- `location(search)` returns the cities and towns that match, from the Open-Meteo Geocoding API.
- `activitiesRanking(locationId)` returns, for each of the next 7 days, the four activities with a score from 0 to 100, best first. A score of 0 for an outdoor activity comes with its reason.

The location and its forecast are saved the first time they are requested. After that, the forecast is only fetched again when it is too old (6 hours for weather, 12 for waves) or no longer covers the next 7 days. Scores are calculated on each request.

## How to run it

Requires Node.js 24 and Docker. If your user is not in the `docker` group, run the `docker compose` commands with `sudo`.

```bash
cp .env.example .env
```

`--wait` returns once Postgres accepts connections, so the migration does not race it:

```bash
docker compose up -d --wait
```

```bash
npm install
```

```bash
npm run db:migrate
```

```bash
npm run start:dev
```

The API is at <http://localhost:3000/graphql>, and opening that URL in a browser shows GraphiQL. For example:

```graphql
query {
  location(search: "Barcelona") {
    id
    name
    region
    country
  }
}
```

```graphql
query {
  activitiesRanking(locationId: "3128760") {
    weatherUpdatedAt
    marineUpdatedAt
    days {
      date
      activities {
        activity
        score
        message
      }
    }
  }
}
```

The full schema is in [src/schema.gql](src/schema.gql), generated from the code when the app runs in development.

## Tests

```bash
npm test
```

```bash
npm run test:e2e
```

- **Unit tests** (`src/**/*.spec.ts`) cover the scoring rules, with the examples from the spike, plus the refresh rules and the Open-Meteo client.
- **Integration tests** (`test/*.e2e-spec.ts`) run both queries against Postgres, with Open-Meteo replaced by saved real responses. They need the database from `docker compose up -d --wait`; set `TEST_DATABASE_URL` to use another one.
- **CI** ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the lint, the type check and both test suites on every push to `main` and every pull request, with its own Postgres.

## Code layout

- `src/scoring`: the ranking rules, as plain functions. The bands are in `scoring-config.ts`, keyed by skill level.
- `src/forecasts`: storing, refreshing and reading the forecast.
- `src/open-meteo`: the Open-Meteo clients, with retries and response validation.
- `src/locations` and `src/ranking`: the two GraphQL queries.
- `src/core`: configuration, database, errors and rate limiting.

## Decisions made while coding

The ADR covers the design. These came up while writing the code:

- **Stack versions:** NestJS 12 with ES modules and Vitest, as in its official template, Prisma 7.10 (Prisma 8 was released the day before), Apollo Server 5 and TypeScript 6.
- **Reason for a day where every hour scores 0:** the reason that applied to the most hours, with the ADR's priority order breaking ties. So inland Madrid with one stormy hour still says "No sea near this place."
- **Today:** scored as a whole day, including the hours that already passed, so the score does not change during the day.
- **Time zone:** Open-Meteo is called with the location's stored time zone instead of `auto`, so "today" is the same day for the refresh check and for the data.
- **Missing values:** weather values must all be present, or the response is rejected and the stored forecast is used. Marine values can be empty (inland places). A missing water temperature counts as cold.
- **A 0 from the sightseeing formula itself** (only in extreme weather) gets the message "Weather too poor for outdoor sightseeing.", because the spike has none for it.
- **No marine forecast:** if the Marine API fails and nothing is stored, only surfing is affected. It scores 0 with "Sea forecast not available right now.", `marineUpdatedAt` is null, and the other activities are ranked as usual (see the ADR's Availability section).
- **Retries:** network errors, timeouts, 5xx and 429 are retried twice with exponential backoff, and so is a body that is not JSON. Other 4xx answers, and JSON that does not match the expected format, are not.
- **Errors** from the resolvers have a code in `extensions.code`: `BAD_USER_INPUT`, `LOCATION_NOT_FOUND`, `UPSTREAM_UNAVAILABLE`, `TOO_MANY_REQUESTS` or `INTERNAL_SERVER_ERROR`. A malformed query gets Apollo's own code instead, such as `GRAPHQL_VALIDATION_FAILED`.
- **Limits:** searches are trimmed and must have 2 to 100 characters. Each IP can make 60 requests a minute to each query, so `location` and `activitiesRanking` are counted separately, and every field in a request counts as one.

## Known limitations

Besides the ones in the ADR:

- **Clock changes:** Open-Meteo applies one UTC offset to a whole response, so in a week with a clock change the later hours are one hour off. Daylight hours are not affected, because they come from `is_day`.
- **Rate limit storage:** it is kept in memory, so several instances would need a shared store such as Redis.
- **Open-Meteo terms:** the free API is for non-commercial use, and the data needs attribution (CC BY 4.0), which the client app would show.
- `npm audit`**:** the remaining findings are in the Prisma CLI, fixed only in Prisma 8, and in a version of `@graphql-tools/utils` that Apollo Server 5 pins. That one affects `@defer` and `@stream`, which this API does not use.
- **Not done yet:** a Dockerfile for the app, and monitoring.
