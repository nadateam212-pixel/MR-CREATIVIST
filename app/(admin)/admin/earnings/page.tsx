import type { Metadata } from "next";
import Link from "next/link";
import {
  Banknote,
  CircleDollarSign,
  CreditCard,
  ExternalLink,
  HandCoins,
  Landmark,
  Smartphone,
  Users
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminActionMenu } from "@/components/admin/admin-action-menu";
import { connectMongoDB } from "@/lib/mongodb";
import { paymentMethodLabel } from "@/lib/billing";
import Order from "@/models/Order";
import User from "@/models/User";
import WalletTransaction from "@/models/WalletTransaction";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Earnings"
};

type LooseRecord = Record<string, unknown>;

const USER_EARNING_TYPES = [
  "course_earning",
  "course_earning_pending",
  "product_earning",
  "consulting_earning",
  "freelance_earning",
  "referral_earning"
] as const;
const SYSTEM_EARNING_TYPES = ["platform_income"] as const;
const ALL_EARNING_TYPES = [
  ...USER_EARNING_TYPES,
  ...SYSTEM_EARNING_TYPES
] as const;

function asRecord(value: unknown): LooseRecord {
  return value && typeof value === "object" ? (value as LooseRecord) : {};
}

function text(value: unknown, fallback = "") {
  return String(value ?? fallback).trim();
}

function amount(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function money(value: number, currency = "FRW") {
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2
    }).format(value);
  }

  return `FRW ${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0
  }).format(Math.round(value))}`;
}

function dateTime(value: unknown) {
  if (!value) return "Recent";
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(String(value)));
}

function earningLabel(type: unknown) {
  const labels: Record<string, string> = {
    course_earning: "Course instructor",
    course_earning_pending: "Instructor escrow",
    product_earning: "Product seller",
    consulting_earning: "Consultant",
    freelance_earning: "Freelancer",
    referral_earning: "Affiliate",
    platform_income: "Platform"
  };
  return labels[text(type)] ?? text(type, "Earning").replaceAll("_", " ");
}

function sourceKey(value: unknown) {
  const label = paymentMethodLabel(value).toLowerCase();
  if (label.includes("mtn")) return "mtn";
  if (label.includes("paypal")) return "paypal";
  if (label.includes("wallet")) return "wallet";
  return "other";
}

