import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  PORT: Number(process.env.PORT || 3000),
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'phop-suwan-access-secret-change-in-prod',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'phop-suwan-refresh-secret-change-in-prod',
  ACCESS_TOKEN_EXPIRES_IN: '7d' as const,
  REFRESH_TOKEN_EXPIRES_DAYS: 7,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  NODE_ENV: process.env.NODE_ENV || 'development',
};
