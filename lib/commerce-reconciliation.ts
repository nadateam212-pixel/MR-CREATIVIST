import { connectMongoDB } from "@/lib/mongodb";
import {
  fulfillCompletedPayment,
  markOrderPaid
} from "@/lib/payment-finalization";
import Order from "@/models/Order";
import WalletTransaction from "@/models/WalletTransaction";

type ReconciliationError = {
  id: string;
  kind: "payment" | "order";
  message: string;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export async function reconcileCommerce() {
  await connectMongoDB();

  const [completedTransactions, paidOrders] = await Promise.all([
    WalletTransaction.find({ status: "completed" })
      .select(
        "_id userId userEmail amount currency status type direction referenceType referenceId requestTransactionId providerReference providerTransactionId metadata"
      )
      .lean(),
    Order.find({ status: { $in: ["paid", "fulfilled"] } })
      .select("_id status paidAt")
      .lean()
  ]);

  const payableTransactions = completedTransactions.filter((transaction) => {
    const metadata = asRecord(transaction.metadata);
    return (
      metadata.payableType === "course_enrollment" ||
      metadata.payableType === "order" ||
      transaction.referenceType === "order"
    );
  });

  const errors: ReconciliationError[] = [];
  let fulfilledPayments = 0;
  let reconciledOrders = 0;

  for (const transaction of payableTransactions) {
    try {
      await fulfillCompletedPayment(transaction);
      fulfilledPayments += 1;
    } catch (error) {
      errors.push({
        id: String(transaction._id),
        kind: "payment",
        message: errorMessage(error)
      });
    }
  }

  for (const order of paidOrders) {
    try {
      await markOrderPaid(String(order._id));
      reconciledOrders += 1;
    } catch (error) {
      errors.push({
        id: String(order._id),
        kind: "order",
        message: errorMessage(error)
      });
    }
  }

  return {
    ok: errors.length === 0,
    scannedCompletedPayments: completedTransactions.length,
    payablePayments: payableTransactions.length,
    fulfilledPayments,
    paidOrders: paidOrders.length,
    reconciledOrders,
    errors
  };
}
