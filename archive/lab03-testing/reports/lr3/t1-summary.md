# ЛР3 · Підсумок формування T1 на R0

**14.12.2026 · Mini Issue Tracker · `lab03-testing`**  
R0 — `b72512dc4ce1beafacfa08e7c57a44940c396a8f` (`lab02-implemented`). T1 сформовано в робочому дереві без окремого коміту. Хеш R0 позначає базовий код застосунку. Для ідентифікації доданих тестів нижче наведено SHA-256 файлів.

**Обидва повні прогони успішні, 31/31.** Нові вісім сценаріїв дали докази для 15 раніше частково перевірених AC. За [повторним аудитом](t1-acceptance-audit.md) повністю перевірено всі 34 AC для FR-01–FR-07. Покриття рядків і гілок залишилося на рівні T0. Під час цих перевірок дефектів R0, що відтворюються падінням тесту, не виявлено.

## 1. Склад та результати

До T1 входять 15 успадкованих випадків T0, 7 прийнятих AI-тестів, 1 допрацьований AI-тест (AI-06) і 8 додаткових сценаріїв S-01–S-08 за наданим планом із допомогою AI. Походження, умови й перевірки кожного додаткового сценарію наведено в [окремому звіті](supplemental-scenarios.md). Персональний внесок студентів чи факт людського рев’ю не встановлювався.

| Запуск у порядку виконання | Каталог і команда | Результат | Час `node:test`, с | Повний час команди, с |
|---|---|---|---:|---:|
| [S-01–S-08](supplemental-test.log) | `backend` · `..\node_modules\.bin\tsx.cmd --test tests/lr3-supplemental.test.ts` | 8/8, exit 0 | 1,9877032 | 2,253271 |
| [T1](t1-test.log) | корінь · `npm.cmd test` | 31/31, exit 0 | 2,0234565 | 3,229913 |
| [Повтор T1](t1-repeat-test.log) | корінь · `npm.cmd test` | 31/31, exit 0 | 1,9675914 | 3,251679 |
| [Типізація](t1-check.log) | корінь · `npm.cmd run check` | exit 0 | — | 7,649572 |
| [Лінтинг](t1-lint.log) | корінь · `npm.cmd run lint` | exit 0 | — | 3,597050 |

У кожному тестовому запуску 0 невдалих, 0 пропущених, 0 скасованих і 0 TODO. `node:sqlite` видав звичайне `ExperimentalWarning`. Типізація охопила обидва workspace та тести, ESLint перевірив backend і frontend з `--max-warnings 0`. У двох повних логах ті самі назви 31 випадку. Внутрішні цикли з кількома вхідними значеннями не збільшують лічильник тестів.

Для зіставлення з [T0](baseline-environment.txt) використано той самий локальний Windows x64, Node.js 24.12.0, npm 11.6.2, tsx 4.23.15 та SQLite 3.50.4. Звичайні повні прогони запускалися з кореня через `cmd /d /s /c npm.cmd test`. Як у T0, `process.hrtime.bigint()` вимірював інтервал навколо `spawnSync` з перенаправленням обох потоків у файл. У тривалість входять npm та запуск workspace. Окремий прогін Istanbul не використовувався для порівняння часу.

## 2. Зіставлення з T0

| Метрика | T0 | T1 | Зміна |
|---|---:|---:|---:|
| Пройдено / зібрано | 15/15 | 31/31 | +16 випадків |
| Повністю перевірено AC | 12/34 (35,29 %) | 34/34 (100 %) | +22 AC |
| Частково перевірено AC | 17 | 0 | −17 |
| AC без цільової перевірки | 5 | 0 | −5 |
| Рядки backend | 167/198 (84,34 %) | 167/198 (84,34 %) | 0 в. п. |
| Гілки backend | 65/94 (69,15 %) | 65/94 (69,15 %) | 0 в. п. |
| Повна команда без Istanbul, с | 3,369838 | 3,229913 і 3,251679 | Середнє T1 — 3,240796 с |

Проміжний набір [T0 + AI](acceptance-gaps-after-ai.md) мав 19 повних і 15 часткових перевірок. На останньому кроці додано 15 повних перевірок за рахунок S-01–S-08. Загальна різниця від T0 включає також внесок восьми AI-тестів. Одиничний базовий вимір і два прогони T1 не дають підстав стверджувати прискорення. Файли тестів виконувалися в окремих процесах.

## 3. Вимірювання покриття

Використано наявну ізольовану інсталяцію з T0 і той самий `measure.cjs` з [додатка A](baseline-summary.md). Перевірено збіг тексту скрипта та SHA-256 `2A0E846DC4A723E5F32FD9E81A0B3B2B11909557EEBA1471D68C6840EECBF367`. Версії — `istanbul-lib-instrument@6.0.3` і `istanbul-lib-coverage@3.2.2`. Після підготовки змінної `$base` за інструкцією T0 команда з кореня має такий вигляд.

