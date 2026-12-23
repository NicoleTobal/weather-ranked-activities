# ADR: activity ranking service

- **Based on:** [Spike: optimal conditions by activity](./Spike.md)

## Context

As mentioned in the exercise, the idea is to build a service that lets a user know how good the weather conditions will be over the next 7 days for these activities: skiing, surfing, outdoor sightseeing and indoor sightseeing.

Before thinking of any solution, I state the questions that need either investigation or a definition from a product manager. For the second kind, I write the assumption I went with.

### 1. What is the main purpose of this solution, and which metric should we consider?

**Assumption:** the purpose is to improve the user's general travel experience. For example, if this were part of a travel app, the goal would be to increase adoption and loyalty. So the main focus should be something simple that works fast and allows the user to plan their trip.

The same way weather apps are not 100% accurate, this service won't be either: the idea is just to recommend. For now we will stick to a general ranking of these four activities, but each one could be a feature of its own, for example suggesting the best beaches for surfing that day.

### 2. How are the cities or towns going to be sent in the input?

Is it going to be a string with a format like "City/Town, Region, Country", or just a plain name that could match different results?

**Assumption:** the easiest option for the user is a search input. Just by typing the city or town, they see the matches and select the specific one they want. After that, they see the activities ranked.

### 3. What are the best weather conditions for each of these four activities?

What does Open-Meteo provide to rank them, and what known limitations will the solution have?

**Investigation:** the results are written down in the [spike](./Spike.md).

### 4. How is the ranking defined?

Is it going to be numerical, or with words such as "good" or "excellent"? And if the ranking is per day, how do we know if the conditions for an activity are better at a certain hour?

**Assumption:** the ranking is numerical, with scores from 0 to 100, as shown in the spike. For each day, the four activities are ordered from best to worst.

For now, scores are given per day and for an intermediate level, leaving the possibility of adding hourly scores and other levels in the future.

## Proposed solution

A monolithic Node.js service with a GraphQL API, built with NestJS, Prisma and PostgreSQL.

### Stack

Node.js and GraphQL come from the exercise. These are the reasons for the rest:

