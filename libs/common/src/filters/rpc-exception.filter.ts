import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | object = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exResponse = exception.getResponse();
      message =
        typeof exResponse === 'string'
          ? exResponse
          : (exResponse as object);
    } else if (this.isRpcError(exception)) {
      // RPC errors forwarded from microservices
      status = (exception as any).status || HttpStatus.INTERNAL_SERVER_ERROR;
      message = (exception as any).message || 'Microservice error';
    }

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request?.url,
      ...(typeof message === 'string' ? { message } : message),
    };

    this.logger.error(
      `${request?.method} ${request?.url} ${status}`,
      exception instanceof Error ? exception.stack : JSON.stringify(exception),
    );

    response.status(status).json(errorResponse);
  }

  private isRpcError(exception: unknown): boolean {
    return (
      typeof exception === 'object' &&
      exception !== null &&
      'message' in exception
    );
  }
}
