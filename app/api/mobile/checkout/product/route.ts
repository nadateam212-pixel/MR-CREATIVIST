import { processProductCheckout } from "@/lib/payment-checkout";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";
import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import Order from "@/models/Order";

export async function POST(request: Request) {
  try { await requireMongo(); const user = await requireMobileUser(request); const body = await readJson(request) as Record<string, unknown>; const key = String(body.idempotencyKey ?? "").trim(); if (!key) return jsonOk({ error: "A checkout idempotency key is required." }, 422); const existing = await Order.findOne({ buyerId: user.id, "metadata.idempotencyKey": key }).lean(); if (existing) return jsonOk({ item: existing, status: existing.status, replayed: true }); const provider = String(body.provider ?? "wallet").toLowerCase(); const paymentMethod = provider.includes("mobile") ? "mtn_momo" : provider.includes("paypal") ? "paypal" : provider.includes("card") ? "stripe" : "wallet"; const result = await processProductCheckout({ user }, { ...body, source: "mobile", paymentMethod, phone: body.phone, paymentDetails: { mobilePhone: body.phone }, items: [{ productId: body.productId, quantity: 1 }] }); await Order.findByIdAndUpdate(result.order._id, { $set: { metadata: { ...(result.order.metadata ?? {}), idempotencyKey: key, checkoutSource: "mobile" } } }); return jsonOk({ item: result.order, transaction: result.transaction, status: result.status, approvalUrl: result.approvalUrl, message: result.message }, 201); } catch (error) { return Response.json({ error: publicPaymentErrorMessage(error, "Order could not be processed.") }, { status: 422 }); }
}