```powershell
node "$base\measure.cjs" reports/lr3/coverage-t1.json
```

Інструментування в пам’яті оригінальних TypeScript-джерел, `esModules: true`, `parserPlugins: ['typescript']`, нульова карта для кожного файла до завантаження й об’єднання карт процесів збережені. Обидва звіти охоплюють ті самі 27 файлів `backend/src`. Завантажено 23, включено незавантажений `server.ts` і три файли інтерфейсів із нульовими знаменниками. Frontend, тести, залежності та згенеровані файли відсутні в обох звітах.

Незалежно перераховано лічильники із сирих даних чотирьох тестових процесів. Перевірено відповідність кожного рядка та кожної гілки [coverage-t1.json](coverage-t1.json). У порівнянні з [coverage-t0.json](coverage-t0.json) частота виконання зросла для **154 рядків і 47 гілок**, множина покритих позицій не змінилась. Наприклад, [перевірка довжини коментаря](../../backend/src/modules/comments/schemas/create-comment.schema.ts#L11) виконалася 17 разів проти 9. У T0 вона вже спрацьовувала. S-07 додав доказ того, що крайній пробіл враховується в межі довжини, а дані після відмови залишаються незмінними.

| Файл від `backend/src/` | Непокрито рядків | Непокрито гілок |
|---|---:|---:|
| `api-documentation.ts` | 19 | 17 |
| `server.ts` | 6 | 6 |
| `app.ts` | 2 | 4 |
| `database/database.ts` | 0 | 1 |
| `modules/health/health.controller.ts` | 1 | 0 |
| `modules/issues/issue.controller.ts` | 1 | 0 |
| `modules/issues/issue.service.ts` | 1 | 0 |
| `modules/issues/issue.repository.ts` | 1 | 1 |
| **Разом** | **31** | **29** |

Найбільше невиконаних рядків у формуванні документації та запуску сервера. Також не викликано успішний обробник `GET /health`, статистику й частину обробки помилок. Повний результат за 34 AC стосується конкретних функціональних правил ЛР1.

## 4. Ізоляція та цілісність

Кожний тест використовує [context(t)](../../backend/tests/context.ts#L6), окремий каталог `tracker-test-*` та власний `test.db`. Під час вимірювання з Istanbul спостерігач `fs.watch` зафіксував 31 унікальний відносний шлях до SQLite для 31 тесту. Після виходу в ізольованій теці залишилося 0 тестових каталогів. Перед і після кожного звичайного прогону також було 0 таких каталогів. У T13, AI-05, AI-08 і S-08 повторно відкривається той самий файл у межах відповідного тесту. Виконано перезапуск екземпляра Fastify й SQLite у тому самому процесі. Робоча БД не була ціллю тестів, контрольний запис у ній не створювався.

| Перевірений об’єкт | Ідентифікатор |
|---|---|
| `backend/src` у R0, Git tree | `70eb9f36b5a4c621869add04b63bde5f58783d5f` |
| `backend/tests` у R0, Git tree T0 | `c21bdaec82e7c9613df204e48b2cae1f37e8863c` |
| `issues.test.ts` · SHA-256 | `9D4DD1403BACC255D5665FFFCFAD539A35780914E07E456070B3ABDF200A7C0E` |
| `comments.test.ts` · SHA-256 | `B4EFE93942E6967A34771C404423F9658011EC5AEE1F5D3294421F195A410CCD` |
| `context.ts` · SHA-256 | `C6070937B81951D1A50C49597F61CE84EA186C89D92D75DF87FB51B9DB83EA28` |
| `lr3-ai.test.ts` · SHA-256 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| `t-ai-draft.txt` · SHA-256 | `F5DEC016C9BC4C8F45A03CF7261A5E4F45FEA140EB71D15A3A3D04671B85D22A` |
| [`lr3-supplemental.test.ts`](../../backend/tests/lr3-supplemental.test.ts) · SHA-256 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| [`coverage-t1.json`](coverage-t1.json) · SHA-256 | `3BF6ACF5D2015B3D61E76AFA9C8911279624E166AE2F4A7CACDC71C2F03D5263` |

Звірено `git rev-parse HEAD`, `lab02-implemented`, `git diff --exit-code HEAD --` та `git diff --exit-code --cached`. Для всіх 129 попередніх відстежуваних і невідстежуваних файлів поза правилами ігнорування сукупний SHA-256 до і після роботи збігається. Код застосунку, T0, фікстура, AI-тести, чернетка, специфікація, залежності та попередні звіти не змінені.

## 5. Межі висновків

Решти часткових або неперевірених AC серед 34 не виявлено. Успішне виконання не доводить відсутність усіх дефектів. Питання верхньої межі ID за межами прикладів AC-02-05 та фіксований текст повідомлення про порт у `server.ts` залишаються попередніми спостереженнями [аудиту R0](baseline-summary.md). Під час цих прогонів нових збоїв не було. Мутацій, комітів, тегів та push не виконували, показник виявлення мутацій не вимірювали.

<details>
<summary>Вивід окремого прогону Istanbul та спостереження за SQLite, код завершення 0</summary>

```text
> mini-issue-tracker@1.0.0 test
> npm test --workspace backend


> backend@1.0.0 test
> tsx --test tests/*.test.ts

(node:35372) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
✔ T11: valid comments preserve text, order, strict author and length (884.3391ms)
✔ T12: missing issue, CLOSED allows comments (43.0845ms)
(node:12108) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
✔ T01: minimal creation trims title and sets defaults (793.6791ms)
✔ T02: Unicode title boundary 2 (38.9002ms)
✔ T02: Unicode title boundary 3 (33.0821ms)
✔ T02: Unicode title boundary 120 (34.909ms)
✔ T02: Unicode title boundary 121 (28.4642ms)
✔ T03: list and details, missing and invalid IDs (41.0573ms)
✔ T04–T06: separate filters, AND, empty and invalid query (44.8716ms)
✔ T07: partial update, strict null and atomic validation (36.2369ms)
✔ T08: assign, reassign, preserve omission and unassign (32.3534ms)
✔ T09–T10: complete status matrix and CLOSED editing (61.0336ms)
✔ T13: file persistence, idempotent init and failed PATCH across restart (43.0876ms)
✔ T14: forbidden properties, invalid JSON and validation precedence (31.8248ms)
✔ Client pages: stable offsets, totals and literal search (58.9938ms)
(node:42576) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
✔ AI-01: description boundaries and rejected writes (838.6606ms)
✔ AI-02: two valid filters have an empty intersection (42.1399ms)
✔ AI-03: equal timestamps use ascending IDs with filters (41.913ms)
✔ AI-04: invalid status bodies preserve the entire issue (34.1222ms)
✔ AI-05: rejected HIGH creates no issue across restart (47.6292ms)
✔ AI-06: Save button and O'Brien survive POST and GET exactly (31.586ms)
✔ AI-07: unknown assignee prevents a valid priority change (31.8766ms)
✔ AI-08: failed mixed PATCH preserves pre-request state across restart (40.1268ms)
(node:12960) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
✔ S-01: normalized Unicode titles, defaults and rejected writes (854.4992ms)
✔ S-02: missing issue and field-specific filter errors (41.6461ms)
✔ S-03: CLOSED preserves title and assignee after each conflict (45.1159ms)
✔ S-04: clearing description preserves every other field (35.3379ms)
✔ S-05: each self-transition preserves the full stored issue (44.3459ms)
✔ S-06: CLOSED comment lifecycle, missing issue and invalid author (40.1065ms)
✔ S-07: raw comment length includes spaces and tied times use ID order (34.8667ms)
✔ S-08: restart preserves the issue, comment and exact user directory (46.5332ms)
ℹ tests 31
ℹ suites 0
ℹ pass 31
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3817.5217
workers 4 files 27 loaded 23 {
  lines: { covered: 167, total: 198, pct: 84.34 },
  branches: { covered: 65, total: 94, pct: 69.15 }
}
Observed SQLite paths 31 [
  'tracker-test-1Frmv3/test.db',
  'tracker-test-2N2pkq/test.db',
  'tracker-test-7mQHtP/test.db',
  'tracker-test-BHOMdG/test.db',
  'tracker-test-DYuApL/test.db',
  'tracker-test-LUcd1p/test.db',
  'tracker-test-NOM4XT/test.db',
  'tracker-test-NcvjLq/test.db',
  'tracker-test-O4wYMz/test.db',
  'tracker-test-RpRlxc/test.db',
  'tracker-test-Tj5Y9l/test.db',
  'tracker-test-Tkn2hb/test.db',
  'tracker-test-W1P4Yu/test.db',
  'tracker-test-XkIG4d/test.db',
  'tracker-test-Xw6s0U/test.db',
  'tracker-test-ZcV8Vq/test.db',
  'tracker-test-b4AuqA/test.db',
  'tracker-test-d43Aq0/test.db',
  'tracker-test-dnq0Q7/test.db',
  'tracker-test-e8zr69/test.db',
  'tracker-test-gcChDB/test.db',
  'tracker-test-h0EnJm/test.db',
  'tracker-test-hMnqzO/test.db',
  'tracker-test-kcM6s0/test.db',
  'tracker-test-nHxEAE/test.db',
  'tracker-test-qMTmGv/test.db',
  'tracker-test-snO40y/test.db',
  'tracker-test-t3LnUV/test.db',
  'tracker-test-ta4z3w/test.db',
  'tracker-test-uBLZju/test.db',
  'tracker-test-ztIEIH/test.db'
] remaining []
Not loaded [
  'backend/src/modules/comments/interfaces/comment.interface.ts',
  'backend/src/modules/issues/interfaces/issue.interface.ts',
  'backend/src/server.ts',
  'backend/src/shared/interfaces/page.interface.ts'
]
```

</details>
