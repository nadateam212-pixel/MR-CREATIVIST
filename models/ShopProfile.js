import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("ShopProfile", "shopprofiles", { ownerId: "User" });
