import { Module } from '@nestjs/common';

import { PrototypeController } from './prototype.controller';

@Module({ controllers: [PrototypeController] })
export class PrototypeModule {}
