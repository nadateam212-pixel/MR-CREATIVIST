import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("AccountApplication", "accountapplications", { userId: "User", reviewedBy: "User" });
