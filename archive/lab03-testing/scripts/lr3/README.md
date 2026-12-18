# ЛР3 · Як відтворити вимірювання T0 і T1

Відлік коду застосунку ведеться від `lab02-implemented` (R0, `b72512dc4ce1beafacfa08e7c57a44940c396a8f`). Для T1 використано той самий застосунок і [31 тест](../../reports/lr3/test-manifest.md). Усі команди нижче виконуються у Windows PowerShell з кореня чистої повної Git-копії на коміті T1. Потрібна історія з R0.

## Середовище й залежності

Вимірювання виконано у Windows x64, PowerShell 5.1, Git for Windows 2.52.0, Node.js 24.12.0 (SQLite 3.50.4) і npm 11.6.2. Оригінальне вимірювання використовує `ComSpec`, `npm.cmd` та Windows-спостерігач за тимчасовими файлами. Потрібен доступ до npm-реєстру або заповнений кеш. Використовуйте звичайну оболонку без `NODE_OPTIONS`, `NODE_TEST_CONTEXT`, `LR3_RUN` та `LR3_ROOT`.

| Джерело | Зафіксовані версії |
|---|---|
| [Кореневий lock-файл](../../package-lock.json) · `npm.cmd ci` | tsx 4.23.15, ESLint 9.39.5, typescript-eslint 8.75.0, @typescript-eslint/parser 8.75.0, TypeScript workspace 5.9.3 |
| [Ізольоване дерево](tools-lock.json) | istanbul-lib-instrument 6.0.3, istanbul-lib-coverage 3.2.2, eslint-plugin-security 4.2.1 |

Для ізольованих інструментів збережено всі 47 пакетів з початкового `node_modules/.package-lock.json` поза проєктом, включно з вкладеними версіями й `integrity`. Додано лише кореневий запис із трьома прямими залежностями точних версій. [Повний перелік версій і первинні команди](../../reports/lr3/baseline-environment.txt) дають змогу звірити інсталяцію. Залежності застосунку і його маніфести залишаються окремими.

## 1. Чиста копія T1

Перевірте, що `git log -1` показує коміт `test(lr3): freeze verified T1 suite and baseline experiment artifacts`. Для чистого встановлення виконайте команди в окремій робочій копії. `npm ci` перевстановлює її локальні пакети за lock-файлом.

```powershell
git log -1 --format="%H %s"
git status --short --branch
node --version
npm.cmd --version
npm.cmd ci --no-audit --no-fund
if ($LASTEXITCODE) { throw 'npm ci failed' }
npm.cmd test
if ($LASTEXITCODE) { throw 'T1 failed' }
npm.cmd run check
if ($LASTEXITCODE) { throw 'Type check failed' }
npm.cmd run lint
if ($LASTEXITCODE) { throw 'Lint failed' }
node .\scripts\lr3\reproduce.cjs t1
if ($LASTEXITCODE) { throw 'T1 reproduction failed' }
```

Команда `reproduce.cjs t1` двічі запускає повний набір з Istanbul і один раз сканує код застосунку. `Results` показує окрему тимчасову теку, що містить `coverage.json`, `security-r0.json`, `raw-*/` із лічильниками процесів та `repeat/coverage.json`, `repeat/coverage.log`. Наявні звіти залишаються без змін. Для звичайного часу T1 використовується окремий `npm.cmd test` без інструментування. Час зафіксованих запусків і спосіб обчислення наведено у [звіті T1](../../reports/lr3/t1-summary.md).

## 2. T0 в окремій копії R0

Залишайте основну копію на T1, щоб читати зафіксовані скрипти й звіти. Для R0 виконайте з того самого кореня такі команди.

```powershell
$runner = (Resolve-Path -LiteralPath '.\scripts\lr3\reproduce.cjs').Path
$r0 = 'b72512dc4ce1beafacfa08e7c57a44940c396a8f'
$copy = Join-Path ([IO.Path]::GetTempPath()) ('lr3-r0-' + [guid]::NewGuid().ToString('N'))
git clone --no-hardlinks --no-tags --no-checkout . "$copy"
if ($LASTEXITCODE) { throw 'Clone failed' }
Push-Location -LiteralPath $copy
try {
    git -c core.autocrlf=false switch --detach $r0
    if ($LASTEXITCODE) { throw 'Checkout failed' }
    npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE) { throw 'npm ci failed' }
    node "$runner" t0
    if ($LASTEXITCODE) { throw 'T0 reproduction failed' }
} finally {
    Pop-Location
}
```

