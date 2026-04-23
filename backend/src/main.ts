/**
 * Tujuan: Bootstrap aplikasi NestJS dengan hardening dasar (CORS, header, validation, error filter).
 * Caller: Dieksekusi oleh runtime backend sebagai entrypoint service API.
 * Dependensi: AppModule, helmet, ApiErrorFilter, konfigurasi environment.
 * Main Functions: parseAllowedOrigins, bootstrap.
 * Side Effects: Membuka port HTTP, menerapkan middleware keamanan, membaca env runtime.
 */
import "reflect-metadata";
import "dotenv/config";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { ApiErrorFilter } from "./common/api-error.filter";
import { setupOpenApi } from "./common/openapi";

function parseAllowedOrigins(raw: string | undefined): boolean | string[] {
  const normalized = raw?.trim();
  const isProduction = (process.env.NODE_ENV ?? "").toLowerCase() === "production";

  if (!normalized) {
    if (isProduction) {
      throw new Error("FRONTEND_ORIGIN wajib di-set pada production.");
    }
    return true;
  }

  if (normalized === "*") {
    if (isProduction) {
      throw new Error("FRONTEND_ORIGIN='*' tidak diizinkan pada production.");
    }
    return true;
  }

  const origins = normalized
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return origins.length === 0 ? true : origins;
}

async function bootstrap() {
  const isProduction = (process.env.NODE_ENV ?? "").toLowerCase() === "production";
  const app = await NestFactory.create(AppModule, {
    cors: {
      origin: parseAllowedOrigins(process.env.FRONTEND_ORIGIN),
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id"]
    }
  });

  app.use(helmet());
  const httpAdapter = app.getHttpAdapter().getInstance?.();
  if (typeof httpAdapter?.disable === "function") {
    httpAdapter.disable("x-powered-by");
  }

  app.useGlobalFilters(new ApiErrorFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true
      }
    })
  );

  const enableSwagger =
    process.env.ENABLE_SWAGGER === "true" ||
    (process.env.ENABLE_SWAGGER === undefined && !isProduction);
  if (enableSwagger) {
    setupOpenApi(app);
  }

  const port = Number.parseInt(process.env.PORT ?? "3001", 10);
  await app.listen(Number.isNaN(port) ? 3001 : port, "0.0.0.0");
}

void bootstrap();
