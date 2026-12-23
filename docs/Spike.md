# Spike: optimal conditions by activity

## Scope

This spike supports a software feature that scores weather forecasts for travellers anywhere in the world. It defines the optimal conditions for four activities: surfing, skiing, outdoor sightseeing and indoor sightseeing.

## Surfing: optimal conditions

Surfing is best with a clean swell sized to the surfer, a period of at least 6 seconds (ideally 9 or more), and little or no wind. Any wind should blow offshore, from land to sea.

- **Optimal** means good wave quality at a safe size for the surfer’s level. One range cannot cover every level.
- **Wave height** means significant wave height, the average of the highest third of waves, unless a row says breaking height.
- **Evidence** comes mainly from European Atlantic studies and spots, but the feature must work worldwide. Every surf spot also has its own best swell direction, wind and tide.

### By skill level

| Level | Wave height (m) | Minimum period (s) | Preferred period (s) | Best months at Somo, northern Spain |
| --- | --- | --- | --- | --- |
| Beginner | 0.5 to 0.9 | 6 | 9 to 11 | June to August |
| Intermediate | 0.9 to 1.5 | 6 | 10 to 13 | April, September |
| Advanced | 1.5 to 3.0 | 6 | 12 or more | December, January |
| Big-wave | 3.0 or more | 6 | 12 or more | January (under 1 day a month) |

