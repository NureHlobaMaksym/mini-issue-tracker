import { Controller, Get, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { PublicRoute } from "../../shared/decorators/public-route.js";
import { validateQuery } from "../../shared/validation/query.js";
@Controller("health")
export class HealthController {
  @PublicRoute()
  @Get()
  get(
    @Req()
    request: FastifyRequest,
  ) {
    validateQuery(request);
    return { status: "ok" };
  }
}
