import crypto from "node:crypto";
import { isValidObjectId, newObjectId } from "@/lib/sql-model";
import { sendEmail } from "@/lib/email";
import { convertMoney } from "@/lib/currency";
import { env, envBoolean } from "@/lib/env";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";
import {
  callbackCode,
  callbackProviderTransactionId,
  callbackReferenceNo,
  callbackRequestTransactionId,
  callbackStatusMessage,
  createIntouchRequestId,
  formatRwandaMobilePhone,
  getIntouchBalance,
  getIntouchTransactionStatus,
  isDepositCompleted,
  isPaymentCompleted,
  isPaymentPending,
  isPaymentRequestAccepted,
  requestIntouchDeposit,
  requestIntouchPayment
} from "@/lib/intouchpay";
import { fulfillCompletedPayment } from "@/lib/payment-finalization";
import { connectDatabase } from "@/lib/sql-db";
import { connectMongoDB } from "@/lib/mongodb";
import Booking from "@/models/Booking";
import CertificateCredential from "@/models/CertificateCredential";
import ConsultingService from "@/models/ConsultingService";
import Course from "@/models/Course";
import Enrollment from "@/models/Enrollment";
import LearningProgress from "@/models/LearningProgress";
import FreelancerProfile from "@/models/FreelancerProfile";
import Message from "@/models/Message";
import Order from "@/models/Order";
import Product from "@/models/Product";
import ReferralProfile from "@/models/ReferralProfile";
import UploadAsset from "@/models/UploadAsset";
import User from "@/models/User";
import WalletTransaction from "@/models/WalletTransaction";
import {
  WALLET_TRANSFER_FEE_RATE,
  WITHDRAWAL_FIXED_FEE_FRW,
  depositFeeFrw,
  withdrawalTotalDebitFrw,
  walletTransferFeeFrw,
  walletTransferTotalDebitFrw,
  withdrawalFeeFrw,
  withdrawalNetFrw
} from "@/lib/wallet-fees";
import { REFERRAL_MINIMUM_WITHDRAWAL_FRW } from "@/lib/commerce-allocation";
import WorkspaceRecord from "@/models/WorkspaceRecord";

const CREDIT_TYPES = new Set([
  "deposit",
  "transfer_in",
  "refund",
  "course_earning",
  "product_earning",
  "consulting_earning",
  "freelance_earning",
  "referral_earning",
  "platform_income",
  "admin_adjustment"
]);

const configuredMaxMomoAmount = env("INTOUCH_MAX_AMOUNT_FRW");
const parsedMaxMomoAmount = configuredMaxMomoAmount
  ? Number(configuredMaxMomoAmount)
  : Number.MAX_SAFE_INTEGER;
const MAX_MOMO_AMOUNT_FRW = Math.max(
  1,
  Math.round(
    Number.isFinite(parsedMaxMomoAmount) ? parsedMaxMomoAmount : Number.MAX_SAFE_INTEGER
  )
);

const rolePaths = {
  client: "/dashboard",
  student: "/dashboard/my-courses",
  user: "/dashboard",
  instructor: "/instructor",
  seller: "/seller",
  freelancer: "/freelancer",
  consultant: "/consultant"
};

function cleanJson(value) {
  return JSON.parse(JSON.stringify(value ?? null));
}

