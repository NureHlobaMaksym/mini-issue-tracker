import { invitationTokenService } from "./invitation-token.service.js";
import { ERROR_CODES } from "../../shared/constants/error-codes.js";
import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { IsNull, type EntityManager } from "typeorm";
import { DatabaseService } from "../../database/database.service.js";
import { ApplicationSettings } from "../../config/application-settings.js";
import { APPLICATION_SETTINGS } from "../../shared/constants/injection-tokens.js";
import { ApiError } from "../../shared/errors/api-error.js";
import { passwordService } from "../auth/password.service.js";
import { InvitationRepository } from "./invitation.repository.js";
import { ProjectService } from "../projects/project.service.js";
import { ProjectEntity } from "../projects/entities/project.entity.js";
import type { Identity } from "../auth/interfaces/identity.interface.js";
@Injectable()
export class InvitationService {
  constructor(
    @Inject(DatabaseService)
    private database: DatabaseService,
    @Inject(InvitationRepository)
    private repository: InvitationRepository,
    @Inject(ProjectService)
    private projects: ProjectService,
    @Inject(APPLICATION_SETTINGS)
    private settings: ApplicationSettings,
  ) {}
  create(projectId: number, identity: Identity) {
    return this.database.run(async (manager) => {
      const project = await this.projects.requireOwner(
        manager,
        projectId,
        identity,
      );
      const active = await this.repository.active(manager, projectId);
      if (active?.token_ciphertext) {
        const token = invitationTokenService.decrypt(
          active.token_ciphertext,
          this.settings.values.INVITATION_ENCRYPTION_KEY,
        );
        if (token)
          return {
            token,
            expires_at: active.expires_at,
            fingerprint: active.token_hash,
          };
      }
      await this.repository.expireUnused(manager, projectId);
      const token = passwordService.token(),
        expires_at = new Date(
          Date.now() + this.settings.invitationLifetimeMs,
        ).toISOString();
      await this.repository.create(
        manager,
        passwordService.digest(token),
        project.workspace_id,
        projectId,
        identity.userId,
        expires_at,
        invitationTokenService.encrypt(
          token,
          this.settings.values.INVITATION_ENCRYPTION_KEY,
        ),
      );
      return { token, expires_at, fingerprint: passwordService.digest(token) };
    });
  }
  async resolve(manager: EntityManager, token: string) {
    const invitation = await this.repository.find(
      manager,
      passwordService.digest(token),
    );
    const project = invitation
      ? await manager
          .getRepository(ProjectEntity)
          .findOneBy({ id: invitation.project_id, deleted_at: IsNull() })
      : null;
    if (
      !invitation ||
      invitation.used_by !== null ||
      invitation.expires_at <= new Date().toISOString() ||
      !project
    )
      throw new ApiError(
        HttpStatus.GONE,
        ERROR_CODES.INVALID_INVITATION,
        "Запрошення вже використане або термін його дії минув.",
      );
    return { ...invitation, project_name: project.name };
  }
  preview(token: string) {
    return this.database.run(async (manager) => {
      const invitation = await this.resolve(manager, token);
      return {
        project_name: invitation.project_name,
        expires_at: invitation.expires_at,
      };
    });
  }
  async consume(manager: EntityManager, token: string, userId: number) {
    const invitation = await this.resolve(manager, token);
    await this.repository.consume(
      manager,
      passwordService.digest(token),
      userId,
    );
    return invitation;
  }
  status(projectId: number, identity: Identity) {
    return this.database.run(async (manager) => {
      await this.projects.requireOwner(manager, projectId, identity);
      const active = await this.repository.active(manager, projectId);
      if (active?.token_ciphertext) {
        const token = invitationTokenService.decrypt(
          active.token_ciphertext,
          this.settings.values.INVITATION_ENCRYPTION_KEY,
        );
        if (token)
          return {
            active: true,
            token,
            expires_at: active.expires_at,
            fingerprint: active.token_hash,
            reason: null,
          };
      }
      const latest = await this.repository.latest(manager, projectId);
      return {
        active: false,
        expires_at: latest?.expires_at ?? null,
        fingerprint: latest?.token_hash ?? null,
        reason: latest?.used_by ? "used" : latest ? "expired" : "missing",
      };
    });
  }
}
