import { ArgsType, Field, ID } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/** Open-Meteo reads location ids as 32-bit integers. */
const MAX_ID = 2_147_483_647;
const message = 'locationId must be a numeric id';

@ArgsType()
export class ActivitiesRankingArgs {
  @Field(() => ID, {
    description: 'Id of a location returned by the `location` query.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,10}$/.test(value)
      ? Number(value)
      : value,
  )
  @IsInt({ message })
  @Min(1, { message })
  @Max(MAX_ID, { message })
  locationId: number;
}
