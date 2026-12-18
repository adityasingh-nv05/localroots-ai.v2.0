import { defineConfig } from 'vitest/config';
import { testDbUrl } from './tests/test-db';
export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: testDbUrl(),
      JWT_SECRET: 'test-secret-test-secret-test-secret-123456',
      UPLOAD_DIR: './.test-uploads',
      RAZORPAY_KEY_ID: 'rzp_test_key', RAZORPAY_KEY_SECRET: 'test_key_secret', RAZORPAY_WEBHOOK_SECRET: 'test_webhook_secret',
      RAZORPAY_PLAN_BASIC: 'plan_basic_test', RAZORPAY_PLAN_GROWTH: 'plan_growth_test',
      SMTP_HOST: '',
    },
    globalSetup: ['tests/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 20000,
  },
});
