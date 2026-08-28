import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrototypeStatus } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';

const statusLabels: Record<PrototypeStatus, string> = {
  AVAILABLE: '판매 가능',
  INSPECTING: '검수 중',
  SOLD: '판매 완료',
};

@Injectable()
export class PrototypeService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard() {
    try {
      const items = await this.prisma.prototypeItem.findMany({
        orderBy: { sortOrder: 'asc' },
      });

      const counts = items.reduce(
        (result, item) => {
          result[item.status] += 1;
          return result;
        },
        { AVAILABLE: 0, INSPECTING: 0, SOLD: 0 },
      );

      return {
        message: '백엔드와 프론트엔드가 PostgreSQL을 통해 연결되었습니다.',
        summary: {
          total: items.length,
          available: counts.AVAILABLE,
          inspecting: counts.INSPECTING,
          sold: counts.SOLD,
        },
        recentDevices: items.map((item) => ({
          id: item.code,
          model: item.model,
          grade: item.grade,
          status: statusLabels[item.status],
        })),
      };
    } catch {
      throw new ServiceUnavailableException({
        code: 'PROTOTYPE_DATA_UNAVAILABLE',
        message: '샘플 재고 데이터를 불러올 수 없습니다.',
      });
    }
  }
}
