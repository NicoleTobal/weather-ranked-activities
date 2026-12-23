import { type ExecutionContext, Injectable } from '@nestjs/common';
import { type GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { ThrottlerGuard } from '@nestjs/throttler';

/** The rate limit from docs/ADR.md ("Availability"), applied to GraphQL resolvers. */
@Injectable()
export class GqlThrottlerGuard extends ThrottlerGuard {
  protected override getRequestResponse(context: ExecutionContext) {
    if (context.getType<GqlContextType>() !== 'graphql') {
      return super.getRequestResponse(context);
    }
    const { req, res } = GqlExecutionContext.create(context).getContext<{
      req: Record<string, any>;
      res: Record<string, any>;
    }>();
    return { req, res };
  }
}