## 3. Що саме виконує [reproduce.cjs](reproduce.cjs)

1. Звіряє версії, код `backend/src`, маніфести, файли T0 та фікстуру з R0, а також склад каталогу тестів. У режимі `t1` перевіряє SHA-256 обох нових файлів за звітом T1. Для звірки тексту уніфікує CRLF до LF у пам’яті.
2. Створює нову теку в системному тимчасовому каталозі. Лише там відновлює окремі `package.json` і `package-lock.json` з `tools-lock.json`, виконує `npm.cmd ci --ignore-scripts --no-audit --no-fund` та звіряє версії й контрольні суми всього дерева. Копіює початкові скрипти з LF у цю теку, щоб `require` використовував ізольовані пакети.
3. [measure.cjs](measure.cjs) реєструє завантажувач до обробки TypeScript через tsx, інструментує в пам’яті, створює нульові лічильники для всіх відстежуваних `backend/src/**/*.ts` та об’єднує карти процесів після `npm.cmd test`. Область аналізу включає незавантажені файли. Frontend, тести й залежності виключено.
4. [security.cjs](security.cjs) зберігає 15 правил `security/recommended` та початкове `no-restricted-syntax` для викликів SQLite. Парсер і ESLint беруться з проєкту. Обгортка запускає той самий CLI через Node.js. Для окремого повторного сканування з кореня, якщо `$base` містить шлях `Results` поточного запуску, можна виконати таку команду.

```powershell
.\node_modules\.bin\eslint.cmd --no-config-lookup --no-inline-config --config "$base\security.cjs" "backend/src/**/*.ts" --format json --output-file "$base\security-repeat.json"
if ($LASTEXITCODE) { throw 'ESLint failed' }
```

5. [validate.cjs](validate.cjs) незалежно рахує покриття за сирими лічильниками та зіставляє перелік файлів Git, Istanbul і ESLint. [repeat.cjs](repeat.cjs) запускає контрольний повтор з окремою текою сирих даних. Обидва нові JSON покриття повинні збігатися побайтово.
6. Звіряє кожний лічильник, статус завантаження й решту показників зі збереженим звітом. Поле `commit` перевіряє окремо за поточним `git rev-parse HEAD`. Архівні JSON отримано на R0 до коміту T1. Під час зіставлення JSON ESLint переводить `filePath` у відносний шлях від кореня та нормалізує CRLF у вкладеному `source`. Усі діагностичні повідомлення, їхні координати та рівні мають збігатися. Файли на диску не переписуються.

## 4. Очікувані контрольні результати

| Набір | Пройдено | Процесів | Файлів у звіті / завантажено | Рядки | Гілки |
|---|---:|---:|---:|---:|---:|
| [T0](../../reports/lr3/coverage-t0.json) | 15/15 | 2 | 27/23 | 167/198 · 84,34 % | 65/94 · 69,15 % |
| [T1](../../reports/lr3/coverage-t1.json) | 31/31 | 4 | 27/23 | 167/198 · 84,34 % | 65/94 · 69,15 % |

[Статичний аналіз R0](../../reports/lr3/security-r0.json) охоплює 27 файлів. Очікуються 7 попереджень, 0 помилок і 0 приглушених повідомлень. Успішне відтворення завершується рядком `Verified t0` або `Verified t1` та кодом 0. Докладний розбір попереджень — у [першому аудиті](../../reports/lr3/baseline-summary.md).

Оригінали `measure.cjs` і `security.cjs` звіряються із SHA-256 у журналі середовища. Файл `validate.cjs` перенесено без змін. У допоміжному `repeat.cjs` нормалізовано лише кінцеве переведення рядка. Нові засоби відтворення — `reproduce.cjs` і `tools-lock.json`. Правила сканування й логіка інструментування залишилися початковими.
