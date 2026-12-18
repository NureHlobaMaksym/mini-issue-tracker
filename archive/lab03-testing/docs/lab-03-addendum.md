# ЛР3. Доповнення до специфікації Mini Issue Tracker

**Етап 1 · 17.12.2026 · Fastify, SQLite · `lab03-testing` від `lab03-verified` (`1874968`)**

Ці правила доповнюють [вимоги ЛР1](requirements.md) і [контракт API](api-contract.md) після завершення експерименту M1–M3. Його [матриця](traceability.csv) зберігає початкові 34 критерії. Нові перевірки виконуються окремо від T0 і T1. [Протокол і результати етапу](../reports/lr3-corrections/README.md).

## AC-03-07. Зміна лише пріоритету

[FR-03 · US-03](requirements.md#L51) · [`PATCH /issues/{id}` і `GET /issues/{id}`](api-contract.md#L51) · [автоматичний тест](../backend/tests-corrections/priority.test.ts).

**Передумова.** Заявка існує, її статус `OPEN`, пріоритет `medium`. До першої зміни клієнт отримав через GET з кодом 200 повний початковий стан заявки.

| Крок | Єдине поле в тілі PATCH | Відповідь PATCH | Наступний GET за тим самим ID |
|---|---|---|---|
| 1 | `{"priority":"high"}` | 200, повна заявка з `priority=high` | 200, повна заявка з `priority=high` |
| 2 | `{"priority":"low"}` | 200, повна заявка з `priority=low` | 200, повна заявка з `priority=low` |

На обох кроках у кожній відповіді `id`, `title`, `description`, `status`, `assignee_id` і `created_at` мають точно збігатися з початковими значеннями. Це конкретизує [правило збереження пропущених полів](requirements.md#L142). Очікуваний об’єкт для кожної перевірки утворюється з перевіреного початкового стану та запитаного пріоритету. Відповідь PATCH не використовується як еталон для GET.

## AC-02-05. Уточнення верхньої межі ID заявки

[FR-02 · US-02 · AC-02-03, AC-02-05](requirements.md#L46) · [NFR-02](requirements.md#L25) · [перевірки маршрутів](../backend/tests-corrections/issue-id.test.ts).

[Первинний формат](requirements.md#L126) вимагає десяткового запису додатного цілого. Уточнення встановлює для параметра шляху `{id}` заявки в Fastify включний діапазон **від 1 до 9007199254740991** (`Number.MAX_SAFE_INTEGER`). У цьому діапазоні JavaScript точно розрізняє сусідні цілі числа.

Після розпізнавання маршруту значення параметра має складатися лише з цифр `0–9`. Початкові нулі дозволено, якщо числове значення допустиме. Наприклад, `01` позначає заявку `1`. Знак, пробіли, дробовий та експоненційний запис не допускаються. [`parseId`](../backend/src/shared/validation/parse.ts#L17) уже перевіряє формат, додатність і `Number.isSafeInteger`. Максимум визначено для вхідного параметра API незалежно від фізичної місткості SQLite.

| Вхід за інших коректних параметрів і тіла | Результат |
|---|---|
| ID наявної заявки | Виконати операцію за її правилами, включно з перевіркою стану |
| Допустимий ID відсутньої заявки, зокрема `1` або `9007199254740991` | 404, `error.code = issue_not_found`, непорожнє `error.message`, без `error.field` |
| `0`, `-1`, `1.5`, `abc`, `+1`, `1e0` або `9007199254740992` | 422, `error.code = validation_error`, непорожнє `error.message` і `error.field = path.id` |

Зберігаються [формат помилки](api-contract.md#L27) та [порядок перевірок](requirements.md#L164). Наприклад, для некоректного тіла PATCH і коректного ID відсутньої заявки спочатку діє валідація тіла.

### Де діє правило

| Обробники Fastify | Параметр `{id}` |
|---|---|
| [Заявки](../backend/src/modules/issues/issue.controller.ts#L35) | `GET /issues/{id}`, `PATCH /issues/{id}`, `PATCH /issues/{id}/status` |
| [Коментарі](../backend/src/modules/comments/comment.controller.ts#L10) | `GET /issues/{id}/comments`, `POST /issues/{id}/comments`, `GET /issues/{id}/comments/page` |

У вкладених маршрутах `{id}` вказує на батьківську заявку. [Сервіс коментарів](../backend/src/modules/comments/comment.service.ts#L14) перевіряє її наявність. Останній маршрут є сторінковим розширенням Fastify.

Правило стосується розпізнаного параметра шляху. Воно не визначає маршрутизацію відсутніх сегментів, генерацію `Issue.id` чи `Comment.id`, [параметри пагінації](../backend/src/modules/issues/schemas/issue-query.schema.ts) або ID проєктів у `lab02-final`. Для [`assignee_id`](../backend/src/modules/issues/schemas/update-issue.schema.ts) та [`author_id`](../backend/src/modules/comments/schemas/create-comment.schema.ts) діє [довідник](../backend/src/modules/issues/schemas/issue-fields.ts#L14) з числовими ID 1 і 2. У PATCH явне `assignee_id: null` знімає призначення.
