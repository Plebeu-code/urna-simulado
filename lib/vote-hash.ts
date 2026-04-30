import { createHash } from "crypto";

export function voterHashFor(userId: string, electionId: string): string {
  const secret = process.env.APP_SECRET;
  if (!secret) throw new Error("APP_SECRET ausente");
  return createHash("sha256").update(`${userId}|${electionId}|${secret}`).digest("hex");
}
