import { Controller, Get } from "@nestjs/common";

@Controller("api/health")
export class HealthController {
  @Get()
  ping() {
    return {
      ok: true,
      service: "gudang-backend",
      timestamp: new Date().toISOString()
    };
  }
}
