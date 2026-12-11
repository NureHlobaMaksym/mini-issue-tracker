import { Module } from "@nestjs/common";
import { ProjectModule } from "../projects/project.module.js";
import { IssueController } from "./issue.controller.js";
import { IssueService } from "./issue.service.js";
import { IssueRepository } from "./issue.repository.js";
@Module({
  imports: [ProjectModule],
  controllers: [IssueController],
  providers: [IssueService, IssueRepository],
  exports: [IssueService],
})
export class IssueModule {}
