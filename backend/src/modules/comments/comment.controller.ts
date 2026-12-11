import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { CommentService } from "./comment.service.js";
import { parse, parseId } from "../../shared/validation/parse.js";
import { validateQuery } from "../../shared/validation/query.js";
import { createCommentSchema } from "./schemas/create-comment.schema.js";
import { pageQuerySchema } from "../issues/schemas/issue-query.schema.js";
@Controller("issues/:id/comments")
export class CommentController {
  constructor(
    @Inject(CommentService)
    private service: CommentService,
  ) {}
  @Post()
  create(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
    @Body()
    body: unknown,
  ) {
    validateQuery(request);
    const issueId = parseId(id),
      data = parse(createCommentSchema, body);
    return this.service.create(issueId, request.identity!, data);
  }
  @Get()
  async list(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
  ) {
    validateQuery(request);
    return (await this.service.list(parseId(id), request.identity!)).items;
  }
  @Get("page")
  page(
    @Req()
    request: FastifyRequest,
    @Param("id")
    id: string,
    @Query()
    query: unknown,
  ) {
    validateQuery(request, ["limit", "offset"]);
    const issueId = parseId(id),
      pagination = parse(pageQuerySchema, query, "query");
    return this.service.list(
      issueId,
      request.identity!,
      pagination.limit,
      pagination.offset,
    );
  }
}
