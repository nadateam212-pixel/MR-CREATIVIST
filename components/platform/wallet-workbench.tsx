"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Wallet
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatConvertedAmount, type SupportedCurrency } from "@/lib/currency";
import { publicPaymentErrorMessage } from "@/lib/payment-errors";
import {
  walletTransferFeeFrw,
  walletTransferTotalDebitFrw,
  depositFeeFrw,
  withdrawalTotalDebitFrw,
  withdrawalFeeFrw,
  withdrawalNetFrw
} from "@/lib/wallet-fees";
import { useUserPreferences } from "@/hooks/use-user-preferences";

type WalletTransaction = {
  id: string;
  type: string;
  amount: number;
  rawAmount?: number;
  direction?: "credit" | "debit";
  currency: string;
  status: string;
  description: string;
  counterpartyEmail?: string;
  requestTransactionId?: string;
  providerReference?: string;
  mobilePhone?: string;
  balanceAfter?: number;
  createdAt?: string;
};

type WalletSnapshot = {
  balance: number;
  pendingBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  currency: string;
  transactions: WalletTransaction[];
  actionMessage?: string;
  syncResult?: {
    checked: number;
    updated: number;
    expired: number;
    errors: string[];
  };
};

type WalletWorkbenchProps = {
  initialSnapshot?: WalletSnapshot;
  initialError?: string;
};

const fallbackSnapshot: WalletSnapshot = {
  balance: 0,
  pendingBalance: 0,
  totalEarned: 0,
  totalWithdrawn: 0,
  currency: "FRW",
  transactions: []
};

