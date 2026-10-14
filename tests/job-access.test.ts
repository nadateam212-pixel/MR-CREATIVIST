import { describe, expect, it } from "vitest";
import { canManageJob } from "@/lib/job-access";

describe("job ownership", () => {
  it("allows the member who posted the job", () => {
    expect(canManageJob({ postedById: "user-1" }, { id: "user-1", role: "user" })).toBe(true);
  });

  it("prevents one member from changing another member's job", () => {
    expect(canManageJob({ postedById: "user-1" }, { id: "user-2", role: "user" })).toBe(false);
  });

  it("allows administrators to moderate every job", () => {
    expect(canManageJob({ postedById: "user-1" }, { id: "admin-1", role: "admin" })).toBe(true);
  });
});