function normalizeEmail(email) {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

function escapeRegex(value) {
  return String(value ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function userObjectId(user) {
  const id = String(user?.id ?? "");
  return isValidObjectId(id) ? newObjectId(id) : null;
}

function userIdentity(user) {
  const email = normalizeEmail(user?.email);

  return {
    id: userObjectId(user),
    email,
    name: user?.name ?? email,
    role: user?.role ?? "client"
  };
}

function affectsBalance(transaction) {
  return transaction?.metadata?.affectsBalance !== false;
}

function hideFromUserWallet(transaction) {
  if (transaction?.status !== "failed") return false;
  const metadata = transaction.metadata ?? {};
  if (metadata.provider !== "intouchpay") return false;

  return isPaymentInfrastructureError(
    metadata.responseMessage || metadata.error || metadata.response?.message
  );
}

function signedAmount(transaction) {
  const amount = Number(transaction.amount ?? 0);
  return transaction.direction === "credit" ? amount : -amount;
}

function normalizedCurrency(currency = "FRW") {
  return currency === "USD" ? "USD" : "FRW";
}

function amountInCurrency(amount, fromCurrency, toCurrency = "FRW") {
  return convertMoney(
    Number(amount ?? 0),
    normalizedCurrency(fromCurrency),
    normalizedCurrency(toCurrency)
  );
}

function balanceImpactInCurrency(transaction, currency = "FRW") {
  if (!affectsBalance(transaction)) return 0;

  const amount = amountInCurrency(
    transaction.amount,
    transaction.currency,
    currency
  );
  return transaction.direction === "credit" ? amount : -amount;
}

async function ensureIntouchBalanceAtLeast(amount) {
  const provider = await getIntouchBalance();
  const balance = Number(provider?.balance ?? 0);

  if (!provider?.ok || !Number.isFinite(balance)) {
    throw new Error(provider?.message || "IntouchPay balance is unavailable.");
  }

  if (balance < amount) {
    throw new Error(
      `Insufficient IntouchPay balance. Available ${money(balance, "FRW")}.`
    );
  }

  return { ...provider, balance };
}

function responseField(response, ...keys) {
  const data =
    response?.data && typeof response.data === "object" ? response.data : {};
  for (const key of keys) {
    const value = data[key] ?? response?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

function providerReference(response) {
  return responseField(
    response,
    "referenceid",
    "referenceId",
    "referenceno",
    "referenceNo",
    "reference_no"
  );
}

function providerTransaction(response) {
  // RequestPayment returns transactionid, while RequestDeposit returns
  // referenceid. Both identify the provider-side transaction used for
  // reconciliation.
  return responseField(
    response,
    "transactionid",
    "transactionId",
    "transaction_id",
    "providerTransactionId",
    "referenceid",
    "referenceId"
  );
}

async function sendWalletEmail(to, subject, text, html) {
  const email = normalizeEmail(to);
  if (!email) return null;

  try {
    return await sendEmail({ to: email, subject, text, html });
  } catch (error) {
    console.error("[wallet-email] Failed to send wallet email", error);
    return null;
  }
}

function transactionEmailBody({ title, lines, action }) {
  const text = [title, ...lines, action ? `Action: ${action}` : ""]
    .filter(Boolean)
    .join("\n");
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a">
      <h2 style="margin:0 0 12px">${title}</h2>
      ${lines.map((line) => `<p style="margin:0 0 8px">${line}</p>`).join("")}
      ${action ? `<p style="margin-top:18px;color:#475569">${action}</p>` : ""}
    </div>
  `;

  return { text, html };
}

function money(value, currency = "USD") {
  if (currency === "FRW") {
    return `FRW ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(Number(value ?? 0)))}`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: value >= 1000 ? 0 : 2
  }).format(Number(value ?? 0));
}

function isPaymentInfrastructureError(message) {
  return (
    publicPaymentErrorMessage(message, message) !== String(message ?? "").trim()
  );
}

function assertMomoAmount(amount, label = "amount") {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter an amount greater than zero.");
  }

  if (amount > MAX_MOMO_AMOUNT_FRW) {
    throw new Error(
      `The ${label} is too high. Enter the FRW amount, not the MTN phone number. Maximum is ${money(MAX_MOMO_AMOUNT_FRW, "FRW")}.`
    );
  }

  return Math.round(amount);
}

function requireMtnMobilePhone(value, label = "MTN Mobile Money phone number") {
  const mobilePhone = formatRwandaMobilePhone(value ?? "");
  if (!mobilePhone) {
    throw new Error(
      `${label} must be a valid MTN Rwanda number, for example 078xxxxxxx or 079xxxxxxx.`
    );
  }

  return mobilePhone;
}

function compact(value) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(Number(value ?? 0));
}

function moduleFromPath(pathname, fallback = "workspace") {
  const parts = String(pathname ?? "")
    .split("/")
    .filter(Boolean);
  return (
    parts
      .at(-1)
      ?.replace(/[^a-z0-9-]+/gi, "-")
      .toLowerCase() || fallback
  );
}

function publicTransaction(transaction) {
  const item = cleanJson(transaction);

  return {
    id: item._id ?? item.id,
    type: item.type,
    amount: signedAmount(item),
    rawAmount: item.amount,
    direction: item.direction,
    currency: item.currency,
    status: item.status,
    description: item.description,
    counterpartyEmail: item.counterpartyEmail,
    referenceType: item.referenceType,
    referenceId: item.referenceId,
    requestTransactionId: item.requestTransactionId,
    providerTransactionId: item.providerTransactionId,
    providerReference: item.providerReference,
    mobilePhone: item.mobilePhone,
    balanceAfter: item.balanceAfter,
    affectsBalance: item.metadata?.affectsBalance !== false,
    createdAt: item.createdAt
  };
}

function publicWorkspaceRecord(record) {
  const item = cleanJson(record);

  return {
    id: String(item._id ?? item.id),
    name: item.title,
    title: item.title,
    description: item.description,
    status: item.status,
    amount: item.amount,
    currency: item.currency,
    kind: item.kind,
    tags: item.tags ?? [],
    updatedAt: item.updatedAt ?? item.createdAt,
    activity: item.activity ?? []
  };
}

export async function latestBalance(userEmail, currency = "FRW") {
  const filter = { userEmail };
  const targetCurrency = normalizedCurrency(currency);

  const transactions = await WalletTransaction.find(filter)
    .sort({ createdAt: 1 })
    .lean();
  let available = 0;

  for (const transaction of transactions) {
    if (transaction.status === "completed") {
      available += balanceImpactInCurrency(transaction, targetCurrency);
    }

    if (
      transaction.status === "pending" &&
      transaction.direction === "debit" &&
      affectsBalance(transaction)
    ) {
      available -= amountInCurrency(
        transaction.amount,
        transaction.currency,
        targetCurrency
      );
    }
  }

  return Math.max(0, Math.round(available * 100) / 100);
}

export async function recordWalletTransaction(user, input) {
  const identity = userIdentity(user);
  if (!identity.email)
    throw new Error("A user email is required for wallet transactions.");

  const amount = Math.max(0, Number(input.amount ?? 0));
  if (!Number.isFinite(amount) || amount <= 0)
    throw new Error("Transaction amount must be greater than zero.");

  const type = input.type ?? "deposit";
  const direction =
    input.direction ?? (CREDIT_TYPES.has(type) ? "credit" : "debit");
  const currency = input.currency ?? "USD";
  const currentBalance = await latestBalance(identity.email, currency);
  const status = input.status ?? "completed";
  const metadata = input.metadata ?? {};
  const balanceAware = metadata.affectsBalance !== false;
  const reservePendingDebit =
    status === "pending" && direction === "debit" && balanceAware;
  const completedImpact =
    status === "completed" && balanceAware
      ? direction === "credit"
        ? amount
        : -amount
      : 0;
  const pendingImpact = reservePendingDebit ? -amount : 0;
  const balanceAfter =
    typeof input.balanceAfter === "number"
      ? input.balanceAfter
      : Math.max(
          0,
          Math.round((currentBalance + completedImpact + pendingImpact) * 100) /
            100
        );

  return WalletTransaction.create({
    userId: identity.id,
    userEmail: identity.email,
    counterpartyId: input.counterpartyId,
    counterpartyEmail: normalizeEmail(input.counterpartyEmail),
    type,
    direction,
    amount,
    currency,
    status,
    balanceAfter,
    description: input.description ?? "Wallet transaction",
    referenceType: input.referenceType ?? "manual",
    referenceId: input.referenceId,
    requestTransactionId: input.requestTransactionId,
    providerTransactionId: input.providerTransactionId,
    providerReference: input.providerReference,
    mobilePhone: input.mobilePhone,
    metadata
  });
}

async function ensureWalletTransaction(user, input) {
  const identity = userIdentity(user);
  const referenceType = input.referenceType ?? "manual";
  const referenceId = String(input.referenceId ?? "");

  if (referenceType !== "manual" && referenceId) {
    const existing = await WalletTransaction.findOne({
      userEmail: identity.email,
      type: input.type,
      referenceType,
      referenceId
    });

    if (existing) return existing;
  }

  return recordWalletTransaction(user, {
    ...input,
    referenceType,
    referenceId
  });
}

async function finalizeWalletTransaction(transaction, status, patch = {}) {
  if (!transaction) return null;

  const amount = Number(transaction.amount ?? 0);
  const currentBalance = await latestBalance(
    transaction.userEmail,
    transaction.currency
  );
  let balanceAfter = currentBalance;

  if (status === "completed" && affectsBalance(transaction)) {
    balanceAfter =
      transaction.status === "pending" && transaction.direction === "debit"
        ? currentBalance
        : Math.max(
            0,
            Math.round((currentBalance + signedAmount(transaction)) * 100) / 100
          );
  }

  if (
    (status === "failed" || status === "cancelled") &&
    transaction.status === "pending" &&
    transaction.direction === "debit" &&
    affectsBalance(transaction)
  ) {
    balanceAfter = Math.max(
      0,
      Math.round((currentBalance + amount) * 100) / 100
    );
  }

  return WalletTransaction.findByIdAndUpdate(
    transaction._id,
    {
      $set: {
        status,
        balanceAfter,
        ...patch,
        metadata: {
          ...(transaction.metadata ?? {}),
          ...(patch.metadata ?? {})
        }
      }
    },
    { returnDocument: "after", runValidators: true }
  );
}

async function notifyTransaction(transaction, subject, extraLines = []) {
  if (
    !transaction?.userEmail ||
    transaction.userEmail === "platform@mrcreativist.local"
  )
    return null;

  const body = transactionEmailBody({
    title: subject,
    lines: [
      `Amount: ${money(transaction.amount, transaction.currency)}`,
      `Status: ${transaction.status}`,
      `Reference: ${transaction.referenceId ?? transaction.requestTransactionId ?? "N/A"}`,
      ...extraLines
    ]
  });

  return sendWalletEmail(transaction.userEmail, subject, body.text, body.html);
}

async function ensureReferralProfile(user) {
  const identity = userIdentity(user);
  if (!identity.email) return null;

  const local =
    identity.email
      .split("@")[0]
      ?.replace(/[^a-z0-9]+/gi, "")
      .slice(0, 8)
      .toUpperCase() || "MRC";
  const code = `MRC-${local}`;

  return ReferralProfile.findOneAndUpdate(
    { userEmail: identity.email },
    {
      $setOnInsert: {
        userId: identity.id,
        userEmail: identity.email,
        code,
        commissionRate: 0.1,
        metadata: { source: "auto-created" }
      }
    },
    { returnDocument: "after", upsert: true }
  ).lean();
}

async function seedCourseEarnings(user) {
  const identity = userIdentity(user);
  const courseFilter = [];

  if (identity.id) courseFilter.push({ instructorId: identity.id });
  if (identity.name)
    courseFilter.push({
      instructorName: new RegExp(`^${escapeRegex(identity.name)}$`, "i")
    });

  if (!courseFilter.length) return;

  const courses = await Course.find({ $or: courseFilter })
    .select("_id title instructorName")
    .lean();
  const courseIds = courses.map((course) => course._id);
  if (!courseIds.length) return;

  const courseTitles = new Map(
    courses.map((course) => [String(course._id), course.title])
  );
  const enrollments = await Enrollment.find({
    courseId: { $in: courseIds },
    paidAmount: { $gt: 0 },
    status: { $in: ["active", "completed"] }
  })
    .select("_id courseId paidAmount learnerEmail")
    .lean();

  await Promise.all(
    enrollments.map((enrollment) =>
      ensureWalletTransaction(user, {
        type: "course_earning",
        amount: Number(enrollment.paidAmount ?? 0) * 0.7,
        description: `Course earning: ${courseTitles.get(String(enrollment.courseId)) ?? "Course sale"}`,
        referenceType: "enrollment",
        referenceId: String(enrollment._id),
        metadata: {
          learnerEmail: enrollment.learnerEmail,
          grossAmount: enrollment.paidAmount,
          instructorShareRate: 0.7
        }
      }).catch(() => null)
    )
  );
}

async function seedProductEarnings(user) {
  const identity = userIdentity(user);
  const productFilter = [];

  if (identity.id) productFilter.push({ sellerId: identity.id });
  if (identity.name)
    productFilter.push({
      sellerName: new RegExp(`^${escapeRegex(identity.name)}$`, "i")
    });

  if (!productFilter.length) return;

  const products = await Product.find({ $or: productFilter })
    .select("_id name sellerName")
    .lean();
  const productIds = products.map((product) => product._id);
  if (!productIds.length) return;

  const productNames = new Map(
    products.map((product) => [String(product._id), product.name])
  );
  const productIdSet = new Set(productIds.map(String));
  const orders = await Order.find({
    status: { $in: ["paid", "fulfilled"] },
    "items.productId": { $in: productIds }
  })
    .select("_id buyerEmail items currency")
    .lean();

  const writes = [];
  for (const order of orders) {
    for (const item of order.items ?? []) {
      const productId = String(item.productId);
      if (!productIdSet.has(productId)) continue;

      writes.push(
        ensureWalletTransaction(user, {
          type: "product_earning",
          amount: Number(item.unitPrice ?? 0) * Number(item.quantity ?? 1),
          currency: order.currency ?? "USD",
          description: `Product earning: ${productNames.get(productId) ?? item.name ?? "Marketplace item"}`,
          referenceType: "order_item",
          referenceId: `${order._id}:${productId}`,
          metadata: {
            buyerEmail: order.buyerEmail,
            grossAmount:
              Number(item.unitPrice ?? 0) * Number(item.quantity ?? 1),
            sellerShareRate: 1
          }
        }).catch(() => null)
      );
    }
  }

  await Promise.all(writes);
}

async function seedConsultingEarnings(user) {
  const identity = userIdentity(user);
  const serviceFilter = [];

  if (identity.id) serviceFilter.push({ expertId: identity.id });
  if (identity.name)
    serviceFilter.push({
      expertName: new RegExp(`^${escapeRegex(identity.name)}$`, "i")
    });

  if (!serviceFilter.length) return;

  const services = await ConsultingService.find({ $or: serviceFilter })
    .select("_id title hourlyRate sessionTypes")
    .lean();
  const serviceIds = services.map((service) => service._id);
  if (!serviceIds.length) return;

  const servicesById = new Map(
    services.map((service) => [String(service._id), service])
  );
  const bookings = await Booking.find({
    serviceId: { $in: serviceIds },
    status: { $in: ["confirmed", "completed"] }
  })
    .select("_id serviceId sessionType clientEmail status")
    .lean();

  await Promise.all(
    bookings.map((booking) => {
      const service = servicesById.get(String(booking.serviceId));
      const sessionType = service?.sessionTypes?.find(
        (item) => item.label === booking.sessionType
      );
      const amount =
        Number(sessionType?.price ?? service?.hourlyRate ?? 0) * 0.85;

      return ensureWalletTransaction(user, {
        type: "consulting_earning",
        amount,
        description: `Consulting earning: ${service?.title ?? booking.sessionType}`,
        referenceType: "booking",
        referenceId: String(booking._id),
        metadata: {
          clientEmail: booking.clientEmail,
          grossAmount: sessionType?.price ?? service?.hourlyRate,
          commissionRate: 0.15
        }
      }).catch(() => null);
    })
  );
}

async function seedFreelanceEarnings(user) {
  const identity = userIdentity(user);
  const completed = await WorkspaceRecord.find({
    userEmail: identity.email,
    pathname: /^\/freelancer/,
    amount: { $gt: 0 },
    status: { $in: ["approved", "completed"] }
  })
    .select("_id title amount currency")
    .lean();

  await Promise.all(
    completed.map((record) =>
      ensureWalletTransaction(user, {
        type: "freelance_earning",
        amount: Number(record.amount ?? 0) * 0.9,
        currency: record.currency ?? "USD",
        description: `Freelance earning: ${record.title}`,
        referenceType: "workspace",
        referenceId: String(record._id),
        metadata: { grossAmount: record.amount, commissionRate: 0.1 }
      }).catch(() => null)
    )
  );
}

async function seedWalletPurchases(user) {
  const identity = userIdentity(user);
  if (!identity.email) return;

  const orders = await Order.find({
    buyerEmail: identity.email,
    paymentMethod: /wallet/i,
    status: { $in: ["paid", "fulfilled"] },
    total: { $gt: 0 }
  })
    .select("_id total currency")
    .lean();

  await Promise.all(
    orders.map((order) =>
      ensureWalletTransaction(user, {
        type: "purchase",
        amount: Number(order.total ?? 0),
        currency: order.currency ?? "USD",
        description: "Wallet purchase",
        referenceType: "order",
        referenceId: String(order._id),
        metadata: { orderId: String(order._id) }
      }).catch(() => null)
    )
  );
}

async function seedWalletFromPlatform(user) {
  await connectMongoDB();
  await ensureReferralProfile(user);
  await Promise.all([
    seedWalletPurchases(user),
    seedCourseEarnings(user),
    seedProductEarnings(user),
    seedConsultingEarnings(user),
    seedFreelanceEarnings(user)
  ]);
}

export async function getWalletSnapshot(user) {
  if (envBoolean("WALLET_AUTO_SEED_EARNINGS", false)) {
    await seedWalletFromPlatform(user);
  } else {
    await connectMongoDB();
  }

  const identity = userIdentity(user);
  const transactions = await WalletTransaction.find({
    userEmail: identity.email
  })
    .sort({ createdAt: -1 })
    .limit(80)
    .lean();
  const walletCurrency = "FRW";
  let balance = 0;
  let pendingBalance = 0;
  let totalEarned = 0;
  let totalWithdrawn = 0;

  const visibleTransactions = transactions.filter(
    (transaction) => !hideFromUserWallet(transaction)
  );

  for (const transaction of visibleTransactions.toReversed()) {
    const amount = amountInCurrency(
      transaction.amount,
      transaction.currency,
      walletCurrency
    );
    if (transaction.status === "completed") {
      balance += balanceImpactInCurrency(transaction, walletCurrency);
      if (transaction.direction === "credit") totalEarned += amount;
      if (transaction.direction === "debit") totalWithdrawn += amount;
    }

    if (
      transaction.status === "pending" &&
      transaction.direction === "debit" &&
      affectsBalance(transaction)
    ) {
      balance -= amount;
      pendingBalance += amount;
      totalWithdrawn += amount;
    }
  }

  return {
    balance: Math.max(0, Math.round(balance * 100) / 100),
    pendingBalance: Math.round(pendingBalance * 100) / 100,
    totalEarned: Math.round(totalEarned * 100) / 100,
    totalWithdrawn: Math.round(totalWithdrawn * 100) / 100,
    currency: walletCurrency,
    transactions: visibleTransactions.map(publicTransaction)
  };
}

export async function handleWalletAction(user, body) {
  const pool = await connectDatabase();
  const connection = await pool.getConnection();
  const lock = "mrc-wallet-" + crypto.createHash("sha256").update(userIdentity(user).email).digest("hex").slice(0, 40);
  try {
    const [rows] = await connection.query("SELECT GET_LOCK(?, 10) AS acquired", [lock]);
    if (Number(rows[0]?.acquired) !== 1) throw new Error("Another wallet transaction is being processed. Try again shortly.");
    return await handleLockedWalletAction(user, body);
  } finally {
    try { await connection.query("SELECT RELEASE_LOCK(?)", [lock]); } finally { connection.release(); }
  }
}

async function handleLockedWalletAction(user, body) {
  await connectMongoDB();

  const action = String(body?.action ?? "deposit").toLowerCase();
  let amount = Math.max(0, Number(body?.amount ?? 0));
  const currency = body?.currency === "USD" ? "USD" : "FRW";
  const recipientEmail = normalizeEmail(
    body?.recipientEmail ?? body?.recipient
  );
  const identity = userIdentity(user);
  const availableBalance = await latestBalance(identity.email);

  if (!Number.isFinite(amount) || amount <= 0)
    throw new Error("Enter an amount greater than zero.");

  if (action === "transfer") {
    if (!Number.isSafeInteger(amount)) throw new Error("Enter a whole FRW transfer amount.");
    if (!recipientEmail)
      throw new Error("Recipient email is required for transfers.");
    if (recipientEmail === identity.email)
      throw new Error("You cannot transfer funds to your own wallet.");
    const feeAmount = walletTransferFeeFrw(amount);
    const totalDebit = walletTransferTotalDebitFrw(amount);
    if (availableBalance < totalDebit) {
      throw new Error(
        `Insufficient wallet balance. Available to transfer: FRW ${Math.round(availableBalance).toLocaleString("en")}; required including transfer fees: FRW ${totalDebit.toLocaleString("en")}.`
      );
    }

    const recipient = await User.findOne({ email: recipientEmail })
      .select("_id email name role")
      .lean();
    if (!recipient) throw new Error("Recipient wallet was not found.");
    const referenceId = crypto.randomUUID();

    const outgoing = await recordWalletTransaction(user, {
      type: "transfer_out",
      amount: totalDebit,
      currency,
      counterpartyId: recipient?._id,
      counterpartyEmail: recipientEmail,
      description: `Transfer to ${recipientEmail}`,
      referenceType: "transfer",
      referenceId,
      metadata: {
        channel: "wallet-email-transfer",
        transferAmount: amount,
        feeRate: WALLET_TRANSFER_FEE_RATE,
        feeAmount,
        totalDebit
      }
    });

    const incoming = await recordWalletTransaction(
      {
        id: recipient?._id ? String(recipient._id) : undefined,
        email: recipientEmail,
        name: recipient?.name,
        role: recipient?.role
      },
      {
        type: "transfer_in",
        amount,
        currency,
        counterpartyId: userObjectId(user),
        counterpartyEmail: user?.email,
        description: `Transfer from ${user?.email ?? "MR Creativist user"}`,
        referenceType: "transfer",
        referenceId,
        metadata: {
          channel: "wallet-email-transfer",
          transferAmount: amount,
          feeRate: WALLET_TRANSFER_FEE_RATE,
          feeAmount,
          chargedTo: identity.email
        }
      }
    );

    await Promise.all([
      notifyTransaction(outgoing, "MR Creativist wallet transfer sent", [
        `Recipient: ${recipientEmail}`
      ]),
      notifyTransaction(incoming, "MR Creativist wallet transfer received", [
        `Sender: ${identity.email}`
      ])
    ]);

    return getWalletSnapshot(user);
  }

  if (action === "deposit") {
    amount = assertMomoAmount(amount, "deposit amount");
    const feeAmount = depositFeeFrw(amount);
    const totalCharge = assertMomoAmount(amount + feeAmount, "deposit total");
    const mobilePhone = requireMtnMobilePhone(
      body?.mobilePhone ?? body?.mobile ?? body?.phone ?? "",
      "Deposit MTN number"
    );

    const requestTransactionId = createIntouchRequestId("MRC-RCV");
    const transaction = await recordWalletTransaction(user, {
      type: "deposit",
      direction: "credit",
      amount,
      currency: "FRW",
      status: "pending",
      description: `MTN Mobile Money deposit request from ${mobilePhone}`,
      referenceType: "intouchpay",
      referenceId: requestTransactionId,
      requestTransactionId,
      mobilePhone,
      metadata: {
        provider: "intouchpay",
        method: "mtn_momo",
        action: "requestpayment",
        feeAmount, totalCharge
      }
    });

    let providerFailureRecorded = false;
    try {
      const response = await requestIntouchPayment({
        amount: totalCharge,
        mobilePhone,
        requestTransactionId
      });
      const patch = {
        providerTransactionId: providerTransaction(response),
        providerReference: providerReference(response),
        metadata: {
          provider: "intouchpay",
          method: "mtn_momo",
          action: "requestpayment",
        feeAmount, totalCharge,
          responseCode: response.code,
          responseMessage: response.message,
          response: response.data
        }
      };

      if (!isPaymentRequestAccepted(response)) {
        if (isPaymentInfrastructureError(response.message)) {
          await WalletTransaction.findByIdAndDelete(transaction._id);
        } else {
          await finalizeWalletTransaction(transaction, "failed", patch);
        }
        providerFailureRecorded = true;
        throw new Error(
          publicPaymentErrorMessage(
            response.message || "IntouchPay did not accept the deposit request."
          )
        );
      }

      const updated = await WalletTransaction.findByIdAndUpdate(
        transaction._id,
        { $set: patch },
        { returnDocument: "after" }
      );
      await notifyTransaction(
        updated,
        "MR Creativist deposit request started",
        [
          "Approve the MTN Mobile Money prompt on your phone to complete the wallet deposit."
        ]
      );

      return {
        ...(await getWalletSnapshot(user)),
        actionMessage:
          response.message ||
          "MTN payment request sent. If no popup appears, dial *182*7*1# and approve the pending transaction.",
        requestTransactionId,
        providerTransactionId: providerTransaction(response)
      };
    } catch (error) {
      if (!providerFailureRecorded) {
        const message =
          error instanceof Error
            ? error.message
            : "IntouchPay deposit request failed.";
        if (isPaymentInfrastructureError(message)) {
          await WalletTransaction.findByIdAndDelete(transaction._id);
        } else {
          await finalizeWalletTransaction(transaction, "failed", {
            metadata: {
              provider: "intouchpay",
              method: "mtn_momo",
              action: "requestpayment",
        feeAmount, totalCharge,
              error: message
            }
          });
        }
      }
      throw error;
    }
  }

  if (action === "withdraw" || action === "withdrawal") {
    amount = assertMomoAmount(amount, "withdrawal amount");
    const mobilePhone = requireMtnMobilePhone(
      body?.mobilePhone ?? body?.mobile ?? body?.phone ?? "",
      "Withdrawal MTN number"
    );
    if (amount > 10_000_000) throw new Error("Withdrawal pricing above FRW 10,000,000 is awaiting provider confirmation.");
    const totalDebit = withdrawalTotalDebitFrw(amount);
    if (availableBalance < totalDebit) {
      throw new Error(
        `Insufficient wallet balance. Balance including fees: FRW ${Math.round(availableBalance).toLocaleString("en")}.`
      );
    }
    const withdrawalSource = String(body?.source ?? "wallet").toLowerCase();
    let referralProfile = null;
    if (withdrawalSource === "referral") {
      if (amount < REFERRAL_MINIMUM_WITHDRAWAL_FRW) {
        throw new Error(
          `Minimum referral withdrawal is FRW ${REFERRAL_MINIMUM_WITHDRAWAL_FRW.toLocaleString("en")}.`
        );
      }
      referralProfile = await ReferralProfile.findOne({
        userEmail: identity.email
      })
        .select("_id unpaidCommission")
        .lean();
      const referralAvailable = Math.max(
        0,
        Number(referralProfile?.unpaidCommission ?? 0)
      );
      if (totalDebit > referralAvailable) {
        throw new Error(
          `Insufficient referral balance. Balance including fees: FRW ${Math.round(referralAvailable).toLocaleString("en")}.`
        );
      }
    }

    const fixedFee = WITHDRAWAL_FIXED_FEE_FRW;
    const feeAmount = withdrawalFeeFrw(amount);
    const netAmount = withdrawalNetFrw(amount);
    const platformFee = feeAmount - fixedFee;
    if (netAmount <= 0) {
      throw new Error(
        `Withdrawal amount is too low after withdraw fees. Balance including fees: FRW ${Math.round(availableBalance).toLocaleString("en")}.`
      );
    }
    const providerBalance = await ensureIntouchBalanceAtLeast(netAmount);

    const requestTransactionId = createIntouchRequestId("MRC-SND");
    const transaction = await recordWalletTransaction(user, {
      type: "withdrawal",
      direction: "debit",
      amount: totalDebit,
      currency: "FRW",
      status: "pending",
      description:
        body?.description ?? `MTN Mobile Money payout to ${mobilePhone}`,
      referenceType: "withdrawal",
      referenceId: requestTransactionId,
      requestTransactionId,
      mobilePhone,
      metadata: {
        provider: "intouchpay",
        method: "mtn_momo",
        action: "requestdeposit",
        platformFee, totalDebit,
        fixedFee,
        feeAmount,
        netAmount,
        providerBalanceBefore: providerBalance.balance,
        withdrawalSource
      }
    });

    let providerFailureRecorded = false;
    try {
      const response = await requestIntouchDeposit({
        amount: netAmount,
        mobilePhone,
        reason: body?.description ?? "MR Creativist wallet withdrawal",
        requestTransactionId
      });
      const patch = {
        providerTransactionId: providerTransaction(response),
        providerReference: providerReference(response),
        metadata: {
          provider: "intouchpay",
          method: "mtn_momo",
          action: "requestdeposit",
          platformFee, totalDebit,
          fixedFee,
          feeAmount,
          netAmount,
          providerBalanceBefore: providerBalance.balance,
          withdrawalSource,
          responseCode: response.code,
          responseMessage: response.message,
          response: response.data
        }
      };

      if (!isDepositCompleted(response)) {
        await finalizeWalletTransaction(transaction, "failed", patch);
        providerFailureRecorded = true;
        throw new Error(
          response.message || "IntouchPay did not complete the withdrawal."
        );
      }

      const updated = await finalizeWalletTransaction(
        transaction,
        "completed",
        patch
      );
      if (withdrawalSource === "referral" && referralProfile?._id) {
        await ReferralProfile.findByIdAndUpdate(referralProfile._id, {
          $inc: {
            unpaidCommission: -totalDebit,
            paidCommission: amount
          }
        });
      }
      await notifyTransaction(updated, "MR Creativist withdrawal sent", [
        `Mobile money number: ${mobilePhone}`
      ]);

      return {
        ...(await getWalletSnapshot(user)),
        actionMessage:
          response.message || "Withdrawal sent to MTN Mobile Money.",
        requestTransactionId,
        providerTransactionId: providerTransaction(response),
        providerReference: providerReference(response)
      };
    } catch (error) {
      if (!providerFailureRecorded) {
        await finalizeWalletTransaction(transaction, "failed", {
          metadata: {
            provider: "intouchpay",
            method: "mtn_momo",
            action: "requestdeposit",
            platformFee, totalDebit,
            fixedFee,
            feeAmount,
            netAmount,
            error:
              error instanceof Error
                ? error.message
                : "IntouchPay withdrawal failed."
          }
        });
      }
      throw error;
    }
  }

  const transactionMap = {
    purchase: {
      type: "purchase",
      status: "completed",
      description: body?.description ?? "Wallet purchase"
    },
    refund: {
      type: "refund",
      status: "completed",
      description: body?.description ?? "Wallet refund"
    }
  };

  const next = transactionMap[action];
  if (!next) throw new Error("Unsupported wallet action.");
  if (next.type === "purchase" && availableBalance < amount)
    throw new Error("Insufficient wallet balance for this purchase.");

  const transaction = await recordWalletTransaction(user, {
    ...next,
    amount,
    currency,
    description: body?.description ?? next.description,
    referenceType: "manual",
    referenceId: body?.referenceId
  });

  await notifyTransaction(
    transaction,
    `MR Creativist wallet ${transaction.type.replaceAll("_", " ")}`
  );
  return getWalletSnapshot(user);
}

function adminTransaction(transaction) {
  const item = cleanJson(transaction);

  return {
    ...publicTransaction(item),
    userEmail: item.userEmail,
    counterpartyEmail: item.counterpartyEmail,
    metadata: item.metadata ?? {}
  };
}

function adminFinanceFilter(options = {}) {
  const filter = {};
  const status = String(options.status ?? "all").toLowerCase();
  const type = String(options.type ?? "all").toLowerCase();
  const search = String(options.search ?? "").trim();

  if (status !== "all") filter.status = status;
  if (type !== "all") filter.type = type;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { userEmail: pattern },
      { counterpartyEmail: pattern },
      { description: pattern },
      { referenceId: pattern },
      { requestTransactionId: pattern },
      { providerTransactionId: pattern },
      { providerReference: pattern },
      { mobilePhone: pattern }
    ];
  }

  return filter;
}

async function financeTotals(filter) {
  // The SQL-backed model adapter intentionally supports Mongo-style filters,
  // but not aggregation pipeline operators such as `$group`. Compute these
  // small administrative totals in application code so this works with both
  // the legacy Mongo adapter and the MariaDB/PostgreSQL-compatible adapter.
  const rows = await WalletTransaction.find(filter)
    .select("currency direction status amount")
    .lean();

  const summary = {
    count: 0,
    receivedFrw: 0,
    sentFrw: 0,
    pendingFrw: 0,
    failed: 0,
    completed: 0
  };

  for (const row of rows) {
    const currency = row.currency;
    const direction = row.direction;
    const status = row.status;
    const amount = Number(row.amount ?? 0);

    summary.count += 1;
    if (status === "failed") summary.failed += 1;
    if (status === "completed") summary.completed += 1;
    if (currency !== "FRW") continue;
    if (status === "pending") summary.pendingFrw += amount;
    if (status === "completed" && direction === "credit")
      summary.receivedFrw += amount;
    if (status === "completed" && direction === "debit")
      summary.sentFrw += amount;
  }

  return summary;
}

export async function getAdminFinanceSnapshot(options = {}) {
  await connectMongoDB();

  const filter = adminFinanceFilter(options);
  const [transactions, summary] = await Promise.all([
    WalletTransaction.find(filter).sort({ createdAt: -1 }).limit(150).lean(),
    financeTotals(filter)
  ]);

  return {
    summary,
    transactions: transactions.map(adminTransaction),
    filters: {
      status: options.status ?? "all",
      type: options.type ?? "all",
      search: options.search ?? ""
    },
    updatedAt: new Date().toISOString()
  };
}

export async function getAdminIntouchBalance() {
  return getIntouchBalance();
}

export async function sendAdminPayment(adminUser, body) {
  await connectMongoDB();

  const amount = assertMomoAmount(
    Math.max(0, Number(body?.amount ?? 0)),
    "admin payout amount"
  );
  const mobilePhone = requireMtnMobilePhone(
    body?.mobilePhone ?? body?.mobile ?? body?.phone ?? "",
    "Recipient MTN number"
  );
  const recipientEmail = normalizeEmail(body?.recipientEmail ?? body?.email);
  const reason = String(
    body?.reason ?? body?.description ?? "MR Creativist admin payout"
  ).trim();
  const adminEmail = normalizeEmail(adminUser?.email);

  const providerBalance = await ensureIntouchBalanceAtLeast(amount);

  const requestTransactionId = createIntouchRequestId("MRC-ADM");
  const transaction = await recordWalletTransaction(
    {
      email: "platform@mrcreativist.local",
      name: "MR Creativist Finance",
      role: "admin"
    },
    {
      type: "admin_payout",
      direction: "debit",
      amount,
      currency: "FRW",
      status: "pending",
      counterpartyEmail: recipientEmail,
      description: reason,
      referenceType: "admin_payment",
      referenceId: requestTransactionId,
      requestTransactionId,
      mobilePhone,
      metadata: {
        provider: "intouchpay",
        method: "mtn_momo",
        action: "admin-requestdeposit",
        affectsBalance: false,
        initiatedBy: adminEmail,
        providerBalanceBefore: providerBalance.balance
      }
    }
  );

  let providerFailureRecorded = false;
  try {
    const response = await requestIntouchDeposit({
      amount,
      mobilePhone,
      reason,
      requestTransactionId
    });
    const patch = {
      providerTransactionId: providerTransaction(response),
      providerReference: providerReference(response),
      metadata: {
        provider: "intouchpay",
        method: "mtn_momo",
        action: "admin-requestdeposit",
        affectsBalance: false,
        initiatedBy: adminEmail,
        recipientEmail,
        providerBalanceBefore: providerBalance.balance,
        responseCode: response.code,
        responseMessage: response.message,
        response: response.data
      }
    };

    if (!isDepositCompleted(response)) {
      await finalizeWalletTransaction(transaction, "failed", patch);
      providerFailureRecorded = true;
      throw new Error(
        response.message || "IntouchPay did not complete the admin payment."
      );
    }

    const completed = await finalizeWalletTransaction(
      transaction,
      "completed",
      patch
    );
    const bodyMessage = transactionEmailBody({
      title: "MR Creativist payment sent",
      lines: [
        `Amount: ${money(amount, "FRW")}`,
        `Mobile money number: ${mobilePhone}`,
        `Reference: ${completed.referenceId}`
      ]
    });

    await Promise.all([
      recipientEmail
        ? sendWalletEmail(
            recipientEmail,
            "MR Creativist payment sent",
            bodyMessage.text,
            bodyMessage.html
          )
        : null,
      adminEmail
        ? sendWalletEmail(
            adminEmail,
            "Admin payment completed",
            bodyMessage.text,
            bodyMessage.html
          )
        : null
    ]);

    return adminTransaction(completed);
  } catch (error) {
    if (!providerFailureRecorded) {
      await finalizeWalletTransaction(transaction, "failed", {
        metadata: {
          provider: "intouchpay",
          method: "mtn_momo",
          action: "admin-requestdeposit",
          affectsBalance: false,
          initiatedBy: adminEmail,
          recipientEmail,
          error:
            error instanceof Error
              ? error.message
              : "IntouchPay admin payment failed."
        }
      });
    }
    throw error;
  }
}

export async function applyIntouchCallback(payload) {
  await connectMongoDB();

  const requestTransactionId = callbackRequestTransactionId(payload);
  if (!requestTransactionId) {
    throw new Error("IntouchPay callback is missing requesttransactionid.");
  }

  const transaction = await WalletTransaction.findOne({
    $or: [{ requestTransactionId }, { referenceId: requestTransactionId }]
  });

  if (!transaction) {
    throw new Error(
      `No wallet transaction found for IntouchPay request ${requestTransactionId}.`
    );
  }

  if (transaction.status === "completed") {
    await fulfillCompletedPayment(
      transaction.toObject ? transaction.toObject() : transaction
    );
    return adminTransaction(transaction);
  }

  const code = callbackCode(payload);
  const completed = isPaymentCompleted({
    code,
    ok: true,
    message: "",
    data: {},
    raw: ""
  });
  const pending = isPaymentPending({
    code,
    ok: true,
    message: "",
    data: {},
    raw: ""
  });
  if (!code) {
    throw new Error("IntouchPay callback is missing responsecode.");
  }

  const callbackTransactionId = callbackProviderTransactionId(payload);
  if (
    callbackTransactionId &&
    transaction.providerTransactionId &&
    String(transaction.providerTransactionId) !== callbackTransactionId
  ) {
    throw new Error(
      "IntouchPay callback transaction ID does not match the original payment."
    );
  }

  const status = completed ? "completed" : pending ? "pending" : "failed";
  const updated = await finalizeWalletTransaction(transaction, status, {
    providerTransactionId:
      callbackTransactionId || transaction.providerTransactionId,
    providerReference: callbackReferenceNo(payload),
    metadata: {
      ...(transaction.metadata ?? {}),
      callbackCode: code,
      callbackMessage: callbackStatusMessage(payload),
      callbackPayload: payload
    }
  });

  if (completed) {
    await fulfillCompletedPayment(
      updated.toObject ? updated.toObject() : updated
    );
  }

  const payableType = updated?.metadata?.payableType;
  const completedSubject =
    payableType === "order"
      ? "MR Creativist order payment completed"
      : payableType === "course_enrollment"
        ? "MR Creativist course payment completed"
        : "MR Creativist deposit completed";
  const failedSubject =
    payableType === "order"
      ? "MR Creativist order payment failed"
      : payableType === "course_enrollment"
        ? "MR Creativist course payment failed"
        : "MR Creativist deposit failed";

  if (!pending) {
    await notifyTransaction(
      updated,
      completed ? completedSubject : failedSubject,
      [callbackStatusMessage(payload)].filter(Boolean)
    );
  }

  return adminTransaction(updated);
}

export async function refreshIntouchTransactionStatus(referenceId) {
  await connectMongoDB();

  if (!referenceId) throw new Error("A transaction reference is required.");

  const transaction = await WalletTransaction.findOne({
    $or: [
      { requestTransactionId: referenceId },
      { referenceId },
      { providerTransactionId: referenceId },
      { providerReference: referenceId }
    ]
  });

  if (!transaction) throw new Error("Transaction not found.");
  if (transaction.status === "completed") {
    await fulfillCompletedPayment(
      transaction.toObject ? transaction.toObject() : transaction
    );
    return adminTransaction(transaction);
  }
  const statusTransactionId =
    transaction.providerTransactionId || transaction.providerReference;
  if (!transaction.requestTransactionId || !statusTransactionId) {
    throw new Error(
      "Status sync is waiting for IntouchPay to return the provider transaction ID. Use the callback or check this payment again after the MTN prompt is answered."
    );
  }

  const response = await getIntouchTransactionStatus({
    requestTransactionId: transaction.requestTransactionId,
    transactionId: statusTransactionId
  });
  const completed =
    transaction.type === "withdrawal" || transaction.type === "admin_payout"
      ? isDepositCompleted(response)
      : isPaymentCompleted(response);

  if (!completed && response.code === "1000") {
    const updated = await WalletTransaction.findByIdAndUpdate(
      transaction._id,
      {
        $set: {
          providerTransactionId:
            providerTransaction(response) || transaction.providerTransactionId,
          providerReference:
            providerReference(response) || transaction.providerReference,
          metadata: {
            ...(transaction.metadata ?? {}),
            lastStatusCode: response.code,
            lastStatusMessage: response.message,
            lastStatusResponse: response.data,
            lastStatusCheckedAt: new Date()
          }
        }
      },
      { returnDocument: "after" }
    );

    return adminTransaction(updated);
  }

  const updated = await finalizeWalletTransaction(
    transaction,
    completed ? "completed" : "failed",
    {
      providerTransactionId:
        providerTransaction(response) || transaction.providerTransactionId,
      providerReference:
        providerReference(response) || transaction.providerReference,
      metadata: {
        ...(transaction.metadata ?? {}),
        lastStatusCode: response.code,
        lastStatusMessage: response.message,
        lastStatusResponse: response.data,
        lastStatusCheckedAt: new Date()
      }
    }
  );
  if (completed) {
    await fulfillCompletedPayment(
      updated.toObject ? updated.toObject() : updated
    );
  }

  return adminTransaction(updated);
}

export async function refreshPendingIntouchTransactions(user) {
  await connectMongoDB();

  const identity = userIdentity(user);
  const pending = await WalletTransaction.find({
    userEmail: identity.email,
    status: "pending"
  })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();
  const candidates = pending
    .filter(
      (transaction) =>
        transaction.metadata?.provider === "intouchpay" &&
        transaction.requestTransactionId &&
        (transaction.providerTransactionId || transaction.providerReference)
    )
    .slice(0, 5);
  const staleWithoutProviderId = pending
    .filter(
      (transaction) =>
        transaction.metadata?.provider === "intouchpay" &&
        transaction.requestTransactionId &&
        !transaction.providerTransactionId &&
        !transaction.providerReference &&
        Date.now() - new Date(transaction.createdAt ?? 0).getTime() >
          15 * 60 * 1000
    )
    .slice(0, 10);
  let updated = 0;
  const errors = [];

  for (const transaction of staleWithoutProviderId) {
    try {
      await finalizeWalletTransaction(transaction, "failed", {
        metadata: {
          ...(transaction.metadata ?? {}),
          lastStatusCode: "missing-provider-id",
          lastStatusMessage:
            "IntouchPay did not return a provider transaction ID for this request.",
          lastStatusCheckedAt: new Date()
        }
      });
      updated += 1;
    } catch (error) {
      errors.push(
        error instanceof Error
          ? error.message
          : "Stale IntouchPay record cleanup failed."
      );
    }
  }

  for (const transaction of candidates) {
    try {
      const result = await refreshIntouchTransactionStatus(
        transaction.requestTransactionId
      );
      if (result.status !== transaction.status) updated += 1;
    } catch (error) {
      errors.push(
        error instanceof Error
          ? error.message
          : "IntouchPay status check failed."
      );
    }
  }

  return {
    checked: candidates.length + staleWithoutProviderId.length,
    updated,
    expired: staleWithoutProviderId.length,
    errors
  };
}

export async function getWorkspaceSnapshot(user, options) {
  await connectMongoDB();

  const identity = userIdentity(user);
  const pathname = options.pathname ?? rolePaths[identity.role] ?? "/dashboard";
  const title = options.title ?? "Workspace";
  const moduleName = moduleFromPath(
    pathname,
    title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  );

  const records = await WorkspaceRecord.find({
    userEmail: identity.email,
    pathname
  })
    .sort({ updatedAt: -1 })
    .limit(24);

  const latest = records[0]?.activity?.at(-1);

  return {
    pathname,
    title,
    module: moduleName,
    activity: latest?.action
      ? `${latest.action} recorded`
      : "No workspace records yet",
    records: records.map(publicWorkspaceRecord)
  };
}

export async function recordWorkspaceAction(user, body) {
  await connectMongoDB();

  const identity = userIdentity(user);
  const pathname = body.pathname ?? rolePaths[identity.role] ?? "/dashboard";
  const title = body.title ?? "Workspace";
  const moduleName = moduleFromPath(
    pathname,
    title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  );
  const action = String(body.action ?? "Update");
  const recordId = String(body.recordId ?? "");
  const actor = identity.email;

  if (recordId && isValidObjectId(recordId)) {
    const status =
      action.toLowerCase().includes("remove") ||
      action.toLowerCase().includes("archive")
        ? "archived"
        : action.toLowerCase().includes("approve")
          ? "approved"
          : action.toLowerCase().includes("complete")
            ? "completed"
            : "active";

    const editablePatch = action.toLowerCase().includes("edit")
      ? {
          ...(body.name || body.title
            ? { title: body.name ?? body.title }
            : {}),
          ...(body.description ? { description: body.description } : {}),
          ...(body.kind ? { kind: body.kind } : {}),
          ...(Array.isArray(body.tags) ? { tags: body.tags } : {}),
          ...(typeof body.amount !== "undefined"
            ? { amount: Math.max(0, Number(body.amount ?? 0)) }
            : {}),
          ...(body.currency ? { currency: body.currency } : {})
        }
      : {};

    await WorkspaceRecord.findOneAndUpdate(
      { _id: recordId, userEmail: identity.email },
      {
        $set: { status, ...editablePatch },
        $push: {
          activity: {
            action,
            actorEmail: actor,
            note: body.note ?? `${action} from workspace UI.`
          }
        }
      },
      { returnDocument: "after" }
    );

    return getWorkspaceSnapshot(user, { pathname, title, tags: body.tags });
  }

  if (
    action.toLowerCase().includes("create") ||
    action.toLowerCase().includes("add")
  ) {
    await WorkspaceRecord.create({
      userId: identity.id,
      userEmail: identity.email,
      role: identity.role,
      pathname,
      module: moduleName,
      title: body.name ?? `${title} record`,
      description:
        body.description ?? `${title} item created from the workspace.`,
      kind: body.kind ?? "record",
      status: body.status ?? "draft",
      amount: Math.max(0, Number(body.amount ?? 0)),
      currency: body.currency ?? "USD",
      tags: body.tags ?? [],
      activity: [
        {
          action,
          actorEmail: actor,
          note: body.note ?? "Created from workspace UI."
        }
      ],
      metadata: body.metadata ?? {}
    });
  } else {
    const first = await WorkspaceRecord.findOne({
      userEmail: identity.email,
      pathname
    }).sort({ updatedAt: -1 });
    if (first) {
      first.status = action.toLowerCase().includes("review")
        ? "needs_review"
        : "active";
      first.activity.push({
        action,
        actorEmail: actor,
        note: body.note ?? `${action} from workspace UI.`
      });
      await first.save();
    }
  }

  return getWorkspaceSnapshot(user, { pathname, title, tags: body.tags });
}

async function countOpenMessages(identity) {
  const filters = [];
  if (identity.id) filters.push({ receiverId: identity.id, readAt: null });
  if (!filters.length) return 0;
  return Message.countDocuments({ $or: filters });
}

async function userLearningStats(identity) {
  const enrollmentFilter = identity.id
    ? { $or: [{ userId: identity.id }, { learnerEmail: identity.email }] }
    : { learnerEmail: identity.email };
  const [enrollments, certificates, orders, uploads, openMessages] =
    await Promise.all([
      Enrollment.find(enrollmentFilter)
        .select("progressPercent certificateIssuedAt status paidAmount")
        .lean(),
      CertificateCredential.countDocuments({
        userEmail: identity.email,
        status: "issued"
      }),
      Order.countDocuments({ buyerEmail: identity.email }),
      UploadAsset.countDocuments({ userId: identity.id }),
      countOpenMessages(identity)
    ]);
  const averageProgress = enrollments.length
    ? Math.round(
        enrollments.reduce(
          (total, item) => total + Number(item.progressPercent ?? 0),
          0
        ) / enrollments.length
      )
    : 0;
  const issuedCertificates =
    certificates +
    enrollments.filter((item) => item.certificateIssuedAt).length;

  return {
    enrollments,
    averageProgress,
    issuedCertificates,
    orderCount: orders,
    uploadCount: uploads,
    openMessages
  };
}

async function instructorStats(identity) {
  const courseFilter = [];
  if (identity.id) courseFilter.push({ instructorId: identity.id });
  if (identity.name)
    courseFilter.push({
      instructorName: new RegExp(`^${escapeRegex(identity.name)}$`, "i")
    });
  const courses = courseFilter.length
    ? await Course.find({ $or: courseFilter })
        .select("_id status enrolledCount")
        .lean()
    : [];
  const courseIds = courses.map((course) => course._id);
  const [enrollments, reviewRecords] = await Promise.all([
    courseIds.length
      ? Enrollment.find({ courseId: { $in: courseIds } })
          .select("progressPercent status")
          .lean()
      : [],
    WorkspaceRecord.countDocuments({
      userEmail: identity.email,
      pathname: /^\/instructor/,
      status: "needs_review"
    })
  ]);
  const completionRate = enrollments.length
    ? Math.round(
        enrollments.reduce(
          (total, item) => total + Number(item.progressPercent ?? 0),
          0
        ) / enrollments.length
      )
    : 0;

  return {
    courseCount: courses.length,
    activeStudents: enrollments.length,
    completionRate,
    reviewRecords
  };
}

async function sellerStats(identity) {
  const productFilter = [];
  if (identity.id) productFilter.push({ sellerId: identity.id });
  if (identity.name)
    productFilter.push({
      sellerName: new RegExp(`^${escapeRegex(identity.name)}$`, "i")
    });
  const products = productFilter.length
    ? await Product.find({ $or: productFilter })
        .select("_id stock status")
        .lean()
    : [];
  const productIds = products.map((product) => product._id);
  const orders = productIds.length
    ? await Order.find({
        "items.productId": { $in: productIds },
        status: { $in: ["paid", "fulfilled", "pending"] }
      })
        .select("_id status items")
        .lean()
    : [];
  const lowStock = products.filter(
    (product) => Number(product.stock ?? 0) <= 3
  ).length;

  return { productCount: products.length, orderCount: orders.length, lowStock };
}

async function consultantStats(identity) {
  const serviceFilter = [];
  if (identity.id) serviceFilter.push({ expertId: identity.id });
  if (identity.name)
    serviceFilter.push({
      expertName: new RegExp(`^${escapeRegex(identity.name)}$`, "i")
    });
  const services = serviceFilter.length
    ? await ConsultingService.find({ $or: serviceFilter })
        .select("_id rating")
        .lean()
    : [];
  const serviceIds = services.map((service) => service._id);
  const bookings = serviceIds.length
    ? await Booking.find({ serviceId: { $in: serviceIds } })
        .select("status scheduledFor")
        .lean()
    : [];
  const upcoming = bookings.filter(
    (booking) => new Date(booking.scheduledFor).getTime() >= Date.now()
  ).length;
  const rating = services.length
    ? (
        services.reduce(
          (total, service) => total + Number(service.rating ?? 0),
          0
        ) / services.length
      ).toFixed(1)
    : "0.0";

  return {
    serviceCount: services.length,
    bookingCount: bookings.length,
    upcoming,
    rating
  };
}

async function freelancerStats(identity) {
  const profileFilter = [];
  if (identity.id) profileFilter.push({ userId: identity.id });
  if (identity.name)
    profileFilter.push({
      name: new RegExp(`^${escapeRegex(identity.name)}$`, "i")
    });
  const profiles = profileFilter.length
    ? await FreelancerProfile.find({ $or: profileFilter })
        .select("gigs completedJobs portfolioScore rating")
        .lean()
    : [];
  const gigs = profiles.reduce(
    (total, profile) => total + (profile.gigs?.length ?? 0),
    0
  );
  const completedJobs = profiles.reduce(
    (total, profile) => total + Number(profile.completedJobs ?? 0),
    0
  );
  const contracts = await WorkspaceRecord.countDocuments({
    userEmail: identity.email,
    pathname: /^\/freelancer\/contracts/
  });

  return { profileCount: profiles.length, gigs, completedJobs, contracts };
}

function revenueFromWallet(wallet, types) {
  return wallet.transactions
    .filter(
      (transaction) =>
        types.includes(transaction.type) && transaction.status === "completed"
    )
    .reduce(
      (total, transaction) =>
        total + Math.max(0, Number(transaction.amount ?? 0)),
      0
    );
}

export async function getRoleDashboardData(role, user) {
  await connectMongoDB();
  const identity = userIdentity(user);
  const wallet = await getWalletSnapshot(user);
  const referral = await ensureReferralProfile(user);
  const records = await WorkspaceRecord.find({ userEmail: identity.email })
    .sort({ updatedAt: -1 })
    .limit(6)
    .lean();
  const learning = await userLearningStats(identity);
  const metrics = {};

  if (["user", "client", "student"].includes(role)) {
    metrics["Learning progress"] = {
      value: `${learning.averageProgress}%`,
      trend: `${learning.enrollments.length} active enrollments`
    };
    metrics["Wallet balance"] = {
      value: money(wallet.balance),
      trend: `${wallet.transactions.length} ledger records`
    };
    metrics["Certificates"] = {
      value: String(learning.issuedCertificates),
      trend: `${learning.uploadCount} saved downloads/assets`
    };
    metrics["Open support"] = {
      value: String(learning.openMessages),
      trend: "Unread account messages"
    };
    metrics["Client bookings"] = {
      value: String(
        await Booking.countDocuments({ clientEmail: identity.email })
      ),
      trend: "Consulting requests and sessions"
    };
    metrics["Orders"] = {
      value: String(learning.orderCount),
      trend: "Course, product, and service purchases"
    };
  }

  if (role === "instructor") {
    const stats = await instructorStats(identity);
    metrics["Course revenue"] = {
      value: money(revenueFromWallet(wallet, ["course_earning"])),
      trend: `${stats.courseCount} courses tracked`
    };
    metrics["Active students"] = {
      value: compact(stats.activeStudents),
      trend: `${stats.reviewRecords} records need review`
    };
    metrics["Completion rate"] = {
      value: `${stats.completionRate}%`,
      trend: "Average learner progress"
    };
    metrics["Pending grading"] = {
      value: String(stats.reviewRecords),
      trend: "Assignments, quizzes, and reviews"
    };
  }

  if (role === "seller") {
    const stats = await sellerStats(identity);
    metrics["Store revenue"] = {
      value: money(revenueFromWallet(wallet, ["product_earning"])),
      trend: `${stats.productCount} products tracked`
    };
    metrics["Open orders"] = {
      value: String(stats.orderCount),
      trend: "Paid, pending, and fulfilled orders"
    };
    metrics["Conversion"] = {
      value: stats.productCount
        ? `${Math.min(100, Math.round((stats.orderCount / stats.productCount) * 10))}%`
        : "0%",
      trend: "Orders per active product"
    };
    metrics["Low stock"] = {
      value: String(stats.lowStock),
      trend: "Products at or below 3 units"
    };
  }

  if (role === "consultant") {
    const stats = await consultantStats(identity);
    metrics["Consulting revenue"] = {
      value: money(revenueFromWallet(wallet, ["consulting_earning"])),
      trend: `${stats.serviceCount} services tracked`
    };
    metrics["Bookings"] = {
      value: String(stats.bookingCount),
      trend: `${stats.upcoming} upcoming sessions`
    };
    metrics["Client rating"] = {
      value: stats.rating,
      trend: "Average consulting service rating"
    };
    metrics["Payout ready"] = {
      value: money(wallet.balance),
      trend: "Available wallet balance"
    };
  }

  if (role === "freelancer") {
    const stats = await freelancerStats(identity);
    metrics["Freelance revenue"] = {
      value: money(revenueFromWallet(wallet, ["freelance_earning"])),
      trend: `${stats.contracts} contract records`
    };
    metrics["Gigs"] = {
      value: String(stats.gigs),
      trend: `${stats.profileCount} public profiles`
    };
    metrics["Completed jobs"] = {
      value: String(stats.completedJobs),
      trend: "Profile performance"
    };
    metrics["Payout ready"] = {
      value: money(wallet.balance),
      trend: "Available wallet balance"
    };
  }

  return {
    wallet,
    referral: referral ? cleanJson(referral) : null,
    metrics,
    records: records.map(publicWorkspaceRecord)
  };
}

function certificateCode(courseSlug) {
  const stem =
    String(courseSlug ?? "mrc")
      .replace(/[^a-z0-9]+/gi, "")
      .slice(0, 4)
      .toUpperCase() || "MRC";
  return `MRC-${stem}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
}

async function uniqueCertificateCode(courseSlug) {
  let code = certificateCode(courseSlug);

  while (await CertificateCredential.exists({ verificationCode: code })) {
    code = certificateCode(courseSlug);
  }

  return code;
}

function publicCertificate(certificate) {
  const item = cleanJson(certificate);

  return {
    id: String(item._id ?? item.id),
    courseSlug: item.courseSlug,
    courseTitle: item.courseTitle,
    verificationCode: item.verificationCode,
    issuedAt: item.issuedAt ?? item.createdAt,
    template: item.template,
    status: item.status
  };
}

export async function getCertificateCredentials(user) {
  await connectMongoDB();
  const identity = userIdentity(user);

  const certificates = await CertificateCredential.find({
    userEmail: identity.email,
    status: "issued"
  })
    .sort({ issuedAt: -1 })
    .lean();

  return certificates.map(publicCertificate);
}

export async function getCertificateCourseCatalog(user) {
  await connectMongoDB();
  const identity = userIdentity(user);
  const [enrollments, learningRecords] = await Promise.all([
    Enrollment.find({ learnerEmail: identity.email })
      .select("courseId progressPercent status certificateIssuedAt")
      .lean(),
    LearningProgress.find({ learnerEmail: identity.email })
      .select("courseId progressPercent status certificateIssuedAt")
      .lean()
  ]);
  const progressByCourse = new Map();
  const courseIds = [];

  for (const record of [...enrollments, ...learningRecords]) {
    if (!record.courseId) continue;
    const id = String(record.courseId);
    const previous = progressByCourse.get(id) ?? {
      progress: 0,
      completed: false,
      certificateIssuedAt: null
    };
    const progress = Math.max(
      previous.progress,
      Number(record.progressPercent ?? 0)
    );

    progressByCourse.set(id, {
      progress,
      completed:
        previous.completed || record.status === "completed" || progress >= 100,
      certificateIssuedAt:
        previous.certificateIssuedAt ?? record.certificateIssuedAt ?? null
    });
    courseIds.push(record.courseId);
  }

  if (!courseIds.length) return [];

  const courses = await Course.find({
    _id: { $in: courseIds },
    status: { $ne: "archived" }
  }).lean();

  return courses.map((course) => {
    const normalized = normalizeCourseForCertificate(course);
    const progress = progressByCourse.get(String(course._id));

    return {
      ...normalized,
      progress: Math.max(
        Number(normalized.progress ?? 0),
        Number(progress?.progress ?? 0)
      ),
      status: progress?.completed ? "completed" : normalized.status,
      certificateIssuedAt: progress?.certificateIssuedAt
    };
  });
}

function normalizeCourseForCertificate(course) {
  const modules = course.modules ?? [];
  const lessonsCount =
    course.lessonsCount ??
    modules.reduce((total, module) => total + (module.lessons?.length ?? 0), 0);
  const totalMinutes = modules.reduce(
    (total, module) =>
      total +
      (module.lessons ?? []).reduce(
        (inner, lesson) => inner + Number(lesson.durationMinutes ?? 0),
        0
      ),
    0
  );

  return {
    id: String(course._id ?? course.id ?? course.slug),
    title: course.title,
    slug: course.slug,
    duration:
      totalMinutes > 0
        ? `${Math.max(1, Math.round(totalMinutes / 60))} hours`
        : (course.duration ?? "Self-paced"),
    progress: Number(course.progress ?? 0),
    lessons: Number(lessonsCount ?? 0),
    instructor: course.instructorName ?? "MR Creativist Instructor"
  };
}

export async function issueCertificateCredential(user, body) {
  await connectMongoDB();
  const identity = userIdentity(user);
  const courseSlug = String(body?.courseSlug ?? "").trim();
  const courseTitle = String(
    body?.courseTitle ?? body?.title ?? "MR Creativist Course"
  ).trim();

  if (!courseSlug) throw new Error("Course slug is required.");

  const course = await Course.findOne({ slug: courseSlug })
    .select(
      "_id slug title instructorName duration modules level category certificate"
    )
    .lean();
  if (course?._id) {
    const [progress, enrollment] = await Promise.all([
      LearningProgress.findOne({
        courseId: course._id,
        learnerEmail: identity.email
      })
        .select("progressPercent status")
        .lean(),
      Enrollment.findOne({ courseId: course._id, learnerEmail: identity.email })
        .select("progressPercent status")
        .lean()
    ]);
    const progressPercent = Math.max(
      Number(progress?.progressPercent ?? 0),
      Number(enrollment?.progressPercent ?? 0)
    );
    const completed =
      progress?.status === "completed" ||
      enrollment?.status === "completed" ||
      progressPercent >= 100;

    if (!completed) {
      throw new Error(
        "Complete this course before generating its certificate."
      );
    }
  }

  const existingCertificate = await CertificateCredential.findOne({
    userEmail: identity.email,
    courseSlug
  }).lean();
  if (String(existingCertificate?.status ?? "").toLowerCase() === "revoked") {
    throw new Error(
      "This credential was revoked by an administrator. Contact support before requesting another certificate."
    );
  }

  const normalizedCourse = course
    ? normalizeCourseForCertificate(course)
    : {
        duration: "Self-paced",
        lessons: 0,
        instructor: "MR Creativist Instructor"
      };
  const issuedAt = existingCertificate?.issuedAt ?? new Date();
  const verificationCode =
    existingCertificate?.verificationCode ??
    (await uniqueCertificateCode(courseSlug));
  const certificate = await CertificateCredential.findOneAndUpdate(
    { userEmail: identity.email, courseSlug },
    {
      $setOnInsert: {
        userEmail: identity.email
      },
      $set: {
        userId: identity.id,
        learnerName: identity.name ?? identity.email,
        courseId: course?._id,
        courseSlug,
        courseTitle: course?.title ?? courseTitle,
        verificationCode,
        template:
          body?.template ?? course?.certificate ?? "Professional Certificate",
        issuedAt,
        status: "issued",
        metadata: {
          source: "course-completion",
          instructor: normalizedCourse.instructor,
          hours: normalizedCourse.duration,
          lessons: `${normalizedCourse.lessons} completed`,
          level: course?.level ?? "Professional",
          category: course?.category ?? "Professional Development",
          result: "Requirements satisfied"
        }
      }
    },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true
    }
  ).lean();

  if (course?._id) {
    await Enrollment.findOneAndUpdate(
      { courseId: course._id, learnerEmail: identity.email },
      {
        certificateIssuedAt: new Date(),
        status: "completed",
        progressPercent: 100
      },
      { returnDocument: "after" }
    );
  }

  return publicCertificate(certificate);
}
