import { z } from "zod";
import { processProductCheckout } from "@/lib/payment-checkout";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";
import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import Order from "@/models/Order";

const checkoutSchema = z.object({
  productId: z.string().optional(),
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(99) })).min(1).max(25).optional(),
  provider: z.string().default("wallet"),
  phone: z.string().optional(),
  idempotencyKey: z.string().min(1).max(200),
  billingAddress: z.object({ addressLine1: z.string(), city: z.string(), country: z.string() })
});

export async function POST(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const body = checkoutSchema.parse(await readJson(request));
    const items = body.items ?? (body.productId ? [{ productId: body.productId, quantity: 1 }] : []);
    if (!items.length) return jsonOk({ error: "Choose at least one product." }, 422);
    const existing = await Order.findOne({ buyerId: user.id, "metadata.idempotencyKey": body.idempotencyKey }).lean();
    if (existing) return jsonOk({ item: existing, status: existing.status, replayed: true });
    const provider = body.provider.toLowerCase();
    const paymentMethod = provider.includes("mobile") ? "mtn_momo" : provider.includes("paypal") ? "paypal" : provider.includes("card") ? "stripe" : "wallet";
    const result = await processProductCheckout({ user }, {
      ...body, source: "mobile", paymentMethod, phone: body.phone, paymentDetails: { mobilePhone: body.phone }, items
    });
    return jsonOk({ item: result.order, transaction: result.transaction, status: result.status, approvalUrl: result.approvalUrl, message: result.message }, 201);
  } catch (error) {
    return Response.json({ error: publicPaymentErrorMessage(error, "Order could not be processed.") }, { status: (error as { status?: number })?.status === 401 ? 401 : 422 });
  }
}
