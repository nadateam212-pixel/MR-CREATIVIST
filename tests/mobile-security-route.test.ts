import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireMobileUser, find, findOne, updateOne } = vi.hoisted(() => ({ requireMobileUser: vi.fn(), find: vi.fn(), findOne: vi.fn(), updateOne: vi.fn() }));
vi.mock("@/lib/mobile-auth", () => ({ requireMobileUser }));
vi.mock("@/models/MobileSession", () => ({ default: { find, findOne, updateOne } }));
vi.mock("@/lib/env", () => ({ envBoolean: () => true }));
vi.mock("@/lib/mongo-api", () => ({
  requireMongo: vi.fn(), readJson: (request: Request) => request.json(),
  jsonOk: (body: unknown, status = 200) => Response.json(body, { status }),
  jsonError: (error: { status?: number; message?: string }) => Response.json({ error: error.message }, { status: error.status ?? 500 })
}));
import { GET, DELETE } from "@/app/api/mobile/security/route";
const headers = { Authorization: "Bearer test", "Content-Type": "application/json" };
const currentHash = createHash("sha256").update("test").digest("hex");
const active = { _id: "current", accessTokenHash: currentHash, deviceLabel: "Phone", refreshExpiresAt: new Date(Date.now() + 10000), revokedAt: null };
const request = (id: string) => new Request("https://example.test/api/mobile/security", { method: "DELETE", headers, body: JSON.stringify({ id }) });
beforeEach(() => {
  vi.resetAllMocks();
  requireMobileUser.mockResolvedValue({ id: "owner", role: "client" });
  find.mockReturnValue({ select: () => ({ sort: () => ({ limit: () => ({ lean: () => [active] }) }) }) });
});
describe("mobile session settings", () => {
  it("returns only safe device metadata and identifies the current device", async () => {
    const result = await GET(new Request("https://example.test/api/mobile/security", { headers }));
    const data = await result.json();
    expect(find).toHaveBeenCalledWith({ userId: "owner" });
    expect(data.items[0]).toMatchObject({ id: "current", current: true });
    expect(JSON.stringify(data)).not.toContain(currentHash);
  });
  it("rejects session revocation for another account", async () => {
    findOne.mockReturnValue({ lean: () => null });
    expect((await DELETE(request("foreign"))).status).toBe(404);
    expect(findOne).toHaveBeenCalledWith({ _id: "foreign", userId: "owner" });
    expect(updateOne).not.toHaveBeenCalled();
  });
  it("protects the current session and scopes revocation to the account", async () => {
    findOne.mockReturnValueOnce({ lean: () => active }).mockReturnValueOnce({ lean: () => ({ ...active, _id: "other", accessTokenHash: "different" }) });
    expect((await DELETE(request("current"))).status).toBe(422);
    expect((await DELETE(request("other"))).status).toBe(200);
    expect(updateOne).toHaveBeenCalledWith({ _id: "other", userId: "owner" }, { $set: { revokedAt: expect.any(Date) } });
  });
});
