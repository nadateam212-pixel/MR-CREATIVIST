import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("BlogPost", "blogposts", { authorId: "User" });