export default async function AdminEarningsPage() {
  await connectMongoDB();

  const earnings = (await WalletTransaction.find({
    type: { $in: ALL_EARNING_TYPES }
  })
    .sort({ createdAt: -1 })
    .limit(500)
    .lean()) as LooseRecord[];

  const orderIds = Array.from(
    new Set(
      earnings
        .filter((row) => text(row.type) === "product_earning")
        .map((row) => {
          const metadata = asRecord(row.metadata);
          return text(metadata.orderId, text(row.referenceId).split(":")[0]);
        })
        .filter(Boolean)
    )
  );
  const enrollmentIds = Array.from(
    new Set(
      earnings
        .filter((row) =>
          [
            "course_earning",
            "course_earning_pending",
            "platform_income"
          ].includes(text(row.type))
        )
        .map((row) =>
          text(
            asRecord(row.metadata).enrollmentId,
            text(row.referenceId)
          )
        )
        .filter(Boolean)
    )
  );
  const originIds = Array.from(
    new Set(
      earnings
        .map((row) => text(asRecord(row.metadata).originTransactionId))
        .filter(Boolean)
    )
  );
  const accountEmails = Array.from(
    new Set(earnings.map((row) => text(row.userEmail).toLowerCase()).filter(Boolean))
  );

  const [orders, enrollmentPurchases, originPurchases, accounts] =
    await Promise.all([
      orderIds.length
        ? Order.find({ _id: { $in: orderIds } })
            .select("_id paymentMethod paymentReference")
            .lean()
        : [],
      enrollmentIds.length
        ? WalletTransaction.find({
            type: "purchase",
            status: "completed",
            $or: [
              { referenceType: "enrollment", referenceId: { $in: enrollmentIds } },
              { "metadata.enrollmentId": { $in: enrollmentIds } }
            ]
          })
            .select(
              "_id referenceId requestTransactionId providerReference metadata"
            )
            .lean()
        : [],
      originIds.length
        ? WalletTransaction.find({ _id: { $in: originIds } })
            .select(
              "_id referenceId requestTransactionId providerReference metadata"
            )
            .lean()
        : [],
      accountEmails.length
        ? User.find({ email: { $in: accountEmails } })
            .select("name email")
            .lean()
        : []
    ]);

  const ordersById = new Map(
    orders.map((order: LooseRecord) => [text(order._id), order])
  );
  const purchasesByEnrollment = new Map<string, LooseRecord>();
  for (const purchase of enrollmentPurchases as LooseRecord[]) {
    const metadata = asRecord(purchase.metadata);
    const enrollmentId = text(
      metadata.enrollmentId,
      text(purchase.referenceId)
    );
    if (enrollmentId) purchasesByEnrollment.set(enrollmentId, purchase);
  }
  const purchasesById = new Map(
    (originPurchases as LooseRecord[]).map((purchase) => [
      text(purchase._id),
      purchase
    ])
  );
  const accountNames = new Map(
    (accounts as LooseRecord[]).map((account) => [
      text(account.email).toLowerCase(),
      text(account.name)
    ])
  );

  const rows = earnings.map((earning) => {
    const metadata = asRecord(earning.metadata);
    const orderId = text(
      metadata.orderId,
      text(earning.referenceId).split(":")[0]
    );
    const enrollmentId = text(
      metadata.enrollmentId,
      text(earning.referenceId)
    );
    const order = ordersById.get(orderId);
    const origin =
      purchasesById.get(text(metadata.originTransactionId)) ??
      purchasesByEnrollment.get(enrollmentId);
    const originMetadata = asRecord(origin?.metadata);
    const method = paymentMethodLabel(
      metadata.paymentMethod ??
        order?.paymentMethod ??
        originMetadata.paymentMethod ??
        originMetadata.provider ??
        "Other"
    );
    const email = text(earning.userEmail).toLowerCase();

    return {
      id: text(earning._id),
      type: text(earning.type),
      scope: text(earning.type) === "platform_income" ? "system" : "user",
      account: accountNames.get(email) || text(earning.userName, email),
      email,
      amount: amount(earning.amount),
      currency: text(earning.currency) === "USD" ? "USD" : "FRW",
      status: text(earning.status, "completed"),
      description: text(earning.description, earningLabel(earning.type)),
      method,
      methodKey: sourceKey(method),
      reference: text(
        origin?.providerReference ??
          origin?.requestTransactionId ??
          order?.paymentReference ??
          earning.referenceId,
        text(earning._id)
      ),
      createdAt: earning.createdAt
    };
  });

  const completed = rows.filter((row) => row.status === "completed");
  const userRows = rows.filter((row) => row.scope === "user");
  const systemRows = rows.filter((row) => row.scope === "system");
  const userTotal = completed
    .filter((row) => row.scope === "user" && row.currency === "FRW")
    .reduce((sum, row) => sum + row.amount, 0);
  const systemTotal = completed
    .filter((row) => row.scope === "system" && row.currency === "FRW")
    .reduce((sum, row) => sum + row.amount, 0);
  const pendingTotal = rows
    .filter(
      (row) =>
        row.type === "course_earning_pending" || row.status === "pending"
    )
    .reduce((sum, row) => sum + row.amount, 0);
  const sourceTotals = ["mtn", "wallet", "paypal", "other"].map((source) => ({
    source,
    amount: completed
      .filter((row) => row.currency === "FRW" && row.methodKey === source)
      .reduce((sum, row) => sum + row.amount, 0)
  }));

  return (
    <div className="content-frame space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge>Finance</Badge>
          <h1 className="mt-3 text-3xl font-black">Earnings control center</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">
            Real course, product, affiliate, service, and platform allocations,
            traced back to their originating MTN, PayPal, or wallet payment.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/payments">
            <CreditCard className="size-4" />
            Open payments
          </Link>
        </Button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "User earnings",
            value: money(userTotal),
            detail: `${userRows.length} allocation records`,
            icon: Users
          },
          {
            label: "System earnings",
            value: money(systemTotal),
            detail: `${systemRows.length} platform records`,
            icon: Landmark
          },
          {
            label: "Instructor escrow",
            value: money(pendingTotal),
            detail: "Awaiting instructor assignment or settlement",
            icon: HandCoins
          },
          {
            label: "Total allocated",
            value: money(userTotal + systemTotal),
            detail: "Completed FRW earnings",
            icon: CircleDollarSign
          }
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label}>
              <CardContent className="p-5">
                <Icon className="size-5 text-[hsl(var(--primary))]" />
                <p className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">
                  {metric.label}
                </p>
                <p className="mt-1 text-2xl font-black">{metric.value}</p>
                <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
                  {metric.detail}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {sourceTotals.map((source) => {
          const sourceMeta = {
            mtn: { label: "MTN Mobile Money", icon: Smartphone },
            wallet: { label: "Wallet", icon: Banknote },
            paypal: { label: "PayPal", icon: CreditCard },
            other: { label: "Other / legacy", icon: HandCoins }
          }[source.source]!;
          const Icon = sourceMeta.icon;
          return (
            <Card key={source.source}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">
                    {sourceMeta.label}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {money(source.amount)}
                  </p>
                </div>
                <Icon className="size-6 text-[hsl(var(--primary))]" />
              </CardContent>
            </Card>
          );
        })}
      </section>

      <EarningsTable
        title="User earnings"
        description="Amounts owned by instructors, sellers, freelancers, consultants, and affiliates."
        rows={userRows}
      />
      <EarningsTable
        title="System earnings"
        description="Platform-owned income kept separate from user balances."
        rows={systemRows}
      />
    </div>
  );
}

