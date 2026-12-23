import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Location', {
  description: 'A city or town from the Open-Meteo Geocoding API.',
})
export class LocationModel {
  @Field(() => ID, {
    description: 'GeoNames id of the place. Pass it to `activitiesRanking`.',
  })
  id: string;

  @Field(() => String)
  name: string;

  @Field(() => String, {
    nullable: true,
    description: 'First-level region, such as a state or province.',
  })
  region: string | null;

  @Field(() => String, {
    nullable: true,
    description: 'Second-level region, such as a county.',
  })
  subregion: string | null;

  @Field(() => String, { nullable: true })
  country: string | null;

  @Field(() => String, {
    nullable: true,
    description: 'ISO 3166-1 alpha-2 country code.',
  })
  countryCode: string | null;

  @Field(() => Float)
  latitude: number;

  @Field(() => Float)
  longitude: number;

  @Field(() => String, {
    description: 'IANA time zone, such as Europe/Madrid.',
  })
  timezone: string;

  @Field(() => Int, { nullable: true })
  population: number | null;
}
