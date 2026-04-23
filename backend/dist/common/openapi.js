"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupOpenApi = setupOpenApi;
const swagger_1 = require("@nestjs/swagger");
function setupOpenApi(app) {
    const config = new swagger_1.DocumentBuilder()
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
    const document = swagger_1.SwaggerModule.createDocument(app, config);
    swagger_1.SwaggerModule.setup("api/docs", app, document, {
        customSiteTitle: "Gudang API Docs",
        swaggerOptions: {
            persistAuthorization: true
        }
    });
}
