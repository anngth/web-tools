/**
 * Turns a client address into a rate-limit bucket. An IPv6 host usually owns
 * a whole /64, so keying on the full address would let it rotate addresses
 * and skip the limit; IPv6 clients share one bucket per /64 instead.
 * IPv4-mapped IPv6 addresses count as the IPv4 address. Anything that is not
 * an IPv6 address (IPv4, or an unparsable peer string) is used as it is.
 *
 * Runs in Node and in the Worker, so it parses with URL instead of node:net.
 */
export function rateLimitKey(address: string): string {
  const groups = parseIpv6Groups(address.trim());
  if (groups === undefined) return address;

  const isIpv4Mapped =
    groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff;
  if (isIpv4Mapped) {
    return [groups[6] >> 8, groups[6] & 0xff, groups[7] >> 8, groups[7] & 0xff].join(".");
  }

  const prefix = groups
    .slice(0, 4)
    .map((group) => group.toString(16))
    .join(":");
  return `${prefix}::/64`;
}

function parseIpv6Groups(value: string): number[] | undefined {
  if (!value.includes(":")) return undefined;
  const bare = value.startsWith("[") && value.endsWith("]") ? value.slice(1, -1) : value;
  // Zone ids (fe80::1%eth0) are local-only and not part of the address.
  const withoutZone = bare.split("%", 1)[0];

  let hostname: string;
  try {
    hostname = new URL(`http://[${withoutZone}]/`).hostname;
  } catch {
    return undefined;
  }

  // URL serializes IPv6 in compressed form with any dotted tail in hex.
  const address = hostname.slice(1, -1);
  const halves = address.split("::");
  const left = halves[0] === "" ? [] : halves[0].split(":");
  const right = halves.length === 2 && halves[1] !== "" ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (halves.length > 2 || missing < 0 || (halves.length === 1 && missing !== 0)) {
    return undefined;
  }

  const groups = [...left, ...Array.from({ length: missing }, () => "0"), ...right].map(
    (group) => Number.parseInt(group, 16),
  );
  return groups.every((group) => Number.isInteger(group) && group >= 0 && group <= 0xffff)
    ? groups
    : undefined;
}
