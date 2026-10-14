import NewsletterSubscriber from "@/models/NewsletterSubscriber";
import { newsletterSchema } from "@/lib/mongo-validations";
import { jsonError, jsonOk, readJson, requireMongo } from "@/lib/mongo-api";
import { sendNewsletterConfirmationEmail } from "@/lib/transactional-email";

export async function POST(request: Request) {
  try {
    await requireMongo();
    const body = newsletterSchema.parse(await readJson(request));
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email: body.email },
      { ...body, status: "active" },
      { returnDocument: "after", upsert: true, runValidators: true }
    );
    const emailDelivery = await sendNewsletterConfirmationEmail(body);

    return jsonOk({ item: subscriber, emailDelivery, message: "Subscription saved and confirmation email sent." }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
