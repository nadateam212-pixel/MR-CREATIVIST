import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveWebsiteRoute } from "../mobile/src/navigation/websiteRoutes";

function pages(directory: string, segments: string[] = []): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return pages(join(directory, entry.name), entry.name.startsWith("(") ? segments : [...segments, entry.name]);
    if (!/^page\.(tsx|jsx|ts|js)$/.test(entry.name)) return [];
    return ["/" + segments.map((segment) => segment.startsWith("[") ? "sample-id" : segment).join("/")];
  });
}
describe("mobile website routes", () => {
  it("maps every existing website page to a registered native route", () => {
    const stack = readFileSync("mobile/src/navigation/RootNavigator.tsx", "utf8");
    const registered = new Set(Array.from(stack.matchAll(/<Stack.Screen name="([^"]+)"/g), (match) => match[1]));
    const routes = pages("app");
    expect(routes.length).toBeGreaterThan(160);
    for (const url of routes) {
      const target = resolveWebsiteRoute(url);
      expect(target, url).toBeDefined();
      expect(registered.has(target!.name), url).toBe(true);
    }
  });
  it("prioritizes static pages and maps dynamic paths with their actual parameters", () => {
    expect(resolveWebsiteRoute("/profile/edit")?.name).toBe("EditProfile");
    expect(resolveWebsiteRoute("/marketplace/categories/digital-assets")).toEqual({ name: "Category", params: { kind: "product", slug: "digital-assets" } });
    expect(resolveWebsiteRoute("/courses/design/enroll")).toEqual({ name: "CourseCheckout", params: { id: "design" } });
    expect(resolveWebsiteRoute("/instructor/courses/course-1/students")).toEqual({ name: "CourseManage", params: { id: "course-1", section: "students" } });
    expect(resolveWebsiteRoute("/verify-otp?email=learner%40example.com")?.params?.email).toBe("learner@example.com");
    expect(resolveWebsiteRoute("/verify-otp?mode=login")?.params?.purpose).toBe("login");
    expect(resolveWebsiteRoute("/register?referral=MRC-CODE")?.params?.referral).toBe("MRC-CODE");
    expect(resolveWebsiteRoute("/unknown/path")).toBeUndefined();
  });
});
