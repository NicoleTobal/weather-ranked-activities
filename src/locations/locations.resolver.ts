import { Args, Query, Resolver } from '@nestjs/graphql';
import { LocationSearchArgs } from './location-search.args.js';
import { LocationModel } from './location.model.js';
import { LocationsService } from './locations.service.js';

@Resolver(() => LocationModel)
export class LocationsResolver {
  constructor(private readonly locations: LocationsService) {}

  @Query(() => [LocationModel], {
    description:
      'Cities and towns matching the search text, for the user to pick one. Other kinds of places, such as airports, are left out.',
  })
  async location(
    @Args() { search }: LocationSearchArgs,
  ): Promise<LocationModel[]> {
    const places = await this.locations.search(search);
    return places.map((place) => ({ ...place, id: String(place.id) }));
  }
}
