import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { Clock } from '../../src/core/clock.js';
import {
  APP_CONFIG,
  type AppConfig,
  loadConfig,
} from '../../src/core/config.js';
import { PrismaService } from '../../src/core/prisma.service.js';
import { FETCH } from '../../src/open-meteo/open-meteo-http.client.js';
import { FakeOpenMeteo } from './fake-open-meteo.js';

/** 11:00 in Barcelona, on the first day of the saved forecasts. */
export const START = new Date('2026-12-23T10:00:00Z');

export class FixedClock extends Clock {
  private current = START;

  now(): Date {
    return this.current;
  }

  set(date: Date): void {
    this.current = date;
  }

  advanceHours(hours: number): void {
    this.current = new Date(this.current.getTime() + hours * 3_600_000);
  }
}

export interface TestApp {
  app: INestApplication;
  openMeteo: FakeOpenMeteo;
  clock: FixedClock;
  prisma: PrismaService;
  query(query: string, variables?: Record<string, unknown>): request.Test;
  /** Empties the tables and puts the fake and the clock back to their start. */
  reset(): Promise<void>;
  close(): Promise<void>;
}

/** The whole app, with a real database, a fake Open-Meteo and a clock tests control. */
export async function createTestApp(
  changeConfig: (config: AppConfig) => AppConfig = (config) => config,
): Promise<TestApp> {
  const openMeteo = new FakeOpenMeteo();
  const clock = new FixedClock();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(FETCH)
    .useValue(openMeteo.fetch)
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(APP_CONFIG)
    .useValue(changeConfig(loadConfig()))
    .compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.init();
  const prisma = app.get(PrismaService);

  return {
    app,
    openMeteo,
    clock,
    prisma,
    query: (query, variables) =>
      request(app.getHttpServer()).post('/graphql').send({ query, variables }),
    reset: async () => {
      await prisma.$executeRaw`TRUNCATE location, forecast_hourly, forecast_daily, marine_hourly RESTART IDENTITY CASCADE`;
      openMeteo.reset();
      clock.set(START);
    },
    close: () => app.close(),
  };
}
