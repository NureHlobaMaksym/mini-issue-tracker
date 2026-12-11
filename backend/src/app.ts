import Fastify from 'fastify';
import { openDatabase } from './database/database.js';
import { ApiError, validationError } from './shared/errors/api-error.js';
import { healthController } from './modules/health/health.controller.js';
import { userController } from './modules/users/user.controller.js';

export async function createApp(dbPath: string) {
  const app = Fastify({ logger: false, bodyLimit: 32_768 });
  const db = openDatabase(dbPath);
  app.addHook('onClose', async () => { db.close(); });
  app.addHook('preValidation', async request => {
    const allowed = request.method === 'GET' && request.routeOptions.url === '/issues' ? ['status', 'priority'] : [];
    const seen = new Set<string>();
    for (const [key] of new URL(request.url, 'http://localhost').searchParams) {
      if (!allowed.includes(key)) throw validationError('Невідомий параметр.', `query.${key}`);
      if (seen.has(key)) throw validationError('Параметр не можна повторювати.', `query.${key}`);
      seen.add(key);
    }
  });
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ApiError) return reply.status(error.statusCode).send({ error: { code: error.code, message: error.message, ...(error.field ? { field: error.field } : {}) } });
    const status = (error as {statusCode?: number}).statusCode;
    if (status === 400 || status === 415 || status === 413) return reply.status(422).send({error:{code:'validation_error', message:'Передайте коректний JSON-об’єкт.', field:'body'}});
    app.log.error(error);
    return reply.status(500).send({error:{code:'internal_error', message:'Внутрішня помилка сервера.'}});
  });
  healthController(app);
  userController(app, db);
  return app;
}
