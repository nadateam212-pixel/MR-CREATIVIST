import { describe, expect, it } from "vitest";
import nextConfig from "../next.config.js";

describe("DirectAdmin reverse-proxy configuration", () => {
  it("allows Server Actions only from the public MR Creativist origins", () => {
    expect(nextConfig.experimental?.serverActions?.allowedOrigins).toEqual([
      "mrcreativist.ca",
      "www.mrcreativist.ca"
    ]);
  });
});
