import { Args, Query, Resolver } from '@nestjs/graphql';
import { ActivitiesRankingArgs } from './activities-ranking.args.js';
import { ActivitiesRankingModel } from './ranking.models.js';
import { RankingService } from './ranking.service.js';

@Resolver(() => ActivitiesRankingModel)
export class RankingResolver {
  constructor(private readonly ranking: RankingService) {}

  @Query(() => ActivitiesRankingModel, {
    description:
      'How good each of the next 7 days is for surfing, skiing, outdoor sightseeing and indoor sightseeing at a location.',
  })
  activitiesRanking(
    @Args() { locationId }: ActivitiesRankingArgs,
  ): Promise<ActivitiesRankingModel> {
    return this.ranking.rank(locationId);
  }
}
