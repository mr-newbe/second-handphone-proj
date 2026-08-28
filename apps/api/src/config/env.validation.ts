export interface AppEnvironment {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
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

  return {
    NODE_ENV: nodeEnv as AppEnvironment['NODE_ENV'],
    PORT: port,
    CORS_ORIGINS: String(config.CORS_ORIGINS ?? 'http://localhost:3001'),
    SWAGGER_ENABLED: String(config.SWAGGER_ENABLED ?? 'true') === 'true',
  };
}
