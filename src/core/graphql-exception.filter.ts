import {
  type ArgumentsHost,
  BadRequestException,
  Catch,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { type GqlContextType, type GqlExceptionFilter } from '@nestjs/graphql';
import { ThrottlerException } from '@nestjs/throttler';
import { GraphQLError } from 'graphql';
import { DomainError } from './errors.js';

/**
 * Global filter for custom errors (docs/ADR.md, "Other concerns"). Every error a
 * resolver throws leaves as a GraphQL error with a stable `extensions.code`, and
 * anything unexpected is logged and hidden behind a generic message.
 */
@Catch()
export class GraphqlExceptionFilter
  extends BaseExceptionFilter
  implements GqlExceptionFilter
{
  private readonly logger = new Logger(GraphqlExceptionFilter.name);

  override catch(exception: unknown, host: ArgumentsHost): unknown {
    if (host.getType<GqlContextType>() !== 'graphql') {
      // Not a GraphQL request (for example an unknown path): answer as Nest does.
      return super.catch(exception, host);
    }
    if (exception instanceof GraphQLError) {
      return exception;
    }
    if (exception instanceof DomainError) {
      return graphqlError(exception.message, exception.code);
    }
    if (exception instanceof ThrottlerException) {
      return graphqlError(
        'Too many requests. Please try again later.',
        'TOO_MANY_REQUESTS',
      );
    }
    if (exception instanceof BadRequestException) {
      return graphqlError(validationMessage(exception), 'BAD_USER_INPUT');
    }
    this.logger.error(exception);
    return graphqlError('Internal server error.', 'INTERNAL_SERVER_ERROR');
  }
}

function graphqlError(message: string, code: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code } });
}

/** ValidationPipe puts one message per failed constraint in `message`. */
function validationMessage(exception: BadRequestException): string {
  const response = exception.getResponse();
  if (typeof response === 'object' && 'message' in response) {
    const { message } = response as { message: unknown };
    if (Array.isArray(message)) return message.join('; ');
    if (typeof message === 'string') return message;
  }
  return exception.message;
}
