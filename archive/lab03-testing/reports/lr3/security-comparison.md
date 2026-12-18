# ЛР3 · Порівняння статичного аналізу R0, M3 і M3-fixed

**У M3 з’явилося одне додаткове попередження S08.** Його видав зафіксований до експерименту селектор `no-restricted-syntax` для виклику `prepare` у `IssueRepository.create()`. Сканер позначив вираз, огляд коду встановив втрату параметризації `title`, а AI-06 і повторний GET показали втрату апострофа. У M3-fixed S08 зникло. Експлуатацію SQL-ін’єкції не встановлено.

## 1. Однакові умови

| Версія та JSON | Коміт | TS | Помилки | Попередження | Приховані | FS | Ключі | SQL | Exit і лог |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [R0](security-r0-repeat.json) | `b72512dc4ce1beafacfa08e7c57a44940c396a8f` | 27 | 0 | 7 | 0 | 1 | 2 | 4 | [0](security-logs/scan-r0-repeat.log) |
| [M3](security-m3.json) | `bd4c77cf0c49df489782819b48cd8d5a549cad93` | 27 | 0 | 8 | 0 | 1 | 2 | 5 | [0](security-logs/scan-m3.log) |
| [M3-fixed](security-m3-fixed.json) | `2bc711dd2d3a1106815dbe5d661101f69d97dbe9` | 27 | 0 | 7 | 0 | 1 | 2 | 4 | [0](security-logs/scan-m3-fixed.log) |

FS — `security/detect-non-literal-fs-filename`, ключі — `security/detect-object-injection`, SQL — `no-restricted-syntax`. Усі 22 повідомлення мають рівень 1. Інші 13 правил плагіна не дали повідомлень. У колонці «Приховані» пораховано елементи `suppressedMessages`. Нульовий код завершення допустимий за наявності попереджень у зафіксованому режимі.

Запуски проведено на Node.js 24.12.0, npm 11.6.2. За [журналом підготовки](security-logs/scan-setup.log) використано ESLint 9.39.5, typescript-eslint та @typescript-eslint/parser 8.75.0 з проєктного lock-файла, eslint-plugin-security 4.2.1 з [окремого lock-файла](../../scripts/lr3/tools-lock.json). В ізольованій теці звірено версії та integrity 47 пакетів. [Конфігурація](../../scripts/lr3/security.cjs) містить 15 рекомендованих правил безпеки та одне додаткове правило для нелітерального першого аргументу `prepare` або `exec`. SHA-256 конфігурації з LF — `0a2ea95c0bbc7a7f071be8cd21044980c5e71fbc668a60407c87d18a101477f3`, як у [вихідному журналі](baseline-environment.txt).

[Скрипт сканування](../../scripts/lr3/scan-security.cjs) створив незалежний локальний клон. Перед кожним запуском і після нього звірено HEAD, порожній `git status --porcelain=v1 --untracked-files=all`, `git diff --exit-code HEAD -- backend/src` і SHA-256 усіх вихідних файлів. Перелік у JSON відповідає `git ls-tree` конкретного коміту, включно з файлами без повідомлень. Жодної зміни коду не виявлено. Та сама область `backend/src/**/*.ts` охоплює 27 файлів на кожній версії. Тести, frontend та згенеровані файли до неї не входять.

Перший запуск з кореня інтеграційної копії виконано командою `node scripts/lr3/scan-security.cjs reports/lr3`. Для повтору без перезапису запустіть `node scripts/lr3/scan-security.cjs` без параметра. Скрипт обере новий тимчасовий каталог і надрукує його шлях. Потрібні локальні Git-об’єкти трьох комітів і T1, зафіксовані версії Node.js та npm і доступ до пакетів або заповнений кеш. Кожний журнал у таблиці містить фактичний cwd, точний argv, обидва потоки, коди завершення та відбитки до і після. Форму CLI з [reproduce.cjs](../../scripts/lr3/reproduce.cjs) збережено.

