import { requireMongo } from "@/lib/mongo-api";
import AccountDeletionRequest from "@/models/AccountDeletionRequest";
export default async function AdminAccountDeletionPage() {
  await requireMongo();
  const requests = await AccountDeletionRequest.find({}).sort({ createdAt: -1 }).lean();
  return <main className="space-y-3"><h1 className="text-2xl font-black">Account deletion requests</h1><p className="text-sm">Review the verified account requests and contact the account owner to complete deletion and applicable record retention.</p>{requests.map((item: { _id: string; email: string; reason: string; status: string; requestedAt: string }) => <article key={item._id} className="rounded-xl border p-4"><p className="font-bold">{item.email}</p><p className="text-sm">{item.reason}</p><p className="text-xs">{item.status} · {item.requestedAt}</p></article>)}</main>;
}
