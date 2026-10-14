import { describe, expect, it } from "vitest";
import {
  walletTransferFeeFrw,
  walletTransferTotalDebitFrw,
  withdrawalFeeFrw,
  withdrawalNetFrw
} from "@/lib/wallet-fees";

describe("wallet fees", () => {
  it("charges FRW 300 plus 1.5% for withdrawals", () => {
    expect(withdrawalFeeFrw(10_000)).toBe(450);
    expect(withdrawalNetFrw(10_000)).toBe(9_550);
  });

  it("does not allow a negative withdrawal payout", () => {
    expect(withdrawalNetFrw(300)).toBe(0);
  });

  it("charges the sender 5% while preserving the recipient amount", () => {
    expect(walletTransferFeeFrw(10_000)).toBe(500);
    expect(walletTransferTotalDebitFrw(10_000)).toBe(10_500);
  });
});
