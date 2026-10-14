import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("User", "users", { followers: "User", following: "User" });
