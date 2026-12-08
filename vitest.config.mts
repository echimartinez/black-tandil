import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: {
      MONGODB_URI: 'mongodb://test',
      MP_ACCESS_TOKEN: 'TEST-unit',
      NEXT_PUBLIC_BASE_URL: 'https://test.local',
      RESEND_API_KEY: 're_test',
    },
  },
});
