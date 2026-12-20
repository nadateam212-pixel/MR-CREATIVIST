import { requireMobileUser } from "@/lib/mobile-auth";
import Booking from "@/models/Booking";
import ConsultingService from "@/models/ConsultingService";
import { bookingSchema } from "@/lib/mongo-validations";
import { jsonError, jsonOk, mongoIdOrSlug, parsePagination, readJson, requireMongo } from "@/lib/mongo-api";
import { sendBookingCreatedEmails } from "@/lib/transactional-email";
import User from "@/models/User";

export async function GET(request: Request) {
  try {
    await requireMongo();
    const { limit, skip } = parsePagination(request);
    const [items, total] = await Promise.all([
      Booking.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Booking.countDocuments({})
    ]);

    return jsonOk({ items, total });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireMongo();
    const payload = await readJson(request);
    const user = request.headers.has("authorization") ? await requireMobileUser(request) : null;
    const body = bookingSchema.parse(user ? { ...payload, clientName: user.name, clientEmail: user.email } : payload);
    const service = await ConsultingService.findOne(mongoIdOrSlug(body.serviceId)).lean();

    if (!service) return jsonOk({ error: "Consulting service not found." }, 404);

    const booking = await Booking.create({
      ...body,
      serviceId: service._id
    });

    const expert = service.expertId
      ? await User.findById(service.expertId).select("name email").lean()
      : null;
    const emailDelivery = await sendBookingCreatedEmails(booking.toObject ? booking.toObject() : booking, service, expert);

    return jsonOk({ item: booking, emailDelivery, message: "Booking request saved and confirmation email sent." }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
