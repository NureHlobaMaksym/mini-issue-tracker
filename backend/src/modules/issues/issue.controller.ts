import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { IssueService } from "./issue.service.js";
import { parse, parseId } from "../../shared/validation/parse.js";
import { validateQuery } from "../../shared/validation/query.js";
import { createIssueSchema } from "./schemas/create-issue.schema.js";
import { updateIssueSchema } from "./schemas/update-issue.schema.js";
import { updateStatusSchema } from "./schemas/update-status.schema.js";
import {
  issuePageQuerySchema,
  issueQuerySchema,
} from "./schemas/issue-query.schema.js";
import { APPLICATION_SETTINGS } from "../../shared/constants/injection-tokens.js";
import { ApplicationSettings } from "../../config/application-settings.js";
import { LEGACY_RECORDS } from "../../shared/constants/legacy-records.js";
import { validationError } from "../../shared/errors/api-error.js";
@Controller()
export class IssueController {
  constructor(
    @Inject(IssueService)
    private service: IssueService,
    @Inject(APPLICATION_SETTINGS)
    private settings: ApplicationSettings,
  ) {}
  private project(value?: string) {
    if (value) return parseId(value);
    if (!this.settings.authenticate) return LEGACY_RECORDS.projectId;
    throw validationError("Оберіть проєкт.", "path.projectId");
  }
  @Post(["issues", "projects/:projectId/issues"])
  create(
    @Req()
    request: FastifyRequest,
    @Param("projectId")
    projectId: string | undefined,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    return this.service.create(
      this.project(projectId),
      request.identity!,
      parse(createIssueSchema, body),
    );
  }
  @Get(["issues", "projects/:projectId/issues"])
  async list(
    @Req()
    request: FastifyRequest,
    @Param("projectId")
    projectId: string | undefined,
    @Query()
    query: unknown,
  ) {
    validateQuery(request, ["status", "priority"]);
    return (
      await this.service.list(
        this.project(projectId),
        request.identity!,
        parse(issueQuerySchema, query, "query"),
      )
    ).items;
  }
  @Get(["issues/page", "projects/:projectId/issues/page"])
  page(
    @Req()
    request: FastifyRequest,
    @Param("projectId")
    projectId: string | undefined,
    @Query()
    query: unknown,
  ) {
    validateQuery(request, ["status", "priority", "search", "limit", "offset"]);
    return this.service.list(
      this.project(projectId),
      request.identity!,
      parse(issuePageQuerySchema, query, "query"),
    );
  }
  @Get(["issues/statistics", "projects/:projectId/issues/statistics"])
  statistics(
    @Req()
    request: FastifyRequest,
    @Param("projectId")
    projectId: string | undefined,
  ) {
    validateQuery(request);
    return this.service.statistics(this.project(projectId), request.identity!);
  }
  @Get("issues/:id")
  get(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
  ) {
    validateQuery(request);
    return this.service.get(parseId(id), request.identity!);
  }
  @Patch("issues/:id")
  update(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    const issueId = parseId(id),
      data = parse(updateIssueSchema, body);
    return this.service.update(issueId, request.identity!, data);
  }
  @Patch("issues/:id/status")
  status(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    const issueId = parseId(id),
      data = parse(updateStatusSchema, body);
    return this.service.setStatus(issueId, request.identity!, data.status);
  }
  @Delete("issues/:id")
  remove(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
  ) {
    validateQuery(request);
    return this.service.remove(parseId(id), request.identity!);
  }
}