```powershell
node node_modules/eslint/bin/eslint.js --no-config-lookup --no-inline-config --config "$config" "backend/src/**/*.ts" --format json --output-file "$output"
```

Тут `$config` — копія незмінної конфігурації у дереві ізольованих залежностей, `$output` — відповідний новий JSON. Внутрішні команди наведені для звірки. Автоматичне відтворення виконує скрипт.

## 2. Зіставлення сигналів

| ID | Шлях від кореня | Правило | R0 | M3 | M3-fixed | Ризик у цьому контексті |
| --- | --- | --- | --- | --- | --- | --- |
| S01 | `backend/src/database/database.ts` | `security/detect-non-literal-fs-filename` | 6:3–6:48 | 6:3–6:48 | 6:3–6:48 | спростовано |
| S02 | `backend/src/modules/comments/comment.repository.ts` | `no-restricted-syntax` | 23:19–26:8 | 23:19–26:8 | 23:19–26:8 | спростовано |
| S03 | `backend/src/modules/issues/issue.repository.ts` | `security/detect-object-injection` | 32:23–32:32 | 27:23–27:32 | 32:23–32:32 | спростовано |
| S04 | `backend/src/modules/issues/issue.repository.ts` | `no-restricted-syntax` | 33:5–36:8 | 28:5–31:8 | 33:5–36:8 | спростовано |
| S05 | `backend/src/modules/issues/issue.repository.ts` | `security/detect-object-injection` | 37:33–37:42 | 32:33–32:42 | 37:33–37:42 | спростовано |
| S06 | `backend/src/modules/issues/issue.repository.ts` | `no-restricted-syntax` | 69:7–70:65 | 64:7–65:65 | 69:7–70:65 | спростовано |
| S07 | `backend/src/modules/issues/issue.repository.ts` | `no-restricted-syntax` | 74:19–77:8 | 69:19–72:8 | 74:19–77:8 | спростовано |
| S08 | `backend/src/modules/issues/issue.repository.ts` | `no-restricted-syntax` | — | 16:20–19:8 | — | підтверджено |

Координати задають початкові та кінцеві рядок і колонку за ESLint. У S08 вираз починається на рядку 16, сам SQL у M3 міститься на рядку 18. Порівняно шляхи від `backend/src/` та вміст `source` з LF у пам’яті. Для кожної спільної ділянки звірено файл, правило, виділений вираз і рядок його використання. Це розрізняє однакові `data[key]` у фільтрі та під час зв’язування. У M3 наступні п’ять спрацювань репозиторію зміщено на 5 рядків угору. Після патча вони повернулися на початкові координати. Усі сім спільних місць залишилися.

Назви нижче позначають ризики, які перевіряли під час ручного розбору. Синтаксичні збіги справжні в усіх випадках. Статус «спростовано» стосується конкретного шляху впливу HTTP-клієнта в цій моделі довіри. Вказівка перевірити конструкцію сама по собі не стверджує наявності вразливості.

### S01 · Довільний шлях із HTTP до файлової системи

**Діагностика ESLint** — `security/detect-non-literal-fs-filename`, рівень `warning` (1). Точний текст — «Found mkdirSync from package "node:fs" with non literal argument at index 0».

Файл `backend/src/database/database.ts`. R0 `6:3–6:48`, M3 `6:3–6:48`, M3-fixed `6:3–6:48`. Нижче наведено фрагмент із R0.

```typescript
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
```

**Шлях даних.** Конфігурація DATABASE_PATH або локальний ./data/app.db → createApp(dbPath) → openDatabase(path) → dirname → mkdirSync. Фікстура надає окремий шлях.

**Оцінка ризику — спростовано.** У цьому API HTTP-запит не обирає каталог. Передбачена довіра до локальної конфігурації та процесу запуску.

**Рішення.** Залишити як є. Контролювати права на каталог і джерело конфігурації. Доступ до конфігурації ОС, права та символьні посилання не перевіряли.

