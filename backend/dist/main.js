"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
require("dotenv/config");
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const helmet_1 = require("helmet");
const app_module_1 = require("./app.module");
const api_error_filter_1 = require("./common/api-error.filter");
const openapi_1 = require("./common/openapi");
function parseAllowedOrigins(raw) {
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
    const app = await core_1.NestFactory.create(app_module_1.AppModule, {
        cors: {
            origin: parseAllowedOrigins(process.env.FRONTEND_ORIGIN),
            methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
            exposedHeaders: ["X-Request-Id"]
        }
    });
    app.use((0, helmet_1.default)());
    const httpAdapter = app.getHttpAdapter().getInstance?.();
    if (typeof httpAdapter?.disable === "function") {
        httpAdapter.disable("x-powered-by");
    }
    app.useGlobalFilters(new api_error_filter_1.ApiErrorFilter());
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
            enableImplicitConversion: true
        }
    }));
    const enableSwagger = process.env.ENABLE_SWAGGER === "true" ||
        (process.env.ENABLE_SWAGGER === undefined && !isProduction);
    if (enableSwagger) {
        (0, openapi_1.setupOpenApi)(app);
    }
    const port = Number.parseInt(process.env.PORT ?? "3001", 10);
    await app.listen(Number.isNaN(port) ? 3001 : port, "0.0.0.0");
}
void bootstrap();
