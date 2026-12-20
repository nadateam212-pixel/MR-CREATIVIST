export const WITHDRAWAL_FIXED_FEE_FRW = 300;
export const WALLET_TRANSFER_FEE_RATE = 0;

export function depositFeeFrw(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (amount <= 1000) return 15;
  if (amount <= 10000) return 100;
  return 100 + 100 * Math.ceil(Math.log10(amount / 10000));
}

export function withdrawalFeeFrw(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) return 0;
  let fee: number;
  if (amount <= 10_000) fee = 300 + amount * 0.0005;
  else if (amount <= 100_000) fee = 305 + (amount - 10_000) * (195 / 90_000);
  else if (amount <= 1_000_000) fee = 500 + (amount - 100_000) * (3500 / 900_000);
  else fee = 4000 + (amount - 1_000_000) * (2000 / 9_000_000);
  return Math.ceil(fee);
}

export function withdrawalNetFrw(amount: number) {
  return Number.isFinite(amount) && amount > 0 && amount <= 10_000_000 ? amount : 0;
}

export function withdrawalTotalDebitFrw(amount: number) {
  return withdrawalNetFrw(amount) + withdrawalFeeFrw(amount);
}

export function walletTransferFeeFrw(_amount: number) { return 0; }

export function walletTransferTotalDebitFrw(amount: number) {
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
}
