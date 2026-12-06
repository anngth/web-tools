import { describe, expect, it } from "vitest";
import { rateLimitKey } from "./rate-limit-key.ts";

describe("rateLimitKey", () => {
  it("keeps IPv4 addresses as they are", () => {
    expect(rateLimitKey("203.0.113.7")).toBe("203.0.113.7");
  });

  it("puts addresses in the same IPv6 /64 in one bucket", () => {
    const first = rateLimitKey("2001:db8:1:2:aaaa:bbbb:cccc:dddd");
    const second = rateLimitKey("2001:db8:1:2::1");
    expect(first).toBe("2001:db8:1:2::/64");
    expect(second).toBe(first);
  });

  it("keeps different IPv6 /64s apart", () => {
    expect(rateLimitKey("2001:db8:1:2::1")).not.toBe(rateLimitKey("2001:db8:1:3::1"));
  });

  it("normalizes spelling, brackets and zone ids", () => {
    expect(rateLimitKey("[2001:DB8:0:0::5]")).toBe("2001:db8:0:0::/64");
    expect(rateLimitKey("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
  });

  it("treats IPv4-mapped IPv6 as the IPv4 address", () => {
    expect(rateLimitKey("::ffff:198.51.100.4")).toBe("198.51.100.4");
    expect(rateLimitKey("::ffff:c633:6404")).toBe("198.51.100.4");
  });

  it("passes through values that are not IP addresses", () => {
    expect(rateLimitKey("unix-socket")).toBe("unix-socket");
    expect(rateLimitKey("not:an:address::zz")).toBe("not:an:address::zz");
  });
});
