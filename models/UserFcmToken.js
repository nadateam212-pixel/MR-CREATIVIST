import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("UserFcmToken", "userfcmtokens", { userId: "User" });
