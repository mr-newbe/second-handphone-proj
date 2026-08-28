import { PrototypeStatus } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import { PrototypeService } from './prototype.service';

describe('PrototypeService', () => {
  it('creates the dashboard response from database rows', async () => {
    const prisma = {
      prototypeItem: {
        findMany: jest.fn().mockResolvedValue([
          {
            code: 'sample-1',
            model: 'Galaxy S24',
            grade: 'A',
            status: PrototypeStatus.AVAILABLE,
          },
          {
            code: 'sample-2',
            model: 'iPhone 15',
            grade: 'B',
            status: PrototypeStatus.INSPECTING,
          },
        ]),
      },
    } as unknown as PrismaService;
    const service = new PrototypeService(prisma);

    await expect(service.getDashboard()).resolves.toMatchObject({
      summary: { total: 2, available: 1, inspecting: 1, sold: 0 },
      recentDevices: [
        { id: 'sample-1', model: 'Galaxy S24', status: '판매 가능' },
        { id: 'sample-2', model: 'iPhone 15', status: '검수 중' },
      ],
    });
  });
});
