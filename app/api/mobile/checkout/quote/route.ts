import { z } from "zod";
import { quoteProductItems } from "@/lib/payment-checkout";
import { jsonError, jsonOk, readJson } from "@/lib/mongo-api";

const schema = z.object({ items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(99) })).min(1).max(25) });

export async function POST(request: Request) {
  try {
    const { items } = schema.parse(await readJson(request));
    return jsonOk(await quoteProductItems(items));
  } catch (error) {
    if (error instanceof z.ZodError) return jsonError(error);
    return jsonOk({ error: error instanceof Error ? error.message : "Items unavailable." }, 422);
  }
}
