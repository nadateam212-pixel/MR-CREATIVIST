import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("PasswordResetToken", "passwordresettokens", { userId: "User" });
