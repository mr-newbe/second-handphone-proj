import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('prototype')
@Controller('prototype')
export class PrototypeController {
  @Get()
  @ApiOperation({ summary: '프론트엔드 연결 확인용 샘플 데이터' })
  @ApiOkResponse({ description: '샘플 재고 현황' })
  getPrototypeData() {
    return {
      message: '백엔드와 프론트엔드가 정상적으로 연결되었습니다.',
      summary: {
        total: 24,
        available: 16,
        inspecting: 5,
        sold: 3,
      },
      recentDevices: [
        { id: 'sample-1', model: 'Galaxy S24', grade: 'A', status: '판매 가능' },
        { id: 'sample-2', model: 'iPhone 15', grade: 'B', status: '검수 중' },
        { id: 'sample-3', model: 'Galaxy Z Flip5', grade: 'A', status: '판매 완료' },
      ],
    };
  }
}
