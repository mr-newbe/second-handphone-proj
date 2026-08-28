import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validateEnvironment } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { PrototypeModule } from './prototype/prototype.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnvironment,
    }),
    HealthModule,
    PrototypeModule,
  ],
})
export class AppModule {}
