/**
 * Tujuan: Menambahkan request-id per request dan logging akses dasar untuk observability.
 * Caller: Diregistrasikan global pada AppModule via configure middleware consumer.
 * Dependensi: Logger NestJS, crypto.randomUUID, tipe Request/Response/NextFunction dari Express.
 * Main Functions: use.
 * Side Effects: Menulis log request/response, menambah header X-Request-Id pada response, mutasi req.requestId.
 */
import { Injectable, Logger, type NestMiddleware } from "@nestjs/common";
import { randomUUID } from "crypto";
import type { NextFunction, Request, Response } from "express";

interface RequestWithId extends Request {
  requestId?: string;
}

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestContextMiddleware.name);

  use(req: RequestWithId, res: Response, next: NextFunction): void {
    const incoming = req.headers["x-request-id"];
    const requestId = typeof incoming === "string" && incoming.trim().length > 0 ? incoming.trim() : randomUUID();
    const startedAt = process.hrtime.bigint();

    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);

    res.on("finish", () => {
      const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const actor = typeof req.headers.authorization === "string" ? "token" : "anonymous";

      this.logger.log(
        `[${requestId}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${elapsedMs.toFixed(1)} ms, actor=${actor})`
      );
    });

    next();
  }
}
