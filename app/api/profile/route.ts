import { z } from "zod";
import { requireAuthenticated } from "@/lib/mongo-api";
import { apiError, apiOk, ApiError } from "@/lib/api";
import connectMongoDB from "@/lib/mongodb";
import User from "@/models/User";

const assetUrl = z
  .url()
  .or(
    z
      .string()
      .regex(/^\/[^\s]*$/, "Use a valid image URL or uploaded asset path.")
  )
  .or(z.literal(""));
const billingAddressSchema = z.object({
  addressLine1: z.string().max(240),
  city: z.string().max(120),
  country: z.string().max(120),
  postalCode: z.string().max(40).optional().or(z.literal("")),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional()
});

const profileSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z
    .string()
    .max(40)
    .optional()
    .or(z.literal(""))
    .transform((value) => value || undefined),
  location: z
    .string()
    .max(160)
    .optional()
    .or(z.literal(""))
    .transform((value) => value || undefined),
  bio: z
    .string()
    .max(1200)
    .optional()
    .or(z.literal(""))
    .transform((value) => value || undefined),
  profileImage: assetUrl.optional(),
  billingAddress: billingAddressSchema.optional()
});

type PublicProfileSource = {
  _id?: unknown;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  bio?: string;
  profileImage?: string;
  billingAddress?: Record<string, unknown>;
  addressLine1?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  role?: string;
};

function publicProfile(user: PublicProfileSource) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone ?? "",
    location: user.location ?? "",
    bio: user.bio ?? "",
    profileImage: user.profileImage ?? "",
    billingAddress: user.billingAddress ?? {
      addressLine1: user.addressLine1 ?? "",
      city: user.city ?? user.location ?? "",
      country: user.country ?? "Rwanda",
      postalCode: user.postalCode ?? ""
    },
    role: user.role
  };
}

export async function GET(request: Request) {
  try {
    const session = await requireAuthenticated(request);
    if (!session?.user?.id) throw new ApiError("Unauthorized.", 401);

    await connectMongoDB();
    const user = await User.findById(session.user.id)
      .select(
        "name email phone location bio profileImage billingAddress addressLine1 city country postalCode role"
      )
      .lean();
    if (!user) throw new ApiError("Profile not found.", 404);

    return apiOk(publicProfile(user));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAuthenticated(request);
    if (!session?.user?.id) throw new ApiError("Unauthorized.", 401);

    await connectMongoDB();
    const body = profileSchema.parse(await request.json());
    const patch: Record<string, unknown> = {
      name: body.name,
      phone: body.phone,
      location: body.location,
      bio: body.bio,
      billingAddress: body.billingAddress
    };
    if (typeof body.profileImage === "string") {
      patch.profileImage = body.profileImage;
    }

    const user = await User.findByIdAndUpdate(session.user.id, patch, {
      new: true,
      runValidators: true
    })
      .select(
        "name email phone location bio profileImage billingAddress addressLine1 city country postalCode role"
      )
      .lean();

    if (!user) throw new ApiError("Profile not found.", 404);

    return apiOk(publicProfile(user));
  } catch (error) {
    return apiError(error);
  }
}