**Докази** — [server.ts#L2](../../backend/src/server.ts#L2), [app.ts#L15](../../backend/src/app.ts#L15), [database.ts#L5](../../backend/src/database/database.ts#L5), [context.ts#L6](../../backend/tests/context.ts#L6).

### S02 · Дані клієнта як SQL-код у списку коментарів

**Діагностика ESLint** — `no-restricted-syntax`, рівень `warning` (1). Точний текст — «SQLite: review nonliteral SQL and verify value binding.».

Файл `backend/src/modules/comments/comment.repository.ts`. R0 `23:19–26:8`, M3 `23:19–26:8`, M3-fixed `23:19–26:8`. Нижче наведено фрагмент із R0.

```typescript
    const items = this.db
      .prepare(
        `SELECT * FROM comments WHERE issue_id = ? ORDER BY created_at ASC, id ASC${limit !== undefined ? " LIMIT ? OFFSET ?" : ""}`,
      )
      .all(
        issueId,
        ...(limit !== undefined ? [limit, offset] : []),
      ) as unknown as Comment[];
```

**Шлях даних.** ID маршруту та параметри сторінки → parseId і pageQuerySchema → CommentRepository.list. У SQL обирається порожній рядок або стала LIMIT ? OFFSET ?.

**Оцінка ризику — спростовано.** ID, limit та offset передаються у .all() окремими значеннями. Гілка лише вибирає статичний фрагмент.

**Рішення.** Зберегти прив’язування та дві дозволені форми запиту. Висновок обмежений поточними двома варіантами пагінації.

**Докази** — [comment.controller.ts#L19](../../backend/src/modules/comments/comment.controller.ts#L19), [issue-query.schema.ts#L14](../../backend/src/modules/issues/schemas/issue-query.schema.ts#L14), [comment.repository.ts#L23](../../backend/src/modules/comments/comment.repository.ts#L23), [comments.test.ts#L4](../../backend/tests/comments.test.ts#L4).

### S03 · Вибір довільного ключа під час відбору полів

**Діагностика ESLint** — `security/detect-object-injection`, рівень `warning` (1). Точний текст — «Generic Object Injection Sink».

Файл `backend/src/modules/issues/issue.repository.ts`. R0 `32:23–32:32`, M3 `27:23–27:32`, M3-fixed `32:23–32:32`. Нижче наведено фрагмент із R0.

```typescript
    const keys = (
      ["title", "description", "priority", "assignee_id"] as const
    ).filter((key) => data[key] !== undefined);
```

**Шлях даних.** JSON PATCH → updateIssueSchema.strictObject → IssueService.update → фільтр дозволених імен у IssueRepository.update.

**Оцінка ризику — спростовано.** key перебирає лише title, description, priority та assignee_id. Зчитування data[key] перевіряє наявність значення. V05 підтвердив відмову для extra.

**Рішення.** Залишити закритий список і сувору схему. Оцінено шлях із HTTP за поточним списком ключів.

**Докази** — [update-issue.schema.ts#L7](../../backend/src/modules/issues/schemas/update-issue.schema.ts#L7), [issue.repository.ts#L28](../../backend/src/modules/issues/issue.repository.ts#L28), [http-controls.log#L17](security-logs/http-controls.log#L17).

### S04 · Довільний SQL у SET під час PATCH

**Діагностика ESLint** — `no-restricted-syntax`, рівень `warning` (1). Точний текст — «SQLite: review nonliteral SQL and verify value binding.».

Файл `backend/src/modules/issues/issue.repository.ts`. R0 `33:5–36:8`, M3 `28:5–31:8`, M3-fixed `33:5–36:8`. Нижче наведено фрагмент із R0.

```typescript
    this.db
      .prepare(
        `UPDATE issues SET ${keys.map((key) => `${key} = ?`).join(", ")} WHERE id = ?`,
      )
      .run(...keys.map((key) => data[key] as SQLInputValue), id);
```

**Шлях даних.** Схема PATCH → дозволені ключі з фіксованого списку → імена колонок та знаки ? у SET → .run(...значення, id).

**Оцінка ризику — спростовано.** Список визначено в коді. SQL отримує тільки ідентифікатори зі списку. Значення і ID прив’язані окремо. V05 та V11–V12 відхилено без змін.

**Рішення.** Зберегти обмеження імен та прив’язування значень. Потрібна повторна перевірка, якщо зміниться джерело імен колонок.

**Докази** — [issue.repository.ts#L28](../../backend/src/modules/issues/issue.repository.ts#L28), [issue.controller.ts#L40](../../backend/src/modules/issues/issue.controller.ts#L40), [http-controls.log#L23](security-logs/http-controls.log#L23).

### S05 · Довільне індексування під час прив’язування

**Діагностика ESLint** — `security/detect-object-injection`, рівень `warning` (1). Точний текст — «Generic Object Injection Sink».

Файл `backend/src/modules/issues/issue.repository.ts`. R0 `37:33–37:42`, M3 `32:33–32:42`, M3-fixed `37:33–37:42`. Нижче наведено фрагмент із R0.

```typescript
      .run(...keys.map((key) => data[key] as SQLInputValue), id);
```

**Шлях даних.** Відфільтрований список ключів → keys.map → data[key] → .run(..., id).

**Оцінка ризику — спростовано.** Під час другого читання ключі надходять із того самого фіксованого масиву. SQLInputValue є анотацією TypeScript. Значення перевіряє схема та прив’язує драйвер.

**Рішення.** Залишити спільний порядок колонок і значень. Висновок стосується зчитування із вже перевіреного об’єкта.

**Докази** — [issue.repository.ts#L30](../../backend/src/modules/issues/issue.repository.ts#L30), [update-issue.schema.ts#L7](../../backend/src/modules/issues/schemas/update-issue.schema.ts#L7), [issues.test.ts#L81](../../backend/tests/issues.test.ts#L81).

### S06 · Вставка тексту клієнта в COUNT

**Діагностика ESLint** — `no-restricted-syntax`, рівень `warning` (1). Точний текст — «SQLite: review nonliteral SQL and verify value binding.».

Файл `backend/src/modules/issues/issue.repository.ts`. R0 `69:7–70:65`, M3 `64:7–65:65`, M3-fixed `69:7–70:65`. Нижче наведено фрагмент із R0.

```typescript
    const where = conditions.length ? ` WHERE ${conditions.join(" AND ")}` : "";
    const total = Number(
      this.db
        .prepare(`SELECT COUNT(*) AS total FROM issues${where}`)
        .get(...values)!.total,
```

**Шлях даних.** Query → схеми фільтрів і сторінки → умови status, priority, search → з’єднання фіксованих виразів через AND.

**Оцінка ризику — спростовано.** У WHERE потрапляють задані розробником фрагменти з ?. Аргументи зберігаються у values і передаються через .get(...values). V16–V17 дали 422.

**Рішення.** Зберегти відокремлення фрагментів від значень. Стосується чинного набору умов і функцій пошуку.

**Докази** — [issue-query.schema.ts#L10](../../backend/src/modules/issues/schemas/issue-query.schema.ts#L10), [issue.repository.ts#L46](../../backend/src/modules/issues/issue.repository.ts#L46), [http-controls.log#L28](security-logs/http-controls.log#L28).

### S07 · Вставка тексту клієнта в SELECT списку заявок

**Діагностика ESLint** — `no-restricted-syntax`, рівень `warning` (1). Точний текст — «SQLite: review nonliteral SQL and verify value binding.».

Файл `backend/src/modules/issues/issue.repository.ts`. R0 `74:19–77:8`, M3 `69:19–72:8`, M3-fixed `74:19–77:8`. Нижче наведено фрагмент із R0.

```typescript
    const pagination = query.limit !== undefined ? " LIMIT ? OFFSET ?" : "";
    const items = this.db
      .prepare(
        `SELECT * FROM issues${where} ORDER BY created_at ASC, id ASC${pagination}`,
      )
      .all(
        ...values,
        ...(query.limit !== undefined ? [query.limit, query.offset ?? 0] : []),
      ) as unknown as Issue[];
```

**Шлях даних.** Ті самі фіксовані умови WHERE → заданий ORDER BY created_at ASC, id ASC → необов’язкова пагінація.

**Оцінка ризику — спростовано.** Фрагмент LIMIT ? OFFSET ? обирається за наявністю limit. Значення фільтрів, пошуку, limit та offset надходять через .all(). Сортування задає код.

**Рішення.** Залишити сталий порядок та параметри. Довільного клієнтського сортування в цій версії немає.

**Докази** — [issue.repository.ts#L67](../../backend/src/modules/issues/issue.repository.ts#L67), [issue-query.schema.ts#L14](../../backend/src/modules/issues/schemas/issue-query.schema.ts#L14), [issues.test.ts#L311](../../backend/tests/issues.test.ts#L311).

### S08 · Втрата параметризації title і псування даних

**Діагностика ESLint** — `no-restricted-syntax`, рівень `warning` (1). Точний текст — «SQLite: review nonliteral SQL and verify value binding.».

Файл `backend/src/modules/issues/issue.repository.ts`. M3 `16:20–19:8`. Нижче наведено фрагмент із M3.

```typescript
    const result = this.db
      .prepare(
        `INSERT INTO issues (title, description, priority, created_at) VALUES ('${data.title.replaceAll("'", "")}', ?, ?, ?)`,
      )
      .run(data.description, data.priority, new Date().toISOString());
```

**Шлях даних.** POST /issues → createIssueSchema і trim → IssueService.create → IssueRepository.create → replaceAll і підстановка назви в INSERT.

**Оцінка ризику — підтверджено.** Замість чотирьох параметрів M3 використовує три. Ручна зміна видаляє U+0027 до INSERT. AI-06 і незалежний GET за ID 2 зафіксували OBrien. У M3-fixed повернуто чотири параметри.

**Рішення.** Прийняти раніше перевірений патч M3-fixed. Зберегти AI-06. Встановлено порушення параметризації та цілісності. Можливість SQL-ін’єкції не доведено.

**Докази** — [m3.patch](mutations/m3.patch), [m3-fail-target.log](fixes/m3-fail-target.log), [m3-fail-control.json](fixes/m3-fail-control.json), [m3-fix.patch](fixes/m3-fix.patch), [m3-pass-control.json](fixes/m3-pass-control.json).

## 3. Безпечне збереження назв

Для R0 та M3-fixed ідентичність методу встановлено порівнянням Git-об’єктів. В обох версіях `issue.repository.ts` має blob `551b993c44b048969ffcf9032e2f045fa191734e`. Для M3 blob — `f6f4f32755eb1b61238351c0aa6821eb3be51486`.

```typescript
  create(data: CreateIssue): Issue {
    const result = this.db
      .prepare(
        "INSERT INTO issues (title, description, priority, created_at) VALUES (?, ?, ?, ?)",
      )
      .run(
        data.title,
        data.description,
        data.priority,
        new Date().toISOString(),
      );
    return this.find(Number(result.lastInsertRowid))!;
  }
```

| Версія | Маркери ? у INSERT | Порядок значень у .run | Обробка назви |
|---|---:|---|---|
| R0 | 4 | title, description, priority, created_at | Після trim передано data.title |
| M3 | 3 | description, priority, created_at | Значення title вбудоване в SQL після ручного вилучення U+0027 |
| M3-fixed | 4 | title, description, priority, created_at | Після trim передано data.title без ручного екранування чи вилучення символів |

У всіх трьох випадках час формує `new Date().toISOString()`. Порядок колонок збережено. Текстовий контракт [Issue.title](../../docs/requirements.md#L112) та [схема](../../backend/src/modules/issues/schemas/issue-fields.ts#L3) передбачають обрізання крайніх пробілів. Внутрішній апостроф має залишатися.

| Версія і докази | AI-06 | ID 1, вхід `Save button` | ID 2, вхід `O'Brien` |
|---|---|---|---|
| [R0](mutations/r0-m3.json) | [пройшов у T1](t1-test.log#L44) | 201 `Save button` → 200 `Save button` | 201 `O'Brien` → 200 `O'Brien` |
| [M3](mutations/mutant-m3.json) | [падіння 0/1](fixes/m3-fail-target.log) | 201 `Save button` → 200 `Save button` | 201 `OBrien` → 200 `OBrien` |
| [M3-fixed](fixes/m3-pass-control.json) | [пройшов 1/1](fixes/m3-pass-target.log) | 201 `Save button` → 200 `Save button` | 201 `O'Brien` → 200 `O'Brien` |

Це наявні докази із зафіксованого експерименту. T1 додає тести до коду R0. [Контроль FAIL](fixes/m3-fail-control.json) окремо підтвердив обидві відповіді M3. У журналі PASS до коміту HEAD ще вказує на M3, а `targetBlob` уже збігається з M3-fixed. У цьому кроці [додаткові запити на інтеграційній копії](security-logs/http-controls.json) повторно підтвердили обидві назви на коді R0 без зміни T1.

| Спосіб | Що підтверджено | Межа доказу |
|---|---|---|
| [AI-06](../../backend/tests/lr3-ai.test.ts#L169) і незалежні запити | POST і наступний GET повертають конкретні рядки. У M3 GET не дорівнює входу, хоча код створення правильний. Вміст POST підтвердив окремий контроль, бо тест зупинився на рядку 184. | HTTP 201 та навіть рівність POST і GET сумісні з однаково зіпсованим текстом. Ці приклади не встановлюють будову SQL або безпечність довільного вводу. |
| [Огляд коду і патча](fixes/m3-fix.patch) | Видно підстановку, причину втрати символу й точну відповідність чотирьох параметрів після виправлення. | Огляд самостійно не доводить поведінку запущеного процесу або можливість експлуатації. |
| [Статичний аналіз M3](security-m3.json) | Правило зафіксувало нелітеральний аргумент у конкретному виклику. S08 зникло у [M3-fixed](security-m3-fixed.json). | Селектор не простежує походження значень, не перевіряє семантику SQL і не моделює запуск. Відсутність сигналу не гарантує безпеки. |

## 4. Контрольні суми

| JSON | SHA-256 |
| --- | --- |
| [security-r0.json](security-r0.json) | `2c80fe0f0772fc2bf48fcf75ca5512a71a23ff0a4f52cf6e42206494cae70830` |
| [security-r0-repeat.json](security-r0-repeat.json) | `1f6c3579b90691d13579a12a6b8b0458a09566e44335e309a0434ae8108d1a10` |
| [security-m3.json](security-m3.json) | `92965d3be07e0a5d9f00bcffc9158b579f2cb360fd2cbb2a452b4029e2d2b010` |
| [security-m3-fixed.json](security-m3-fixed.json) | `1f6c3579b90691d13579a12a6b8b0458a09566e44335e309a0434ae8108d1a10` |

Початковий JSON збережено без змін. R0-repeat і M3-fixed побайтово ідентичні між собою в цьому запуску. Обидва збігаються з початковим R0 за всіма полями після нормалізації абсолютного префікса шляху й CRLF у `source`. В інших середовищах сирі SHA-256 можуть відрізнятися через ці змінні дані. Оригінальні JSON і логи зберігають локальні шляхи. Перед зовнішнім поширенням перегляньте [перевірки конфіденційності](security-checks.md).

У [реєстрі](findings-registry.md) кожне із 22 спрацювань має власний запис і спільний ID місця для усунення повторів.
