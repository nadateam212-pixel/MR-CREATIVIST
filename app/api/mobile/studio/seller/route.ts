import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import { normalizeProduct } from "@/lib/platform-db";
import Product from "@/models/Product"; import Order from "@/models/Order";
export async function GET(request: Request) { try { await requireMongo(); const user = await requireMobileUser(request); const permitted = user.role === "admin" || user.role === "seller" || user.validatedRoles.includes("seller"); if (!permitted) return jsonOk({ error: "Activate your seller role to use Seller Studio." }, 403); const [items, people] = await Promise.all([Product.find({ sellerId: user.id, status: { $ne: "archived" } }).sort({ updatedAt: -1 }).limit(50).lean(), Order.countDocuments({ "items.sellerId": user.id })]); return jsonOk({ items: items.map((item) => normalizeProduct(item)), metrics: { items: items.length, people, earnings: 0 } }); } catch (error) { return jsonError(error); } }
