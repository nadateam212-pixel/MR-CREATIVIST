import { createSqlModel } from "@/lib/sql-model";

export default createSqlModel("CourseRating", "courseratings", {
  courseId: "Course",
  userId: "User"
});
