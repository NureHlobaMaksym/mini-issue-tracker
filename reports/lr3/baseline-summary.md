# ЛР3 · Початковий стан Mini Issue Tracker

**14 грудня 2026 · гілка `lab03-testing` · лише аудит R0 та T0**

Усі **15 тестів** пройшли. За [результатами аудиту](t0-acceptance-audit.md) повністю перевірено **12 із 34 AC**, частково — **17**, без цільової перевірки залишилося **5**. Це експертна оцінка тверджень у тестах. Покриття виконуваного коду має окремі знаменники. Наприклад, у `issue-fields.ts` виконано всі 8 вимірюваних рядків, але жоден тест не перевіряє межу опису у 2000 символів.

## 1. Вихідна версія та прогін

| Показник | Фактичний результат |
|---|---|
| HEAD, `lab02-implemented`, R0 | `b72512dc4ce1beafacfa08e7c57a44940c396a8f` |
| Дерево `backend/tests` | `c21bdaec82e7c9613df204e48b2cae1f37e8863c` |
| Початкове робоче дерево | `git status --porcelain=v1 -uall` без виводу |
| Середовище | Windows 11 Home x64, PowerShell 5.1, Git 2.52.0.windows.1, Node.js 24.12.0, npm 11.6.2, SQLite 3.50.4 |
| [`npm.cmd test`](t0-test.log) | exit 0. Зібрано 15, пройдено 15, невдалих 0, пропущених 0, скасованих 0, TODO 0 |
| Повний час команди з кореня | **3,369838 с**, включно з npm та запуском workspace |
| Час за `node:test` | **1,8918596 с** за `duration_ms=1891.8596` у звичайному прогоні |
| [`npm.cmd run check`](t0-check.log) | exit 0, 7,326565 с. Перевірено backend, його тести й frontend |
| [`npm.cmd run lint`](t0-lint.log) | exit 0, 3,734941 с. ESLint для backend і frontend з `--max-warnings 0` |
| [Покриття рядків](coverage-t0.json) | **167 / 198 = 84,34 %**, пропущено 31 |
| [Покриття гілок](coverage-t0.json) | **65 / 94 = 69,15 %**, пропущено 29 |
| [Статичний аналіз R0](security-r0.json) | exit 0, 27 файлів, 7 попереджень, 0 помилок, 0 прихованих повідомлень |

У [журналі середовища](baseline-environment.txt) наведено версії, час початку в UTC, контрольні суми, коди завершення та вивід контрольного повтору з покриттям. Вимір команд виконано по одному разу без інструментування, послідовно, через `process.hrtime.bigint()` навколо `spawnSync`. Для порівняння повного часу слід застосовувати той самий спосіб і той самий рівень запуску. Час із покриттям до цього показника не домішувався. Два процеси тестів надрукували `ExperimentalWarning` про `node:sqlite`. Обидва завершилися успішно.

## 2. Контракт і фактична реалізація

Проаналізовано [requirements.md](../../docs/requirements.md), [api-contract.md](../../docs/api-contract.md), [architecture.md](../../docs/architecture.md), [traceability.csv](../../docs/traceability.csv) та [ai-log.md](../../docs/ai-log.md) на R0. Документи фіксують DEC-01–DEC-06, дев’ять базових маршрутів, два тестові облікові записи без підтвердження особи та окрему майбутню FR-08. Журнал AI-01–AI-12 описує узгодження вимог ЛР1. Матриця містить планові назви тестів. Фактичні випадки визначено за кодом T0 та виводом `node:test`.

