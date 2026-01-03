import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, closeDatabase } from '../config/database';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  process.env.MONGODB_URI = mongoUri;
  await connectDatabase();
});

afterAll(async () => {
  await closeDatabase();
  await mongoServer.stop();
});

