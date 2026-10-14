import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("Order", "orders", { buyerId: "User" });
