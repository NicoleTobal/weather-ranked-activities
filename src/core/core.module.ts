import { Global, Module } from '@nestjs/common';
import { Clock, SystemClock } from './clock.js';
import { APP_CONFIG, loadConfig } from './config.js';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [
    { provide: APP_CONFIG, useFactory: () => loadConfig() },
    { provide: Clock, useClass: SystemClock },
    PrismaService,
  ],
  exports: [APP_CONFIG, Clock, PrismaService],
})
export class CoreModule {}
