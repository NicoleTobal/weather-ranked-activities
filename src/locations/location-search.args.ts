import { ArgsType, Field } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

// Open-Meteo returns nothing for a single character, so 2 is the useful minimum.
// The maximum only caps abuse: the longest place names are under 100 characters.
const MIN_LENGTH = 2;
const MAX_LENGTH = 100;

@ArgsType()
export class LocationSearchArgs {
  // Not limited to letters: real names have digits and punctuation
  // (100 Mile House, L'Aquila, Westward Ho!). The text is URL-encoded before it is sent.
  @Field(() => String, {
    description: `Name of the city or town, ${MIN_LENGTH} to ${MAX_LENGTH} characters.`,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(MIN_LENGTH, MAX_LENGTH, {
    message: `search must be between ${MIN_LENGTH} and ${MAX_LENGTH} characters`,
  })
  search: string;
}
