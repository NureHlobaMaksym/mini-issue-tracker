import { Controller, Get, Inject, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { UserService } from "./user.service.js";
import { validateQuery } from "../../shared/validation/query.js";
import { LEGACY_RECORDS } from "../../shared/constants/legacy-records.js";
import { ApplicationSettings } from "../../config/application-settings.js";
import { APPLICATION_SETTINGS } from "../../shared/constants/injection-tokens.js";
@Controller("users")
export class UserController {
  constructor(
    @Inject(UserService)
    private service: UserService,
    @Inject(APPLICATION_SETTINGS)
    private settings: ApplicationSettings,
  ) {}
  @Get()
  list(
    @Req()
    request: FastifyRequest,
  ) {
    validateQuery(request);
    return this.settings.authenticate
      ? this.service.list(request.identity!.userId)
      : LEGACY_RECORDS.users;
  }
}