Heights, minimum periods and months come from a [30-year study of Somo](https://mdpi.com/2071-1050/14/14/8496/htm). Its table omits units; metres and seconds are assumed. Preferred periods come from a [surf-camp guide](https://www.puresurfcamps.com/en/learn-to-surf/surf-forecast/), a weaker source. Its 10 to 13 seconds is the best range for one beach, Moliets in France, and is applied here to intermediates. Its 12 or more is for advanced surfers and is extended here to big-wave.

### Other variables

| Variable | Optimal | Avoid | Source |
| --- | --- | --- | --- |
| Wind speed | None, or about 5 knots (9 km/h) | 39 km/h or more; strong wind makes waves hard to catch, even offshore | [Sonuby](https://sonuby.com/surfing/knowledge/the-perfect-surfing-conditions/), [Iberian surf-spot study](https://www.mdpi.com/2077-1312/8/8/599) |
| Wind direction | Offshore, roughly opposite to the swell | Onshore | [Iberian surf-spot study](https://www.mdpi.com/2077-1312/8/8/599) |
| Swell direction | Matches the spot, for example west to north-west on Iberia’s western and northern shores | Swell the spot does not face | [Iberian surf-spot study](https://www.mdpi.com/2077-1312/8/8/599) |
| Tide | Mid-tide, rising, at most spots | Low tide for beginners, when dumping waves are most common | [Sonuby](https://sonuby.com/surfing/knowledge/the-perfect-surfing-conditions/), [Royal National Lifeboat Institution (RNLI)](https://rnli.org/safety/know-the-risks/waves) |
| Wave type | Spilling waves for beginners | Plunging (dumping) waves | [RNLI](https://rnli.org/safety/know-the-risks/waves) |

### Where the sources disagree

- **Long periods:** a [University thesis on Cantabria](https://javitausia.github.io/DeliWaves/TausiaHoyalJavier-Surfing.pdf) scores periods above 16 seconds highest. In the [Iberian study](https://www.mdpi.com/2077-1312/8/8/599), days actually surfed averaged 7 seconds, and none exceeded 13. Long-period swell is higher quality but too powerful for most people.
- **Height:** the same thesis gives its top score to breaking waves of 1.5 to 2.5 m. That describes wave quality, not suitability for learners.

## Surfing: proposed scoring for the default user

The default user is an intermediate surfer. Any value in the “Score zero” column sets the whole surfing score to zero, whatever the other variables say.

| Variable | Weight | Full score (100) | Reduced score | Score zero |
| --- | --- | --- | --- | --- |
| Wave height (m) | 30% | 0.9 to 1.5 | 50: 0.5 to 0.9 | Below 0.5, or above 1.5 |
| Swell period (s) | 30% | 10 to 13 | 50: 6 to 10, or above 13 | Below 6 |
| Wind (speed and angle to the swell) | 30% | Up to 11 km/h, any direction | 50: 12 to 38 km/h offshore (angle above 120°); 25: 12 to 38 km/h cross-shore or onshore | 39 km/h or more |
| Water temperature (°C) | 10% | 15 or more | 50: below 15 | None |
| Dangerous weather | Not weighted | Not forecast | None | Forecast |

The surfing score is the weighted average of the first four rows, from 0 to 100. For example, waves of 1.2 m, a period of 8 seconds, an offshore wind of 15 km/h and water at 12 °C score 65.

- **These bands are a proposal.** The sources supply the height, period, angle and wind-force boundaries. Assigning them to full, reduced or zero is a design choice to test.
- **Strong wind starts at 39 km/h** (22 knots, 10.8 m/s). That is force 6, “strong breeze”, on the [Beaufort scale published by MeteoSwiss](https://www.meteoswiss.admin.ch/dam/jcr:c1064242-4a6e-4df2-8d21-96e68d1def7a/Beaufort_Tabelle_en.pdf). It applies to sustained wind, not gusts.
- **Quality falls well before that limit.** Wind speed and direction are one variable, so the score halves from 12 km/h and drops to a quarter when that wind is not offshore. The 50 and 25 steps are a proposal.
- **Waves above 1.5 m score zero for safety.** They fall in the advanced range.
- **Water temperature counts for less** because comfort depends on the person and their wetsuit. It never sets the score to zero. The 15 °C boundary is the cold water shock threshold, and the 10% weight is a starting value.
- **Skill level is fixed at intermediate in the first version.** Users will be able to change it later, so the bands should be stored per level as configuration, not written into the code.

### Evidence on surfing weights

No study found derives surfing weights from surfers’ ratings, as the Holiday Climate Index does for sightseeing. The closest evidence supports the current 30/30/30/10 split.

| Variable | Surfers who check it | In the Cantabria surfing index |
| --- | --- | --- |
| Wave height | 92% | One of four equal parts |
| Wave period | 90% | One of four equal parts |
| Wind direction | 86% | A multiplier on the whole score, 0.4 to 1.5 |
| Wind speed | 79% | Part of the same multiplier |
| Swell direction, water temperature, tide | 13% combined | Not included |

Percentages come from a survey of 470 people who surf in Spain and Portugal ([Boqué Ciurana and Aguilar, 2021](https://mdpi.com/2073-4433/12/3/293)). The index is from the [Cantabria thesis](https://javitausia.github.io/DeliWaves/TausiaHoyalJavier-Surfing.pdf), which follows an earlier University of Cantabria index; its other two parts are break type and swell spread.

- **Height, period and wind rank close together,** so equal weights among them are reasonable.
- **Water temperature at 10% fits:** few surfers check it.
- **The survey measures what surfers look at, not how much each matters.** 69% of respondents rated themselves advanced, so it may not reflect an intermediate default user.
- **An alternative model:** treat wind as a multiplier on height and period, as the Cantabria index does. Bad wind would then drag down a good swell more strongly. The index’s own formula appears to have a sign error, so it cannot be copied as is.

## Surfing: applying the score worldwide

The same bands can be used everywhere, because they describe the surfer and the waves rather than a region. What changes by location is how often those conditions occur.

- **Best regions:** west-facing coasts at low to middle latitudes are the most suitable, especially in the Southern Hemisphere ([global surf study](https://web.unican.es/portal-investigador/en/publications/publication-detail?pi=ART1696)).
- **Enclosed seas score low more often:** many Mediterranean spots have [fewer than 5 days a month](https://www.mdpi.com/2077-1312/8/8/599) with waves above 0.9 m in spring and summer.
- **Seasons differ:** the best months listed for Somo apply only there. Score the live forecast, not the calendar.
- **Unknown beaches:** the direction a beach faces is rarely available worldwide. The angle between wind and swell can stand in for it, since the best wind blows [roughly opposite to the swell](https://www.mdpi.com/2077-1312/8/8/599).
- **Inland destinations:** surfing scores 0 when the marine forecast returns no wave data.

## Surfing: safety limits and water temperature

Lightning rules out a session however good the waves are. Cold water does not, but it changes the equipment needed.

- **Lightning:** leave the water if thunder follows a flash within 30 seconds. Wait 30 minutes after the last thunder ([Royal Society for the Prevention of Accidents](https://rospa.com/leisure-safety/lightning)).
- **Rip currents:** ask a lifeguard where they are, and surf between the black and white chequered flags ([RNLI](https://rnli.org/safety/choose-your-activity/surfing)). These flags are the system used in the United Kingdom and Ireland.
- **Rough, choppy water:** get out if conditions deteriorate; it drains energy quickly, even for experienced people ([RNLI](https://rnli.org/safety/know-the-risks/waves)).
- **Cold water:** sudden immersion below 15 °C can trigger cold water shock, with initial effects lasting about 90 seconds ([Met Office](https://www.metoffice.gov.uk/blog/2025/cold-water-shock-how-to-stay-safe)).

| Water temperature (°C) | Wetsuit thickness (mm) |
| --- | --- |
| 20 or more | Surf jacket |
| 17 to 20 | 2/2 |
| 14 to 18 | 3/2 |
| 10 to 14 | 4/3 |
| 8 to 12 | 5/4/3 |
| 8 or less | 6/5/4 |

The ranges overlap because tolerance to cold varies. They come from [Quiksilver](https://www.quiksilver.co.uk/wetsuit-experience-thickness.html), and other brands differ by a few degrees.

## Surfing: where the data can come from

Open-Meteo can supply most of these variables, but it takes two of its services: marine for waves, and the standard forecast for wind.

| Variable | Service | Field |
| --- | --- | --- |
| Swell height, period, direction | [Marine](https://open-meteo.com/en/docs/marine-weather-api) | `swell_wave_height`, `swell_wave_period`, `swell_wave_direction` |
| Total wave height | [Marine](https://open-meteo.com/en/docs/marine-weather-api) | `wave_height` |
| Water temperature | [Marine](https://open-meteo.com/en/docs/marine-weather-api) | `sea_surface_temperature` |
| Tide (approximate) | [Marine](https://open-meteo.com/en/docs/marine-weather-api) | `sea_level_height_msl` |
| Wind speed and direction | [Forecast](https://open-meteo.com/en/docs) | `wind_speed_10m`, `wind_direction_10m` |
| Thunderstorms | [Forecast](https://open-meteo.com/en/docs) | `weather_code` |

- **Coastal accuracy is limited:** tides are modelled on a grid of about 8 km, and the provider says the data is unsuitable for coastal navigation.
- **Breaking height is not the forecast height:** as a [rule of thumb](https://windy.app/surfing-forecasts), waves break smaller than the swell height below 11 seconds and larger at 14 seconds or more.
- **Spot details are missing:** the direction the beach faces and its best tide are not in the forecast. The angle between wind and swell is a workable substitute for the first; tide is left out of the proposed score.

### Limiting the distance to the sea forecast

The marine service has no radius setting. Its `cell_selection` option takes `sea` (the default for marine), `nearest` or `land` ([Open-Meteo marine docs](https://open-meteo.com/en/docs/marine-weather-api)). Only `sea` returns waves for coastal cities.

| City | Distance to the cell used (km) | Waves returned |
| --- | --- | --- |
| Bilbao | 22.2 | 5.2 m |
| Montpellier | 16.9 | 0.9 m |
| Barcelona | 11.4 | 1.3 m |
| Florence | 4.1 | None |
| Girona | 3.4 | None |
| Seville | 2.5 | None |

Tested on 2026-12-21 with the default `sea` option. With `nearest` or `land`, Barcelona returned no waves.

- **Proposed rule:** compute the distance between the requested point and the returned `latitude` and `longitude`. Above 25 km, surfing scores 0. Keep the limit configurable.
- **Trade-off:** a 10 km limit would drop Barcelona and Bilbao, both coastal. A distant cell is open sea, so its waves can be larger than at the beach; Bilbao’s 5.2 m is an example.

## Skiing: optimal conditions

Skiing on groomed pistes is best with a deep, well-bonded snow base, air just below freezing, light wind and clear visibility. The default user is an intermediate skier on open pistes, not off-piste.

| Variable | Optimal | Limit or hazard | Source |
| --- | --- | --- | --- |
| Snow depth | 50 cm or more covers rocky ground | 20 to 30 cm of compacted snow can open a piste on smooth grass; rocky slopes may need up to 1 m | [Snowplaza](https://www.snowplaza.nl/weblog/hoeveel-sneeuw-is-nodig-om-een-piste-te-openen/) (in Dutch) |
| Air temperature | -6 to -1 °C: comfortable, and the snow does not melt | Lifts close when the top station reaches -25 °C | [Snow-Forecast.com](https://www.snow-forecast.com/roundups/what-makes-the-perfect-skiing-conditions), [Levi ski resort, Finland](https://www.levi.fi/en/news-and-stories/levis-gondolas-and-chairlifts-how-we-ensure-a-safe-lift-ride/) |
| Wind | Light | Lifts close above about 15 m/s (54 km/h) when the wind blows across the lift line | [Levi ski resort, Finland](https://www.levi.fi/en/news-and-stories/levis-gondolas-and-chairlifts-how-we-ensure-a-safe-lift-ride/) |
| Wind chill | None | At -15 °C, skiing at 30 km/h feels like -25 °C | [SkiStar](https://www.skistar.com/en/inspiration/nar-kylan-stoppar-liften/) |
| Visibility | Clear | Poor visibility can keep lifts closed even with plenty of snow | [Snowplaza](https://www.snowplaza.nl/weblog/hoeveel-sneeuw-is-nodig-om-een-piste-te-openen/) |
| Avalanche danger | Level 1 (low) or 2 (moderate) | At levels 3 and 4, inexperienced people should stay on open runs; at level 5, only open runs are advised | [Swiss avalanche institute (SLF)](https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/about-the-avalanche-bulletin/danger-levels/) |

- **Thunderstorms close lifts too,** which the dangerous weather override already covers ([Levi](https://www.levi.fi/en/news-and-stories/levis-gondolas-and-chairlifts-how-we-ensure-a-safe-lift-ride/)).
- **Evidence is thinner than for surfing.** No peer-reviewed study gave numeric optimal ranges; the figures come from resorts, forecasters and an avalanche institute.

## Skiing: proposed scoring for the default user

Snow depth, wind and visibility are weighted equally. Air temperature counts for less, because tolerance to cold varies, as with water temperature for surfing. Any value in “Score zero” sets the skiing score to zero.

| Variable | Weight | Full score (100) | Reduced score (50) | Score zero |
| --- | --- | --- | --- | --- |
| Snow depth (cm) | 30% | 50 or more | 20 to 50 | Below 20 |
| Wind speed (km/h) | 30% | 0 to 19 | 20 to 53 | 54 or more |
| Visibility | 30% | No fog forecast | Fog forecast | None |
| Air temperature (°C) | 10% | -6 to -1 | -25 to -6, or above -1 | Below -25 |
| Dangerous weather | Not weighted | Not forecast | None | Forecast |

For example, 80 cm of snow, wind of 25 km/h, fog and -3 °C score 70.

- **These bands are a proposal.** The 20 cm, -25 °C and 54 km/h limits come from the sources above; the 19 km/h boundary is the top of Beaufort force 3, “gentle breeze”, on the [MeteoSwiss scale](https://www.meteoswiss.admin.ch/dam/jcr:c1064242-4a6e-4df2-8d21-96e68d1def7a/Beaufort_Tabelle_en.pdf).
- **Avalanche danger is planned for a later version,** because it needs separate avalanche bulletin services. The proposal for then: in Europe, level 5 sets skiing to zero.
- **Warm weather is reduced, not zero.** Above -1 °C the snow softens, but pistes usually stay open.

## Skiing: where the data can come from

The standard Open-Meteo forecast covers all four skiing variables; the marine service is not needed.

| Variable | Field | Unit |
| --- | --- | --- |
| Snow depth | `snow_depth` | m (multiply by 100 for cm) |
| Air temperature | `temperature_2m` | °C |
| Wind speed | `wind_speed_10m` | km/h by default |
| Fog | `weather_code` 45 or 48 | World Meteorological Organization (WMO) code |

Source: [Open-Meteo weather forecast](https://open-meteo.com/en/docs).

- **Model snow depth is natural snow only,** while pistes also hold machine-made and groomed snow. This is accepted as a known limitation, because it varies too much by resort.
- **Height: ski forecasts show the resort’s top and bottom.** There is no formal standard, but [skiresort.info](https://www.skiresort.info/ski-resort/wasserngrat-gstaad/weather/details) and [Netweather](https://www.netweather.tv/weather-forecasts/travel/ski/S2466~Le%20Reposoir) list both, and [Snow-Forecast.com](https://www.snow-forecast.com/countries/USA/resorts/S-S) adds a mid station. The first version scores at the place’s own elevation, Open-Meteo’s default. Once the resort list exists, it should score the top and the base and keep the lower result.
- **Resort locations are for a later version.** Until then, the feature cannot confirm a place has ski slopes.
- **For the later version, avalanche bulletins have no single European feed.** Each warning service publishes its own in a shared format, Canadian Avalanche Association Markup Language version 6 (CAAMLv6). Switzerland’s [SLF](https://slf.ch/en/services-and-products/slf-data-service) offers it free, with credit, and the Tyrol region publishes it on [avalanche.report](https://avalanche.report). Matching a resort to its warning region needs region outlines too.

## Skiing: ski resort data for a later version

OpenSkiMap is the strongest candidate: free, worldwide, and it includes each area’s lowest and highest point. The paid alternative is the Mountain News partner API.

| Source | Coverage | Heights | Cost and access | Notes |
| --- | --- | --- | --- | --- |
| [OpenSkiMap](https://openskimap.github.io/openskimap-docs/index.html) | Worldwide: 12,390 areas, 6,884 downhill | Lowest and highest point for 5,659 downhill areas | Free daily download, about 21 MB; Open Database License (ODbL) | Community data from OpenStreetMap; coverage varies by region |
| [Mountain News partner API](https://partner.docs.onthesnow.com/llms-full.txt) | Worldwide | Base and summit, in metres | Paid licence; 5,000 requests a day by default | Also returns snow reports and open lifts |
| [LiftRadar](https://freepublicapis.com/liftradar) | Europe only | Not stated | Free, no key | Open lifts, snow depth, avalanche level; licence not stated |
| [World Weather Online ski API](https://www.worldweatheronline.com/weather-api/ski-weather-api/) | Worldwide | Top, middle and bottom forecasts | 500 free calls a day | Weather by height, not a resort list |

OpenSkiMap figures come from its file downloaded on 2026-12-21. Downhill areas within 25 km of each city:

| City | Areas within 25 km | Nearest |
| --- | --- | --- |
| Innsbruck | 32 | Nordkette, 867 to 2,269 m |
| Moscow | 9 | Vorobyovy Gory slope, 124 to 190 m |
| Katowice | 3 | Sopelek, no heights |
| Warsaw | 1 | Park Szczęśliwice (Szczęśliwice Park, an urban hill), 110 to 152 m |
| Dubai | 1 | Ski Dubai, an indoor slope |
| Singapore | 0 | None |

- **Urban hills count as ski areas,** so Warsaw and Moscow would still pass. The filter is a height difference of at least 300 m between lowest and highest point. In the OpenSkiMap file it keeps 1,713 of the 5,659 downhill areas with heights, including Szczyrk (617 to 706 m) and Kasprowy Wierch (918 m), but still drops Zieleniec (277 m). Areas with no heights, 1,225 more, are dropped too. Keep the limit configurable.
- **Indoor slopes are included.** Ski Dubai would need excluding, because weather does not affect it.
- **The licence requires credit,** and a database derived from it must be shared under the same licence.

## Outdoor sightseeing: optimal conditions

A published index already scores this: the Holiday Climate Index for urban tourism (HCI:Urban). The spike adopts it with its published weights, not equal weights, because its ratings come from surveys of tourists’ preferences ([Scott, Rutty, Amelung and Tang, 2016](https://www.mdpi.com/2073-4433/7/6/80)).

| Rating (0 to 10) | Effective temperature (°C) | Cloud cover (%) | Daily rain (mm) | Wind (km/h) |
| --- | --- | --- | --- | --- |
| 10 | 23 to 25 | 11 to 20 | 0 | 1 to 9 |
| 9 | 20 to 22, or 26 | 1 to 10, or 21 to 30 | Under 3 | 10 to 19 |
| 8 | 27 to 28 | 0, or 31 to 40 | 3 to 5.9 | 0, or 20 to 29 |
| 7 | 18 to 19, or 29 to 30 | 41 to 50 |  |  |
| 6 | 15 to 17, or 31 to 32 | 51 to 60 |  | 30 to 39 |
| 5 | 11 to 14, or 33 to 34 | 61 to 70 | 6 to 8.9 |  |
| 4 | 7 to 10, or 35 to 36 | 71 to 80 |  |  |
| 3 | 0 to 6 | 81 to 90 |  | 40 to 49 |
| 2 | -5 to -1, or 37 to 38 | 91 to 99 | 9 to 12 |  |
| 1 | -6 or below | 100 |  |  |
| 0 | 39 or above |  | Over 12 | 50 to 70 |
| Negative |  |  | Over 25: -1 | Over 70: -10 |

```latex
\text{Score} = 4\,T + 2\,C + 3\,R + W
```

T, C, R and W are the four ratings, so the score runs to 100: temperature counts 40%, rain 30%, cloud 20% and wind 10%. Negative ratings can push it below 0, so it is clamped to 0 to 100.

- **Labels:** 90 to 100 ideal, 80 to 89 excellent, 70 to 79 very good, 60 to 69 good, 50 to 59 acceptable, 40 to 49 marginal, below 40 unacceptable to most tourists.
- **The comfortable range matches other research.** The Universal Thermal Climate Index (UTCI) finds no thermal stress between 9 and 26 °C ([European Climate Adaptation Platform](https://climate-adapt.eea.europa.eu/en/metadata/indicators/high-utci-days)).
- **Effective temperature combines heat and humidity:** the index uses the day’s highest temperature and lowest humidity ([ECMWF dataset notes](https://confluence.ecmwf.int/spaces/CKB/pages/283569736/Climate+Suitability+for+Tourism+Indicators+CST+Dataset+description)). The exact formula was not in the pages read, so the first version uses Open-Meteo’s `apparent_temperature_max` (daily feels-like maximum) instead.

## Outdoor sightseeing: where the data can come from

The standard forecast supplies every input as a daily value, matching the index.

| Input | Field |
| --- | --- |
| Effective temperature (substitute) | `apparent_temperature_max` |
| Cloud cover | `cloud_cover_mean` |
| Rain | `precipitation_sum` |
| Wind | `wind_speed_10m_mean` |

Katowice on 2026-12-21 (with `timezone=auto`): feels-like maximum 8.2 °C, 100% cloud, 11.6 mm of rain and 8.1 km/h of wind. That day scores 4×4 + 2×1 + 3×2 + 10 = 34: unacceptable.

Outdoor sightseeing is scored per day, as the index is. Surfing and skiing are scored per hour; see “All activities: hourly and daily scores”.

## Indoor sightseeing

Indoor sightseeing scores 100 minus the outdoor score, so Katowice’s day above scores 66. Under dangerous weather, outdoor scores 0 and indoor 100, with the warning “Dangerous weather: take care getting there.”

## All activities: dangerous weather override

When dangerous weather is forecast, every outdoor activity scores 0: surfing, skiing and outdoor sightseeing. This rule sits above each activity’s own formula.

| Condition | Proposed trigger | Source |
| --- | --- | --- |
| Thunderstorm | Weather code 95 or higher | [Open-Meteo weather codes](https://open-meteo.com/en/docs) |
| Gale | Wind or gusts of 62 km/h or more (Beaufort force 8) | [MeteoSwiss Beaufort scale](https://www.meteoswiss.admin.ch/dam/jcr:c1064242-4a6e-4df2-8d21-96e68d1def7a/Beaufort_Tabelle_en.pdf) |

Official national warnings would be a stronger trigger, but no single free source covers the whole world.

Indoor sightseeing keeps its score under dangerous weather, but shows a warning, because reaching an indoor place still means going outside.

## All activities: when a place does not offer one

An activity a place does not offer scores 0. Open-Meteo makes this reliable for surfing, but not for skiing.

| Place | Marine data | Example values |
| --- | --- | --- |
| Katowice, Berlin, Madrid | Empty (null) | None |
| Lake Geneva | Empty (null) | None: lakes are not covered |
| Barcelona | Returned | 1.3 m waves, 6 s period |
| Lisbon | Returned | 2.2 m waves, 11.6 s period |

| Place | Elevation used (m) | Highest snow depth, last 30 days (cm) | Has ski slopes |
| --- | --- | --- | --- |
| Singapore | 27 | 0 | No |
| Dubai | 0 | 0 | Only an indoor slope |
| Warsaw | 113 | 3 | No |
| Innsbruck | 590 | 14 | Yes, above the city |
| Chamonix | 1,034 | 21 | Yes, above the town |
| Moscow | 152 | 27 | Small urban slopes only |

Tested on 2026-12-21 against the [Open-Meteo marine](https://open-meteo.com/en/docs/marine-weather-api) and [weather forecast](https://open-meteo.com/en/docs) services.

- **Surfing:** empty marine values mean no sea nearby, so surfing scores 0. Coastal places always get values, so a calm sea scores low through the normal formula.
- **Grid snapping:** Open-Meteo moves the request to a sea cell and has no setting to limit how far. The feature must measure that distance itself; see “Limiting the distance to the sea forecast” in the surfing sections.
- **Skiing:** snow depth is never empty. It is 0 in hot places, which already scores 0 under the 20 cm rule. Flat, snowy cities still get snow, so Moscow outscored Chamonix’s valley.
- **The gap closes with the resort list.** That list is planned for a later version. Until then, flat cities with snow are scored on the weather alone.

## All activities: hourly and daily scores

Surfing and skiing are scored for each daylight hour, and the day’s score is the average of those hourly scores. Outdoor sightseeing stays daily, because its index is built on daily values.

| Activity | Unit scored | Daily score |
| --- | --- | --- |
| Surfing | Each daylight hour | Average of the hourly scores |
| Skiing | Each daylight hour | Average of the hourly scores |
| Outdoor sightseeing | The whole day | The index score |
| Indoor sightseeing | The whole day | 100 minus the outdoor score |

- **Daylight hours** run from sunrise to sunset, from Open-Meteo’s daily `sunrise` and `sunset` fields ([Open-Meteo weather forecast](https://open-meteo.com/en/docs)).
- **A zero condition zeroes only its hour.** Strong wind or a thunderstorm from 14:00 to 16:00 scores those hours 0, which lowers the average but does not zero the day.
- **A day scores 0 only when every daylight hour does.** Its reason is the one that applied to the most hours.
- **Outdoor sightseeing** drops to 0 if dangerous weather is forecast at any hour of the day, and indoor sightseeing then shows its warning.

## All activities: knowing when the forecast was refreshed

Forecast responses do not say which model run they come from ([Open-Meteo weather forecast](https://open-meteo.com/en/docs)). Each model has a metadata file that does, and the feature can check it before fetching new data.

The file is at `https://api.open-meteo.com/data/<model>/static/meta.json`. It feeds Open-Meteo’s [Model Updates page](https://open-meteo.com/en/docs/model-updates) but is not in the main API documentation, so it could change without notice.

| Field | Meaning |
| --- | --- |
| `last_run_initialisation_time` | When the latest run started, as Unix seconds (UTC) |
| `last_run_availability_time` | When that run became available through the API |
| `update_interval_seconds` | How often the model runs |

| Model | Used for | Latest run (UTC) | Available (UTC) | Delay (h) | Runs every (h) |
| --- | --- | --- | --- | --- | --- |
| `meteofrance_wave` | Waves | 2026-12-21 00:00 | 2026-12-21 12:05 | 12.1 | 12 |
| `ecmwf_ifs025` | Weather, worldwide | 2026-12-21 12:00 | 2026-12-21 20:09 | 8.2 | 6 |
| `ncep_gfs013` | Weather, worldwide | 2026-12-21 12:00 | 2026-12-21 17:39 | 5.7 | 6 |
| `dwd_icon` | Weather, worldwide | 2026-12-21 12:00 | 2026-12-21 17:37 | 5.6 | 6 |

Read on 2026-12-21 at about 21:20 UTC. `dwd_icon` redirects to `dwd_icon_global_native`.

- **Proposed rule:** check the metadata files every 15 minutes. When `last_run_availability_time` increases, fetch the forecasts again and recalculate the scores. Show users “Forecast updated” with that time.
- **The default model mix hides which run you got.** Without a `models` setting, Open-Meteo blends regional and global models; for example ICON EU in most of Europe and global models elsewhere. The simplest fix is to set `models` explicitly, so each activity’s refresh time is known exactly. The trade-off is losing high-resolution regional models.
- **Waves refresh slowest:** one run every 12 hours, available 12 hours after it starts. A surf score can therefore rest on data up to a day old.
- **The free API is for non-commercial use only,** with fewer than 10,000 calls a day. A commercial product needs a paid plan ([Open-Meteo terms](https://open-meteo.com/en/terms)). Checking for new runs first, instead of re-fetching every forecast, keeps the call count down.

### How old the data can get

Just before a new run appears, the data is one run interval plus one delay old. For the models this feature uses, that is about 24 hours for waves and 11 to 16 hours for weather.

| Model | Runs every (h) | Delay (h) | Oldest data (h) |
| --- | --- | --- | --- |
| `meteofrance_wave` (waves) | 12 | 12.1 | 24.1 |
| `dwd_gwam` (waves, German weather service) | 12 | 4.1 | 16.1 |
| `jma_gsm` (weather, Japan) | 6 | 9.6 | 15.6 |
| `ecmwf_ifs025` (weather, worldwide) | 6 | 7.8 | 13.8 |
| `ncep_gfs013` (weather, worldwide) | 6 | 5.5 | 11.5 |
| `dwd_icon` (weather, worldwide) | 6 | 5.4 | 11.4 |
| `dwd_icon_eu` (weather, Europe) | 3 | 3.5 | 6.5 |

Read from the metadata files on 2026-12-22 at about 10:30 UTC, one run each; delays vary from run to run.

- **A model can also stop updating.** On the same day, three models had not refreshed for weeks or months: `bom_access_global` (Australia) since 2026-06-26, `kma_gdps` (South Korea) since 2026-04-01, and `ncep_nam_conus` (North America) since 2026-11-03.
- **So there is no guaranteed maximum.** The feature should flag a model as stale when its latest run is older than twice its interval plus its usual delay, and either switch to another model or show the forecast’s age.

## All activities: reasons shown with a score of 0

Every score of 0 comes with a short fixed message. When several conditions apply, dangerous weather comes first, then the order below.

| Activity | Condition | Message |
| --- | --- | --- |
| All outdoor | Thunderstorm forecast | Thunderstorm forecast. |
| All outdoor | Gale forecast | Gale-force wind forecast. |
| Surfing | No marine data | No sea near this place. |
| Surfing | Sea forecast over 25 km away | No reliable sea forecast near this place. |
| Surfing | Waves below 0.5 m | Waves too small. |
| Surfing | Waves above 1.5 m | Waves too big for an intermediate surfer. |
| Surfing | Period below 6 s | Waves too short and choppy. |
| Surfing | Wind 39 km/h or more | Wind too strong for surfing. |
| Skiing | Snow depth below 20 cm | Not enough snow. |
| Skiing | Wind 54 km/h or more | Wind may close the lifts. |
| Skiing | Below -25 °C | Too cold: lifts may close. |

Indoor sightseeing never scores 0 for weather; under dangerous weather it shows “Dangerous weather: take care getting there.”

**Planned for a later version:** a ski resort list with base and top heights, avalanche danger for European resorts, showing hourly scores and each day’s best hour, letting a dangerous hour set the whole day to 0, surfing and skiing weights based on what surfers and skiers say they value (for example in forums), a user-selectable skill level and an official weather warnings source. The 25 km sea-forecast limit stays for now, though the right value depends on the city.

## Sources

**Studies**

- [Surfing climatology at Somo, Spain](https://mdpi.com/2071-1050/14/14/8496/htm), Sustainability, 2022: height and period by skill level, best months
- [Surf spots of the Iberian Peninsula](https://www.mdpi.com/2077-1312/8/8/599), Journal of Marine Science and Engineering, 2020: wind, swell direction, periods surfed
- [Surfing index for Cantabria](https://javitausia.github.io/DeliWaves/TausiaHoyalJavier-Surfing.pdf), thesis by Javier Tausia Hoyal: scoring of breaking height and period, wind angles
- [Surfing wave climate variability](https://web.unican.es/portal-investigador/en/publications/publication-detail?pi=ART1696), Global and Planetary Change, 2014 (abstract only): global patterns

**Safety bodies**

- [RNLI: surfing](https://rnli.org/safety/choose-your-activity/surfing)
- [RNLI: waves](https://rnli.org/safety/know-the-risks/waves)
- [Royal Society for the Prevention of Accidents: lightning](https://rospa.com/leisure-safety/lightning)
- [Met Office: cold water shock](https://www.metoffice.gov.uk/blog/2025/cold-water-shock-how-to-stay-safe)

**Commercial guides (weaker evidence)**

- [Pure Surfcamps: surf forecasts](https://www.puresurfcamps.com/en/learn-to-surf/surf-forecast/)
- [Sonuby: surfing conditions](https://sonuby.com/surfing/knowledge/the-perfect-surfing-conditions/)
- [Windy.app: reading a surf forecast](https://windy.app/surfing-forecasts)
- [Quiksilver: wetsuit thickness](https://www.quiksilver.co.uk/wetsuit-experience-thickness.html)

**Data documentation**

- [Open-Meteo: marine forecast](https://open-meteo.com/en/docs/marine-weather-api)
- [Open-Meteo: weather forecast](https://open-meteo.com/en/docs)

**Wind scale**

- [MeteoSwiss: Beaufort wind scale](https://www.meteoswiss.admin.ch/dam/jcr:c1064242-4a6e-4df2-8d21-96e68d1def7a/Beaufort_Tabelle_en.pdf)

**Skiing**

- [Snowplaza: how much snow a piste needs](https://www.snowplaza.nl/weblog/hoeveel-sneeuw-is-nodig-om-een-piste-te-openen/) (in Dutch)
- [Snow-Forecast.com: perfect skiing conditions](https://www.snow-forecast.com/roundups/what-makes-the-perfect-skiing-conditions)
- [Levi ski resort: lift safety](https://www.levi.fi/en/news-and-stories/levis-gondolas-and-chairlifts-how-we-ensure-a-safe-lift-ride/)
- [SkiStar: when the cold stops the lift](https://www.skistar.com/en/inspiration/nar-kylan-stoppar-liften/)
- [Swiss avalanche institute (SLF): danger levels](https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/about-the-avalanche-bulletin/danger-levels/)

* [skiresort.info: mountain and base forecast](https://www.skiresort.info/ski-resort/wasserngrat-gstaad/weather/details)
* [Netweather: ski resort forecast](https://www.netweather.tv/weather-forecasts/travel/ski/S2466~Le%20Reposoir)
* [Snow-Forecast.com: resort list with mid stations](https://www.snow-forecast.com/countries/USA/resorts/S-S)
* [SLF data service](https://slf.ch/en/services-and-products/slf-data-service)
* [avalanche.report](https://avalanche.report)

**Ski resort data**

- [OpenSkiMap documentation](https://openskimap.github.io/openskimap-docs/index.html)
- [Mountain News partner API](https://partner.docs.onthesnow.com/llms-full.txt)
- [LiftRadar listing](https://freepublicapis.com/liftradar)
- [World Weather Online: ski weather API](https://www.worldweatheronline.com/weather-api/ski-weather-api/)

**Sightseeing**

- [Scott, Rutty, Amelung and Tang (2016): Holiday Climate Index and Tourism Climate Index in Europe](https://www.mdpi.com/2073-4433/7/6/80), Atmosphere
- [ECMWF: climate suitability for tourism indicators](https://confluence.ecmwf.int/spaces/CKB/pages/283569736/Climate+Suitability+for+Tourism+Indicators+CST+Dataset+description)
- [European Climate Adaptation Platform: Universal Thermal Climate Index](https://climate-adapt.eea.europa.eu/en/metadata/indicators/high-utci-days)
