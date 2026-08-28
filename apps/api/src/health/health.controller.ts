import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { HealthResponse, HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'API와 데이터베이스 상태 확인' })
  @ApiOkResponse({ description: '서비스가 정상적으로 준비됨' })
  getHealth(): Promise<HealthResponse> {
    return this.healthService.check();
  }
}
