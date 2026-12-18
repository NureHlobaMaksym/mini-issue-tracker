# Mini Issue Tracker · чинний контракт після доопрацювань ЛР3

Версія для інтеграції спирається на `lab02-final` (`90910ca`), виправлення клієнта етапу 3 та P6–P10 етапу 5. Специфікація, API й архітектура ЛР1 збережені для історії. Для R0 (`lab02-implemented`, Fastify) діють його власні тести й маршрути. Цей документ описує NestJS з увімкненими сеансами.

## Запуск і перевірка

Потрібні Node.js 24 (перевірено 24.12), npm і Docker Compose. Виконуйте команди з кореня інтегрованої копії. Для нативного `better-sqlite3` може знадобитися середовище збирання C++. Перевірена альтернатива для тестів — Linux-контейнер Node bookworm.

```sh
npm ci
npm run setup:env
docker compose up -d --build
npm run dev
```

`setup:env` готує локальний `.env` і ключ шифрування запрошень. Не публікуйте ключі або дані сесій. У типовій конфігурації відкрийте [клієнт](http://127.0.0.1:5173/), [Swagger UI](http://127.0.0.1:3100/docs) або [OpenAPI JSON](http://127.0.0.1:3100/docs/json). Vite передає `/api/*` у NestJS без префікса. Через проксі доступні також `/api/docs` та `/api/docs/json`. Стандартне відображення порту Compose — 127.0.0.1:3100 → 3000. `docker compose down` зупиняє сервіс зі збереженням тому `tracker-data`.

Для запиту через Swagger UI виконайте `POST /auth/register` (ім’я, email, пароль) або `POST /auth/login`. У тому самому браузері створіть проєкт через `POST /projects` з тілом `{"name":"Практикум"}`. Підставте повернений ID у `POST /projects/{projectId}/issues` з тілом `{"title":"Помилка входу"}`. Повернений **id**, наприклад 7, використайте в `PATCH /issues/7` з тілом `{"priority":"high"}`, потім у `GET /issues/7`. Після роботи виконайте `POST /auth/logout` з `{}`.

```sh
npm test
npm run check
npm run lint
npm run build
node backend/node_modules/typescript/bin/tsc -p backend/tests-acceptance/tsconfig.json
node backend/node_modules/typescript/bin/tsc -p backend/tests-remaining/tsconfig.json
(cd backend && node --import tsx --test --test-concurrency=1 tests-acceptance/*.test.ts tests-remaining/*.test.ts)
```

Це команди для sh у копії з обома каталогами тестів. `npm test` запускає 21 історичний тест зі спрощеною ідентичністю й типовим проєктом. Решта API-сценаріїв використовує справжній захист. Браузерна автоматизація запускається окремо зі збереженого комплекту ЛР3. Стандартна збірка `npm run build` створює `backend/dist` і `frontend/dist`.

## Архітектура й доступ

Vue 3 і TypeScript → Vite proxy → NestJS із FastifyAdapter → контролери та Zod → сервіси → репозиторії TypeORM → SQLite. `createApp` реєструє guard, фільтр помилок та публічну документацію. Міграції виконуються під час старту. `synchronize` вимкнено. База працює з зовнішніми ключами та WAL. Один екземпляр `DatabaseService` послідовно виконує транзакції. Це не гарантія для кількох процесів.

- Відкриті операції позначено «публічно». Для інших потрібна чинна серверна сесія. Паролі перевіряються через scrypt. У БД зберігається хеш токена сеансу. Реєстрація та вхід видають `Set-Cookie`. За замовчуванням це `mini_tracker_session`, HttpOnly, SameSite=Lax, Path=/, строк 7 днів. Для HTTPS встановлюється Secure. Вихід видаляє поточну сесію й очищає cookie через Max-Age=0.
- Для запитів на запис із заголовком Origin перевіряється `ALLOWED_ORIGINS`. Реєстрація й вхід мають спільний ліміт 12 спроб на IP за 60 секунд за замовчуванням. Розмір тіла за замовчуванням до 32768 байтів. Значення залежать від `.env`.
- Проєкт бачать лише його учасники. Власник змінює або видаляє проєкт, керує запрошеннями та виключає учасників. Себе виключити не може. Виключення очищає призначення у цьому проєкті. Коментарі зберігаються. Учасники працюють із заявками й коментарями в межах своїх проєктів. Запрошення одноразове, типовий строк 7 днів. Повторний запит власника повертає чинне посилання, поки воно доступне.

## Маршрути

Таблиця містить усі 34 операції контролерів. Позначення `Page<T>` відповідає `{"items":[...],"total":число}`. Для сторінок `limit` становить 1…100 (типово 20), `offset` — 0…9007199254740991 (типово 0). Обидва параметри задаються цифрами. Пошук `search` до 120 кодових точок Unicode доступний на сторінках проєктів, учасників і заявок. Списки заявок допускають `status` і `priority` одночасно. Інші параметри, а також повторення ключів відхиляються. Повні схеми запитів і відповідей видає `GET /docs/json`.

| Метод і шлях | Дані або доступ | Результат |
|---|---|---|
| GET /health | публічно | 200 status=ok |
| POST /auth/register | публічно, name, email, password, необов’язковий invite_token | 201 {user}, cookie |
| POST /auth/login | публічно, email, password | 200 {user}, cookie |
| POST /auth/logout | {} | 200 {ok}, сесію завершено |
| GET /auth/me | сеанс | 200 {user} |
| PATCH /auth/profile | name | 200 {user} |
| GET /users | власний запис | 200 масив з id та name |
| GET /projects | сторінка, search | 200 Page<Project> |
| POST /projects | name, необов’язковий description | 201 Project |
| GET /projects/{id} | учасник | 200 Project |
| PATCH /projects/{id} | власник, name та/або description | 200 Project |
| DELETE /projects/{id} | власник | 200 {ok} |
| GET /projects/{id}/users | учасник | 200 масив User |
| GET /projects/{id}/members | учасник, сторінка, search | 200 Page<User> |
| DELETE /projects/{id}/members/{userId} | власник | 200 {ok} |
| POST /projects/{id}/invitations | власник, {} | 201 token, expires_at, fingerprint |
| GET /projects/{id}/invitations/active | власник | 200 стан, строк, відбиток і token тільки для активного |
| GET /invitations/{token} | публічно | 200 project_name, expires_at |
| POST /invitations/accept | token | 200 project_id, user |
| POST /projects/{projectId}/issues | title, необов’язкові description, priority, assignee_id | 201 Issue |
| GET /projects/{projectId}/issues | фільтри | 200 масив Issue |
| GET /projects/{projectId}/issues/page | сторінка, фільтри, search | 200 Page<Issue> |
| GET /projects/{projectId}/issues/statistics | учасник | 200 total, open, in_progress, closed |
| GET /issues/{id} | учасник | 200 Issue |
| PATCH /issues/{id} | одне або кілька змінюваних полів | 200 Issue |
| PATCH /issues/{id}/status | тільки status | 200 Issue |
| DELETE /issues/{id} | м’яке видалення | 200 {ok} |
| GET /issues/{id}/comments | учасник | 200 масив Comment |
| GET /issues/{id}/comments/page | тільки limit, offset | 200 Page<Comment> |
| POST /issues/{id}/comments | власний author_id і text | 201 Comment |
| POST /issues | сумісність, немає проєкту | 422 path.projectId |
| GET /issues | сумісність, немає проєкту | 422 path.projectId |
| GET /issues/page | сумісність, немає проєкту | 422 path.projectId |
| GET /issues/statistics | сумісність, немає проєкту | 422 path.projectId |

Останні чотири маршрути дають зазначений результат за чинної сесії та коректного запиту. Без сесії вони дають 401. Вбудовані GET `/docs`, `/docs/`, `/docs/json` і локальні ресурси Swagger обслуговує адаптер поза контролерами.

## Дані й правила

- **Числові ID в маршрутах** складаються з цифр 0–9, допускають початкові нулі та значення від 1 до 9007199254740991 включно. `token` запрошення — 64 малі шістнадцяткові символи. У JSON ідентифікатори користувачів передаються числами.
- **Issue** має `id`, `display_number`, `title`, `description`, `priority`, `status`, `assignee_id`, `created_at`. Системний ID є ключем заявки в API. Порядковий номер картки належить проєкту й обчислюється за зростанням ID з урахуванням м’яко видалених рядків. Видалення залишає пропуск. Пошук `#2` (`search=%232`) враховує номер 2, а також звичайні текстові збіги. Відображення заявок упорядковане за `created_at`, потім `id`.
- **Створення** дає OPEN, типовий пріоритет `medium`, опис `""`, виконавець `null`. Можна вказати учасника свого проєкту. Доступні `low`, `medium`, `high`. Загальний PATCH змінює тільки передані `title`, `description`, `priority`, `assignee_id`, включно з CLOSED. `null` дозволено лише для зняття виконавця. Порожній або частково невалідний запит відхиляється цілком. Для текстового редагування клієнт передає поля, які змінилися від відкриття форми.
- **Статуси.** Із OPEN та IN_PROGRESS дозволено перейти до будь-якого з трьох статусів. IN_PROGRESS → OPEN дозволено. Із CLOSED можливий тільки повтор CLOSED. Самоперехід дає 200 без зміни даних. Вихід із CLOSED дає 409. Зміна статусу має окремий маршрут.
- **Comment** містить `id`, `issue_id`, `author_id`, `text`, `created_at`. Час створення записано в UTC. Коментарі доступні й після закриття, сортуються за часом і далі за ID. Додавання дозволене лише від власного імені. Окремих операцій редагування чи видалення коментаря немає. Коли у видимій вкладці завантажено кінець відкритої гілки, клієнт опитує наступну сторінку раз на 10 секунд. Під час перегляду попередніх сторінок діє поступове завантаження.
- **Довжина в заявках і коментарях** визначена у кодових точках Unicode без нормалізації. Назва після `trim` від 3 до 120, опис від 0 до 2000, коментар від 1 до 1000 з принаймні одним непробільним символом. Пробіли в описі та коментарі зберігаються. Група символів може візуально сприйматись як один знак. Обмеження назви в схемі застосовується до обрізаного значення.
- **Облікові записи і проєкти.** User у довіднику містить id і name. У відповіді автентифікації user також містить email. Project має id, workspace_id, owner_id, name, description, created_at, updated_at, deleted_at. У розширеннях ЛР2 встановлена версія Zod 4.6.7 також вимірює довжину в кодових точках. Ім’я після обрізання 1–80, email до 254, пароль 8–128 під час реєстрації та 1–128 під час входу, назва проєкту після обрізання 1–500, опис до 500. Поля пошуку залишають перші 120 кодових точок. Перевищення лімітів у формах збереження показує помилку без обрізання пароля або тексту заявки.

## Помилки

Типове тіло — `{"error":{"code":"validation_error","message":"…","field":"body.priority"}}`. Для помилок без прив’язки до поля `field` відсутнє. Невідомі поля у JSON заборонено.

| HTTP | Коди та причини |
|---|---|
| 401 | `authentication_required`, `invalid_credentials` |
| 403 | `origin_rejected`, `access_denied`, `workspace_missing` |
| 404 | `project_not_found` і `issue_not_found` для відсутніх та чужих ресурсів, `not_found` для невідомого маршруту |
| 409 | `state_conflict` для виходу з CLOSED чи виключення власника, `email_taken` |
| 410 | `invalid_invitation` для невідомого, використаного або простроченого посилання коректного формату |
| 422 | `validation_error` для некоректного ID, JSON, значення, поля або параметра. Перевищення ліміту тіла також повертає 422 |
| 429 | `rate_limited` та заголовок `Retry-After` |
| 500 | `internal_error` |
