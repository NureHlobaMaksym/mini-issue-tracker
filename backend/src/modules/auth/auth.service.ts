import { ERROR_CODES } from "../../shared/constants/error-codes.js";
import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { EntityManager } from "typeorm";
import { DatabaseService } from "../../database/database.service.js";
import { ApiError } from "../../shared/errors/api-error.js";
import { AuthRepository } from "./auth.repository.js";
import { passwordService } from "./password.service.js";
import { ApplicationSettings } from "../../config/application-settings.js";
import { APPLICATION_SETTINGS } from "../../shared/constants/injection-tokens.js";
import type { Identity } from "./interfaces/identity.interface.js";
import { InvitationService } from "../invitations/invitation.service.js";
import { TOKEN_PATTERN } from "./constants/crypto-settings.js";
@Injectable()
export class AuthService {
  constructor(
    @Inject(DatabaseService)
    private database: DatabaseService,
    @Inject(AuthRepository)
    private repository: AuthRepository,
    @Inject(InvitationService)
    private invitations: InvitationService,
    @Inject(APPLICATION_SETTINGS)
    private settings: ApplicationSettings,
  ) {}
  identity(token: string) {
    if (!TOKEN_PATTERN.test(token)) return Promise.resolve(undefined);
    return this.database.run((manager) =>
      this.repository.session(manager, passwordService.digest(token)),
    );
  }
  async viewUsing(manager: EntityManager, identity: Identity) {
    return { user: await this.repository.user(manager, identity.userId) };
  }
  view(identity: Identity) {
    return this.database.run((manager) => this.viewUsing(manager, identity));
  }
  private async startSession(
    manager: EntityManager,
    userId: number,
    workspaceId: number,
  ) {
    const token = passwordService.token(),
      sessionHash = passwordService.digest(token);
    await this.repository.createSession(
      manager,
      sessionHash,
      userId,
      workspaceId,
      new Date(Date.now() + this.settings.sessionLifetimeMs).toISOString(),
    );
    return {
      token,
      data: await this.viewUsing(manager, { userId, workspaceId, sessionHash }),
    };
  }
  async register(input: {
    name: string;
    email: string;
    password: string;
    invite_token?: string;
  }) {
    const passwordHash = await passwordService.hash(input.password);
    return this.database.run(async (manager) => {
      if (await this.repository.account(manager, input.email))
        throw new ApiError(
          HttpStatus.CONFLICT,
          ERROR_CODES.EMAIL_TAKEN,
          "Ця електронна адреса вже зареєстрована.",
        );
      const invitation = input.invite_token
        ? await this.invitations.resolve(manager, input.invite_token)
        : null;
      const user = await this.repository.createAccount(
        manager,
        input.name,
        input.email,
        passwordHash,
      );
      const workspaceId = invitation
        ? invitation.workspace_id
        : (await this.repository.createWorkspace(manager)).id;
      await this.repository.join(
        manager,
        user.id,
        workspaceId,
        invitation?.project_id,
      );
      if (input.invite_token)
        await this.invitations.consume(manager, input.invite_token, user.id);
      return this.startSession(manager, user.id, workspaceId);
    });
  }
  async login(input: { email: string; password: string }) {
    const account = await this.database.run((manager) =>
      this.repository.account(manager, input.email),
    );
    if (
      !(await passwordService.verify(
        input.password,
        account?.password_hash ?? undefined,
      ))
    )
      throw new ApiError(
        HttpStatus.UNAUTHORIZED,
        ERROR_CODES.INVALID_CREDENTIALS,
        "Невірна електронна адреса або пароль.",
      );
    return this.database.run(async (manager) => {
      const workspace = await this.repository.firstWorkspace(
        manager,
        account!.id,
      );
      if (!workspace)
        throw new ApiError(
          HttpStatus.FORBIDDEN,
          ERROR_CODES.WORKSPACE_MISSING,
          "Немає доступного облікового запису.",
        );
      return this.startSession(manager, account!.id, workspace.workspace_id);
    });
  }
  logout(identity: Identity) {
    return this.database.run(async (manager) => {
      await this.repository.deleteSession(manager, identity.sessionHash);
      return { ok: true };
    });
  }
  accept(identity: Identity, token: string) {
    return this.database.run(async (manager) => {
      const invitation = await this.invitations.consume(
        manager,
        token,
        identity.userId,
      );
      await this.repository.join(
        manager,
        identity.userId,
        invitation.workspace_id,
        invitation.project_id,
      );
      return {
        project_id: invitation.project_id,
        ...(await this.viewUsing(manager, identity)),
      };
    });
  }
  updateProfile(identity: Identity, name: string) {
    return this.database.run(async (manager) => ({
      user: await this.repository.updateProfile(manager, identity.userId, name),
    }));
  }
}
