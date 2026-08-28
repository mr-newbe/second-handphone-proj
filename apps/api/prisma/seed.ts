import { PrismaClient, PrototypeStatus } from '@prisma/client';

const prisma = new PrismaClient();

const prototypeItems = [
  {
    code: 'sample-1',
    model: 'Galaxy S24',
    grade: 'A',
    status: PrototypeStatus.AVAILABLE,
    sortOrder: 1,
  },
  {
    code: 'sample-2',
    model: 'iPhone 15',
    grade: 'B',
    status: PrototypeStatus.INSPECTING,
    sortOrder: 2,
  },
  {
    code: 'sample-3',
    model: 'Galaxy Z Flip5',
    grade: 'A',
    status: PrototypeStatus.SOLD,
    sortOrder: 3,
  },
];

async function seed(): Promise<void> {
  for (const item of prototypeItems) {
    await prisma.prototypeItem.upsert({
      where: { code: item.code },
      update: item,
      create: item,
    });
  }
}

seed()
  .then(async () => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
