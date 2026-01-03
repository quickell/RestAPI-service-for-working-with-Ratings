import { MongoClient, Db } from 'mongodb';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectDatabase(): Promise<Db> {
  if (db) {
    return db;
  }

  const mongoUrl = process.env.MONGODB_URI || 'mongodb://localhost:27017';
  const dbName = process.env.MONGODB_DB_NAME || 'entity3_db';

  client = new MongoClient(mongoUrl);
  await client.connect();
  db = client.db(dbName);

  return db;
}


export async function closeDatabase(): Promise<void> {
  //якщо клієнт існує
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}


export function getDatabase(): Db {
  if (!db) {
    throw new Error('Database not connected. Call connectDatabase() first.');
  }
  return db;
}

