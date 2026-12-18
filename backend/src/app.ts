import "reflect-metadata";
import { registerDocs } from "./docs/swagger.js";
import "./shared/interfaces/request-context.interface.js";
import { NestFactory } from "@nestjs/core";
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { AppModule } from "./app.module.js";
import { ApplicationSettings } from "./config/application-settings.js";
import { ApiExceptionFilter } from "./shared/filters/api-exception.filter.js";
export async function createApp(
  dbPath?: string,
  options: {
    authenticate?: boolean;
  } = {},
) {
  const settings = new ApplicationSettings(
    dbPath,
    options.authenticate !== false,
  );
  const nest = await NestFactory.create<NestFastifyApplication>(
    AppModule.register(settings),
    new FastifyAdapter({ bodyLimit: settings.values.BODY_LIMIT_BYTES }),
    { logger: false },
  );
  nest.useGlobalFilters(new ApiExceptionFilter());
  registerDocs(
    nest.getHttpAdapter().getInstance(),
    settings.values.SESSION_COOKIE,
  );
  await nest.init();
  const instance = nest.getHttpAdapter().getInstance();
  await instance.ready();
  return {
    inject: instance.inject.bind(instance),
    ready: () => instance.ready(),
    close: () => nest.close(),
    listen: (options: { port: number; host: string }) =>
      nest.listen(options.port, options.host),
    nest,
  };
}
