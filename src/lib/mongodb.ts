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

/**
 * Make sure the shared MongoClient has a live topology before touching the
 * database. The driver closes the topology when the first connection attempt
 * fails, and its automatic connect logic then skips reconnecting because a
 * (closed) topology already exists — every later query on that instance would
 * fail with MongoTopologyClosedError ("Topology is closed"). Calling
 * `client.connect()` explicitly is a no-op when already connected and opens a
 * fresh topology after a failure, so a transient outage no longer poisons the
 * serverless instance.
 */
export async function connectToDatabase(): Promise<void> {
  await client.connect();
}

export { client };
