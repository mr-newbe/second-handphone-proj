import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PrototypeController } from './prototype.controller';
import { PrototypeService } from './prototype.service';

@Module({
  imports: [AuthModule],
  controllers: [PrototypeController],
  providers: [PrototypeService],
})
export class PrototypeModule {}
