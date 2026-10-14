import { createSqlModel } from "@/lib/sql-model";
export default createSqlModel("Booking", "bookings", { serviceId: "ConsultingService", userId: "User" });
