import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("Gig", "gigs", { ownerId: "User" });
