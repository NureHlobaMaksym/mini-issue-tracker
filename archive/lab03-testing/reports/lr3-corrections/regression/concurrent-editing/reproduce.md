# Як повторити перевірки

Windows x64, PowerShell 5.1, Git for Windows 2.52.0, Node.js 24.12.0, npm 11.6.2. Команди запускаються з кореня. Для P1 потрібен встановлений Google Chrome. Перевірено з 158.0.8127.108. Для свіжої копії спочатку виконати `npm.cmd ci --no-audit --no-fund` у її корені. npm ci перевстановлює пакети з наявного lock-файла.

## Поточна версія

```powershell
npm.cmd test --workspace backend
node --import tsx --test backend/tests-corrections/*.test.ts
powershell.exe -NoProfile -File frontend/tests-corrections/run.ps1
npm.cmd run check
node backend/node_modules/typescript/bin/tsc -p backend/tsconfig.corrections.json
node node_modules/typescript/bin/tsc -p backend/tsconfig.corrections.json
node node_modules/eslint/bin/eslint.js frontend/tests-corrections backend/tests-corrections --max-warnings 0
npm.cmd run lint
npm.cmd run build
git diff --check
```

[run.ps1](../../../../frontend/tests-corrections/run.ps1) встановлює лише зовнішній засіб браузерної автоматизації `playwright-core@1.65.2` в окремий каталог системного TEMP, перевіряє очікуваний SHA-512 із запису npm, створює тимчасовий tsconfig на основі frontend, запускає TypeScript, ESLint і тести. Після завершення прибирає власний каталог. Залежності проєкту і lock-файл не змінюються. За замовчуванням npm віддає перевагу кешу та за потреби звертається до реєстру. У цьому етапі всі запуски були з наявного кешу з параметром `-Offline`. Параметр `-CaseOnly` обирає один сценарій A і B.

[Початкове налаштування](logs/browser-tool.log) · [первинний FAIL](logs/fail.log) · [перший PASS](logs/pass.log) · [повна серія](logs/browser-suite.log) · [повтор через скрипт](logs/browser-runner.log). До створення скрипта в обох фазах P1 виконано однакову команду з тимчасовою конфігурацією. Нижче `$tools` відповідає створеній у скрипті теці.

```powershell
node node_modules/tsx/dist/cli.mjs --tsconfig "$tools\tsconfig.json" --test frontend/tests-corrections/concurrent-editing.test.ts
```

Для відтворення без ручного створення конфігурації використовуйте `run.ps1 -CaseOnly`. Скрипт додатково задає послідовний запуск файлів. У журналах `<TOOLS>`, `<ROOT>`, `<TEMP>` позначають тимчасові інструменти, корінь конкретного запуску і тимчасовий експорт відповідно. Час у UTC, вивід stdout та stderr об’єднано, локальні шляхи замінено, кінці рядків приведено до LF. При зайнятому порту Vite сам обирає наступний. Тест бере адресу від власного сервера. Попередження Node про експериментальну SQLite і npm про застарілі пакети збережено.

## Ізольований FAIL → FIX → PASS для P1

Потрібні додані тести та [fix.patch](fix.patch) у поточній копії. Скрипт нижче розпаковує файли з `lab03-verified` у нову тимчасову теку, додає туди тести та патч і залишає цю теку для огляду. Джерела, індекс і Git-посилання основної копії залишаються без змін. Для npm без заповненого кешу вилучіть `-Offline` у двох запусках.

