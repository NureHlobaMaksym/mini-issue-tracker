import { Module, type DynamicModule } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { DatabaseModule } from "./database/database.module.js";
import type { ApplicationSettings } from "./config/application-settings.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { AuthGuard } from "./modules/auth/auth.guard.js";
import { ProjectModule } from "./modules/projects/project.module.js";
import { IssueModule } from "./modules/issues/issue.module.js";
import { CommentModule } from "./modules/comments/comment.module.js";
import { UserModule } from "./modules/users/user.module.js";
import { HealthController } from "./modules/health/health.controller.js";
@Module({})
export class AppModule {
  static register(settings: ApplicationSettings): DynamicModule {
    return {
      module: AppModule,
      imports: [
        DatabaseModule.register(settings),
        AuthModule,
        ProjectModule,
        IssueModule,
        CommentModule,
        UserModule,
      ],
      controllers: [HealthController],
      providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
    };
  }
}
