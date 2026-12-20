import { convertMoney } from "@/lib/currency";
import {
  markOrderPaid,
  completeCourseEnrollmentPayment
} from "@/lib/payment-finalization";
import { createPayPalOrder, paypalCurrency } from "@/lib/paypal";
import {
  createIntouchRequestId,
  formatRwandaMobilePhone,
  isPaymentRequestAccepted,
  requestIntouchPayment
} from "@/lib/intouchpay";
import { connectMongoDB } from "@/lib/mongodb";
import { latestBalance, recordWalletTransaction } from "@/lib/platform-ledger";
import Course from "@/models/Course";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import WalletTransaction from "@/models/WalletTransaction";
import { mongoIdOrSlug } from "@/lib/mongo-api";
import {
  billingAddressIsComplete,
  normalizeBillingAddress
} from "@/lib/billing-address";

export type PaymentMethod = "wallet" | "mtn_momo" | "paypal" | "stripe";

type CheckoutSession = {
  user?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    role?: string;
  };
} | null;

type LooseRecord = Record<string, unknown>;

function asRecord(value: unknown): LooseRecord {
  return value && typeof value === "object" ? (value as LooseRecord) : {};
}

function normalizeEmail(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

export function normalizePaymentMethod(value: unknown): PaymentMethod {
  const method = String(value ?? "wallet")
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (
    [
      "mobile_money",
      "momo",
      "mtn",
      "mtn_momo",
      "intouch",
      "intouch_mtn_momo"
    ].includes(method)
  )
    return "mtn_momo";
  if (["paypal", "pay_pal"].includes(method)) return "paypal";
  if (["stripe", "stripe_card", "card", "credit_card"].includes(method))
    return "stripe";
  return "wallet";
}

async function buyerFrom(session: CheckoutSession, body: LooseRecord) {
  const email = normalizeEmail(
    session?.user?.email ?? body.buyerEmail ?? body.email
  );

  if (!email) throw new Error("Buyer email is required.");
  const profile = await User.findOne(
    session?.user?.id
      ? { $or: [{ _id: session.user.id }, { email }] }
      : { email }
  )
    .select("name billingAddress addressLine1 city country postalCode location")
    .lean();
  const name = String(
    profile?.name ?? session?.user?.name ?? body.buyerName ?? body.name ?? ""
  ).trim();
  if (!name || name.length < 2) throw new Error("Buyer name is required.");
  const billingAddress = normalizeBillingAddress(
    body.billingAddress ??
      body.address ??
      profile?.billingAddress ?? {
        addressLine1: profile?.addressLine1,
        city: profile?.city ?? profile?.location,
        country: profile?.country,
        postalCode: profile?.postalCode
      }
  );

  if (session?.user?.id && billingAddressIsComplete(billingAddress)) {
    await User.findByIdAndUpdate(session.user.id, {
      $set: { billingAddress }
    });
  }

  return {
    id: session?.user?.id,
    email,
    name,
    role: session?.user?.role ?? "client",
    billingAddress
  };
}

function frw(value: number, currency: string) {
  return Math.round(
    convertMoney(Number(value ?? 0), currency === "USD" ? "USD" : "FRW", "FRW")
  );
}

function usd(value: number, currency: string) {
  return convertMoney(
    Number(value ?? 0),
    currency === "FRW" ? "FRW" : "USD",
    "USD"
  );
}

function responseField(
  response: { data?: LooseRecord } & LooseRecord,
  ...keys: string[]
) {
  const data = asRecord(response?.data);
  for (const key of keys) {
    const value = data[key] ?? response?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

function providerReference(response: { data?: LooseRecord } & LooseRecord) {
  return responseField(
    response,
    "referenceid",
    "referenceId",
    "referenceno",
    "referenceNo",
    "reference_no"
  );
}

function providerTransaction(response: { data?: LooseRecord } & LooseRecord) {
  return responseField(
    response,
    "transactionid",
    "transactionId",
    "transaction_id",
    "providerTransactionId"
  );
}

async function productAllowsCheckout(product: LooseRecord) {
  const sellerId =
    product.sellerId &&
    typeof product.sellerId === "object" &&
    "_id" in product.sellerId
      ? (product.sellerId as { _id?: unknown })._id
      : product.sellerId;
  if (!sellerId) return Boolean(product.isVerified);

  const verifiedSeller = await User.exists({ _id: sellerId, isVerified: true });
  return Boolean(product.isVerified || verifiedSeller);
}

export async function quoteProductItems(items: unknown[]) {
  await connectMongoDB();
  if (!items.length) throw new Error("At least one item is required.");

  const orderItems: Array<{
    productId: unknown;
    name: unknown;
    slug: unknown;
    quantity: number;
    unitPrice: number;
  }> = [];
  for (const item of items) {
    const checkoutItem = asRecord(item);
    const product = await Product.findOne(
      mongoIdOrSlug(String(checkoutItem.productId ?? checkoutItem.slug ?? ""))
    ).lean();
    if (!product)
      throw new Error(`Product not found: ${checkoutItem.productId}`);
    if (product.status !== "published")
      throw new Error(
        `Product is not available for checkout: ${String(product.name)}`
      );
    if (!(await productAllowsCheckout(product))) {
      throw new Error(
        `${String(product.name)} is not verified for online checkout yet. Contact the seller directly.`
      );
    }
    const sellerId =
      product.sellerId &&
      typeof product.sellerId === "object" &&
      "_id" in product.sellerId
        ? (product.sellerId as { _id?: unknown })._id
        : product.sellerId;
    const seller = sellerId
      ? await User.findById(String(sellerId)).select("_id email").lean()
      : product.sellerName
        ? await User.findOne({ name: product.sellerName })
            .select("_id email")
            .lean()
        : null;
    if (!seller?.email) {
      throw new Error(
        `${String(product.name)} cannot accept online payment until its seller payout account is connected.`
      );
    }

    const quantity = Math.max(1, Number(checkoutItem.quantity ?? 1));
    orderItems.push({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      quantity,
      unitPrice: frw(
        Number(product.price ?? 0),
        String(product.currency ?? "FRW")
      )
    });
  }

  const subtotal = orderItems.reduce(
    (total, item) =>
      total + Number(item.unitPrice ?? 0) * Number(item.quantity ?? 1),
    0
  );
  const discount = 0;
  const tax = 0;
  const total = subtotal;

  return { orderItems, subtotal, discount, tax, total, currency: "FRW" as const };
}

async function createOrderFromItems(session: CheckoutSession, body: LooseRecord) {
  const buyer = await buyerFrom(session, body);
  const items = Array.isArray(body.items) ? body.items : [];
  const paymentDetails = asRecord(body.paymentDetails);
  const { orderItems, subtotal, discount, tax, total } = await quoteProductItems(items);

  const order = await Order.create({
    buyerId: buyer.id,
    buyerName: buyer.name,
    buyerEmail: buyer.email,
    items: orderItems,
    subtotal,
    discount,
    tax,
    total,
    currency: "FRW",
    paymentMethod: normalizePaymentMethod(body.paymentMethod),
    status: "pending",
    metadata: {
      checkoutSource: body.source ?? "checkout",
      ...(body.source === "mobile" && body.idempotencyKey ? { idempotencyKey: body.idempotencyKey } : {}),
      originalPaymentMethod: body.paymentMethod,
      buyerPhone: body.buyerPhone ?? body.phone ?? paymentDetails.mobilePhone,
      billingAddress: buyer.billingAddress,
      shippingAddress: body.shippingAddress
    }
  });

  return { buyer, order, total };
}

export async function processProductCheckout(
  session: CheckoutSession,
  body: LooseRecord
) {
  await connectMongoDB();

  const paymentMethod = normalizePaymentMethod(body.paymentMethod);
  if (paymentMethod === "stripe")
    throw new Error("Stripe card payments are coming soon.");

  const { buyer, order, total } = await createOrderFromItems(session, body);
  if (total > 0 && !billingAddressIsComplete(buyer.billingAddress)) {
    await Order.findByIdAndDelete(order._id);
    throw new Error(
      "A complete billing address or live GPS location is required before payment."
    );
  }

  if (paymentMethod === "wallet") {
    if (!session?.user?.email)
      throw new Error("Sign in before paying with wallet.");
    const balance = await latestBalance(buyer.email, "FRW");
    if (balance < total)
      throw new Error("Insufficient wallet balance for this order.");

    const transaction = await recordWalletTransaction(
      { id: buyer.id, email: buyer.email, name: buyer.name, role: buyer.role },
      {
        type: "purchase",
        direction: "debit",
        amount: total,
        currency: "FRW",
        status: "completed",
        description: `Marketplace order ${order._id}`,
        referenceType: "order",
        referenceId: String(order._id),
        metadata: {
          paymentMethod,
          payableType: "order",
          orderId: String(order._id)
        }
      }
    );

    await markOrderPaid(String(order._id), {
      transactionId: String(transaction._id),
      paymentReference: String(transaction._id)
    });

    return {
      status: "paid",
      order,
      transaction,
      message: "Order paid with wallet."
    };
  }

  if (paymentMethod === "mtn_momo") {
    const paymentDetails = asRecord(body.paymentDetails);
    const mobilePhone = formatRwandaMobilePhone(
      String(paymentDetails.mobilePhone ?? body.mobilePhone ?? body.phone ?? "")
    );
    if (!mobilePhone)
      throw new Error("MTN Mobile Money phone number is required.");

    const requestTransactionId = createIntouchRequestId("MRC-ORD");
    const transaction = await recordWalletTransaction(
      { id: buyer.id, email: buyer.email, name: buyer.name, role: buyer.role },
      {
        type: "purchase",
        direction: "debit",
        amount: total,
        currency: "FRW",
        status: "pending",
        description: `MTN Mobile Money order payment ${order._id}`,
        referenceType: "order",
        referenceId: String(order._id),
        requestTransactionId,
        mobilePhone,
        metadata: {
          affectsBalance: false,
          paymentMethod,
          provider: "intouchpay",
          payableType: "order",
          orderId: String(order._id)
        }
      }
    );

    const response = await requestIntouchPayment({
      amount: total,
      mobilePhone,
      requestTransactionId
    });
    if (!isPaymentRequestAccepted(response)) {
      await WalletTransaction.findByIdAndUpdate(transaction._id, {
        $set: {
          status: "failed",
          providerTransactionId: providerTransaction(response),
          providerReference: providerReference(response),
          metadata: {
            ...(transaction.metadata ?? {}),
            responseCode: response.code,
            responseMessage: response.message,
            response: response.data
          }
        }
      });
      throw new Error(
        response.message || "Mobile Money payment request failed."
      );
    }

    await Order.findByIdAndUpdate(order._id, {
      paymentReference: requestTransactionId
    });
    await WalletTransaction.findByIdAndUpdate(transaction._id, {
      $set: {
        providerTransactionId: providerTransaction(response),
        providerReference: providerReference(response),
        metadata: {
          ...(transaction.metadata ?? {}),
          responseCode: response.code,
          responseMessage: response.message,
          response: response.data
        }
      }
    });

    return {
      status: "pending",
      order,
      transaction,
      message:
        response.message ||
        "If no MTN popup appears, dial *182*7*1# and approve the pending transaction."
    };
  }

  const paypalAmount = usd(total, "FRW");
  const transaction = await recordWalletTransaction(
    { id: buyer.id, email: buyer.email, name: buyer.name, role: buyer.role },
    {
      type: "purchase",
      direction: "debit",
      amount: total,
      currency: "FRW",
      status: "pending",
      description: `PayPal order payment ${order._id}`,
      referenceType: "order",
      referenceId: String(order._id),
      metadata: {
        affectsBalance: false,
        paymentMethod,
        payableType: "order",
        orderId: String(order._id),
        paypalAmount,
        paypalCurrency: paypalCurrency()
      }
    }
  );
  const paypal = await createPayPalOrder({
    amount: paypalAmount,
    description: `MR Creativist order ${order._id}`,
    referenceId: String(transaction._id),
    returnPath: `/api/payments/paypal?transactionId=${transaction._id}`,
    cancelPath: "/marketplace/cart?paypal=cancelled"
  });

  await Promise.all([
    Order.findByIdAndUpdate(order._id, { paymentReference: paypal.id }),
    WalletTransaction.findByIdAndUpdate(transaction._id, {
      $set: {
        providerReference: paypal.id,
        metadata: {
          ...(transaction.metadata ?? {}),
          paypalOrderId: paypal.id,
          approvalUrl: paypal.approvalUrl
        }
      }
    })
  ]);

  return {
    status: "redirect",
    order,
    transaction,
    approvalUrl: paypal.approvalUrl,
    message: "Continue to PayPal to complete payment."
  };
}

export async function processCourseCheckout(
  session: CheckoutSession,
  body: LooseRecord
) {
  await connectMongoDB();

  const buyer = await buyerFrom(session, body);
  const paymentMethod = normalizePaymentMethod(body.paymentMethod);
  if (paymentMethod === "stripe")
    throw new Error("Stripe card payments are coming soon.");

  const course = await Course.findOne(
    mongoIdOrSlug(String(body.courseId ?? body.slug ?? ""))
  ).lean();
  if (!course) throw new Error("Course not found.");

  const subtotal = frw(
    Number(course.price ?? 0),
    String(course.currency ?? "FRW")
  );
  const total = subtotal;
  if (total > 0 && !billingAddressIsComplete(buyer.billingAddress)) {
    throw new Error(
      "A complete billing address or live GPS location is required before payment."
    );
  }
  if (total > 0) {
    const instructorId =
      course.instructorId &&
      typeof course.instructorId === "object" &&
      "_id" in course.instructorId
        ? (course.instructorId as { _id?: unknown })._id
        : course.instructorId;
    const instructor = instructorId
      ? await User.findById(String(instructorId)).select("_id email").lean()
      : course.instructorName
        ? await User.findOne({ name: course.instructorName })
            .select("_id email")
            .lean()
        : null;
    if (!course.title || !instructor?.email) {
      throw new Error(
        "This course cannot accept payment until its instructor payout account is connected."
      );
    }
  }

  if (total <= 0) {
    const enrollment = await completeCourseEnrollmentPayment({
      userId: buyer.id,
      userEmail: buyer.email,
      amount: 0,
      metadata: {
        courseId: String(course._id),
        courseTitle: course.title,
        learnerName: buyer.name,
        learnerEmail: buyer.email,
        billingAddress: buyer.billingAddress
      }
    });

    return {
      status: "paid",
      enrollment,
      message: "Free course enrollment completed."
    };
  }

  if (paymentMethod === "wallet") {
    if (!session?.user?.email)
      throw new Error("Sign in before paying with wallet.");
    const balance = await latestBalance(buyer.email, "FRW");
    if (balance < total)
      throw new Error("Insufficient wallet balance for this course.");

    const transaction = await recordWalletTransaction(
      { id: buyer.id, email: buyer.email, name: buyer.name, role: buyer.role },
      {
        type: "purchase",
        direction: "debit",
        amount: total,
        currency: "FRW",
        status: "completed",
        description: `Course enrollment: ${course.title}`,
        referenceType: "course",
        referenceId: String(course._id),
        metadata: {
          paymentMethod,
          payableType: "course_enrollment",
          courseId: String(course._id),
          courseTitle: course.title,
          learnerName: buyer.name,
          learnerEmail: buyer.email,
          billingAddress: buyer.billingAddress
        }
      }
    );

    const enrollment = await completeCourseEnrollmentPayment(transaction, {
      transactionId: String(transaction._id)
    });
    return {
      status: "paid",
      enrollment,
      transaction,
      message: "Course paid with wallet."
    };
  }

  if (paymentMethod === "mtn_momo") {
    const paymentDetails = asRecord(body.paymentDetails);
    const mobilePhone = formatRwandaMobilePhone(
      String(paymentDetails.mobilePhone ?? body.mobilePhone ?? body.phone ?? "")
    );
    if (!mobilePhone)
      throw new Error("MTN Mobile Money phone number is required.");

    const requestTransactionId = createIntouchRequestId("MRC-CRS");
    const transaction = await recordWalletTransaction(
      { id: buyer.id, email: buyer.email, name: buyer.name, role: buyer.role },
      {
        type: "purchase",
        direction: "debit",
        amount: total,
        currency: "FRW",
        status: "pending",
        description: `MTN Mobile Money course payment: ${course.title}`,
        referenceType: "enrollment",
        referenceId: requestTransactionId,
        requestTransactionId,
        mobilePhone,
        metadata: {
          affectsBalance: false,
          paymentMethod,
          provider: "intouchpay",
          payableType: "course_enrollment",
          courseId: String(course._id),
          courseTitle: course.title,
          learnerName: buyer.name,
          learnerEmail: buyer.email,
          billingAddress: buyer.billingAddress
        }
      }
    );
    const response = await requestIntouchPayment({
      amount: total,
      mobilePhone,
      requestTransactionId
    });

    if (!isPaymentRequestAccepted(response)) {
      await WalletTransaction.findByIdAndUpdate(transaction._id, {
        $set: {
          status: "failed",
          providerTransactionId: providerTransaction(response),
          providerReference: providerReference(response),
          metadata: {
            ...(transaction.metadata ?? {}),
            responseCode: response.code,
            responseMessage: response.message,
            response: response.data
          }
        }
      });
      throw new Error(
        response.message || "Mobile Money payment request failed."
      );
    }

    await WalletTransaction.findByIdAndUpdate(transaction._id, {
      $set: {
        providerTransactionId: providerTransaction(response),
        providerReference: providerReference(response),
        metadata: {
          ...(transaction.metadata ?? {}),
          responseCode: response.code,
          responseMessage: response.message,
          response: response.data
        }
      }
    });

    return {
      status: "pending",
      transaction,
      message:
        response.message ||
        "If no MTN popup appears, dial *182*7*1# and approve the pending transaction."
    };
  }

  const paypalAmount = usd(total, "FRW");
  const transaction = await recordWalletTransaction(
    { id: buyer.id, email: buyer.email, name: buyer.name, role: buyer.role },
    {
      type: "purchase",
      direction: "debit",
      amount: total,
      currency: "FRW",
      status: "pending",
      description: `PayPal course payment: ${course.title}`,
      referenceType: "enrollment",
      referenceId: createIntouchRequestId("MRC-PPC"),
      metadata: {
        affectsBalance: false,
        paymentMethod,
        payableType: "course_enrollment",
        courseId: String(course._id),
        courseTitle: course.title,
        learnerName: buyer.name,
        learnerEmail: buyer.email,
        billingAddress: buyer.billingAddress,
        paypalAmount,
        paypalCurrency: paypalCurrency()
      }
    }
  );
  const paypal = await createPayPalOrder({
    amount: paypalAmount,
    description: `MR Creativist course ${course.title}`,
    referenceId: String(transaction._id),
    returnPath: `/api/payments/paypal?transactionId=${transaction._id}`,
    cancelPath: `/courses/${course.slug}/enroll?paypal=cancelled`
  });

  await WalletTransaction.findByIdAndUpdate(transaction._id, {
    $set: {
      providerReference: paypal.id,
      metadata: {
        ...(transaction.metadata ?? {}),
        paypalOrderId: paypal.id,
        approvalUrl: paypal.approvalUrl
      }
    }
  });

  return {
    status: "redirect",
    transaction,
    approvalUrl: paypal.approvalUrl,
    message: "Continue to PayPal to complete enrollment."
  };
}
