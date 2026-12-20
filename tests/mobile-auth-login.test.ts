import { beforeEach, describe, expect, it, vi } from "vitest";

const { findOne, updateOne, compare, sendOtp, issueSession, rateLimit } = vi.hoisted(() => ({
  findOne: vi.fn(), updateOne: vi.fn(), compare: vi.fn(), sendOtp: vi.fn(), issueSession: vi.fn(), rateLimit: vi.fn()
}));
vi.mock("@/models/User", () => ({ default: { findOne, updateOne } }));
vi.mock("bcryptjs", () => ({ default: { compare } }));
vi.mock("@/lib/auth-otp", () => ({ createAndSendAuthOtp: sendOtp }));
vi.mock("@/lib/mobile-auth", () => ({ issueMobileSession: issueSession }));
vi.mock("@/lib/env", () => ({ envBoolean: () => true }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit }));
vi.mock("@/lib/mongo-api", () => ({
  requireMongo: vi.fn(),
  readJson: (request: Request) => request.json(),
  jsonOk: (body: unknown, status = 200) => Response.json(body, { status }),
  jsonError: (error: Error) => Response.json({ error: error.message }, { status: 500 })
}));
import { POST } from "@/app/api/mobile/auth/login/route";

const account = { _id: "user", email: "creator@example.test", name: "Creator", passwordHash: "hashed", role: "client", accountStatus: "active" };
function loginRequest(requestOtp?: boolean) {
  return new Request("https://mrcreativist.ca/api/mobile/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: account.email, password: "Password1", requestOtp }) });
}
beforeEach(() => {
  vi.resetAllMocks();
  rateLimit.mockReturnValue({ success: true });
  compare.mockResolvedValue(true);
  findOne.mockReturnValue({ select: () => ({ lean: () => account }) });
  sendOtp.mockResolvedValue({ delivery: { ok: true } });
  issueSession.mockResolvedValue({ accessToken: "test-access", refreshToken: "test-refresh", user: account });
});
describe("mobile login verification", () => {
  it("requires email OTP before issuing a new-client session when login OTP is configured", async () => {
    const response = await POST(loginRequest(true));
    expect(await response.json()).toMatchObject({ pendingVerification: true });
    expect(sendOtp).toHaveBeenCalledWith(account.email, "login", expect.any(Object));
    expect(issueSession).not.toHaveBeenCalled();
  });
  it("preserves the previous mobile API contract for older clients", async () => {
    const response = await POST(loginRequest());
    expect(await response.json()).toMatchObject({ accessToken: "test-access" });
    expect(sendOtp).not.toHaveBeenCalled();
    expect(issueSession).toHaveBeenCalled();
  });
  it("rejects a wrong password without sending an OTP", async () => {
    compare.mockResolvedValue(false);
    expect((await POST(loginRequest(true))).status).toBe(401);
    expect(sendOtp).not.toHaveBeenCalled();
  });
});
