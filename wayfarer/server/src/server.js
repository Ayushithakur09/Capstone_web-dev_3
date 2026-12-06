import mongoose from 'mongoose';
import { config } from './config/index.js';
import { createApp } from './app.js';
import { seedIfEmpty } from './seed.js';

async function main() {
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
  } catch (e) {
    console.error(`\nCould not connect to MongoDB at ${config.mongoUri}\n${e.message}\n`);
    console.error('Start MongoDB locally, or set MONGODB_URI in server/.env to your Atlas connection string.');
    process.exit(1);
  }
  console.log('MongoDB connected');

  // Make sure unique indexes exist before we accept traffic.
  await mongoose.syncIndexes();
  if (config.autoSeed) await seedIfEmpty();

  const server = createApp().listen(config.port, () => console.log(`Wayfarer API running on http://localhost:${config.port}`));

  const shutdown = () => server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
