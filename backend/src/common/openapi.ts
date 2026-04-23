/**
 * Tujuan: Menginisialisasi dokumentasi OpenAPI/Swagger untuk kontrak API backend.
 * Caller: main.bootstrap saat startup aplikasi.
 * Dependensi: @nestjs/swagger DocumentBuilder/SwaggerModule dan instance Nest app.
 * Main Functions: setupOpenApi.
 * Side Effects: Menyajikan endpoint docs (`/api/docs`, `/api/docs-json`) saat diaktifkan.
 */
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

export function setupOpenApi(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle("Gudang API")
    .setDescription("API operasional gudang: auth, master data, inventory, opname, approval, audit, reports.")
    .setVersion("1.0.0")
    .addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "UUID Token" }, "bearer")
    .addGlobalParameters({
      name: "X-Request-Id",
      in: "header",
      required: false,
      schema: { type: "string" },
      description: "Correlation ID untuk trace request."
    })
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document, {
    customSiteTitle: "Gudang API Docs",
    swaggerOptions: {
      persistAuthorization: true
    }
  });
}
