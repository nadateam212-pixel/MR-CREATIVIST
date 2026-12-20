import { z } from "zod";
import { createAndSendPasswordReset } from "@/lib/password-reset";
import { rateLimit } from "@/lib/rate-limit";
import { jsonError, jsonOk, readJson } from "@/lib/mongo-api";

const schema = z.object({ email: z.string().email().transform((value) => value.trim().toLowerCase()) });

export async function POST(request: Request) {
  try {
    const { email } = schema.parse(await readJson(request));
    if (!rateLimit(`mobile-recover:${email}`, 4, 60 * 60_000).success) return jsonOk({ error: "Too many requests. Try again later." }, 429);
    await createAndSendPasswordReset(email);
    return jsonOk({ message: "If an account exists, a reset link will be sent." });
  } catch (error) {
    return jsonError(error);
  }
}
