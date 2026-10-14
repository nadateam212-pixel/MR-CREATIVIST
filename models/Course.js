import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("Course", "courses", { instructorId: "User" });
