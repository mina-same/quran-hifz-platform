import mongoose from 'mongoose';
import { ENV } from './env';

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () =>
    // Host only — the URI carries the database password.
    console.log(`✅  MongoDB connected → ${mongoose.connection.host}`),
  );
  mongoose.connection.on('error', (err) =>
    console.error('MongoDB error:', err),
  );
  mongoose.connection.on('disconnected', () =>
    console.warn('MongoDB disconnected'),
  );

  // In production every cold start would otherwise send createIndex for every
  // model. Indexes are created there by `npm run sync-indexes` instead.
  await mongoose.connect(ENV.MONGO_URI, { autoIndex: ENV.NODE_ENV !== 'production' });
}