- **Стек.** Архітектура ЛР1 описує Python, FastAPI й pytest. У [README](../../README.md) і коді R0 реалізовано TypeScript ESM, Fastify 5.12.8, Zod 4.6.7, `node:sqlite`, Swagger та Vue 3.5.47. TypeScript працює у строгому режимі. `node:test` і `node:assert/strict` запускаються через `tsx` 4.23.15, для викликів API використано Fastify `inject`. Типи перевіряють `tsc` і `vue-tsc`, правила якості — ESLint 9.39.5. Покриття і перевірку безпеки виконано окремо.
- **Залежності.** [Корінь](../../package.json) делегує `test` workspace [backend](../../backend/package.json), а `check` обом workspace, включно з [frontend](../../frontend/package.json). [Lockfile](../../package-lock.json) версії 3 має 303 ключі `packages`. Три записи проєкту узгоджено з маніфестами, є два локальні посилання і 298 зовнішніх записів з `resolved` та `integrity`. Обидва workspace мають TypeScript 5.9.3. Коренева копія 6.0.3 також видна у `vue-tsc --version`, версія самого пакета `vue-tsc` — 3.4.1. `npm ci` виконано до аудиту за вхідними даними. Встановлені пакети переглянуто через `npm.cmd ls --depth=0`.
- **Backend.** [server.ts](../../backend/src/server.ts) відкриває застосунок через [createApp](../../backend/src/app.ts). Фабрика налаштовує Fastify, обробку помилок, перевірку параметрів, Swagger та модулі health, users, issues і comments. Контролери і схеми перевіряють форму запиту, сервіси — наявність та стан, репозиторії працюють із SQL. [database.ts](../../backend/src/database/database.ts) активує зовнішні ключі, WAL та `busy_timeout`, створює схему і довідник. Для операцій у `transaction` використовуються `BEGIN IMMEDIATE`, `COMMIT` і `ROLLBACK`. PATCH записує тільки передані поля. Запити списків сортують за `created_at ASC, id ASC`.
- **Frontend.** 58 файлів у `frontend/src`. Vue-компоненти розподілені між `ui`, `layout`, `issues`, `comments`. Хуки керують станом і завантаженням, сервіси — запитами та валідацією. Vite 7.3.8 перенаправляє `/api` на локальний порт 3100. Compose зіставляє його з портом 3000 контейнера і зберігає БД у `tracker-data`. На додачу до базових маршрутів, які повертають масиви, є окремі `GET /issues/page`, `GET /issues/:id/comments/page` і `GET /issues/statistics`. У T0 є перевірка сторінкових маршрутів backend. Браузер та Docker не запускалися.
- **Skill.** [tracker-slice v1](../../.agents/skills/tracker-slice/SKILL.md) та [зрізи A–D](../../.agents/skills/tracker-slice/references/slices.md) присутні. Git-дерево каталогу на HEAD та `lab02-skill-v1` однакове, `7f0a614d0c39c9bbec90312db3bfa109200ab444`. Шляхи, правила TypeScript, SQLite, сумісність базових масивів, сторінок, українського пошуку й команди npm відповідають R0. Skill призначений для змін API з тестами. Тут перевірено вміст і придатність, процедуру реалізації чи виправлення не застосовано.

## 3. Чому версії слід розрізняти

`lab02-final` має хеш `90910cad0267ac2a63dc4e8c9caf1274a48dd907`. Спільний предок двох тегів — `aefb5cc369c2229f0d8b1d6253fda70471b77b1c`. Різниця між знімками становить 216 файлів, 9581 вставлений і 2850 вилучених рядків. Порівняння виконано через `git diff` та `git show`. Версію final не запускали та не об’єднували з R0.

| Предмет | `lab02-implemented` · R0 | `lab02-final` · за кодом і тестами тегу |
|---|---|---|
| Переходи | IN_PROGRESS → OPEN дає 409, CLOSED → OPEN дає 409 | IN_PROGRESS → OPEN дозволено. CLOSED залишається кінцевим станом |
| Загальний PATCH для CLOSED | Заборонено, зокрема призначення і зняття, 409 | `IssueService.update` без заборони за станом. Тести очікують 200 для назви та виконавця |
| Створення і виконавець | POST відхиляє `assignee_id`, далі дозволено 1, 2 або `null` у PATCH | POST дозволяє `assignee_id`. Допустимість додатного ID залежить від членства у проєкті |
| Автор та доступ | Синтетичний довідник, коментарі дозволено і для CLOSED | Перевірка членства, за ввімкненої автентифікації автор повинен збігатися з користувачем. У фікстурі final `authenticate: false` |
| Архітектура і функції | Fastify, прямий драйвер SQLite, локальний трекер | NestJS із Fastify, TypeORM, better-sqlite3, міграції, проєкти, запрошення, сесії та логічне видалення заявок |
| Перевірки та документи | T0 з 15 випадків і Skill v1 | Змінені очікування матриці й редагування, додані випадки меж опису, часу, валідації статусу та рестарту. Skill за тим самим шляхом відсутній |

