# ЛР3. Етап 1 доопрацювання після рецензії

**17.12.2026 · `lab03-testing` · `1874968560d755b503c2ea0b2582f063c41bf586`**

[Початковий аудит](audit/README.md) · [Доповнення до специфікації](../../docs/lab-03-addendum.md) · [Стан до роботи](audit/baseline.log) · [Контроль цілісності](audit/integrity.log)

На незміненій реалізації Fastify пройшли **31/31 випадків T1 і 7/7 додаткових перевірок**. Контрольований пропуск запису не спричинив падінь у T1. Новий тест AC-03-07 виявив його після повторного читання. Результати етапу стосуються R3, R4 та P3 [реєстру](audit/README.md).

## Зв’язок вимог із доказами

| Вимога | Додаткова перевірка | Фактичний результат |
|---|---|---|
| FR-03 / US-03 / новий AC-03-07 | [priority.test.ts](../../backend/tests-corrections/priority.test.ts) | [Журнал](logs/regression.log#L75). Відкрита заявка з виконавцем 2 та непорожнім описом. Обидві пари PATCH і GET повернули 200, `medium → high → low`. Решта шести полів точно збіглися з еталоном. |
| FR-02 / уточнення AC-02-05, AC-02-03 / NFR-02 | [issue-id.test.ts](../../backend/tests-corrections/issue-id.test.ts) | [Журнал](logs/regression.log#L6). По одному тесту на кожний із шести маршрутів. До створення `1` та `9007199254740991` дали 404. `0`, `-1`, `1.5`, `abc`, `1e0`, `+1` і `9007199254740992` дали 422. Після створення фактичний ID 1 дав 201 для POST коментаря й 200 для решти. Деталі за `01` і `1` збіглися. |

Кожний тест використовує [фікстуру T0](../../backend/tests/context.ts) з окремим тимчасовим файлом SQLite, реальною фабрикою Fastify та `app.inject`. Фікстура закриває застосунок і видаляє тестову БД. Для AC-03-07 тест перевіряє згенеровані ID й час, задає решту полів самостійно та звіряє GET до першої зміни. Для ID запити мають коректні тіла. Перевірено тип відповіді JSON, точну структуру помилки, код, непорожнє повідомлення й наявність `path.id` лише для 422. Формулювання повідомлення може змінюватися.

## Команди в корені проєкту

Windows x64, PowerShell 5.1, Git 2.52.0.windows.1, Node.js 24.12.0, SQLite 3.50.4, npm 11.6.2, Fastify 5.12.8, tsx 4.23.15 та ESLint 9.39.5. Встановлення виконано в робочій копії без `node_modules` за наявним lock-файлом.

| Команда | Код завершення | Вивід |
|---|---:|---|
| `npm.cmd ci --no-audit --no-fund` | 0 | [Встановлення](logs/install.log) |
| `npm.cmd test` | 0 | [T1, 31/31](logs/t1.log) |
| `node --import tsx --test backend/tests-corrections/*.test.ts` | 0 | [Додаткові, 7/7](logs/regression.log) |
| `npm.cmd run check` | 0 | [Обидві частини проєкту та T1](logs/check.log) |
| `node backend/node_modules/typescript/bin/tsc -p backend/tsconfig.corrections.json --showConfig` | 0 | [Обидва нові файли, strict, noEmit](logs/type-scope.log) |
| `node backend/node_modules/typescript/bin/tsc -p backend/tsconfig.corrections.json` | 0 | [TypeScript 5.9.3 бекенду](logs/check-backend-corrections.log) |
| `node node_modules/typescript/bin/tsc -p backend/tsconfig.corrections.json` | 0 | [Додатково TypeScript 6.0.3 у корені](logs/check-corrections.log) |
| `npm.cmd run lint` | 0 | [ESLint проєкту](logs/lint.log) |
| `node node_modules/eslint/bin/eslint.js backend/tests-corrections --max-warnings 0` | 0 | [ESLint нових тестів](logs/lint-corrections.log) |
| `npm.cmd run build` | 0 | [Збірка backend і frontend](logs/build.log) |

`npm.cmd test` зберігає початкове охоплення файлів T1. Додаткові перевірки й [конфігурація типізації](../../backend/tsconfig.corrections.json) запускаються явно. У журналах об’єднано stdout і stderr, час позначено в UTC, закінчення рядків нормалізовано до LF. `<ROOT>` позначає каталог відповідного запуску. npm повідомив про застарілі пакети ESLint і lucide-vue-next, Node.js — про експериментальний статус SQLite.

## Чутливість AC-03-07 після основного експерименту

[Патч](sensitivity/priority-no-write.patch) додає одну умову в `IssueRepository.update`. Якщо надіслано тільки `priority`, метод повертає копію поточного запису із запитаним пріоритетом, пропускаючи SQL UPDATE. Повна відповідь PATCH виглядає правильно. Відмінність стає видимою в GET.

| Тимчасова копія | Команда | Результат | Код |
|---|---|---|---:|
| Чистий експорт | `npm.cmd ci --no-audit --no-fund` | [Встановлено за lock-файлом](logs/control-install.log) | 0 |
| До патча | `node --import tsx --test backend/tests-corrections/priority.test.ts` | [1/1, GET high, потім low](logs/control-before.log) | 0 |
| З дефектом | `npm.cmd test` | [T1 31/31, пропусків немає](logs/control-t1.log) | 0 |
| З дефектом | `node --import tsx --test backend/tests-corrections/priority.test.ts` | [0/1, PATCH 200 high, GET 200 medium](logs/control-fail.log) | **1** |
| Після зворотного застосування | `node --import tsx --test backend/tests-corrections/priority.test.ts` | [1/1, GET high, потім low](logs/control-after.log) | 0 |

На [рядку 59](../../backend/tests-corrections/priority.test.ts#L59) `strictEqual` очікував `high`, фактично отримав `medium`. Перевірка повної відповіді PATCH перед цим пройшла. До кроку `low` на дефекті виконання не дійшло.

[Журнал ізоляції](sensitivity/control.log) містить команди експорту й застосування, контрольні суми та Git blob. Експортовано 101 файл із зафіксованого коміту в нову тимчасову теку без `.git`, додано тест та патч. Змінився лише `backend/src/modules/issues/issue.repository.ts`. Після відкату всі 101 файли збіглися з Git. SHA-256 тесту однаковий у всіх фазах. Тимчасову копію прибрано.

### Як повторити контроль у PowerShell

Виконувати з кореня, де доступні нові файли. Команди створюють окремий каталог у системній теці тимчасових файлів. Для перегляду повторного запуску він залишається на диску. Історичні звіти й робоче дерево залишаються без змін.

```powershell
$base = '1874968560d755b503c2ea0b2582f063c41bf586'
$test = 'backend/tests-corrections/priority.test.ts'
$patch = 'priority-no-write.patch'
$temp = Join-Path ([IO.Path]::GetTempPath()) ('lr3-priority-' + [guid]::NewGuid().ToString('N'))
$copy = Join-Path $temp 'copy'
New-Item -ItemType Directory -Path $copy -ErrorAction Stop | Out-Null
git -c core.autocrlf=false archive --format=tar --output "$temp/base.tar" $base backend frontend package.json package-lock.json eslint.config.mjs
if ($LASTEXITCODE) { throw 'Archive failed' }
tar.exe -xf "$temp/base.tar" -C "$copy"
if ($LASTEXITCODE) { throw 'Extraction failed' }
New-Item -ItemType Directory -Path "$copy/backend/tests-corrections" -ErrorAction Stop | Out-Null
Copy-Item -LiteralPath $test -Destination "$copy/$test" -ErrorAction Stop
Copy-Item -LiteralPath "reports/lr3-corrections/sensitivity/$patch" -Destination $copy -ErrorAction Stop
Push-Location -LiteralPath $copy -ErrorAction Stop
try {
    npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE) { throw 'Installation failed' }
    node --import tsx --test $test
    if ($LASTEXITCODE) { throw 'Baseline failed' }
    git -c core.autocrlf=false apply --no-index --check $patch
    if ($LASTEXITCODE) { throw 'Patch check failed' }
    git -c core.autocrlf=false apply --no-index $patch
    if ($LASTEXITCODE) { throw 'Patch failed' }
    npm.cmd test
    if ($LASTEXITCODE) { throw 'Check the T1 failure' }
    node --import tsx --test $test
    if ($LASTEXITCODE -ne 1) { throw 'Expected a failing assertion' }
    git -c core.autocrlf=false apply --no-index --reverse --check $patch
    if ($LASTEXITCODE) { throw 'Reverse check failed' }
    git -c core.autocrlf=false apply --no-index --reverse $patch
    if ($LASTEXITCODE) { throw 'Restore failed' }
    node --import tsx --test $test
    if ($LASTEXITCODE) { throw 'Restored test failed' }
} finally {
    Pop-Location
}
```

Для зарахування виявлення звірити вивід із [журналом падіння](logs/control-fail.log). Потрібна саме помилка порівняння пріоритету після GET. Збій запуску також може дати код 1.

## Межі висновку

Код застосунку вже підтримував обидва правила. Цей додатковий дослід перевіряє один конкретний пропуск запису через HTTP-інтерфейс у межах одного запуску. Перезапуск, конкурентне редагування та інші питання реєстру виходять за межі етапу. Повторного запуску NestJS, M1–M3, вимірювань покриття коду чи переоцінки всіх критеріїв не проводили. [Історичний Mutation Score](../lr3/mutation-matrix.csv) зберігає вихідний знаменник 3.

**Походження.** Вимоги та межі етапу задав користувач. Codex у режимі агента підготував додаткові тести, контрольний патч і матеріали, виконав перевірки локально. Орієнтири `tracker-slice` v1 — зріз B для PATCH і зріз A для ID з перевіркою спільного парсера в маршрутах B та C. Людське приймання та індивідуальне авторство учасників не засвідчено.
