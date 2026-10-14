import { sendPaymentBillEmail } from "@/lib/billing";
import { saveCourseEnrollment } from "@/lib/enrollment-service";
import { connectMongoDB } from "@/lib/mongodb";
import { recordWalletTransaction } from "@/lib/platform-ledger";
import Order from "@/models/Order";
import Product from "@/models/Product";
import ReferralProfile from "@/models/ReferralProfile";
import User from "@/models/User";
import WalletTransaction from "@/models/WalletTransaction";
import { sendCourseEnrollmentConfirmationEmail } from "@/lib/transactional-email";
import {
  COURSE_REFERRAL_COMMISSION_RATE,
  courseSettlementFrw,
  productSellerEarningFrw
} from "@/lib/commerce-allocation";
import Course from "@/models/Course";

type LooseRecord = Record<string, unknown>;

function asRecord(value: unknown): LooseRecord {
  return value && typeof value === "object" ? (value as LooseRecord) : {};
}

async function ensureCreditTransaction(
  user: { id?: string; email: string; name?: string; role?: string },
  input: {
    type: string;
    amount: number;
    currency: string;
    description: string;
    referenceType: string;
    referenceId: string;
    metadata?: LooseRecord;
  }
) {
  const email = String(user.email ?? "")
    .trim()
    .toLowerCase();
  if (!email || input.amount <= 0) {
    return { transaction: null, created: false };
  }

  const existing = await WalletTransaction.findOne({
    userEmail: email,
    type: input.type,
    referenceType: input.referenceType,
    referenceId: input.referenceId
  });
  if (existing) return { transaction: existing, created: false };

  const transaction = await recordWalletTransaction(
    { ...user, email },
    {
      ...input,
      direction: "credit",
      status: "completed"
    }
  );

  return { transaction, created: true };
}

async function creditReferralCommission({
  buyerEmail,
  buyerId,
  grossAmount,
  currency = "FRW",
  referenceId,
  sourceLabel,
  commissionRate
}: {
  buyerEmail?: string;
  buyerId?: unknown;
  grossAmount: number;
  currency?: string;
  referenceId: string;
  sourceLabel: string;
  commissionRate: number;
}) {
  const buyer = await User.findOne({
    $or: [
      ...(buyerId ? [{ _id: buyerId }] : []),
      ...(buyerEmail ? [{ email: String(buyerEmail).toLowerCase() }] : [])
    ]
  })
    .select("email referredByUserId referredByEmail referredByCode")
    .lean();

  const referrerEmail = String(buyer?.referredByEmail ?? "").toLowerCase();
  if (
    !referrerEmail ||
    referrerEmail === String(buyer?.email ?? buyerEmail ?? "").toLowerCase()
  )
    return null;

  const commissionAmount =
    Math.round(Number(grossAmount ?? 0) * commissionRate * 100) / 100;
  if (!Number.isFinite(commissionAmount) || commissionAmount <= 0) return null;

  try {
    const result = await ensureCreditTransaction(
      {
        id: buyer?.referredByUserId
          ? String(buyer.referredByUserId)
          : undefined,
        email: referrerEmail,
        name: referrerEmail,
        role: "client"
      },
      {
        type: "referral_earning",
        amount: commissionAmount,
        currency,
        description: `Referral commission: ${sourceLabel}`,
        referenceType: "referral",
        referenceId,
        metadata: {
          buyerEmail: buyer?.email ?? buyerEmail,
          grossAmount,
          commissionRate,
          referredByCode: buyer?.referredByCode
        }
      }
    );

    if (result.created) {
      await ReferralProfile.findOneAndUpdate(
        { userEmail: referrerEmail },
        {
          $inc: {
            conversions: 1,
            revenue: Number(grossAmount ?? 0),
            unpaidCommission: commissionAmount
          },
          $set: {
            commissionRate
          }
        },
        { upsert: false }
      );
    }

    return {
      transaction: result.transaction,
      amount: commissionAmount,
      created: result.created
    };
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return null;
    }

    throw error;
  }
}

