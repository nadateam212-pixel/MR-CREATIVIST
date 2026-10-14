import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("JobPost", "jobposts", { postedById: "User" });
