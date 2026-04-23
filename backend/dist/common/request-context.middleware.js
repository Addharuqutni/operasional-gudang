"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var RequestContextMiddleware_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestContextMiddleware = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
let RequestContextMiddleware = RequestContextMiddleware_1 = class RequestContextMiddleware {
    constructor() {
        this.logger = new common_1.Logger(RequestContextMiddleware_1.name);
    }
    use(req, res, next) {
        const incoming = req.headers["x-request-id"];
        const requestId = typeof incoming === "string" && incoming.trim().length > 0 ? incoming.trim() : (0, crypto_1.randomUUID)();
        const startedAt = process.hrtime.bigint();
        req.requestId = requestId;
        res.setHeader("X-Request-Id", requestId);
        res.on("finish", () => {
            const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
            const actor = typeof req.headers.authorization === "string" ? "token" : "anonymous";
            this.logger.log(`[${requestId}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${elapsedMs.toFixed(1)} ms, actor=${actor})`);
        });
        next();
    }
};
exports.RequestContextMiddleware = RequestContextMiddleware;
exports.RequestContextMiddleware = RequestContextMiddleware = RequestContextMiddleware_1 = __decorate([
    (0, common_1.Injectable)()
], RequestContextMiddleware);
