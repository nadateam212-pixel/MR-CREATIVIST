import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("LearningProgress", "learningprogresses", { courseId: "Course", userId: "User" });
