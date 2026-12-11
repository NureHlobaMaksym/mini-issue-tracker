import type { Identity } from "../../modules/auth/interfaces/identity.interface.js";
declare module "fastify" {
  interface FastifyRequest {
    identity: Identity | null;
  }
}
export {};
