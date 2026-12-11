import { Module } from "@nestjs/common";
import { ProjectModule } from "../projects/project.module.js";
import { InvitationService } from "./invitation.service.js";
import { InvitationRepository } from "./invitation.repository.js";
import { InvitationController } from "./invitation.controller.js";
@Module({
  imports: [ProjectModule],
  controllers: [InvitationController],
  providers: [InvitationService, InvitationRepository],
  exports: [InvitationService],
})
export class InvitationModule {}
