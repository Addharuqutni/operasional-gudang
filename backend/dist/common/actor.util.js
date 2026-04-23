"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coerceRole = coerceRole;
exports.resolveRoleFromRequest = resolveRoleFromRequest;
exports.resolveUsernameFromRequest = resolveUsernameFromRequest;
exports.resolveClientIp = resolveClientIp;
exports.resolveBearerToken = resolveBearerToken;
const KNOWN_ROLES = ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"];
function asSingleHeaderValue(value) {
    if (Array.isArray(value)) {
        return value[0];
    }
    return value;
}
function isRecord(value) {
    return typeof value === "object" && value !== null;
}
function coerceRole(raw) {
    if (typeof raw === "string" && KNOWN_ROLES.includes(raw)) {
        return raw;
    }
    return null;
}
function resolveRoleFromRequest(req) {
    const fromHeaders = asSingleHeaderValue(req.headers["x-user-role"]) ?? asSingleHeaderValue(req.headers["x-role"]);
    const fromQuery = typeof req.query.role === "string" ? req.query.role : undefined;
    const fromBody = isRecord(req.body) && typeof req.body.role === "string" ? req.body.role : undefined;
    return coerceRole(fromHeaders ?? fromQuery ?? fromBody) ?? undefined;
}
function resolveUsernameFromRequest(req) {
    const fromHeaders = asSingleHeaderValue(req.headers["x-user-name"]) ?? asSingleHeaderValue(req.headers["x-name"]);
    if (fromHeaders?.trim()) {
        return fromHeaders.trim();
    }
    if (isRecord(req.body) && typeof req.body.username === "string" && req.body.username.trim()) {
        return req.body.username.trim();
    }
    return undefined;
}
function resolveClientIp(req) {
    const forwardedFor = asSingleHeaderValue(req.headers["x-forwarded-for"]);
    if (forwardedFor && forwardedFor.trim()) {
        return forwardedFor.split(",")[0]?.trim() ?? "127.0.0.1";
    }
    return req.socket.remoteAddress ?? "127.0.0.1";
}
function resolveBearerToken(req) {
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
