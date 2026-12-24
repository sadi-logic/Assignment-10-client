import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bechedaw";

const globalForMongo = globalThis as unknown as {
  _mongoClient?: MongoClient;
};

// Reuse the client across HMR reloads / serverless invocations in development.
const client = globalForMongo._mongoClient ?? new MongoClient(uri);

if (process.env.NODE_ENV !== "production") {
  globalForMongo._mongoClient = client;
}

/**
 * Database handle for BetterAuth's MongoDB adapter.
 * The database name is taken from the MONGODB_URI path (e.g. `/bechedaw`).
 */
export const db: Db = client.db();

export { client };
