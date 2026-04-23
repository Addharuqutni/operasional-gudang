/**
 * Tujuan: Menyediakan endpoint autentikasi (login, refresh/me, logout) untuk API gudang.
 * Caller: Client frontend melalui modul authRepository.
 * Dependensi: AuthService, actor.util, LoginDto, throttler NestJS.
 * Main Functions: login, refresh, me, logout.
 * Side Effects: Menulis login/logout log via service/store, membaca/validasi token bearer.
 */
import { Body, Controller, Get, Post, Req, UnauthorizedException } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { AuthService } from "./auth.service";
import type { RequestWithActor } from "./types";
import { resolveBearerToken, resolveClientIp } from "./common/actor.util";
import { LoginDto } from "./dto/auth.dto";
import { ERROR_CODES } from "./common/error-codes";

@Controller("api/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60000, blockDuration: 300000 } })
  @Post("login")
  login(@Body() body: LoginDto, @Req() req: RequestWithActor) {
    return this.auth.login(body.email, body.password, resolveClientIp(req));
  }

  @Post("refresh")
  refresh(@Req() req: RequestWithActor) {
    const token = resolveBearerToken(req);
    if (!token) {
      throw new UnauthorizedException({
        message: "Token otentikasi tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.auth.meByToken(token);
  }

  @Get("me")
  me(@Req() req: RequestWithActor) {
    const token = resolveBearerToken(req);
    if (!token) {
      throw new UnauthorizedException({
        message: "Token otentikasi tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.auth.meByToken(token);
  }

  @Post("logout")
  logout(@Req() req: RequestWithActor) {
    const token = resolveBearerToken(req);
    if (!token) {
      throw new UnauthorizedException({
        message: "Token otentikasi tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.auth.logoutByToken(token, resolveClientIp(req));
  }
}
