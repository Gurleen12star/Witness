import { createHash } from "node:crypto";
import { isIPv6 } from "node:net";
import type { FastifyRequest } from "fastify";

/** Who made a request, as recorded in sessions and the audit log. */
export type RequestInfo = { ip: string | null; userAgent: string | null };

export function requestInfo(request: FastifyRequest): RequestInfo {
  const userAgent = request.headers["user-agent"];
  return {
    ip: request.ip || null,
    userAgent: typeof userAgent === "string" ? userAgent.slice(0, 512) : null,
  };
}

/**
 * The address a rate limit counts against. An IPv6 user usually controls a whole /64 network, so
 * counting single addresses would let them dodge limits by changing the last half.
 */
export function ipBucket(ip: string | null): string {
  if (!ip) return "unknown";
  if (!isIPv6(ip)) return ip;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped?.[1]) return mapped[1];
  const groups = expandIPv6(ip).slice(0, 4);
  return `${groups.join(":")}::/64`;
}

function expandIPv6(ip: string): string[] {
  const [head = "", tail = ""] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const missing = ip.includes("::") ? 8 - left.length - right.length : 0;
  return [...left, ...Array<string>(missing).fill("0"), ...right].map((group) =>
    group.toLowerCase().padStart(4, "0"),
  );
}

/** A short, non-reversible stand-in for an email in rate-limit keys, which aren't personal data. */
export const emailKey = (email: string) =>
  createHash("sha256").update(email).digest("hex").slice(0, 32);
