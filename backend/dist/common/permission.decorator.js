"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequireAnyPermission = exports.RequireAllPermissions = exports.PERMISSION_RULE_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.PERMISSION_RULE_KEY = "permission_rule";
const RequireAllPermissions = (...permissions) => (0, common_1.SetMetadata)(exports.PERMISSION_RULE_KEY, {
    allOf: permissions
});
exports.RequireAllPermissions = RequireAllPermissions;
const RequireAnyPermission = (...permissions) => (0, common_1.SetMetadata)(exports.PERMISSION_RULE_KEY, {
    anyOf: permissions
});
exports.RequireAnyPermission = RequireAnyPermission;
