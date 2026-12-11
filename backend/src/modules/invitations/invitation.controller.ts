import { Controller, Get, Inject, Param, Post, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { z } from "zod";
import { InvitationService } from "./invitation.service.js";
import { parse, parseId } from "../../shared/validation/parse.js";
import { validateQuery } from "../../shared/validation/query.js";
import { PublicRoute } from "../../shared/decorators/public-route.js";
import { TOKEN_PATTERN } from "../auth/constants/crypto-settings.js";
@Controller()
export class InvitationController {
  constructor(
    @Inject(InvitationService)
    private service: InvitationService,
  ) {}
  @Post("projects/:id/invitations")
  create(
    @Param("id")
    id: string,
    @Req()
    request: FastifyRequest,
  ) {
    validateQuery(request);
    parse(z.strictObject({}), request.body);
    return this.service.create(parseId(id), request.identity!);
  }
  @PublicRoute()
  @Get("invitations/:token")
  preview(
    @Param("token")
    token: string,
    @Req()
    request: FastifyRequest,
  ) {
    validateQuery(request);
    return this.service.preview(
      parse(z.string().regex(TOKEN_PATTERN), token, "path.token"),
    );
  }
  @Get("projects/:id/invitations/active")
  status(
    @Param("id")
    id: string,
    @Req()
    request: FastifyRequest,
  ) {
    validateQuery(request);
    return this.service.status(parseId(id), request.identity!);
  }
}
