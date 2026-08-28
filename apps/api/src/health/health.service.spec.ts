import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns the API status', async () => {
    const service = new HealthService();

    await expect(service.check()).resolves.toMatchObject({
      status: 'ok',
    });
  });
});
