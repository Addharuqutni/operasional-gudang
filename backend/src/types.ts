/**
 * Tujuan: Menyediakan tipe request bersama (actor + requestId) untuk controller/guard.
 * Caller: Controller, guard, middleware backend.
 * Dependensi: Express Request, domain Role.
 * Main Functions: Deklarasi CurrentActor dan RequestWithActor.
 * Side Effects: Tidak ada.
 */
import type { Request as ExpressRequest } from "express";
import type { Role } from "./domain";

export interface CurrentActor {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface RequestWithActor extends ExpressRequest {
  actor?: CurrentActor;
  requestId?: string;
}
