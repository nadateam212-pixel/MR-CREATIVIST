import ContactMessage from "@/models/ContactMessage";
import { contactMessageSchema } from "@/lib/mongo-validations";
import { jsonError, jsonOk, parsePagination, readJson, requireMongo, requireRole } from "@/lib/mongo-api";
import { sendContactReceivedEmails } from "@/lib/transactional-email";

export async function GET(request: Request) {
  try {
    await requireMongo();
    await requireRole(request, ["admin"]);
    const { limit, skip } = parsePagination(request);
    const [items, total] = await Promise.all([
      ContactMessage.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ContactMessage.countDocuments({})
    ]);

    return jsonOk({ items, total });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireMongo();
    const body = contactMessageSchema.parse(await readJson(request));
    const message = await ContactMessage.create(body);
    const emailDelivery = await sendContactReceivedEmails(body);

    return jsonOk({ item: message, emailDelivery, message: "Message received. A confirmation email has been sent." }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
