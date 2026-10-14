import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("CourseCommunityMessage", "coursecommunitymessages", { courseId: "Course", senderId: "User", parentId: "CourseCommunityMessage" });
