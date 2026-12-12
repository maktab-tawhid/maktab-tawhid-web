import 'dotenv/config';
import fs from 'node:fs';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema:  './src/db/schema/index.ts', // Keep your existing schema path
  dialect: 'mysql',
  dbCredentials: {
    host: 'gateway01.ap-northeast-1.prod.aws.tidbcloud.com',
    port: 4000,
    user: '3ZHh951aZ58DFr2.root',
    password: 'NtWD4wAnQYqd6Bif',
    database: 'maktab_tawhid',
    ssl: {
      ca: fs.readFileSync('./isrgrootx1.pem').toString(),
      minVersion: 'TLSv1.2',
      rejectUnauthorized: false,
    },
  },
});
