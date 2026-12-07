import { describe, expect, it } from "vitest";
import { ipBucket } from "./request-info.js";

describe("ipBucket", () => {
  it("counts IPv4 addresses one by one", () => {
    expect(ipBucket("203.0.113.7")).toBe("203.0.113.7");
    expect(ipBucket("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });

  it("counts an IPv6 /64 network as one, however it's written", () => {
    expect(ipBucket("2401:4900:1c2a:3b4c:1:2:3:4")).toBe("2401:4900:1c2a:3b4c::/64");
    expect(ipBucket("2401:4900:1c2a:3b4c::99")).toBe("2401:4900:1c2a:3b4c::/64");
    expect(ipBucket("2401:4900::1")).toBe("2401:4900:0000:0000::/64");
  });

  it("buckets unknown addresses together", () => {
    expect(ipBucket(null)).toBe("unknown");
  });
});
