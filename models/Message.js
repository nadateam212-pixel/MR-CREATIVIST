import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("Message", "messages", { senderId: "User", receiverId: "User" });