Для перевірки правил використано файли `backend/src/modules/issues/{constants/status-transitions.ts,issue.service.ts,issue.repository.ts,schemas/create-issue.schema.ts,schemas/issue-fields.ts}`, `backend/src/modules/comments/comment.service.ts` і `backend/tests/` обох тегів. Збігаються базові переліки станів та пріоритетів, межі 3–120, 2000 і 1000, принцип AND і порядок списку. Між цими тегами `requirements.md`, `api-contract.md` та `architecture.md` не мають різниці. Очікування final щодо повернення до OPEN і редагування CLOSED суперечать FR-04, FR-03 та FR-05 ЛР1. Тести з final не враховано в аудиті T0.

## 4. Як виміряно покриття

У маніфестах відсутній сценарій покриття. Для збереження поточного `tsx --test tests/*.test.ts` використано Istanbul та окремий скрипт з додатка. `istanbul-lib-instrument` 6.0.3 розбирає оригінальний TypeScript із `parserPlugins: ['typescript']`. Хук завантаження перевіряє збіг джерела з файлом і додає лічильники в пам’яті до обробки `tsx`. Звіт використовує координати оригінальних файлів. Змін на диску у `src` або `tests` немає.

1. Перелік файлів на диску звірено з `git ls-files backend/src`. Для **всіх 27** файлів заздалегідь створено карти з нульовими лічильниками. У каталозі немає сторонніх чи згенерованих файлів. Виключені frontend, тести, `dist`, залежності та конфігурація.
2. Карти обох процесів T0 перевірено на відповідність початковим і об’єднано через `istanbul-lib-coverage` 3.2.2. Завантажено 23 файли. У знаменнику залишено `server.ts` з **0/6 рядків і 0/6 гілок**. Три файли, що містять лише оголошення інтерфейсів `Comment`, `Issue`, `Page`, мають по 0/0 і `pct: null`. Вручну написаний `api-documentation.ts` включено повністю.
3. Рядок рахується один раз за початком оператора. Якщо на ньому кілька операторів, береться максимум їхніх сумарних лічильників. Для гілок враховано окремі лічильники шляхів у `if`, умовних і логічних виразах та параметрах за замовчуванням за правилами Istanbul. Це метрика інструмента, окрема від дев’яти бізнес-переходів. Відсотки отримано з глобальних цілих сум і округлено до двох знаків.
4. [coverage-t0.json](coverage-t0.json) містить `total.lines`, `total.branches`, відповідні `covered`, `total`, `pct`, дані кожного файла, `lineHits`, `missingLines` та `branchHits`. Окремий перерахунок із сирих лічильників обох процесів підтвердив усі чисельники та знаменники. Два успішні інструментовані прогони дали однаковий SHA-256 звіту і по 15/15. Перший технічний запуск завантажувача до збору тестів завершився помилкою обробки Windows-шляху. У тимчасовому засобі виправлено подання шляху в `NODE_OPTIONS`.

