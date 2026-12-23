import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import { ThrottlerModule } from '@nestjs/throttler';
import { join } from 'node:path';
import { APP_CONFIG, type AppConfig } from './core/config.js';
import { CoreModule } from './core/core.module.js';
import { GqlThrottlerGuard } from './core/gql-throttler.guard.js';
import { GraphqlExceptionFilter } from './core/graphql-exception.filter.js';
import { LocationsModule } from './locations/locations.module.js';
import { RankingModule } from './ranking/ranking.module.js';

@Module({
  imports: [
    CoreModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        // In development the schema is also written to src/schema.gql, to review it in the repo.
        autoSchemaFile:
          config.nodeEnv === 'development'
            ? join(process.cwd(), 'src/schema.gql')
            : true,
        sortSchema: true,
        includeStacktraceInErrorResponses: false,
        context: ({ req, res }: { req: unknown; res: unknown }) => ({
          req,
          res,
        }),
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => [
        { ttl: config.rateLimit.ttlMs, limit: config.rateLimit.limit },
      ],
    }),
    LocationsModule,
    RankingModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({ transform: true, stopAtFirstError: true }),
    },
    { provide: APP_FILTER, useClass: GraphqlExceptionFilter },
    { provide: APP_GUARD, useClass: GqlThrottlerGuard },
  ],
})
export class AppModule {}