async function creditProductSellerEarnings(order: LooseRecord) {
  const orderMetadata = asRecord(order.metadata);

  for (const item of Array.isArray(order.items) ? order.items : []) {
    const product = item.productId
      ? await Product.findById(String(item.productId))
          .select("_id name sellerId sellerName")
          .lean()
      : null;
    if (!product) continue;

    const seller = product.sellerId
      ? await User.findById(String(product.sellerId))
          .select("_id email name role")
          .lean()
      : await User.findOne({ name: product.sellerName })
          .select("_id email name role")
          .lean();
    if (!seller?.email) continue;

    const grossAmount =
      Number(item.unitPrice ?? 0) * Number(item.quantity ?? 1);
    const earning = productSellerEarningFrw(grossAmount);
    await ensureCreditTransaction(
      {
        id: String(seller._id),
        email: String(seller.email),
        name: String(seller.name ?? product.sellerName ?? seller.email),
        role: String(seller.role ?? "seller")
      },
      {
        type: "product_earning",
        amount: earning,
        currency: String(order.currency ?? "FRW"),
        description: `Product earning: ${String(product.name ?? item.name ?? "Marketplace item")}`,
        referenceType: "order_item",
        referenceId: `${String(order._id)}:${String(product._id)}`,
        metadata: {
          orderId: String(order._id),
          productId: String(product._id),
          buyerEmail: order.buyerEmail,
          buyerName: order.buyerName,
          buyerPhone: orderMetadata.buyerPhone,
          billingAddress: orderMetadata.billingAddress,
          paymentMethod: order.paymentMethod,
          paymentReference: order.paymentReference,
          grossAmount,
          sellerShareRate: 1
        }
      }
    );
  }
}

export async function markOrderPaid(
  orderId: string,
  options: {
    transactionId?: string;
    paymentReference?: string;
    providerTransactionId?: string;
  } = {}
) {
  await connectMongoDB();

  const order = await Order.findById(orderId);
  if (!order) throw new Error("Order not found.");

  const alreadyPaid = Boolean(
    order.paidAt || ["paid", "fulfilled"].includes(order.status)
  );

  if (!alreadyPaid) {
    await Promise.all(
      (order.items ?? []).map((item: LooseRecord) =>
        Product.findByIdAndUpdate(item.productId, {
          $inc: {
            stock: -Number(item.quantity ?? 1),
            downloads: Number(item.quantity ?? 1)
          }
        })
      )
    );
  }

  order.status = "paid";
  order.paidAt = order.paidAt ?? new Date();
  order.paymentReference = options.paymentReference || order.paymentReference;
  order.providerTransactionId =
    options.providerTransactionId || order.providerTransactionId;
  await order.save();

  await creditProductSellerEarnings(order.toObject ? order.toObject() : order);

  if (options.transactionId && !order.billSentAt) {
    const delivery = await sendPaymentBillEmail(options.transactionId).catch(
      () => null
    );
    if (delivery?.ok) {
      order.billSentAt = new Date();
      await order.save();
    }
  }

  return order;
}