| Ділянка `backend/src` | Рядки | Гілки | Що пропущено |
|---|---:|---:|---|
| `api-documentation.ts` | 1/20 | 0/17 | Перетворення схеми Swagger |
| `server.ts` | 0/6 | 0/6 | Вхід у сервер, порт, оточення та сигнали |
| `app.ts` | 29/31 | 19/23 | Внутрішня помилка 500 і частина умов обробки запитів |
| `modules/health/health.controller.ts` | 1/2 | 0/0 | Успішне тіло відповіді перевірки доступності |
| `modules/issues/issue.controller.ts` | 18/19 | 0/0 | Виклик статистики |
| `modules/issues/issue.service.ts` | 16/17 | 8/8 | Виклик статистики |
| `modules/issues/issue.repository.ts` | 27/28 | 13/14 | SQL статистики й запасне значення для offset |
| `database/database.ts` | 13/13 | 1/2 | Нерядковий аргумент `unicode_lower` |

У решті файлів немає непокритих вимірюваних рядків чи гілок. За допомогою `fs.watch` під час кожного прогону покриття спостерігалося 15 окремих шляхів `tracker-test-*/test.db`, після закриття залишилося 0 таких каталогів. Список для повторного прогону є в [baseline-environment.txt](baseline-environment.txt). Контрольні записи у робочу БД не вносилися.

## 5. Статичний аналіз вихідного коду