function parseMoney(value: string) {
  const parsed = Number(String(value).replace(/[,\s]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function isValidMtnPhone(value: string) {
  const digits = String(value ?? "").replace(/\D/g, "");

  return (
    /^2507[89]\d{7}$/.test(digits) ||
    /^07[89]\d{7}$/.test(digits) ||
    /^7[89]\d{7}$/.test(digits)
  );
}

function supportedCurrency(value = "USD"): SupportedCurrency {
  return value === "FRW" || value === "RWF" ? "FRW" : "USD";
}

function transactionLabel(value: string) {
  return value.replaceAll("_", " ");
}

function walletStatusMessage(value: string) {
  return publicPaymentErrorMessage(value, value).trim();
}

function isProblemStatus(value: string) {
  return /failed|unavailable|offline|temporarily|error|retry/i.test(value);
}

export function WalletWorkbench({
  initialSnapshot,
  initialError = ""
}: WalletWorkbenchProps) {
  const [wallet, setWallet] = useState<WalletSnapshot>(
    initialSnapshot ?? fallbackSnapshot
  );
  const [databaseReady, setDatabaseReady] = useState(
    Boolean(initialSnapshot) || !initialError
  );
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [depositPhone, setDepositPhone] = useState("");
  const [withdrawPhone, setWithdrawPhone] = useState("");
  const [recipient, setRecipient] = useState("");
  const [status, setStatus] = useState(walletStatusMessage(initialError));
  const [busy, setBusy] = useState("");
  const preferences = useUserPreferences();
  const displayMoney = (value: number, currency = wallet.currency) =>
    formatConvertedAmount(
      value,
      supportedCurrency(currency),
      preferences.currency,
      preferences.usdToFrw
    );
  const withdrawalAmountNumber = parseMoney(withdrawAmount);
  const withdrawalFee = withdrawalFeeFrw(withdrawalAmountNumber);
  const withdrawalNet = withdrawalNetFrw(withdrawalAmountNumber);
  const depositPrincipal = parseMoney(depositAmount);
  const transferAmountNumber = parseMoney(transferAmount);
  const transferFee = walletTransferFeeFrw(transferAmountNumber);
  const transferTotal = walletTransferTotalDebitFrw(transferAmountNumber);

  const totals = [
    {
      label: "Pending",
      value: displayMoney(wallet.pendingBalance),
      icon: Banknote
    },
    {
      label: "Earned",
      value: displayMoney(wallet.totalEarned),
      icon: ArrowDownToLine
    },
    {
      label: "Withdrawn",
      value: displayMoney(wallet.totalWithdrawn),
      icon: ArrowUpFromLine
    }
  ];

  async function refreshWallet() {
    setBusy("refresh");
    setStatus("Refreshing wallet...");
    try {
      const response = await fetch("/api/wallet?sync=intouch", {
        cache: "no-store"
      });
      const payload = await response.json();

      if (!response.ok) {
        setDatabaseReady(false);
        setStatus(
          walletStatusMessage(payload.error ?? "Wallet refresh failed.")
        );
        return;
      }

      setWallet(payload);
      setDatabaseReady(true);
      const sync = payload.syncResult;
      setStatus(
        sync?.errors?.length
          ? `MTN status check completed with ${sync.errors.length} error(s): ${sync.errors[0]}`
          : sync?.checked
            ? `MTN status checked for ${sync.checked} transaction(s); ${sync.updated} updated.`
            : "Wallet synced. No pending MTN transaction needed a status check."
      );
    } catch {
      setDatabaseReady(false);
      setStatus("Wallet refresh failed. Check the server log.");
    } finally {
      setBusy("");
    }
  }

  async function runWalletAction(
    action: string,
    amount: number,
    extra?: Record<string, string>
  ) {
    if (amount <= 0) {
      setStatus("Enter an amount greater than zero.");
      return;
    }

    if (!Number.isSafeInteger(amount)) {
      setStatus("Enter a whole FRW amount.");
      return;
    }
    if (action === "withdraw" && amount > 10_000_000) {
      setStatus("Withdrawal pricing above FRW 10,000,000 is awaiting provider confirmation.");
      return;
    }

    if (
      (action === "deposit" || action === "withdraw") &&
      !isValidMtnPhone(extra?.mobilePhone ?? "")
    ) {
      setStatus(
        "Enter a valid MTN Rwanda number, for example 078xxxxxxx or 079xxxxxxx."
      );
      return;
    }

    setBusy(action);
    setStatus("Recording transaction...");
    try {
      const response = await fetch("/api/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, amount, ...extra })
      });
      const payload = await response.json();

      if (!response.ok) {
        setDatabaseReady(!payload.degraded);
        setStatus(walletStatusMessage(payload.error ?? "Transaction failed."));
        return;
      }

      setWallet(payload);
      setDatabaseReady(true);
      setStatus(
        payload.actionMessage ??
          (action === "deposit"
            ? "Deposit request sent. If no popup appears, dial *182*7*1# and approve the pending transaction."
            : `${action} recorded in wallet ledger.`)
      );
      if (action === "deposit") {
        setDepositAmount("");
        setDepositPhone("");
      }
      if (action === "withdraw") {
        setWithdrawAmount("");
        setWithdrawPhone("");
      }
      if (action === "transfer") {
        setTransferAmount("");
        setRecipient("");
      }
    } catch {
      setDatabaseReady(false);
      setStatus("Transaction failed. Check the server log.");
    } finally {
      setBusy("");
    }
  }

  function exportWallet() {
    const blob = new Blob([JSON.stringify(wallet, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "wallet-transactions.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus("Wallet export generated.");
  }

  return (
    <div className="space-y-6">
      <section>
        <Card className="overflow-hidden border-[hsl(var(--primary))]/25">
          <CardHeader className="space-y-4 bg-[linear-gradient(135deg,hsl(var(--primary)/0.10),hsl(var(--card))_48%,hsl(var(--accent)/0.14))]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
                  Available wallet balance
                </p>
                <CardTitle className="mt-2 text-4xl">
                  {displayMoney(wallet.balance)}
                </CardTitle>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  className={
                    databaseReady
                      ? "border-[hsl(var(--primary))] text-[hsl(var(--primary))]"
                      : "border-[hsl(var(--destructive))] text-[hsl(var(--destructive))]"
                  }
                >
                  {databaseReady ? "Synced ledger" : "Ledger offline"}
                </Badge>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void refreshWallet()}
                  disabled={busy === "refresh"}
                >
                  <RefreshCw className="size-4" />
                  Sync
                </Button>
              </div>
            </div>
            {status ? (
              <div
                className={`flex min-w-0 items-start gap-3 rounded-md border p-3 text-sm ${
                  isProblemStatus(status)
                    ? "border-amber-500/35 bg-amber-500/10 text-amber-900"
                    : "border-[hsl(var(--primary))]/25 bg-[hsl(var(--primary)/0.08)] text-[hsl(var(--foreground))]"
                }`}
              >
                {isProblemStatus(status) ? (
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[hsl(var(--primary))]" />
                )}
                <p className="line-clamp-2 min-w-0 font-medium leading-6">
                  {status}
                </p>
              </div>
            ) : null}
          </CardHeader>
          <CardContent className="grid gap-4 p-6 sm:grid-cols-3">
            {totals.map((metric) => (
              <div
                key={metric.label}
                className="rounded-lg border border-[hsl(var(--border))] p-4"
              >
                <metric.icon className="mb-3 size-5 text-[hsl(var(--primary))]" />
                <p className="text-sm text-[hsl(var(--muted-foreground))]">
                  {metric.label}
                </p>
                <p className="mt-1 text-xl font-semibold">{metric.value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <CreditCard className="size-5 text-[hsl(var(--primary))]" />
              <CardTitle>Receive</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="wallet-deposit-amount">Amount in FRW</Label>
              <Input
                id="wallet-deposit-amount"
                value={depositAmount}
                onChange={(event) => setDepositAmount(event.target.value)}
                inputMode="decimal"
                placeholder="1000"
                aria-label="Deposit amount in FRW"
              />
            </div>
            <div className="relative">
              <Label htmlFor="wallet-deposit-phone" className="mb-1.5 block">
                MTN number
              </Label>
              <Smartphone className="pointer-events-none absolute left-3 top-[calc(50%+0.75rem)] size-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
              <Input
                id="wallet-deposit-phone"
                className="pl-9"
                value={depositPhone}
                onChange={(event) => setDepositPhone(event.target.value)}
                inputMode="tel"
                placeholder="078xxxxxxx"
                aria-label="MTN Mobile Money deposit phone"
              />
            </div>
            <div className="rounded-xl border p-3 text-sm">Fee: {displayMoney(depositFeeFrw(depositPrincipal), "FRW")} | Total: {displayMoney(depositPrincipal + depositFeeFrw(depositPrincipal), "FRW")}</div>
            <Button
              className="w-full"
              disabled={busy === "deposit"}
              onClick={() =>
                void runWalletAction("deposit", parseMoney(depositAmount), {
                  currency: "FRW",
                  mobilePhone: depositPhone,
                  paymentMethod: "intouch_mtn_momo"
                })
              }
            >
              <ArrowDownToLine className="size-4" />
              DEPOSIT
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Banknote className="size-5 text-[hsl(var(--primary))]" />
              <CardTitle>Withdraw</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="wallet-withdraw-amount">Amount in FRW</Label>
              <Input
                id="wallet-withdraw-amount"
                value={withdrawAmount}
                onChange={(event) => setWithdrawAmount(event.target.value)}
                inputMode="decimal"
                placeholder="1000"
                aria-label="Withdrawal amount in FRW"
              />
            </div>
            <div className="relative">
              <Label htmlFor="wallet-withdraw-phone" className="mb-1.5 block">
                MTN number
              </Label>
              <Smartphone className="pointer-events-none absolute left-3 top-[calc(50%+0.75rem)] size-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
              <Input
                id="wallet-withdraw-phone"
                className="pl-9"
                value={withdrawPhone}
                onChange={(event) => setWithdrawPhone(event.target.value)}
                inputMode="tel"
                placeholder="078xxxxxxx"
                aria-label="MTN Mobile Money withdrawal phone"
              />
            </div>
            <div className="rounded-md border border-[hsl(var(--border))] p-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[hsl(var(--muted-foreground))]">
                  Withdrawal fee
                </span>
                <span className="font-semibold">
                  {displayMoney(
                    withdrawalAmountNumber ? withdrawalFee : 0,
                    "FRW"
                  )}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-[hsl(var(--muted-foreground))]">
                  You receive
                </span>
                <span className="font-semibold">
                  {displayMoney(withdrawalNet, "FRW")}<span className="block text-xs">Total debit {displayMoney(withdrawalTotalDebitFrw(withdrawalAmountNumber), "FRW")}</span>
                </span>
              </div>
              <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
                Available to withdraw: {displayMoney(wallet.balance)}
              </p>
            </div>
            <Button
              className="w-full"
              variant="outline"
              disabled={busy === "withdraw" || withdrawalAmountNumber > 10_000_000 || (withdrawalAmountNumber > 0 && withdrawalTotalDebitFrw(withdrawalAmountNumber) > wallet.balance)}
              onClick={() =>
                void runWalletAction("withdraw", parseMoney(withdrawAmount), {
                  currency: "FRW",
                  mobilePhone: withdrawPhone
                })
              }
            >
              <ArrowUpFromLine className="size-4" />
              Send to MTN
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Send className="size-5 text-[hsl(var(--primary))]" />
              <CardTitle>Transfer</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="wallet-transfer-recipient">Recipient email</Label>
              <Input
                id="wallet-transfer-recipient"
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
                placeholder="recipient@email.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wallet-transfer-amount">Amount in FRW</Label>
              <Input
                id="wallet-transfer-amount"
                value={transferAmount}
                onChange={(event) => setTransferAmount(event.target.value)}
                inputMode="decimal"
                placeholder="1000"
              />
            </div>
            <div className="rounded-md border border-[hsl(var(--border))] p-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[hsl(var(--muted-foreground))]">
                  Transfer fees
                </span>
                <span className="font-semibold">
                  {displayMoney(transferFee, "FRW")}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-[hsl(var(--muted-foreground))]">
                  Total wallet debit
                </span>
                <span className="font-semibold">
                  {displayMoney(transferTotal, "FRW")}
                </span>
              </div>
              <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
                The recipient receives{" "}
                {displayMoney(transferAmountNumber, "FRW")}.
              </p>
            </div>
            <Button
              className="w-full"
              variant="outline"
              disabled={busy === "transfer"}
              onClick={() =>
                void runWalletAction("transfer", parseMoney(transferAmount), {
                  recipientEmail: recipient,
                  currency: "FRW"
                })
              }
            >
              <Send className="size-4" />
              Transfer
            </Button>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <Wallet className="size-5 text-[hsl(var(--primary))]" />
            <CardTitle>Transactions</CardTitle>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={exportWallet}
          >
            <Download className="size-4" />
            Export
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-left text-sm">
              <thead className="border-b border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]">
                <tr>
                  <th className="py-3 font-medium">Type</th>
                  <th className="py-3 font-medium">Description</th>
                  <th className="py-3 font-medium">Counterparty</th>
                  <th className="py-3 font-medium">Reference</th>
                  <th className="py-3 font-medium">Status</th>
                  <th className="py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[hsl(var(--border))]">
                {wallet.transactions.length ? (
                  wallet.transactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td className="py-3 font-medium capitalize">
                        {transactionLabel(transaction.type)}
                      </td>
                      <td className="py-3 text-[hsl(var(--muted-foreground))]">
                        {transaction.description}
                      </td>
                      <td className="py-3 text-[hsl(var(--muted-foreground))]">
                        {transaction.counterpartyEmail ??
                          transaction.mobilePhone ??
                          "-"}
                      </td>
                      <td className="py-3 text-xs text-[hsl(var(--muted-foreground))]">
                        {transaction.providerReference ??
                          transaction.requestTransactionId ??
                          "-"}
                      </td>
                      <td className="py-3">
                        <Badge>
                          <ShieldCheck className="mr-1 size-3" />
                          {transaction.status}
                        </Badge>
                      </td>
                      <td
                        className={`py-3 text-right font-semibold ${transaction.amount >= 0 ? "text-[hsl(var(--primary))]" : ""}`}
                      >
                        {displayMoney(transaction.amount, transaction.currency)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[hsl(var(--muted-foreground))]"
                    >
                      No wallet transactions yet. Deposit, earn, transfer, or
                      request a payout to create the first ledger entry.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
