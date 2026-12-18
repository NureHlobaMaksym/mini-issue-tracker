import { FIELD_LIMITS } from "../shared/constants/field-limits.js";
import { PAGINATION } from "../shared/constants/pagination.js";
import { id, priority, ref, schemas, status, token } from "./schemas.js";

const queries = {
  status,
  priority,
  search: {
    type: "string",
    maxLength: FIELD_LIMITS.search,
    description:
      "До 120 кодових точок Unicode. Для заявок також збіг за номером, наприклад #2.",
  },
  limit: {
    type: "integer",
    minimum: 1,
    maximum: PAGINATION.maxLimit,
    default: PAGINATION.defaultLimit,
  },
  offset: {
    type: "integer",
    minimum: 0,
    maximum: Number.MAX_SAFE_INTEGER,
    default: PAGINATION.initialOffset,
  },
};
const errors: Record<number, string> = {
  401: "authentication_required або invalid_credentials під час входу",
  403: "access_denied, origin_rejected або workspace_missing під час входу",
  404: "project_not_found або issue_not_found",
  409: "state_conflict або email_taken під час реєстрації",
  410: "invalid_invitation",
  422: "validation_error, у полі error.field вказано джерело",
  429: "rate_limited",
  500: "internal_error",
};
type Name = keyof typeof schemas;
type Query = keyof typeof queries;
type Options = {
  public?: boolean;
  body?: Name;
  query?: Query[];
  errors?: number[];
  cookie?: boolean;
  created?: boolean;
  legacy?: boolean;
};
const json = (name: Name) => ({
  content: { "application/json": { schema: ref(name) } },
});
export function openapi(cookieName: string) {
  const paths: Record<string, Record<string, object>> = {};
  function route(
    method: "get" | "post" | "patch" | "delete",
    path: string,
    summary: string,
    result: Name,
    options: Options = {},
  ) {
    const params = Array.from(path.matchAll(/\{(\w+)\}/g), ([, name]) => ({
      name,
      in: "path",
      required: true,
      schema: name === "token" ? token : id,
      description:
        name === "token"
          ? "Одноразовий токен."
          : "Лише десяткові цифри, початкові нулі дозволено.",
    }));
    const responses: Record<number, object> = {};
    const codes = new Set([422, 500, ...(options.errors ?? [])]);
    if (!options.public) codes.add(401);
    if (method !== "get") codes.add(403);
    for (const code of codes) {
      responses[code] = {
        description: errors[code],
        ...json("Error"),
        ...(code === 429
          ? {
              headers: {
                "Retry-After": {
                  schema: { type: "integer" },
                  description: "Секунди",
                },
              },
            }
          : {}),
      };
    }
    if (!options.legacy) {
      responses[options.created ? 201 : 200] = {
        description: summary,
        ...json(result),
        ...(options.cookie
          ? {
              headers: {
                "Set-Cookie": {
                  schema: { type: "string" },
                  description:
                    cookieName +
                    " з HttpOnly, SameSite=Lax і Path=/. Вихід встановлює Max-Age=0.",
                },
              },
            }
          : {}),
      };
    }
    (paths[path] ??= {})[method] = {
      summary,
      tags: [options.legacy ? "Compatibility" : path.split("/")[1]],
      ...(options.public ? { security: [] } : {}),
      ...(options.legacy
        ? {
            deprecated: true,
            description:
              "Без проєкту запит із сеансом дає 422 path.projectId. Використовуйте /projects/{projectId}/issues.",
          }
        : {}),
      ...(options.body
        ? { requestBody: { required: true, ...json(options.body) } }
        : {}),
      parameters: [
        ...params,
        ...(options.query ?? []).map((name) => ({
          name,
          in: "query",
          schema: queries[name],
        })),
      ],
      responses,
    };
  }
  const pages: Query[] = ["limit", "offset"];
  const searchable: Query[] = [...pages, "search"];
  const filters: Query[] = ["status", "priority"];
  route("get", "/health", "Стан сервісу", "Health", { public: true });
  route("post", "/auth/register", "Реєстрація та вхід", "Session", {
    public: true,
    created: true,
    body: "Register",
    cookie: true,
    errors: [409, 410, 429],
  });
  route("post", "/auth/login", "Вхід", "Session", {
    public: true,
    body: "Login",
    cookie: true,
    errors: [401, 429],
  });
  route("post", "/auth/logout", "Вихід із поточного сеансу", "Ok", {
    body: "Empty",
    cookie: true,
  });
  route("get", "/auth/me", "Поточний обліковий запис", "Session");
  route("patch", "/auth/profile", "Зміна власного імені", "Session", {
    body: "Profile",
  });
  route("get", "/users", "Власний запис у скороченій формі", "Users");
  route("get", "/projects", "Доступні проєкти", "Projects", {
    query: searchable,
  });
  route("post", "/projects", "Створення проєкту", "Project", {
    created: true,
    body: "NewProject",
  });
  const p = "/projects/{id}";
  const member = { errors: [404] };
  const owner = { errors: [403, 404] };
  route("get", p, "Проєкт учасника", "Project", member);
  route("patch", p, "Зміна проєкту власником", "Project", {
    ...owner,
    body: "ProjectPatch",
  });
  route("delete", p, "Видалення проєкту власником", "Ok", owner);
  route("get", p + "/users", "Список учасників", "Users", member);
  route("get", p + "/members", "Сторінка учасників", "Members", {
    ...member,
    query: searchable,
  });
  route(
    "delete",
    p + "/members/{userId}",
    "Виключення учасника власником",
    "Ok",
    { errors: [404, 409] },
  );
  route(
    "post",
    p + "/invitations",
    "Власник отримує активне запрошення або створює нове",
    "Invitation",
    { ...owner, created: true, body: "Empty" },
  );
  route(
    "get",
    p + "/invitations/active",
    "Стан запрошення для власника",
    "InvitationStatus",
    owner,
  );
  route(
    "get",
    "/invitations/{token}",
    "Попередній перегляд запрошення",
    "Preview",
    { public: true, errors: [410] },
  );
  route(
    "post",
    "/invitations/accept",
    "Прийняття одноразового запрошення",
    "Accepted",
    { body: "Accept", errors: [410] },
  );
  for (const scope of ["/projects/{projectId}/issues", "/issues"]) {
    const access = scope === "/issues" ? { legacy: true } : member;
    route("post", scope, "Створення заявки OPEN", "Issue", {
      ...access,
      created: true,
      body: "NewIssue",
    });
    route("get", scope, "Заявки за статусом і пріоритетом", "Issues", {
      ...access,
      query: filters,
    });
    route("get", scope + "/page", "Пошук та сторінка заявок", "IssuePage", {
      ...access,
      query: [...filters, ...searchable],
    });
    route(
      "get",
      scope + "/statistics",
      "Кількість заявок за статусами",
      "Statistics",
      access,
    );
  }
  const i = "/issues/{id}";
  route("get", i, "Читання заявки", "Issue", member);
  route(
    "patch",
    i,
    "Часткова зміна, включно з CLOSED. Виконавець має бути учасником, null знімає призначення.",
    "Issue",
    { ...member, body: "IssuePatch" },
  );
  route(
    "patch",
    i + "/status",
    "OPEN і IN_PROGRESS допускають усі статуси. З CLOSED доступний лише повтор CLOSED.",
    "Issue",
    { body: "Status", errors: [404, 409] },
  );
  route("delete", i, "М’яке видалення заявки", "Ok", member);
  route(
    "post",
    i + "/comments",
    "Власний коментар, зокрема до CLOSED",
    "Comment",
    { ...member, created: true, body: "NewComment" },
  );
  route("get", i + "/comments", "Коментарі за часом та ID", "Comments", member);
  route("get", i + "/comments/page", "Сторінка коментарів", "CommentPage", {
    ...member,
    query: pages,
  });
  return {
    openapi: "3.0.3",
    info: {
      title: "Mini Issue Tracker",
      version: "lr3",
      description:
        "Увійдіть через POST /auth/login. Браузер надсилає cookie автоматично. JSON-запити строгі, невідомі або повторені параметри відхиляються. Чужі проєкти й заявки приховані за 404.",
    },
    servers: [{ url: "../" }],
    security: [{ session: [] }],
    components: {
      securitySchemes: {
        session: { type: "apiKey", in: "cookie", name: cookieName },
      },
      schemas,
    },
    paths,
  };
}