Для R0 `b72512dc4ce1beafacfa08e7c57a44940c396a8f` збережено [security-r0.json](security-r0.json) у вихідному форматі ESLint. Використано TypeScript-парсер 8.75.0 та 15 правил [eslint-plugin-security 4.2.1](https://github.com/eslint-community/eslint-plugin-security#rules) з `security/recommended`. Ще одне правило ESLint `no-restricted-syntax` окремо позначає виклики `.prepare()` і `.exec()` з нелітеральним першим аргументом. Воно потрібне для ручної перевірки побудови SQL з `node:sqlite`. Обидві перевірки працюють за синтаксисом, без повного відстеження походження значень. Попередження не блокують цей окремий запуск. Звичайний проєктний lint використовує власну конфігурацію.

| Правило | Файл від `backend/src` та рядок | Що встановлено під час огляду R0 |
|---|---|---|
| `security/detect-non-literal-fs-filename` | `database/database.ts:6` | `mkdirSync(dirname(path))` отримує шлях із фабрики застосунку. Джерелом є `DATABASE_PATH`, локальне значення за замовчуванням або тимчасовий шлях тесту. Передавання шляху від HTTP-клієнта не виявлено. Довіра до конфігурації середовища залишається умовою. |
| `security/detect-object-injection` | `modules/issues/issue.repository.ts:32` | `data[key]` лише відбирає передані поля з фіксованих `title`, `description`, `priority`, `assignee_id`. Довільного ключа з тіла запиту немає. |
| `security/detect-object-injection` | `modules/issues/issue.repository.ts:37` | Використано той самий обмежений список ключів. Значення передано драйверу через `.run`. Доступ довільним ключем не підтверджено. |
| `no-restricted-syntax` | `modules/comments/comment.repository.ts:23` | Вибір між двома сталими фрагментами пагінації. ID, limit і offset передаються як значення в `.all`. |
| `no-restricted-syntax` | `modules/issues/issue.repository.ts:33` | В UPDATE вбудовуються лише імена з фіксованого списку та знаки `?`. Значення і ID прив’язані окремо. |
| `no-restricted-syntax` | `modules/issues/issue.repository.ts:69` | Для COUNT умови WHERE складено з фіксованих предикатів через AND. Параметри фільтрів і пошуку надходять у `.get(...values)`. |
| `no-restricted-syntax` | `modules/issues/issue.repository.ts:74` | Для SELECT використано ті самі предикати та сталий фрагмент пагінації. Значення передаються через `.all`. |

**Висновок за сімома повідомленнями.** Конструкції знайдено, небезпечне використання вхідних даних у цих місцях під час огляду не підтверджено. Глобальних вимкнень правил і виправлень не застосовано. Для INSERT у [issue.repository.ts, рядки 15–26](../../backend/src/modules/issues/issue.repository.ts#L15) окремо перевірено прив’язку `data.title` до параметра. У T0 немає прямої перевірки збереження `O'Brien`. Статичний аналіз не встановлює фактичного результату GET для цієї назви та не гарантує відсутності інших проблем. Перевірку залежностей `npm audit` для цього висновку не використовували.

Для порівняння R0, M3 і M3-fixed слід зберегти той самий парсер, усі 16 правил, однакову область `backend/src/**/*.ts` та аргументи CLI. Для кожної версії фіксують її власний хеш, змінюють ім’я вихідного JSON і порівнюють повідомлення за шляхом від кореня, правилом та місцем у вихідному коді. ESLint записує абсолютні шляхи. Обидва сканування проведено виключно на R0 й отримано ідентичні JSON.

## 6. Знахідки та пріоритети наступного етапу

Виконаний T0 не зафіксував падінь. Є дві розбіжності, які слід відокремити від прогалин тестування.

- [parseId](../../backend/src/shared/validation/parse.ts#L17) використовує `Number.isSafeInteger`. [T03](../../backend/tests/issues.test.ts#L47) вимагає 422 для `9007199254740992`. ЛР1 описує додатний десятковий ID без верхньої межі та передбачає 404 для коректного відсутнього ID. Варто узгодити межу представлення ID перед визначенням очікувань поза чотирма прикладами AC-02-05.
- [server.ts, рядки 7–11](../../backend/src/server.ts#L7) читає `PORT`, але повідомлення про запуск містить константу 3000. За іншого порту текст буде неточним. Це висновок з огляду вихідного коду, окремого запуску сервера не виконано.

**Рекомендації на наступний етап**

1. Закрити п’ять пропущених AC. Це POST для меж опису й `null` (01-04), порожній перетин двох фільтрів (02-02), рівний час заявок (02-06), чотири некоректні тіла операції статусу (04-05), відсутність запису після `HIGH` і рестарту (07-02).
2. Перевірити точну назву `O'Brien` за ID після 201. Для збереження після відмови фіксувати стан перед змішаним PATCH, звірити 422, GET одразу та GET після повторного відкриття файла. У T07 перевірка без рестарту вже є, T13 бере еталон запізно.
3. Перевірити незмінність усіх полів після самопереходів, назви й попередньо призначеного виконавця на CLOSED, очищення опису, порядок коментарів за однакового часу, пробіли на межі довжини та точні відповіді помилок.

[Повний аудит T0](t0-acceptance-audit.md) містить докази за кожним критерієм і матрицю дев’яти переходів. Нові тести, T_AI, T1, мутації, виправлення й оцінку виявлення мутацій на цьому етапі не виконували. За підсумком аудиту змінені лише звітні матеріали в `reports/lr3/`. Комітів, тегів, об’єднання гілок і push не було.

## 7. Команди й відтворення на Windows

Команди аудиту виконувалися з кореня. Нижче наведено основні виклики. Для читання джерел використано `Get-Content -Encoding UTF8`, `rg`, `git show` та `git diff`. Початкове чисте дерево стосується моменту перед створенням звітів.

```powershell
git status --short --branch
git status --porcelain=v1 -uall
git rev-parse HEAD
git rev-parse 'lab02-implemented^{commit}' 'lab02-final^{commit}'
git merge-base lab02-implemented lab02-final
git diff --shortstat lab02-implemented lab02-final
git diff --name-status lab02-skill-v1 lab02-implemented -- .agents
git show lab02-final:backend/src/modules/issues/constants/status-transitions.ts
git show lab02-final:backend/src/modules/issues/issue.service.ts
git show lab02-final:backend/tests/issues.test.ts
git ls-files 'backend/src/*.ts'
node --version
npm.cmd --version
npm.cmd ls --depth=0
npm.cmd test
npm.cmd run check
npm.cmd run lint
git diff --exit-code HEAD --
git diff --exit-code --cached
```

Для окремого відтворення потрібні встановлені залежності R0 та Node.js 24.12.0. Файли нижче відновлюються з цього документа в новий каталог у `%TEMP%`. У репозиторії вони не створюються. Команди записують повторні звіти до тимчасового каталогу й зберігають початкові артефакти недоторканими. Для аналізу безпеки достатньо `security.cjs` та команди ESLint. У разі запуску в іншій робочій копії шляхи до проєктних пакетів беруться з поточного каталогу.

```powershell
$base = Join-Path ([IO.Path]::GetTempPath()) ('lr3-audit-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $base | Out-Null
$utf = [Text.UTF8Encoding]::new($false)
$doc = [IO.File]::ReadAllText((Join-Path $PWD 'reports/lr3/baseline-summary.md')).Replace([string][char]13, '')
$blocks = [regex]::Matches($doc, '(?ms)^\x60{3}javascript\n(.*?)\n\x60{3}$')
if ($blocks.Count -ne 2) { throw 'Expected two JavaScript blocks' }
[IO.File]::WriteAllText((Join-Path $base 'measure.cjs'), $blocks[0].Groups[1].Value, $utf)
[IO.File]::WriteAllText((Join-Path $base 'security.cjs'), $blocks[1].Groups[1].Value, $utf)
npm.cmd install --prefix "$base" --ignore-scripts --no-save --no-package-lock --no-audit --no-fund istanbul-lib-instrument@6.0.3 istanbul-lib-coverage@3.2.2 eslint-plugin-security@4.2.1
if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
node "$base\measure.cjs" "$base\coverage.json"
if ($LASTEXITCODE -ne 0) { throw 'coverage failed' }
.\node_modules\.bin\eslint.cmd --no-config-lookup --no-inline-config --config "$base\security.cjs" "backend/src/**/*.ts" --format json --output-file "$base\security-r0.json"
if ($LASTEXITCODE -ne 0) { throw 'ESLint failed' }
Get-FileHash -LiteralPath "$base\coverage.json","$base\security-r0.json" -Algorithm SHA256
```

<details>
<summary>Додаток A · measure.cjs · інструментування наявного T0 в пам’яті</summary>

```javascript
const fs = require('node:fs'), path = require('node:path');
const { fileURLToPath } = require('node:url');
const { registerHooks } = require('node:module');
const { execFileSync, spawn } = require('node:child_process');
const { createInstrumenter } = require('istanbul-lib-instrument');
const { createCoverageMap } = require('istanbul-lib-coverage');
const inst = createInstrumenter({ esModules: true, parserPlugins: ['typescript'] });
const posix = p => p.split(path.sep).join('/');
const read = f => fs.readFileSync(f, 'utf8');
const env = process.env;
if (env.LR3_RUN && env.NODE_TEST_CONTEXT) {
  const root = env.LR3_ROOT;
  registerHooks({ load(url, ctx, next) {
    const result = next(url, ctx);
    if (!url.startsWith('file:')) return result;
    const name = posix(path.relative(root, fileURLToPath(url)));
    if (!/^backend\/src\/.*\.ts$/.test(name)) return result;
    const source = Buffer.from(result.source).toString('utf8');
    if (source !== read(path.join(root, name))) throw Error('Not raw TS: ' + name);
    return { ...result, source: inst.instrumentSync(source, name) };
  }});
  process.on('exit', () => fs.writeFileSync(
    path.join(env.LR3_RUN, process.pid + '.json'), JSON.stringify(globalThis.__coverage__ || {})
  ));
} else if (!env.LR3_RUN) {
  measure().catch(e => { console.error(e); process.exitCode = 1; });
}
async function measure() {
  const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();
  const names = fs.readdirSync('backend/src', {recursive:true, withFileTypes:true})
    .filter(x => x.isFile()).map(x => posix(path.relative('.', path.join(x.parentPath, x.name)))).sort();
  const tracked = git('ls-files', 'backend/src').split(/\r?\n/).sort();
  if (names.join() !== tracked.join() || names.some(n => !n.endsWith('.ts'))) throw Error('Check scope');
  const map = createCoverageMap({});
  for (const file of names) {
    inst.instrumentSync(read(file), file);
    map.addFileCoverage(inst.lastFileCoverage());
  }
  const run = fs.mkdtempSync(path.join(__dirname, 'raw-'));
  const temp = path.join(run, 'tmp');
  fs.mkdirSync(temp);
  const dbs = new Set();
  const watcher = fs.watch(temp, {recursive:true}, (_, f) => {
    if (f && /^tracker-test-[^/]+\/test\.db$/.test(posix(f))) dbs.add(posix(f));
  });
  const child = spawn(env.ComSpec, ['/d','/s','/c','npm.cmd test'], {
    windowsHide:true, stdio:'inherit',
    env:{ ...env, LR3_ROOT:process.cwd(), LR3_RUN:run, TEMP:temp, TMP:temp,
      NODE_OPTIONS:((env.NODE_OPTIONS || '') + ' --require "' + posix(__filename) + '"').trim() }
  });
  const exit = await new Promise((ok, fail) => { child.on('error', fail); child.on('exit', ok); });
  watcher.close();
  if (exit !== 0) throw Error('npm test exit ' + exit);
  const seen = new Set();
  const workers = fs.readdirSync(run).filter(f => f.endsWith('.json'));
  for (const file of workers) {
    const raw = JSON.parse(read(path.join(run,file)));
    if (!Object.keys(raw).length) throw Error('No counters');
    for (const [name, data] of Object.entries(raw)) {
      if (!names.includes(name)) throw Error(name);
      seen.add(name);
      const original = map.fileCoverageFor(name).data;
      for (const key of ['statementMap','branchMap','fnMap'])
        if (JSON.stringify(original[key]) !== JSON.stringify(data[key])) throw Error(name + ' ' + key);
    }
    map.merge(raw);
  }
  if (!seen.has('backend/src/app.ts')) throw Error('No app coverage');
  const counts = summary => Object.fromEntries(['lines','branches'].map(key => {
    const { covered, total } = summary[key];
    return [key,{ covered, total, pct: total ? +(100 * covered / total).toFixed(2) : null }];
  }));
  const files = {};
  for (const name of names) {
    const c = map.fileCoverageFor(name);
    const branches = Object.entries(c.branchMap).map(([k,b]) =>
      ({type:b.type,line:b.loc.start.line,hits:c.b[k]}));
    files[name] = {loaded:seen.has(name), ...counts(c.toSummary()),
      lineHits:c.getLineCoverage(), missingLines:c.getUncoveredLines().map(Number), branchHits:branches};
  }
  const result = {
    commit:git('rev-parse','HEAD'), tool:'istanbul-lib-instrument@6.0.3 + istanbul-lib-coverage@3.2.2',
    source:'backend/src/**/*.ts', command:'npm.cmd test', workers:workers.length,
    inventory:names.length, loaded:seen.size, total:counts(map.getCoverageSummary()), files
  };
  console.log('workers',workers.length,'files',names.length,'loaded',seen.size,result.total);
  console.log('Observed SQLite paths', dbs.size, [...dbs].sort(), 'remaining',fs.readdirSync(temp).filter(f=>f.startsWith('tracker-test-')));
  console.log('Not loaded',names.filter(n => !seen.has(n)));
  fs.writeFileSync(process.argv[2], JSON.stringify(result,null,2)+'\n');
}
```

</details>

<details>
<summary>Додаток Б · security.cjs · конфігурація статичного аналізу</summary>

```javascript
const security = require('eslint-plugin-security');
const project = require('node:module').createRequire(require('node:path').resolve('package.json'));
const ts = project('typescript-eslint');
module.exports = [{
  ...security.configs.recommended,
  files: ['backend/src/**/*.ts'],
  languageOptions: { parser: ts.parser, sourceType: 'module' },
  rules: {
    ...security.configs.recommended.rules,
    'no-restricted-syntax': ['warn', {
      selector: 'CallExpression[callee.type="MemberExpression"][callee.property.name=/^(prepare|exec)$/]:not([arguments.0.type="Literal"]):not([arguments.0.type="TemplateLiteral"][arguments.0.expressions.length=0])',
      message: 'SQLite: review nonliteral SQL and verify value binding.'
    }]
  }
}];
```

</details>
