# Як знайти й відтворити матеріали лабораторних

Тут зберігаються оригінальні документи та знімок попередньої робочої копії. Кореневі npm-команди охоплюють тільки активні каталоги NestJS, Vue і E2E. Архів виключено з контексту Docker. Історичні посилання, команди, відомості про стан Git і старі номери рядків у ньому належать даті відповідного звіту.

## Версії

| Джерело | Що збережено |
|---|---|
| [lab01-spec](https://github.com/NureHlobaMaksym/mini-issue-tracker/tree/lab01-spec) · `6081022` | [Документи](lab01-spec/docs/), зокрема [первинна матриця](lab01-spec/docs/traceability.csv) |
| [lab02-skill-v0](lab02-skill-v0/tracker-slice/SKILL.md) · `37c488c` і [lab02-skill-v1](lab02-skill-v1/tracker-slice/SKILL.md) · `fe72b3a` | Точний вміст `.agents/skills/tracker-slice` з обох тегів, включно з картами зрізів. [Перший патч](https://github.com/NureHlobaMaksym/mini-issue-tracker/commit/61e8d941c03767f4ab7001cf9cbc5cad8c66020a) |
| lab02-final · `90910ca` | [README](lab02-final/README.md), [специфікація](lab02-final/docs/requirements.md), [API](lab02-final/docs/api-contract.md), [матриця](lab02-final/docs/traceability.csv), [звіт ЛР2](lab02-final/docs/lab-02.pdf) |
| lab03-testing · HEAD `1874968` із локальними змінами | [433 файли](lab03-testing/) та [SHA-256 відносно цієї теки](lab03-testing.sha256). 244 відстежувані, з них два змінені у frontend, і 189 невідстежуваних. Ігноровані залежності, секрети й локальні БД не входять |

Знімок `lab03-testing` містить і пізніші корекції. Для точного R0 чи T1 виконайте checkout відповідного коміту в окремому клоні. Вкладена тека архіву не має власної Git-історії.

## Дослідження Fastify

- [R0 і T0](lab03-testing/reports/lr3/baseline-summary.md) — `lab02-implemented`, `b72512dc4ce1beafacfa08e7c57a44940c396a8f`. [T1](lab03-testing/reports/lr3/t1-summary.md) — `6f6007a460f350b74d2c0c37f854fd462266d36a`. [Зафіксований склад](lab03-testing/reports/lr3/test-manifest.md), [первинна генерація](lab03-testing/reports/lr3/t-ai-draft.txt), [рев’ю](lab03-testing/reports/lr3/t-ai-review.md).
- [Покриття T0](lab03-testing/reports/lr3/coverage-t0.json), [покриття T1](lab03-testing/reports/lr3/coverage-t1.json), [мутації і повтори](lab03-testing/reports/lr3/mutation-experiment.md), [матриця](lab03-testing/reports/lr3/mutation-matrix.csv), [патчі](lab03-testing/reports/lr3/mutations/), [діагностика, виправлення й журнали](lab03-testing/reports/lr3/fixes/).
- [Статичний аналіз](lab03-testing/reports/lr3/security-r0.json), [перевірки](lab03-testing/reports/lr3/security-checks.md), [порівняння](lab03-testing/reports/lr3/security-comparison.md), [питання для людської перевірки](lab03-testing/reports/lr3/submission-checklist.md).

## Додаткові етапи

| Платформа | Етап і матеріали |
|---|---|
| Fastify | [Аудит](lab03-testing/reports/lr3-corrections/audit/README.md), [1. Пріоритет і ID](lab03-testing/reports/lr3-corrections/README.md), [контроль чутливості](lab03-testing/reports/lr3-corrections/sensitivity/) |
| Fastify | [2. Зміни різних полів у двох клієнтах](lab03-testing/reports/lr3-corrections/regression/concurrent-editing/README.md) |
| NestJS | [3. Конкурентне редагування](lab03-testing/reports/lr3-corrections/nestjs/concurrent-editing/README.md) |
| NestJS | [4. Приймання й автентифікація](lab03-testing/reports/lr3-corrections/nestjs/acceptance-testing/README.md) |
| NestJS | [5. Контракт, Swagger, нумерація, коментарі й Unicode](lab03-testing/reports/lr3-corrections/nestjs/remaining-issues/README.md) |

## Перевірка збереженого знімка

PowerShell з кореня фінальної копії перевіряє фактичні байти всіх файлів незалежно від поточної гілки.

```powershell
$rows = Get-Content -LiteralPath archive/lab03-testing.sha256 -Encoding UTF8
if ($rows.Count -ne 433) { throw 'Unexpected inventory' }
foreach ($row in $rows) {
    $expected, $file = $row -split '  ', 2
    $path = Join-Path 'archive/lab03-testing' $file
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $expected) { throw $file }
}
```

## Історичне відтворення в Windows

Використовуйте повний репозиторій із тегами, Node 24.12.0, npm 11.6.2 і Git for Windows. З кореня фінальної копії створіть новий клон у тимчасовому каталозі. Команда `replay.cjs --all` працює з приватними копіями точних версій, установлює залежності, перевіряє T0/T1, повтори, мутації й заходи безпеки. Тимчасові результати з’являються за шляхом, який друкує скрипт.

```powershell
$copy = Join-Path ([IO.Path]::GetTempPath()) ('lr3-history-' + [guid]::NewGuid())
git clone --no-hardlinks --no-checkout . "$copy"
if ($LASTEXITCODE) { throw 'Clone failed' }
Push-Location -LiteralPath $copy
try {
    git -c core.autocrlf=false switch --detach lab03-verified
    if ($LASTEXITCODE -or (git rev-parse HEAD) -ne '1874968560d755b503c2ea0b2582f063c41bf586') { throw 'Wrong checkout' }
    node scripts/lr3/replay.cjs --all
    if ($LASTEXITCODE) { throw 'Replay failed' }
} finally { Pop-Location }
```

[Окреме відтворення T0 і T1](lab03-testing/scripts/lr3/README.md) та [скрипт повного повтору](lab03-testing/scripts/lr3/replay.cjs) збережено без змін. Цільові запуски до й після виправлень M1 і M3 виконуються окремо. [Що фактично перевірено під час інтеграції](../reports/integration/README.md).
