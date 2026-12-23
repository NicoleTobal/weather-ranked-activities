import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { APP_CONFIG, type AppConfig } from './core/config.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file: the variables come from the environment.
}

const app = await NestFactory.create(AppModule);
app.enableShutdownHooks();
const { port } = app.get<AppConfig>(APP_CONFIG);
await app.listen(port);
