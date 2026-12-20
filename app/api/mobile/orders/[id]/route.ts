import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import Order from "@/models/Order";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireMongo();
    const { id } = await params;
    const user = await requireMobileUser(request);
    const order = await Order.findOne({ _id: id, $or: [{ buyerId: user.id }, { buyerEmail: user.email }] }).lean();
    if (!order) return jsonOk({ error: "Order not found." }, 404);
    return jsonOk({
      id: String(order._id),
      status: order.status,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      tax: order.tax,
      total: order.total,
      currency: order.currency,
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt
    });
  } catch (error) { return jsonError(error); }
}
