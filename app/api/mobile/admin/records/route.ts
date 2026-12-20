import { requireMobileUser } from "@/lib/mobile-auth";
import { jsonError, jsonOk, parsePagination, requireMongo } from "@/lib/mongo-api";
import Course from "@/models/Course";
import Product from "@/models/Product";
import FreelancerProfile from "@/models/FreelancerProfile";
import JobPost from "@/models/JobPost";
import ShopProfile from "@/models/ShopProfile";
import ConsultingService from "@/models/ConsultingService";
import BlogPost from "@/models/BlogPost";
import User from "@/models/User";
import AccountApplication from "@/models/AccountApplication";
import CertificateCredential from "@/models/CertificateCredential";
import WalletTransaction from "@/models/WalletTransaction";
import { getAdminFinanceSnapshot } from "@/lib/platform-ledger";

const catalog = {
  courses: { model: Course, fields: "title category status instructorName image updatedAt", title: "title", sub: "instructorName" },
  products: { model: Product, fields: "name category status sellerName image updatedAt", title: "name", sub: "sellerName" },
  freelancers: { model: FreelancerProfile, fields: "name specialty status image updatedAt", title: "name", sub: "specialty" },
  jobs: { model: JobPost, fields: "title companyName status companyLogo updatedAt", title: "title", sub: "companyName" },
  shops: { model: ShopProfile, fields: "name category status logo updatedAt", title: "name", sub: "category" },
  consulting: { model: ConsultingService, fields: "title expertName status heroImage updatedAt", title: "title", sub: "expertName" },
  blogs: { model: BlogPost, fields: "title categoryName published deletedAt image updatedAt", title: "title", sub: "categoryName" },
  instructors: { model: User, fields: "name email role validatedRoles accountStatus isVerified updatedAt", title: "name", sub: "email" },
  applications: { model: AccountApplication, fields: "applicantName applicantEmail requestedRole status documents adminNotes updatedAt", title: "applicantName", sub: "requestedRole" },
  certificates: { model: CertificateCredential, fields: "learnerName learnerEmail courseTitle status verificationCode updatedAt", title: "courseTitle", sub: "learnerName" },
  users: { model: User, fields: "name email role validatedRoles accountStatus isVerified updatedAt", title: "name", sub: "email" }
};

export async function GET(request: Request) {
  try {
    await requireMongo();
    const user = await requireMobileUser(request);
    if (user.role !== "admin") return jsonOk({ error: "Admin access required." }, 403);
    const params = new URL(request.url).searchParams;
    const resource = params.get("resource") ?? "";
    const { limit, skip, q } = parsePagination(request);
    if (resource === "earnings") {
      const types = ["course_earning", "course_earning_pending", "product_earning", "consulting_earning", "freelance_earning", "referral_earning", "platform_income"];
      const type = params.get("type") || "all";
      const status = params.get("status") || "all";
      const filter: Record<string, unknown> = { type: types.includes(type) ? type : { $in: types } };
      if (status !== "all") filter.status = status;
      if (q) {
        const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ userEmail: pattern }, { description: pattern }, { referenceId: pattern }];
      }
      const rows = await WalletTransaction.find(filter).sort({ createdAt: -1 }).lean();
      const summary = { count: rows.length, receivedFrw: 0, sentFrw: 0, pendingFrw: 0, completed: 0 };
      for (const row of rows) {
        if (row.status === "completed") summary.completed++;
        if (row.currency !== "FRW") continue;
        if (row.status === "pending") summary.pendingFrw += Number(row.amount ?? 0);
        if (row.status === "completed" && row.direction === "credit") summary.receivedFrw += Number(row.amount ?? 0);
        if (row.status === "completed" && row.direction === "debit") summary.sentFrw += Number(row.amount ?? 0);
      }
      return jsonOk({ summary, transactions: rows.slice(0, 150).map((row) => ({ id: String(row._id), type: row.type, amount: row.amount, currency: row.currency, status: row.status, description: row.description, userEmail: row.userEmail, referenceId: row.referenceId, requestTransactionId: row.requestTransactionId })) });
    }
    if (resource === "finance") {
      return jsonOk(await getAdminFinanceSnapshot({ status: params.get("status") ?? "all", type: params.get("type") ?? "all", search: q ?? "" }));
    }
    if (!(resource in catalog) || !Object.prototype.hasOwnProperty.call(catalog, resource)) return jsonOk({ error: "Unknown admin resource." }, 404);
    const spec = catalog[resource as keyof typeof catalog];
    const filter: Record<string, unknown> = {};
    if (resource === "instructors") filter.$or = [{ role: "instructor" }, { validatedRoles: "instructor" }];
    if (resource === "blogs") filter.deletedAt = { $exists: false };
    if (q) {
      const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter[spec.title] = pattern;
    }
    if (params.get("id")) filter._id = params.get("id");
    const [rows, total] = await Promise.all([
      spec.model.find(filter).select(spec.fields).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      spec.model.countDocuments(filter)
    ]);
    return jsonOk({ items: rows.map((row: Record<string, unknown>) => ({
      id: String(row._id), title: String(row[spec.title] ?? ""), subtitle: String(row[spec.sub] ?? ""),
      status: row.status ?? row.accountStatus ?? (row.published ? "published" : "draft"),
      image: row.image ?? row.heroImage ?? row.logo ?? row.companyLogo,
      role: row.role, validatedRoles: row.validatedRoles, isVerified: row.isVerified,
      verificationCode: row.verificationCode, applicantEmail: row.applicantEmail, documents: row.documents,
      adminNotes: row.adminNotes, requestedRole: row.requestedRole
    })), total });
  } catch (error) { return jsonError(error); }
}
