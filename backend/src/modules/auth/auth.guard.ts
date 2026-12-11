import { ERROR_CODES } from "../../shared/constants/error-codes.js";
import {
  CanActivate,
  HttpStatus,
  Inject,
  Injectable,
  type ExecutionContext,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { FastifyRequest, FastifyReply } from "fastify";
import { AuthService } from "./auth.service.js";
import { ApiError } from "../../shared/errors/api-error.js";
import { APPLICATION_SETTINGS } from "../../shared/constants/injection-tokens.js";
import { ApplicationSettings } from "../../config/application-settings.js";
import { ROUTE_METADATA } from "./constants/route-metadata.js";
import { LEGACY_RECORDS } from "../../shared/constants/legacy-records.js";
import { TIME_UNITS } from "../../shared/constants/time-units.js";
@Injectable()
export class AuthGuard implements CanActivate {
  private attempts = new Map<
    string,
    {
      count: number;
      until: number;
    }
  >();
  constructor(
    @Inject(AuthService)
    private auth: AuthService,
    @Inject(Reflector)
    private reflector: Reflector,
    @Inject(APPLICATION_SETTINGS)
    private settings: ApplicationSettings,
  ) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<FastifyRequest>(),
      reply = context.switchToHttp().getResponse<FastifyReply>();
    reply.header("Cache-Control", "no-store");
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      ROUTE_METADATA.public,
      [context.getHandler(), context.getClass()],
    );
    const writes = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    if (
      this.settings.authenticate &&
      writes &&
      request.headers.origin &&
      !this.settings.values.ALLOWED_ORIGINS.split(",").includes(
        request.headers.origin,
      )
    )
      throw new ApiError(
        HttpStatus.FORBIDDEN,
        ERROR_CODES.ORIGIN_REJECTED,
        "Запит із цього сайту заборонений.",
      );
    if (
      ["register", "login"].includes(context.getHandler().name) &&
      context.getClass().name === "AuthController"
    ) {
      const now = Date.now();
      for (const [key, value] of this.attempts)
        if (value.until < now) this.attempts.delete(key);
      const attempt = this.attempts.get(request.ip) ?? {
        count: 0,
        until:
          now +
          this.settings.values.AUTH_WINDOW_SECONDS *
            TIME_UNITS.millisecondsPerSecond,
      };
      attempt.count++;
      this.attempts.set(request.ip, attempt);
      if (attempt.count > this.settings.values.AUTH_MAX_ATTEMPTS) {
        reply.header("Retry-After", this.settings.values.AUTH_WINDOW_SECONDS);
        throw new ApiError(
          HttpStatus.TOO_MANY_REQUESTS,
          ERROR_CODES.RATE_LIMITED,
          "Забагато спроб. Спробуйте пізніше.",
        );
      }
    }
    if (isPublic) return true;
    if (!this.settings.authenticate) {
      request.identity = {
        userId: LEGACY_RECORDS.actorId,
        workspaceId: LEGACY_RECORDS.workspaceId,
        sessionHash: "",
      };
      return true;
    }
    const cookie = this.settings.values.SESSION_COOKIE;
    const token =
      request.headers.cookie
        ?.split(";")
        .map((value) => value.trim())
        .find((value) => value.startsWith(`${cookie}=`))
        ?.slice(cookie.length + 1) ?? "";
    const identity = await this.auth.identity(token);
    if (!identity)
      throw new ApiError(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.AUTHENTICATION_REQUIRED,
        "Увійдіть у свій обліковий запис.",
      );
    request.identity = identity;
    return true;
  }
}
