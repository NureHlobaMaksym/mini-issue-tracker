import { Module } from "@nestjs/common";
import { IssueModule } from "../issues/issue.module.js";
import { CommentController } from "./comment.controller.js";
import { CommentService } from "./comment.service.js";
import { CommentRepository } from "./comment.repository.js";
@Module({
  imports: [IssueModule],
  controllers: [CommentController],
  providers: [CommentService, CommentRepository],
})
export class CommentModule {}