```powershell
$base = 'lab03-verified'
if ((git rev-parse 'lab03-verified^{commit}') -ne '1874968560d755b503c2ea0b2582f063c41bf586') { throw 'Unexpected base' }
$temp = Join-Path ([IO.Path]::GetTempPath()) ('lr3-p1-' + [guid]::NewGuid().ToString('N'))
$copy = Join-Path $temp 'copy'
New-Item -ItemType Directory -Path $copy -ErrorAction Stop | Out-Null
git -c core.autocrlf=false archive --format=tar --output "$temp/base.tar" $base backend frontend package.json package-lock.json eslint.config.mjs
if ($LASTEXITCODE) { throw 'Archive failed' }
tar.exe -xf "$temp/base.tar" -C "$copy"
if ($LASTEXITCODE) { throw 'Extract failed' }
Copy-Item -LiteralPath 'frontend/tests-corrections' -Destination "$copy/frontend/tests-corrections" -Recurse -ErrorAction Stop
Copy-Item -LiteralPath 'reports/lr3-corrections/regression/concurrent-editing/fix.patch' -Destination $copy -ErrorAction Stop
Push-Location -LiteralPath $copy -ErrorAction Stop
try {
    npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE) { throw 'npm ci failed' }
    $before = powershell.exe -NoProfile -File frontend/tests-corrections/run.ps1 -Offline -CaseOnly
    $code = $LASTEXITCODE
    $before
    if ($code -ne 1 -or -not ($before -match 'ERR_ASSERTION') -or -not ($before -match 'actual: .*Initial description') -or -not ($before -match 'expected: .*Written by B')) {
        throw 'Expected lost update was not demonstrated'
    }
    git -c core.autocrlf=false apply --no-index --check fix.patch
    if ($LASTEXITCODE) { throw 'Patch check failed' }
    git -c core.autocrlf=false apply --no-index fix.patch
    if ($LASTEXITCODE) { throw 'Patch failed' }
    powershell.exe -NoProfile -File frontend/tests-corrections/run.ps1 -Offline -CaseOnly
    if ($LASTEXITCODE) { throw 'Patched test failed' }
} finally {
    Pop-Location
}
```

[Журнал відтворення](logs/replay.log) · [npm ci](logs/replay-ci.log) · [FAIL](logs/replay-fail.log) · [PASS](logs/replay-pass.log). Під час контрольного повтору додатково звірено 101 файл із Git, файли перевірок та результати застосування патча. Тимчасовий експорт після звірки видалено.

## Історична ЛР3 з lab03-verified

Цей окремий блок призначений для **майбутнього** відтворення. Повну серію M1–M3 на етапі 2 не запускали. Потрібна повна локальна історія з R0 і T1, записані версії Windows, Node і npm, доступ до пакетів або повний кеш. Не задавайте `NODE_OPTIONS`, `NODE_TEST_CONTEXT`, `LR3_ROOT`, `LR3_RUN` чи змінні перевизначення шляхів Git. Звичайного архіву файлів для цього режиму недостатньо, бо replay читає Git-об’єкти.

```powershell
$history = Join-Path ([IO.Path]::GetTempPath()) ('lr3-history-' + [guid]::NewGuid().ToString('N'))
git clone --no-hardlinks --no-checkout --single-branch --branch lab03-verified . "$history"
if ($LASTEXITCODE) { throw 'Clone failed' }
Push-Location -LiteralPath $history -ErrorAction Stop
try {
    git -c core.autocrlf=false switch --detach lab03-verified
    if ($LASTEXITCODE) { throw 'Checkout failed' }
    if ((git rev-parse HEAD) -ne '1874968560d755b503c2ea0b2582f063c41bf586') { throw 'Unexpected commit' }
    if (git status --porcelain) { throw 'Dirty checkout' }
    node scripts/lr3/replay.cjs --all
    if ($LASTEXITCODE) { throw 'Historical replay failed' }
} finally {
    Pop-Location
}
```

[Перевірено створення клону](logs/history-preflight.log), чистоту після переходу в detached HEAD і доступність R0 та T1. Git при клонуванні попередив про об’єкт анотованого тега `714a674`. Після `switch --detach` HEAD точно відповідав коміту `1874968`. На цьому перевірку історичної копії завершено.

[Історичний replay.cjs](../../../../scripts/lr3/replay.cjs) створює свій тимчасовий репозиторій із T1 та його предками, відновлює п’ять об’єктів із патчів і звіряє хеші. `--all` виконує перевірки T0, T1, мутації й аналіз у відокремлених копіях. Шлях до свіжих результатів виводиться наприкінці. Для однієї реконструкції без повного запуску доступне `--restore`. Окремі цільові цикли обох виправлень не входять до `--all`. Див. [оригінальні інструкції](../../../../scripts/lr3/README.md) і [L5](../../audit/README.md). Не підмінюйте архів новими результатами.
