import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { writeFile } from '../utils/modify-file.js';

/**
 * Enterprise Foundation Plugin: automatically sets up common architecture,
 * global exception filters, response interceptors, validation pipes, request-id middleware,
 * health check endpoint, throttler rate limiting, compression, CORS, and API versioning (/api/v1).
 */
export const commonPlugin: Plugin = {
  id: 'common',
  displayName: 'Enterprise Foundation',
  description: 'Global exception filters, response transform interceptors, request-id, health check, CORS & API versioning',
  dependencies: [
    '@nestjs/config',
    '@nestjs/throttler',
    'compression',
    'class-validator',
    'class-transformer',
  ],
  devDependencies: ['@types/compression'],
  async install(context: PluginContext): Promise<void> {
    // 1. Install foundation dependencies
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }
    if (this.devDependencies && this.devDependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.devDependencies, true);
    }

    const commonDir = path.join(context.projectPath, 'src', 'common');

    // 2. Response Interfaces (src/common/responses/api-response.interface.ts)
    await writeFile(
      path.join(commonDir, 'responses', 'api-response.interface.ts'),
      `export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  timestamp: string;
  path?: string;
  requestId?: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string | string[];
  timestamp: string;
  path: string;
  requestId?: string;
}
`
    );

    // 3. Custom Exception (src/common/exceptions/api.exception.ts)
    await writeFile(
      path.join(commonDir, 'exceptions', 'api.exception.ts'),
      `import { HttpException, HttpStatus } from '@nestjs/common';

export class ApiException extends HttpException {
  constructor(message: string, statusCode: HttpStatus = HttpStatus.BAD_REQUEST) {
    super({ success: false, statusCode, message }, statusCode);
  }
}
`
    );

    // 4. Global Exception Filter (src/common/filters/http-exception.filter.ts)
    await writeFile(
      path.join(commonDir, 'filters', 'http-exception.filter.ts'),
      `import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiErrorResponse } from '../responses/api-response.interface';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    let message: string | string[] = 'Internal server error';

    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null
    ) {
      const resObj = exceptionResponse as any;
      message = resObj.message || resObj.error || message;
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    const requestId = (request.headers['x-request-id'] as string) || undefined;

    const errorBody: ApiErrorResponse = {
      success: false,
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
      requestId,
    };

    this.logger.error(
      \`[\${requestId || 'REQ'}] \${request.method} \${request.url} \${status} - Error: \${JSON.stringify(message)}\`
    );

    response.status(status).json(errorBody);
  }
}
`
    );

    // 5. Global Response Interceptor (src/common/interceptors/transform.interceptor.ts)
    await writeFile(
      path.join(commonDir, 'interceptors', 'transform.interceptor.ts'),
      `import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponse } from '../responses/api-response.interface';

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((data) => ({
        success: true,
        message: 'Success',
        data: data !== undefined ? data : null,
        timestamp: new Date().toISOString(),
      }))
    );
  }
}
`
    );

    // 6. Logging Interceptor (src/common/interceptors/logging.interceptor.ts)
    await writeFile(
      path.join(commonDir, 'interceptors', 'logging.interceptor.ts'),
      `import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest<Request>();
    const { method, url } = req;
    const requestId = (req.headers['x-request-id'] as string) || 'N/A';
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        const delay = Date.now() - now;
        this.logger.log(\`[\${requestId}] \${method} \${url} - \${delay}ms\`);
      })
    );
  }
}
`
    );

    // 7. Request ID Middleware (src/common/middleware/request-id.middleware.ts)
    await writeFile(
      path.join(commonDir, 'middleware', 'request-id.middleware.ts'),
      `import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const requestId = (req.headers['x-request-id'] as string) || randomUUID();
    req.headers['x-request-id'] = requestId;
    res.setHeader('x-request-id', requestId);
    next();
  }
}
`
    );

    // 8. Public Decorator (src/common/decorators/public.decorator.ts)
    await writeFile(
      path.join(commonDir, 'decorators', 'public.decorator.ts'),
      `import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
`
    );

    // 9. Constants (src/common/constants/app.constants.ts)
    await writeFile(
      path.join(commonDir, 'constants', 'app.constants.ts'),
      `export const APP_CONSTANTS = {
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
  API_PREFIX: 'api',
  DEFAULT_VERSION: '1',
};
`
    );

    // 10. Interfaces & Types (src/common/interfaces/request-context.interface.ts & src/common/types/common.types.ts)
    await writeFile(
      path.join(commonDir, 'interfaces', 'request-context.interface.ts'),
      `export interface RequestContext {
  requestId: string;
  userId?: string;
  userEmail?: string;
}
`
    );

    await writeFile(
      path.join(commonDir, 'types', 'common.types.ts'),
      `export type SortOrder = 'asc' | 'desc';

export interface PaginationOptions {
  page?: number;
  limit?: number;
  search?: string;
  sort?: SortOrder;
}
`
    );

    // 11. Utils (src/common/utils/request.utils.ts)
    await writeFile(
      path.join(commonDir, 'utils', 'request.utils.ts'),
      `export function extractClientIp(req: any): string {
  return req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1';
}
`
    );

    // 12. Health Check Module (src/health/health.controller.ts & src/health/health.module.ts)
    const healthDir = path.join(context.projectPath, 'src', 'health');
    await writeFile(
      path.join(healthDir, 'health.controller.ts'),
      `import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ summary: 'System health check' })
  check() {
    return {
      status: 'ok',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    };
  }
}
`
    );

    await writeFile(
      path.join(healthDir, 'health.module.ts'),
      `import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
`
    );

    // 13. Update AppModule (src/app.module.ts)
    const appModulePath = path.join(context.projectPath, 'src', 'app.module.ts');
    await writeFile(
      appModulePath,
      `import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { HealthModule } from './health/health.module';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.development', '.env.production'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
`
    );

    // 14. Update main.ts (src/main.ts)
    const mainTsPath = path.join(context.projectPath, 'src', 'main.ts');
    await writeFile(
      mainTsPath,
      `import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import compression from 'compression';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Disable x-powered-by header
  const httpAdapter = app.getHttpAdapter();
  if (httpAdapter && typeof httpAdapter.getInstance === 'function') {
    httpAdapter.getInstance().disable('x-powered-by');
  }

  // Security & Compression
  app.enableCors();
  app.use(compression());

  // Global Prefix & API Versioning (/api/v1)
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    })
  );

  // Global Exception Filter & Interceptors
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    new TransformInterceptor(),
    new LoggingInterceptor()
  );

  const port = process.env.PORT || 3000;
  await app.listen(port);
}
bootstrap();
`
    );
  },
};
