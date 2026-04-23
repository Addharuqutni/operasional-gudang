import type { Request } from "express";
import type { Role } from "../domain";

const KNOWN_ROLES: Role[] = ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"];

function asSingleHeaderValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function coerceRole(raw: unknown): Role | null {
  if (typeof raw === "string" && KNOWN_ROLES.includes(raw as Role)) {
    return raw as Role;
  }
  return null;
}

export function resolveRoleFromRequest(req: Request): Role | undefined {
  const fromHeaders = asSingleHeaderValue(req.headers["x-user-role"]) ?? asSingleHeaderValue(req.headers["x-role"]);
  const fromQuery = typeof req.query.role === "string" ? req.query.role : undefined;
  const fromBody = isRecord(req.body) && typeof req.body.role === "string" ? req.body.role : undefined;
  return coerceRole(fromHeaders ?? fromQuery ?? fromBody) ?? undefined;
}

export function resolveUsernameFromRequest(req: Request): string | undefined {
  const fromHeaders = asSingleHeaderValue(req.headers["x-user-name"]) ?? asSingleHeaderValue(req.headers["x-name"]);
  if (fromHeaders?.trim()) {
    return fromHeaders.trim();
  }
  if (isRecord(req.body) && typeof req.body.username === "string" && req.body.username.trim()) {
    return req.body.username.trim();
  }
  return undefined;
}

export function resolveClientIp(req: Request): string {
  const forwardedFor = asSingleHeaderValue(req.headers["x-forwarded-for"]);
  if (forwardedFor && forwardedFor.trim()) {
    return forwardedFor.split(",")[0]?.trim() ?? "127.0.0.1";
  }
  return req.socket.remoteAddress ?? "127.0.0.1";
}

export function resolveBearerToken(req: Request): string | undefined {
  const authHeader = asSingleHeaderValue(req.headers.authorization);
  if (!authHeader) {
    return undefined;
  }

  const [scheme, token] = authHeader.split(" ");
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    return undefined;
  }

  const trimmed = token.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
