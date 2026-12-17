import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";

/**
 * Next.js root instrumentation hook: establishes the shared Mongoose
 * connection once when the Node.js server starts.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && isMongoConfigured()) {
    try {
      await connectToDatabase();
    } catch {
      // Missing or unavailable DB is handled gracefully by layout and /api/health
    }
  }
}
