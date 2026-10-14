import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("MobileSession", "mobile_sessions", { userId: "User" });
