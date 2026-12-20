import { z } from "zod";
import { defaultHomeOffers, offerDestinations } from "@/lib/home-offers";
import { jsonError, jsonOk, requireAuthenticated, requireMongo } from "@/lib/mongo-api";
import HomeOffer from "@/models/HomeOffer";

export const dynamic = "force-dynamic";

async function readOffers() {
  await requireMongo();
  const records = await HomeOffer.find({}).lean();
  return defaultHomeOffers.map((offer) => {
    const record = records.find((item: { offerId: string; title: string; action: string; href: string; published: boolean }) => item.offerId === offer.id);
    return record ? { ...offer, title: String(record.title), action: String(record.action), href: String(record.href), published: Boolean(record.published) } : offer;
  });
}
async function admin(request: Request) {
  const session = await requireAuthenticated(request);
  if (session.user.role !== "admin") throw Object.assign(new Error("Admin access required."), { status: 403 });
}
export async function GET(request: Request) {
  try {
    const manage = new URL(request.url).searchParams.get("manage") === "1";
    if (manage) await admin(request);
    const items = await readOffers();
    return jsonOk({ items: manage ? items : items.filter((item) => item.published) });
  } catch (error) { return jsonError(error); }
}
const schema = z.object({ id: z.string().regex(/^[1-7]$/), title: z.string().trim().min(1).max(90), action: z.string().trim().min(1).max(40), href: z.string().refine((value) => offerDestinations.some((item) => item.href === value)), published: z.boolean() });
export async function PUT(request: Request) {
  try {
    await admin(request);
    await requireMongo();
    const item = schema.parse(await request.json());
    await HomeOffer.create({ _id: item.id.padStart(24, "0"), offerId: item.id, title: item.title, action: item.action, href: item.href, published: item.published });
    return jsonOk({ ok: true });
  } catch (error) { return jsonError(error); }
}
