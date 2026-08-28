import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AccessTokenGuard } from '../auth/access-token.guard';
import { PrototypeService } from './prototype.service';

@ApiTags('prototype')
@Controller('prototype')
@UseGuards(AccessTokenGuard)
@ApiBearerAuth()
export class PrototypeController {
  constructor(private readonly prototypeService: PrototypeService) {}

  @Get()
  @ApiOperation({ summary: '프론트엔드 연결 확인용 샘플 데이터' })
  @ApiOkResponse({ description: '샘플 재고 현황' })
  getPrototypeData() {
    return this.prototypeService.getDashboard();
  }
}
