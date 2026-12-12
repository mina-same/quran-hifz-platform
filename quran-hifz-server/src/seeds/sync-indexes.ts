/**
 * Creates every index declared in the models. Run:  npm run sync-indexes
 *
 * Production connects with autoIndex off (config/db.ts), so run this after
 * deploying a model change that adds an index. Non-destructive: it only
 * creates missing indexes (createIndexes), never drops any (unlike
 * syncIndexes). Safe to run repeatedly.
 */
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { ENV } from '../config/env';

async function main(): Promise<void> {
  const dir = path.join(__dirname, '..', 'models');
  for (const f of fs.readdirSync(dir).filter((x) => /\.model\.(ts|js)$/.test(x))) require(path.join(dir, f));
  await mongoose.connect(ENV.MONGO_URI, { autoIndex: false });
  for (const name of mongoose.modelNames()) {
    await mongoose.model(name).createIndexes();
    console.log(`✅  ${name}`);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('sync-indexes failed:', err);
  process.exit(1);
});