function EarningsTable({
  title,
  description,
  rows
}: {
  title: string;
  description: string;
  rows: Array<{
    id: string;
    type: string;
    account: string;
    email: string;
    amount: number;
    currency: string;
    status: string;
    description: string;
    method: string;
    reference: string;
    createdAt: unknown;
  }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          {description}
        </p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]">
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Account</th>
                <th className="px-3 py-3">Earning</th>
                <th className="px-3 py-3">Source</th>
                <th className="px-3 py-3">Reference</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">Amount</th>
                <th className="px-3 py-3 text-right">Bill</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[hsl(var(--border))] align-top"
                >
                  <td className="whitespace-nowrap px-3 py-4">
                    {dateTime(row.createdAt)}
                  </td>
                  <td className="px-3 py-4">
                    <p className="font-semibold">{row.account}</p>
                    <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">
                      {row.email}
                    </p>
                  </td>
                  <td className="px-3 py-4">
                    <p className="font-semibold">{earningLabel(row.type)}</p>
                    <p className="mt-1 max-w-72 text-xs text-[hsl(var(--muted-foreground))]">
                      {row.description}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4">
                    {row.method}
                  </td>
                  <td className="max-w-52 truncate px-3 py-4 font-mono text-xs">
                    {row.reference}
                  </td>
                  <td className="px-3 py-4">
                    <Badge>{row.status}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-right font-black">
                    {money(row.amount, row.currency)}
                  </td>
                  <td className="px-3 py-4 text-right">
                    <AdminActionMenu label={`Actions for ${row.description}`}>
                      <Button asChild variant="ghost" size="sm" className="w-full justify-start">
                        <Link href={`/api/admin/payments/${encodeURIComponent(row.id)}/bill`} target="_blank">
                          <ExternalLink className="size-4" />
                          View bill
                        </Link>
                      </Button>
                    </AdminActionMenu>
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-3 py-10 text-center text-[hsl(var(--muted-foreground))]"
                  >
                    No database earnings are available in this category yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
