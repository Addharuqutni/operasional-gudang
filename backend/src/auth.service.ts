import { Injectable } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import type { AuthMe } from "./domain";

@Injectable()
export class AuthService {
  constructor(private readonly store: DataStoreService) {}

  async login(email: string, password: string, ip: string): Promise<AuthMe> {

    return this.store.login(email, password, ip);
  }

  async meByToken(token: string): Promise<AuthMe> {
    return this.store.meByToken(token);
  }

  async logoutByToken(token: string, ip: string): Promise<{ ok: boolean }> {
    return this.store.logoutByToken(token, ip);
  }
}
