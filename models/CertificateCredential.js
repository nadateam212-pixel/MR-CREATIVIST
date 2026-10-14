import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("CertificateCredential", "certificatecredentials", { userId: "User", courseId: "Course" });
