import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("Enrollment", "enrollments", { courseId: "Course", userId: "User" });
