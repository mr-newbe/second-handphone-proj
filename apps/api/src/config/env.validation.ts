export interface AppEnvironment {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  DATABASE_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_ACCESS_TTL_SECONDS: number;
  JWT_REFRESH_TTL_SECONDS: number;
  CORS_ORIGINS: string;
  SWAGGER_ENABLED: boolean;
}

export function validateEnvironment(
  config: Record<string, unknown>,
): AppEnvironment {
  const nodeEnv = String(config.NODE_ENV ?? 'development');

  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }

  const port = Number(config.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const databaseUrl = String(config.DATABASE_URL ?? '');
  if (!databaseUrl.startsWith('postgresql://')) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection URL');
  }

  const accessSecret = String(config.JWT_ACCESS_SECRET ?? '');
  const refreshSecret = String(config.JWT_REFRESH_SECRET ?? '');
  if (accessSecret.length < 32 || refreshSecret.length < 32) {
    throw new Error('JWT secrets must contain at least 32 characters');
  }

  const accessTtl = Number(config.JWT_ACCESS_TTL_SECONDS ?? 900);
  const refreshTtl = Number(config.JWT_REFRESH_TTL_SECONDS ?? 604800);
  if (!Number.isInteger(accessTtl) || accessTtl < 60) {
    throw new Error('JWT_ACCESS_TTL_SECONDS must be an integer of at least 60');
  }
  if (!Number.isInteger(refreshTtl) || refreshTtl <= accessTtl) {
    throw new Error('JWT_REFRESH_TTL_SECONDS must exceed access token TTL');
  }

  return {
    NODE_ENV: nodeEnv as AppEnvironment['NODE_ENV'],
    PORT: port,
    DATABASE_URL: databaseUrl,
    JWT_ACCESS_SECRET: accessSecret,
    JWT_REFRESH_SECRET: refreshSecret,
    JWT_ACCESS_TTL_SECONDS: accessTtl,
    JWT_REFRESH_TTL_SECONDS: refreshTtl,
    CORS_ORIGINS: String(config.CORS_ORIGINS ?? 'http://localhost:3001'),
    SWAGGER_ENABLED: String(config.SWAGGER_ENABLED ?? 'true') === 'true',
  };
}
