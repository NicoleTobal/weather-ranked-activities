import {
  Field,
  GraphQLISODateTime,
  ID,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { Activity } from '../scoring/activity.js';

registerEnumType(Activity, { name: 'Activity' });

@ObjectType('ActivityScore')
export class ActivityScoreModel {
  @Field(() => Activity)
  activity: Activity;

  @Field(() => Int, { description: 'From 0 (worst) to 100 (best).' })
  score: number;

  @Field(() => String, {
    nullable: true,
    description:
      'Why an outdoor activity scored 0, or a safety warning for indoor sightseeing when dangerous weather is forecast.',
  })
  message: string | null;
}

@ObjectType('DayRanking')
export class DayRankingModel {
  @Field(() => String, {
    description: 'Local date at the location, YYYY-MM-DD.',
  })
  date: string;

  @Field(() => [ActivityScoreModel], {
    description:
      'The four activities, best first. Activities with the same score are in alphabetical order.',
  })
  activities: ActivityScoreModel[];
}

@ObjectType('ActivitiesRanking')
export class ActivitiesRankingModel {
  @Field(() => ID)
  locationId: string;

  @Field(() => GraphQLISODateTime, {
    description: 'When the weather forecast was last fetched from Open-Meteo.',
  })
  weatherUpdatedAt: Date;

  @Field(() => GraphQLISODateTime, {
    nullable: true,
    description:
      'When the marine forecast was last fetched from Open-Meteo. Null if it could not be fetched yet: surfing then scores 0 with a message, and the other activities are ranked as usual.',
  })
  marineUpdatedAt: Date | null;

  @Field(() => [DayRankingModel], {
    description:
      "Today and the next 6 days, in the location's time zone. If Open-Meteo is unavailable, only the days the stored weather forecast still covers.",
  })
  days: DayRankingModel[];
}
