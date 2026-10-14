import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("WalletTransaction", "wallettransactions", { userId: "User", counterpartyId: "User" });
