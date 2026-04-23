"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequireAnyRole = exports.ROLE_RULE_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.ROLE_RULE_KEY = "role_rule";
const RequireAnyRole = (...roles) => (0, common_1.SetMetadata)(exports.ROLE_RULE_KEY, {
    anyOf: roles
});
exports.RequireAnyRole = RequireAnyRole;
