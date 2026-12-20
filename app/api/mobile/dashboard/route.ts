import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, requireMongo } from "@/lib/mongo-api";
import { studioTrackId } from "@/lib/studio-identity";
import Course from "@/models/Course";
import Product from "@/models/Product";
import Gig from "@/models/Gig";
import ShopProfile from "@/models/ShopProfile";
import ConsultingService from "@/models/ConsultingService";
import FreelancerProfile from "@/models/FreelancerProfile";
import Order from "@/models/Order";
import Message from "@/models/Message";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    const studioId = studioTrackId(user);
    const owner = (field: string) => ({ $or: [{ [field]: user.id }, { studioId }] });
    const [courseRows, productRows, gigRows, shopRows, consultationRows, freelancerRows, orders, messages] = await Promise.all([
      Course.find(owner("instructorId")).select("status isVerified").lean(),
      Product.find(owner("sellerId")).select("status isVerified").lean(),
      Gig.find(owner("ownerId")).select("status isVerified").lean(),
      ShopProfile.find(owner("ownerId")).select("status isVerified").lean(),
      ConsultingService.find(owner("expertId")).select("status isVerified").lean(),
      FreelancerProfile.find(owner("userId")).select("status isVerified").lean(),
      Order.countDocuments({ $or: [{ buyerId: user.id }, { buyerEmail: user.email }] }),
      Message.countDocuments({ $or: [{ senderId: user.id }, { receiverId: user.id }] })
    ]);
    const rows = [...courseRows, ...productRows, ...gigRows, ...shopRows, ...consultationRows, ...freelancerRows];
    const active = (items: { status?: string }[]) => items.filter((row) => row.status !== "archived").length;
    return jsonOk({
      metrics: {
        courses: active(courseRows), products: active(productRows), gigs: active(gigRows), businesses: active(shopRows),
        consulting: active(consultationRows), freelancerProfiles: active(freelancerRows), orders, messages,
        published: rows.filter((row) => row.status === "published").length,
        drafts: rows.filter((row) => row.status === "draft").length,
        review: rows.filter((row) => ["submitted", "changes_requested", "approved"].includes(String(row.status))).length,
        archived: rows.filter((row) => row.status === "archived").length,
        verified: rows.filter((row) => row.isVerified).length,
        total: rows.length
      }, recent: []
    });
  } catch (error) { return jsonError(error); }
}
