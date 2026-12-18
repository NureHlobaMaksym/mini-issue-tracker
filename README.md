# Mini Issue Tracker

Командна дошка для ведення заявок. Власник створює проєкт, запрошує колег і керує складом команди. Учасники змінюють статуси, пріоритети й виконавців та обговорюють заявки. Після закриття можна редагувати поля й коментувати. Вихід із CLOSED заборонений.

Це підготовлена в ЛР3 версія на основі [lab02-final](https://github.com/NureHlobaMaksym/mini-issue-tracker/tree/lab02-final) (`90910ca`). Сервер використовує NestJS 12 з FastifyAdapter, TypeORM, SQLite через better-sqlite3 і Zod. Клієнт побудовано на Vue 3, TypeScript і Vite. Вхід працює через серверний сеанс та HttpOnly cookie. Окремий початковий застосунок Fastify залишився в [архіві дослідження](archive/README.md).

## Локальний запуск

Потрібні Node.js 24.12.0, npm 11 та Docker Compose з підтримкою `env_file.required`. З кореня виконайте команди нижче. У Windows PowerShell можна використовувати `npm.cmd`.

```sh
npm ci
npm run setup:env
docker compose up -d --build --wait
npm run dev
```

Відкрийте [дошку](http://127.0.0.1:5173/), [Swagger UI](http://127.0.0.1:3100/docs), [схему OpenAPI](http://127.0.0.1:3100/docs/json) або [перевірку API](http://127.0.0.1:3100/health). Compose запускає backend. Vite проксіює `/api/*` на порт 3100. Для зупинки клієнта використайте Ctrl+C, сервера — `docker compose down`. Том SQLite зберігається.

`setup:env` один раз створює локальний `.env` з випадковим ключем запрошень. Не публікуйте цей файл. Перед оновленням зупиніть записи та збережіть резервну копію БД і ключ. Через P8 номери карток після раніше видалених заявок можуть одноразово змінитися. Ідентифікатори API зберігаються. [Приклад переходу](reports/integration/logs/upgrade.log).

Для локального `npm ci` може знадобитися компілятор C++ та Python для better-sqlite3. Якщо встановлення нативного модуля на хості недоступне, для запуску клієнта разом із сервісом Compose виконайте `npm ci --workspace frontend --include-workspace-root=false` замість повного встановлення. Нижче наведено ізольований варіант для всіх тестів.

## Перша заявка

У Swagger виконайте послідовно ці запити в одному браузері. Замініть демонстраційні значення та підставте отримані `id` проєкту й заявки замість 2 та 1. Cookie надсилається браузером автоматично.

| Запит | JSON або результат |
|---|---|
| `POST /auth/register` | `{"name":"Олена","email":"olena@example.test","password":"replace-this-demo-password"}` |
| `POST /projects` | `{"name":"Практикум"}` |
| `POST /projects/2/issues` | `{"title":"Уточнити повідомлення про помилку"}` |
| `PATCH /issues/1` | `{"priority":"high"}` |
| `GET /issues/1` | 200, `priority` дорівнює `high`, решта полів збережена |
| `POST /auth/logout` | `{}` |

[Специфікація](docs/requirements.md) · [API-контракт](docs/api-contract.md) · [Усі операції та коди помилок](docs/lr3-current.md) · [OpenAPI JSON](docs/openapi.json) · [Архітектура](docs/architecture.md) · [Матриця вимог і тестів](docs/traceability.csv)

## Перевірки

Після `npm ci` запустіть потрібну команду. Для браузерних сценаріїв установіть Google Chrome або вкажіть шлях до сумісного Chromium через `LR3_BROWSER_PATH`. Тестові процеси самі створюють ключ і тимчасові SQLite. Запущений Compose для них не потрібен.

| Команда | Склад |
|---|---|
| `npm run test:backend` | 21 успадкований тест, 9 приймальних, 6 перевірок етапу 5 |
| `npm run test:e2e` | Збірка обох частин, 3 сценарії редагування та 4 для коментарів, Unicode й Swagger. Додаткова звірка SQLite |
| `npm test` або `npm run test:all` | 36 backend + 7 E2E |
| `npm run coverage:backend` | c8, 36 тестів, усі `backend/src/**/*.ts`, результат у `backend/coverage/` |
| `npm run check` | TypeScript сервера, усіх TS-тестів, Vue та E2E |
| `npm run lint` | ESLint з нульовим лімітом попереджень |
| `npm run build` | `backend/dist` і `frontend/dist` |

Варіант для Linux/amd64 у Docker з окремим Chromium і залежностями за lock-файлами виконується без локального Chrome.

```sh
docker build -f Dockerfile.test -t tracker-lr3-test .
docker run --rm tracker-lr3-test npm run check
docker run --rm tracker-lr3-test npm run lint
docker run --rm tracker-lr3-test npm test
docker run --rm tracker-lr3-test npm run coverage:backend
```

## Лабораторні роботи та докази

| Етап | Матеріали |
|---|---|
| ЛР1 | [Звіт PDF](docs/lab-01.pdf), [текст](archive/lab01-spec/docs/lab-01.md), [первинні вимоги](archive/lab01-spec/docs/requirements.md), [lab01-spec](https://github.com/NureHlobaMaksym/mini-issue-tracker/tree/lab01-spec) |
| ЛР2 | [Звіт PDF](docs/lab-02.pdf), [документи 90910ca](archive/lab02-final/docs/), [журнал AI](archive/lab02-final/docs/ai-log.md), [версії Skill](archive/README.md) |
| ЛР3, експеримент Fastify | [Історична редакція звіту (PDF)](archive/lab03-testing/docs/lab-03.pdf), [текст](archive/lab03-testing/docs/lab-03.md), [R0](https://github.com/NureHlobaMaksym/mini-issue-tracker/tree/lab02-implemented), [T1](https://github.com/NureHlobaMaksym/mini-issue-tracker/tree/6f6007a460f350b74d2c0c37f854fd462266d36a), [lab03-verified](https://github.com/NureHlobaMaksym/mini-issue-tracker/tree/lab03-verified), [відтворення](archive/README.md) |
| ЛР3 після рецензії | [Актуальний звіт (PDF)](docs/lab-03.pdf), [Підсумок усіх зауважень](reports/corrections.md), [етапи 1–5](archive/README.md), [перевірки інтегрованого NestJS і покриття](reports/integration/README.md) |

Первинні T0, T1, M1–M3, Mutation Score і результати аналізу безпеки належать Fastify R0. Етапи 1–2 доповнюють його окремо. Етапи 3–5 перенесено в поточний NestJS. Запускайте історичні скрипти тільки у відповідних Git-копіях. Дані про незалежне людське приймання та повторний мікроексперимент AI/no-AI не додавалися.
