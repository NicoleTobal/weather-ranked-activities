import type { LocalDate } from '../core/local-time.js';
import { Activity } from './activity.js';
import { type DaylightFallback, daylightHours } from './conditions.js';
import type { DayForecast } from './forecast.js';
import {
  DANGEROUS_WEATHER_WARNING,
  isDangerousWeather,
  ZERO_REASON_MESSAGES,
} from './reasons.js';
import { averageOfHours, type Score } from './score.js';
import {
  SKIING_BANDS,
  type SkillLevel,
  SURFING_BANDS,
} from './scoring-config.js';
import {
  scoreIndoorSightseeing,
  scoreOutdoorSightseeing,
} from './sightseeing.js';
import { scoreSkiingHour } from './skiing.js';
import { scoreSurfingHour, type SurfingContext } from './surfing.js';

export interface RankingOptions extends SurfingContext {
  level: SkillLevel;
  daylightFallback: DaylightFallback;
}

export interface ActivityScore {
  activity: Activity;
  score: number;
  /** Why an outdoor activity scored 0, or a safety warning for indoor sightseeing. */
  message: string | null;
}

export interface DayRanking {
  date: LocalDate;
  /** Best first. */
  activities: ActivityScore[];
}

/**
 * Scores the four activities for one day and orders them. Surfing and skiing average
 * their daylight hours; sightseeing uses the daily values (docs/ADR.md, "Ranking logic").
 */
export function rankDay(day: DayForecast, options: RankingOptions): DayRanking {
  const daylight = daylightHours(day.hours, options.daylightFallback);
  const surfing = averageOfHours(
    daylight.map((hour) =>
      scoreSurfingHour(hour, options, SURFING_BANDS[options.level]),
    ),
  );
  const skiing = averageOfHours(
    daylight.map((hour) => scoreSkiingHour(hour, SKIING_BANDS[options.level])),
  );
  const outdoor = scoreOutdoorSightseeing(day, daylight);

  const activities: ActivityScore[] = [
    withReason(Activity.SURFING, surfing),
    withReason(Activity.SKIING, skiing),
    withReason(Activity.OUTDOOR_SIGHTSEEING, outdoor),
    {
      activity: Activity.INDOOR_SIGHTSEEING,
      score: scoreIndoorSightseeing(outdoor),
      message: isDangerousWeather(outdoor.reason)
        ? DANGEROUS_WEATHER_WARNING
        : null,
    },
  ];
  return { date: day.date, activities: activities.sort(bestFirst) };
}

function withReason(
  activity: Activity,
  { score, reason }: Score,
): ActivityScore {
  return {
    activity,
    score,
    message: reason ? ZERO_REASON_MESSAGES[reason] : null,
  };
}

/** Highest score first. Ties go in alphabetical order (docs/ADR.md, "Ties"). */
function bestFirst(a: ActivityScore, b: ActivityScore): number {
  return b.score - a.score || a.activity.localeCompare(b.activity, 'en');
}
