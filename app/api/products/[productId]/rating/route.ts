import crypto from "node:crypto";
import { z } from "zod";
import { jsonError, jsonOk, mongoIdOrSlug, requireAuthenticated, requireMongo, readJson } from "@/lib/mongo-api";
import Product from "@/models/Product";
import ProductRating from "@/models/ProductRating";
import { revalidatePublicContent } from "@/lib/public-revalidation";

export async function POST(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    await requireMongo();
    const { user } = await requireAuthenticated(request);
    const { productId } = await params;
    const { rating } = z.object({ rating: z.number().min(2.5).max(5).multipleOf(0.5) }).parse(await readJson(request));
    const product = await Product.findOne(mongoIdOrSlug(productId)).lean();
    if (!product) return jsonOk({ error: "Product not found." }, 404);
    const id = String(product._id);
    const userId = String(user.id);
    const key = crypto.createHash("sha256").update(id + ":" + userId).digest("hex").slice(0, 24);
    await ProductRating.create({ _id: key, productId: id, userId, rating });
    const records = await ProductRating.find({ productId: id }).lean();
    const average = records.reduce((sum: number, record: { rating: number }) => sum + record.rating, 0) / records.length;
    await Product.findByIdAndUpdate(id, { $set: { rating: average, ratingCount: records.length } });
    revalidatePublicContent("product", product.slug);
    return jsonOk({ rating: average, ratingCount: records.length });
  } catch (error) { return jsonError(error); }
}
