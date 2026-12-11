import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import type { FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { AuthService } from "./auth.service.js";
import { parse } from "../../shared/validation/parse.js";
import { validateQuery } from "../../shared/validation/query.js";
import { registerSchema } from "./schemas/register.schema.js";
import { loginSchema } from "./schemas/login.schema.js";
import { PublicRoute } from "../../shared/decorators/public-route.js";
import { ApplicationSettings } from "../../config/application-settings.js";
import { APPLICATION_SETTINGS } from "../../shared/constants/injection-tokens.js";
import { TIME_UNITS } from "../../shared/constants/time-units.js";
import { FIELD_LIMITS } from "../../shared/constants/field-limits.js";
import { TOKEN_PATTERN } from "./constants/crypto-settings.js";
@Controller()
export class AuthController {
  constructor(
    @Inject(AuthService)
    private service: AuthService,
    @Inject(APPLICATION_SETTINGS)
    private settings: ApplicationSettings,
  ) {}
  private cookie(
    request: FastifyRequest,
    reply: FastifyReply,
    token: string,
    maxAge = this.settings.sessionLifetimeMs / TIME_UNITS.millisecondsPerSecond,
  ) {
    reply.header(
      "Set-Cookie",
      `${this.settings.values.SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${request.protocol === "https" ? "; Secure" : ""}`,
    );
  }
  @PublicRoute()
  @Post("auth/register")
  async register(
    @Req()
    request: FastifyRequest,
    @Res({ passthrough: true })
    reply: FastifyReply,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    const result = await this.service.register(parse(registerSchema, body));
    this.cookie(request, reply, result.token);
    return result.data;
  }
  @PublicRoute()
  @Post("auth/login")
  @HttpCode(HttpStatus.OK)
  async login(
    @Req()
    request: FastifyRequest,
    @Res({ passthrough: true })
    reply: FastifyReply,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    const result = await this.service.login(parse(loginSchema, body));
    this.cookie(request, reply, result.token);
    return result.data;
  }
  @Get("auth/me")
  me(
    @Req()
    request: FastifyRequest,
  ) {
    validateQuery(request);
    return this.service.view(request.identity!);
  }
  @Post("auth/logout")
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req()
    request: FastifyRequest,
    @Res({ passthrough: true })
    reply: FastifyReply,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    parse(z.strictObject({}), body);
    const result = await this.service.logout(request.identity!);
    this.cookie(request, reply, "", 0);
    return result;
  }
  @Patch("auth/profile")
  profile(
    @Req()
    request: FastifyRequest,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    const data = parse(
      z.strictObject({
        name: z
          .string()
          .trim()
          .min(FIELD_LIMITS.name.min)
          .max(FIELD_LIMITS.name.max),
      }),
      body,
    );
    return this.service.updateProfile(request.identity!, data.name);
  }
  @Post("invitations/accept")
  @HttpCode(HttpStatus.OK)
  accept(
    @Req()
    request: FastifyRequest,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    return this.service.accept(
      request.identity!,
      parse(z.strictObject({ token: z.string().regex(TOKEN_PATTERN) }), body)
        .token,
    );
  }
}
