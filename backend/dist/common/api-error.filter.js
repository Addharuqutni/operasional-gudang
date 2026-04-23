"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiErrorFilter = void 0;
const common_1 = require("@nestjs/common");
function fallbackCode(status) {
    switch (status) {
        case common_1.HttpStatus.BAD_REQUEST:
            return "BAD_REQUEST";
        case common_1.HttpStatus.UNAUTHORIZED:
            return "UNAUTHORIZED";
        case common_1.HttpStatus.FORBIDDEN:
            return "FORBIDDEN";
        case common_1.HttpStatus.NOT_FOUND:
            return "NOT_FOUND";
        case common_1.HttpStatus.CONFLICT:
            return "CONFLICT";
        case common_1.HttpStatus.UNPROCESSABLE_ENTITY:
            return "VALIDATION_ERROR";
        default:
            return "INTERNAL_ERROR";
    }
}
let ApiErrorFilter = class ApiErrorFilter {
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        let status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        let message = "Terjadi kesalahan internal.";
        let code = fallbackCode(status);
        let details = undefined;
        if (exception instanceof common_1.HttpException) {
            status = exception.getStatus();
            const errorBody = exception.getResponse();
            code = fallbackCode(status);
            if (typeof errorBody === "string") {
                message = errorBody;
            }
            else if (typeof errorBody === "object" && errorBody !== null) {
                const body = errorBody;
                if (Array.isArray(body.message)) {
                    message = body.message.join(", ");
                }
                else if (typeof body.message === "string") {
                    message = body.message;
                }
                if (typeof body.code === "string") {
                    code = body.code;
                }
                if ("details" in body) {
                    details = body.details;
                }
            }
        }
        else if (exception instanceof Error) {
            if (process.env.NODE_ENV === "production") {
                message = "Terjadi kesalahan internal.";
            }
            else {
                message = exception.message;
                details = exception.stack;
            }
        }
        const payload = {
            status,
            message,
            code,
            path: request.url,
            timestamp: new Date().toISOString()
        };
        if (details !== undefined) {
            payload.details = details;
        }
        response.status(status).json(payload);
    }
};
exports.ApiErrorFilter = ApiErrorFilter;
exports.ApiErrorFilter = ApiErrorFilter = __decorate([
    (0, common_1.Catch)()
], ApiErrorFilter);
