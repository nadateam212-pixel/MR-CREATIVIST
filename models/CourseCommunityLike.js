import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("CourseCommunityLike", "coursecommunitylikes", { courseId: "Course", messageId: "CourseCommunityMessage", userId: "User" });
