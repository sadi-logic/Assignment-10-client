import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";

const handler = toNextJsHandler(auth);

export async function GET(request: Request) {
  await connectToDatabase();
  return handler.GET(request);
}

export async function POST(request: Request) {
  await connectToDatabase();
  return handler.POST(request);
}
