export const WITHDRAWAL_FIXED_FEE_FRW = 300;
export const WITHDRAWAL_PERCENT_FEE = 0.015;
export const WALLET_TRANSFER_FEE_RATE = 0.05;

function wholeFrw(value: number) {
  return Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
}

export function withdrawalFeeFrw(amount: number) {
  return wholeFrw(
    WITHDRAWAL_FIXED_FEE_FRW + wholeFrw(amount) * WITHDRAWAL_PERCENT_FEE
  );
}

export function withdrawalNetFrw(amount: number) {
  const gross = wholeFrw(amount);
  return Math.max(0, gross - withdrawalFeeFrw(gross));
}

export function walletTransferFeeFrw(amount: number) {
  return wholeFrw(wholeFrw(amount) * WALLET_TRANSFER_FEE_RATE);
}

export function walletTransferTotalDebitFrw(amount: number) {
  const transferAmount = wholeFrw(amount);
  return transferAmount + walletTransferFeeFrw(transferAmount);
}
