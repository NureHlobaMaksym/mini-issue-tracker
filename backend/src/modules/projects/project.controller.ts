import { updateProjectSchema } from "./schemas/update-project.schema.js";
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
import { z } from "zod";
import { ProjectService } from "./project.service.js";
import { projectSchema } from "./schemas/project.schema.js";
import { pageQuerySchema } from "../issues/schemas/issue-query.schema.js";
import { FIELD_LIMITS } from "../../shared/constants/field-limits.js";
import { parse, parseId } from "../../shared/validation/parse.js";
import { validateQuery } from "../../shared/validation/query.js";
@Controller("projects")
export class ProjectController {
  constructor(
    @Inject(ProjectService)
    private service: ProjectService,
  ) {}
  @Get()
  list(
    @Req()
    request: FastifyRequest,
    @Query()
    query: unknown,
  ) {
    validateQuery(request, ["limit", "offset", "search"]);
    return this.service.list(
      request.identity!,
      parse(
        pageQuerySchema.extend({
          search: z.string().max(FIELD_LIMITS.search).optional(),
        }),
        query,
        "query",
      ),
    );
  }
  @Post()
  create(
    @Req()
    request: FastifyRequest,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    return this.service.create(request.identity!, parse(projectSchema, body));
  }
  @Get(":id")
  get(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
  ) {
    validateQuery(request);
    return this.service.get(parseId(id), request.identity!);
  }
  @Patch(":id")
  update(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    const projectId = parseId(id),
      data = parse(updateProjectSchema, body);
    return this.service.update(projectId, request.identity!, data);
  }
  @Delete(":id")
  remove(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
  ) {
    validateQuery(request);
    return this.service.remove(parseId(id), request.identity!);
  }
  @Get(":id/users")
  users(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
  ) {
    validateQuery(request);
    return this.service.users(parseId(id), request.identity!);
  }
  @Get(":id/members")
  members(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
    @Query()
    query: unknown,
  ) {
    validateQuery(request, ["limit", "offset", "search"]);
    return this.service.members(
      parseId(id),
      request.identity!,
      parse(
        pageQuerySchema.extend({
          search: z.string().max(FIELD_LIMITS.search).optional(),
        }),
        query,
        "query",
      ),
    );
  }
  @Delete(":id/members/:userId")
  removeMember(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
    @Param("userId")
    userId: string,
  ) {
    validateQuery(request);
    return this.service.removeMember(
      parseId(id),
      parseId(userId),
      request.identity!,
    );
  }
}