- **NestJS:** I have more experience with it, and I like how testing and validation are integrated.
- **Prisma:** it is one of the most used ORMs for Node.js, and I also have experience with it.
- **PostgreSQL:** a relational database fits the relation between locations and forecasts (see [Alternatives considered](#alternatives-considered)).
- **Monolith:** the idea is to start simple and small. If the service grows, a microservices approach could be implemented.

### API

The API has two queries:

- `location(search: String!)` receives a search string and returns the cities or towns that match. It takes the results from the Open-Meteo Geocoding API and keeps only populated places (`feature_code` starting with `PPL`), because the search also returns others, such as airports. Nothing is saved at this point, and each match is returned with its id from that API.
- `activitiesRanking(locationId: ID!)` receives one of those ids and returns the ranking of the four activities for each of the next 7 days.

The ranking query follows these steps:

1. Look for the location in our database by its external id. If it is not there, get it by id from the Geocoding API and save it, so this extra call only happens the first time.
2. Check if its stored forecast is still valid (see [Refresh](#refresh)). If it is not, fetch the next 7 days from the Open-Meteo Weather Forecast and Marine Forecast APIs, and store the relevant values.
3. Calculate the score of each activity for each day, order the activities within each day and return the results.

Three cases are handled when a location is requested for the first time:

- **The id does not exist:** Open-Meteo answers with a 400. We return a "location not found" error and do not retry.
- **The id is not from a city or town:** getting a location by id also returns places such as airports, so `feature_code` is checked here too. We return the same error.
- **Two users request the same location at the same time:** the location is saved with an upsert on `external_id`, so the second request does not fail.

### Ranking logic

Based on the spike, these decisions were taken. Where they differ from the spike, this document applies.

- **Level:** optimal surfing conditions depend on the level of expertise, so intermediate is the default for now.
- **Distance to the sea:** surfing is only considered if the marine forecast comes from a point within 25 km of the location's coordinates. The limit is configurable.
- **Daylight hours:** they are the hours that Open-Meteo marks with `is_day` = 1. If a day has none, as in northern Finland in December, the hours from 09:00 to 16:00 local time are used instead (also configurable).
- **Surfing and skiing are scored per hour:** each daylight hour gets a score, and the daily score is their average. This was decided because some values, such as wind direction, are hard to average.
- **Sightseeing is scored per day:** both the indoor and outdoor scores use daily values.
- **Dangerous weather:** every outdoor activity scores 0 when a thunderstorm (`weather_code` 95 or higher) or a gale (wind or gusts of 62 km/h or more) is forecast during daylight hours. For surfing and skiing, only the affected hours score 0. For outdoor sightseeing, the whole day does.
- **Reasons:** every score of 0 for an outdoor activity comes with a short fixed message. When several conditions apply, dangerous weather comes first, then the [order listed in the spike](./Spike.md#all-activities-reasons-shown-with-a-score-of-0). One message is added right after dangerous weather: "Sea forecast not available right now.", when surfing has no marine forecast to use (see [Availability](#availability)).
- **Ties:** activities with the same score are ordered alphabetically.

### Scoring tables

For surfing and skiing, the score is the weighted average of the values below. Any value in the "Score zero" column, or dangerous weather, sets the whole score for that hour to 0.

#### Surfing

| Variable | Weight | Full score (100) | Reduced score | Score zero |
| --- | --- | --- | --- | --- |
| Wave height (m) | 30% | 0.9 to 1.5 | 50: 0.5 to under 0.9 | Under 0.5, or over 1.5 |
| Swell period (s) | 30% | 10 to 13 | 50: 6 to under 10, or over 13 | Under 6 |
| Wind (speed in km/h and angle to the swell) | 30% | Under 12, any direction | 50: 12 to under 39, offshore (angle over 120°); 25: 12 to under 39, cross-shore or onshore (angle of 120° or less) | 39 or more |
| Water temperature (°C) | 10% | 15 or more | 50: under 15 | None |

#### Skiing

| Variable | Weight | Full score (100) | Reduced score (50) | Score zero |
| --- | --- | --- | --- | --- |
| Snow depth (cm, but Open-Meteo returns m) | 30% | 50 or more | 20 to under 50 | Under 20 |
| Wind speed (km/h) | 30% | Under 20 | 20 to under 54 | 54 or more |
| Visibility | 30% | No fog forecast | Fog forecast (`weather_code` 45 or 48) | None |
| Air temperature (°C) | 10% | -6 to -1 | -25 to under -6, or over -1 | Under -25 |

#### Outdoor sightseeing

```text
Score = 4T + 2C + 3R + W
```

T, C, R and W are the ratings for temperature, cloud cover, rain and wind from the [table in the spike](./Spike.md#outdoor-sightseeing-optimal-conditions). Temperature counts 40%, rain 30%, cloud cover 20% and wind 10%. The result is kept between 0 and 100.

The index uses effective temperature, and `apparent_temperature_max` is our substitute for it. The table uses whole numbers, so temperature, cloud cover and wind are rounded before looking them up. Rain is rounded to one decimal.

#### Indoor sightseeing

```text
Score = 100 - outdoor sightseeing score
```

### Data model

For now there are four tables. The weather and marine columns keep the names of the Open-Meteo fields:

| Table | Columns |
| --- | --- |
| `location` | `id` (PK), `external_id` (unique), `latitude`, `longitude`, `timezone`, `sea_distance_km` |
| `forecast_hourly` | `location_id` (PK, FK), `time` (PK), `is_day`, `weather_code`, `temperature_2m`, `snow_depth`, `wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m`, `updated_at` |
| `forecast_daily` | `location_id` (PK, FK), `time` (PK), `apparent_temperature_max`, `cloud_cover_mean`, `precipitation_sum`, `wind_speed_10m_mean`, `updated_at` |
| `marine_hourly` | `location_id` (PK, FK), `time` (PK), `wave_height`, `swell_wave_period`, `swell_wave_direction`, `sea_surface_temperature`, `updated_at` |

- **One row per location and time:** `location_id` and `time` together are the primary key of the three forecast tables. They do not need their own id, because no other table refers to their rows.
- **Replacing rows:** a refresh replaces the existing rows of that location in a transaction, so if it fails, the last state is kept. If two refreshes run at the same time, the second one skips the rows that the first one already saved.
- **Local time:** Open-Meteo is called with `timezone=auto`, and `time` is saved exactly as it is returned, in the location's local time. If it depended on the server's time zone, two different hours could end up with the same key when the clocks change.
- **Inland places:** they also get rows in `marine_hourly`, with empty values, so the Marine API is not called again on every request.
- **Internal and external ids:** locations have an internal id, used only inside our database, and the external one is stored separately (`external_id`). If we migrate to another tool, the forecasts stay linked to their locations.
- **Distance to the sea:** `sea_distance_km` is the distance to the point used by the marine forecast, stored so the 25 km limit can be checked without calling the API again.
- **Scores are not persisted for now:** they can be calculated when requested, and the complexity is just O(n), with n = 168 hours. To analyze them in the future, a script could recalculate them from historical forecast data.

### Refresh

The forecast is refreshed when a user requests it, not on a schedule. It is fetched again if:

- the weather data is more than 6 hours old, or the marine data is more than 12 hours old (each one is refreshed separately), or
- the stored data does not cover all of the next 7 days in the location's time zone.

These limits follow how often the worldwide models run: every 6 hours for weather and every 12 hours for waves ([details in the spike](./Spike.md#how-old-the-data-can-get)).

Two limitations of this are:

- **The data does not refresh exactly when the forecast truly updates.** Some weather models run every 1 to 3 hours. To follow them, we would need to pin a specific model and check its metadata, so for now we stay with this limitation.
- **Historical data is not kept in our database.** If this is truly needed, we could add new data instead of replacing it, but it can also be retrieved from the Open-Meteo Historical Forecast API.

## Accepted trade-offs and limitations

This solution was designed to keep things simple. In theory it should be defined together with a product manager, dedicating more investigation time to each variable. These are the trade-offs and limitations accepted for now:

- **Scores are not on the same scale:** surfing and skiing use our own bands, while outdoor sightseeing uses a published index, so a 65 in one is not exactly equal to a 65 in the other.
- **Indoor sightseeing depends only on the outdoor score:** a perfect day outside gives it a 0 with no message, although a museum is not worse on a sunny day.
- **The bands are simple:** they have hard cut-offs, so 1.5 m waves score 100 but 1.51 m waves score 0. Wave height also includes wind waves, so a choppy sea with little swell can score higher than it should.
- **Not all hours count the same:** surfing and skiing only use daylight hours, so a storm at night that affects the ski lifts is not considered, and around the polar night one or two hours can set the whole score. Sightseeing uses values for 24 hours, so rain at night also lowers the outdoor score.
- **Only weather data is used:** natural disasters are not considered, because there is no single source, and skiing does not confirm if there are ski resorts. A later version could connect to other APIs and store a list of ski resorts.
- **The API exposes the external location id:** it is a GeoNames id (a public dataset), so it is not tied only to Open-Meteo, but ids saved by clients would stop working with a provider that uses different ones. The first ranking of each location also needs one more call.

## Security

The main aspect to consider is validating information, since we receive data from both the user and an API.

- **Search input:** a string with a maximum length, encoded before it is sent to Open-Meteo. It is not limited to letters, because real names also use digits and punctuation, such as 100 Mile House, L'Aquila or Westward Ho!
- **Location id:** it should be numeric.
- **Open-Meteo responses:** they should match the types defined in their docs.

For now there is no login. If one is added, we would also need authentication and authorization.

## Availability

If Open-Meteo returns errors or timeouts, the request is retried with backoff, except for a 400, which means that the request itself is wrong. If it still fails, the service returns the days that the stored weather forecast still covers, together with the time of its last update. It only returns an error when there is no weather forecast stored, because every activity needs it. The marine forecast only matters for surfing: without it, surfing scores 0 with a message and the other activities are ranked as usual.

A rate limit is also added to the API, to prevent a high rate of requests from affecting our app and the calls to Open-Meteo.

## Other concerns

- **Error handling:** a common global exception filter could be created for custom errors.
- **Performance:** Open-Meteo specifies a typical response time of under 10 ms, with network time on top, and the scoring logic is simple, so nothing else is needed for now.
- **Testing:** unit tests for all logic, and integration tests for both queries together with the database.

## Alternatives considered

- **One single query:** the main reason this was discarded is the risk of showing the ranking for a city or town that is not the one the user wants.
- **Saving every match on search:** this would avoid the extra call and let the API return our own ids. It was discarded because most of those places would never be selected, and every search would need to write to the database.
- **Redis as the database:** this idea was quite solid, but Redis works mainly in memory, so keeping forecast data or scores as history would need extra configuration. The data would also be less structured, without the relation between locations and forecasts that a relational database gives, which would make it harder to grow the app.

## Future improvements

Besides the ski resort list and the natural disaster alerts mentioned above:

- **Monitoring with Datadog:** mainly latency, request rate, error rate and Node.js metrics.
- **Ranking by hour:** easy for surfing and skiing, but the logic for sightseeing would need to change.
- **Levels of expertise** for skiing and surfing, and later letting users set their own optimal conditions.
- **Filters** by activity and number of days. Open-Meteo allows up to 16 days for [weather](https://open-meteo.com/en/docs) but only 8 for [marine](https://open-meteo.com/en/docs/marine-weather-api).
- **Multiple languages:** the [Geocoding API](https://open-meteo.com/en/docs/geocoding-api) can return place names in other languages, but for now the search always asks for English. The messages that come with the scores would need translations too.
- **User feedback,** to see how accurate the ranking was.
- **Fetching ahead of time:** in a trip planner app, adding a trip could trigger the fetch before the query is even called.

Other ideas: an MCP server, product metrics, score descriptions written by an LLM and hosting in several regions.