export async function completeCourseEnrollmentPayment(
  transaction: LooseRecord,
  options: { transactionId?: string } = {}
) {
  await connectMongoDB();

  const metadata = asRecord(transaction.metadata);
  const courseId = String(metadata.courseId ?? "");
  const learnerEmail = String(
    metadata.learnerEmail ?? transaction.userEmail ?? ""
  ).toLowerCase();
  const learnerName = String(
    metadata.learnerName ?? learnerEmail.split("@")[0] ?? "Learner"
  );

  if (!courseId || !learnerEmail) {
    throw new Error("Course payment is missing enrollment details.");
  }

  const result = await saveCourseEnrollment({
    courseId,
    enrollment: {
      courseId,
      learnerName,
      learnerEmail,
      paidAmount: Number(transaction.amount ?? 0)
    },
    session: {
      user: {
        id: transaction.userId ? String(transaction.userId) : undefined,
        name: learnerName,
        email: learnerEmail
      }
    },
    paymentVerified: true
  });

  if (!result.course || !result.enrollment)
    throw new Error("Course enrollment could not be completed.");

  const referral = await creditReferralCommission({
    buyerEmail: learnerEmail,
    buyerId: transaction.userId,
    grossAmount: Number(transaction.amount ?? 0),
    currency: String(transaction.currency ?? "FRW"),
    referenceId: `enrollment:${result.enrollment._id}`,
    sourceLabel: `Course enrollment: ${result.course.title}`,
    commissionRate: COURSE_REFERRAL_COMMISSION_RATE
  });
  const allocation = courseSettlementFrw(
    Number(transaction.amount ?? 0),
    Boolean(referral?.amount)
  );
  const course = await Course.findById(String(result.course._id))
    .select("_id title instructorId instructorName")
    .lean();
  const instructor = course?.instructorId
    ? await User.findById(String(course.instructorId))
        .select("_id email name role")
        .lean()
    : course?.instructorName
      ? await User.findOne({ name: course.instructorName })
          .select("_id email name role")
          .lean()
      : null;

  if (allocation.instructor > 0) {
    const instructorCredit = instructor?.email
      ? {
          user: {
            id: String(instructor._id),
            email: String(instructor.email),
            name: String(
              instructor.name ?? course?.instructorName ?? "Instructor"
            ),
            role: String(instructor.role ?? "instructor")
          },
          type: "course_earning",
          description: `Course earning: ${String(
            result.course.title ?? metadata.courseTitle ?? "Course"
          )}`
        }
      : {
          user: {
            email: "course-earnings-escrow@mrcreativist.local",
            name: "Unassigned course earnings",
            role: "admin"
          },
          type: "course_earning_pending",
          description: `Pending instructor payout: ${String(
            result.course.title ?? metadata.courseTitle ?? courseId
          )}`
        };

    await ensureCreditTransaction(instructorCredit.user, {
      type: instructorCredit.type,
      amount: allocation.instructor,
      currency: String(transaction.currency ?? "FRW"),
      description: instructorCredit.description,
      referenceType: "enrollment",
      referenceId: String(result.enrollment._id),
      metadata: {
        originTransactionId: String(transaction._id ?? ""),
        learnerEmail,
        learnerName,
        mobilePhone: transaction.mobilePhone,
        billingAddress: metadata.billingAddress,
        paymentMethod: metadata.paymentMethod,
        courseId,
        grossAmount: allocation.gross,
        instructorShareRate: 0.7,
        instructorId: course?.instructorId,
        instructorName: course?.instructorName,
        assignmentStatus: instructor?.email ? "assigned" : "pending"
      }
    });
  }

  if (allocation.platformNet > 0) {
    await ensureCreditTransaction(
      {
        email: "platform@mrcreativist.local",
        name: "MR Creativist",
        role: "admin"
      },
      {
        type: "platform_income",
        amount: allocation.platformNet,
        currency: String(transaction.currency ?? "FRW"),
        description: `Platform course income: ${String(result.course.title)}`,
        referenceType: "enrollment",
        referenceId: String(result.enrollment._id),
        metadata: {
          originTransactionId: String(transaction._id ?? ""),
          learnerEmail,
          learnerName,
          mobilePhone: transaction.mobilePhone,
          billingAddress: metadata.billingAddress,
          paymentMethod: metadata.paymentMethod,
          courseId,
          grossAmount: allocation.gross,
          grossPlatformShare: allocation.platform,
          referralCost: allocation.referral,
          platformNet: allocation.platformNet
        }
      }
    );
  }

  const transactionId = options.transactionId ?? String(transaction._id ?? "");
  if (transactionId) {
    await WalletTransaction.findByIdAndUpdate(transactionId, {
      $set: {
        referenceType: "enrollment",
        referenceId: String(result.enrollment._id),
        "metadata.courseTitle": result.course.title,
        "metadata.enrollmentId": String(result.enrollment._id),
        "metadata.fulfillmentCompletedAt": new Date()
      }
    });

    const notifications = [];
    if (result.created) {
      notifications.push(
        sendCourseEnrollmentConfirmationEmail({
          learnerEmail,
          learnerName,
          courseTitle: String(
            result.course.title ??
              metadata.courseTitle ??
              "MR Creativist course"
          ),
          paidAmount: Number(transaction.amount ?? 0),
          currency: String(transaction.currency ?? "FRW")
        })
      );
    }
    if (!metadata.billSentAt) {
      notifications.push(
        sendPaymentBillEmail(transactionId).then((delivery) =>
          delivery?.ok
            ? WalletTransaction.findByIdAndUpdate(transactionId, {
                $set: { "metadata.billSentAt": new Date() }
              })
            : null
        )
      );
    }
    await Promise.allSettled(notifications);
  }

  return result;
}

export async function fulfillCompletedPayment(transaction: LooseRecord) {
  const metadata = asRecord(transaction.metadata);
  const transactionId = String(transaction._id ?? "");
  if (String(transaction.status ?? "") !== "completed") return null;

  if (
    metadata.payableType === "order" ||
    transaction.referenceType === "order"
  ) {
    return markOrderPaid(
      String(metadata.orderId ?? transaction.referenceId ?? ""),
      {
        transactionId,
        paymentReference: String(
          transaction.providerReference ??
            transaction.requestTransactionId ??
            transaction.referenceId ??
            ""
        ),
        providerTransactionId: String(transaction.providerTransactionId ?? "")
      }
    );
  }

  if (metadata.payableType === "course_enrollment") {
    return completeCourseEnrollmentPayment(transaction, { transactionId });
  }

  if (transactionId && !metadata.billSentAt) {
    const delivery = await sendPaymentBillEmail(transactionId).catch(
      () => null
    );
    if (delivery?.ok) {
      await WalletTransaction.findByIdAndUpdate(transactionId, {
        $set: { "metadata.billSentAt": new Date() }
      });
    }
  }

  return transaction;
}
