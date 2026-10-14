import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("CourseLike", "courselikes", { courseId: "Course", userId: "User" });
