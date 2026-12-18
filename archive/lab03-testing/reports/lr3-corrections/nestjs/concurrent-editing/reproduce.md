# Відтворення P1 з lab02-final

[Скрипт](replay.py) читає Git-об’єкт `90910cad0267ac2a63dc4e8c9caf1274a48dd907`. Файли поточного checkout до застосунку не підмішуються. Джерелом може бути як основна копія з цим об’єктом, так і окрема чиста копія final. Патч застосовується лише в ізольованому контейнері.

## Середовище

Під час контролю використано Windows x64, PowerShell 5.1, Python 3.12.10 зі стандартною бібліотекою, Git, Node.js 24.12.0, npm 11.6.2, [Docker Engine 29.4.1](logs/docker-probe.log) для Linux-контейнерів та Chrome 158.0.8127.108. Потрібен доступ до закріпленого образу та npm або відповідний кеш. `playwright-core` не завантажує браузер.

| Рівень | Зафіксовані версії |
|---|---|
| Образ x64 | [node:24.12.0-bookworm](logs/node-image.log) з digest `sha256:929c026d5a4e4a59685b3c1dbc1a8c3eb090aa95373d3a4fd668daa2493c8331` |
| Сервер | NestJS core/common/platform-fastify 12.6.3, @nestjs/typeorm 12.0.3, TypeORM 1.1.4, Fastify 5.12.8 |
| SQLite | better-sqlite3 13.2.0, `SELECT sqlite_version()` повернув 3.54.1 |
| Клієнт | Vue 3.5.47, Vite 7.3.8, vue-tsc 3.4.1 |
| Інструменти продукту | TypeScript workspace 5.9.3, кореневий 6.0.3, ESLint 9.39.5, tsx 4.23.15 |
| Окремий комплект тестів | playwright-core 1.65.2, TypeScript 5.9.3, @types/node 24.19.5, undici-types 7.24.6 |

[Версії продукту](logs/versions.log) · [npm](logs/npm-version.log) · [lock-файл інструментів](automation/package-lock.json) · [SHA-256 входів](inputs.sha256). Для джерел продукту SHA-256 історичного package-lock.json з LF — `9d519ac0d790297c9518ed8350d5a9e9f29044ef54be2ed9d669303a49eb18ff`.

## Запуск з основної копії

У корені проєкту виконайте команду у PowerShell.

```powershell
$kit = 'reports/lr3-corrections/nestjs/concurrent-editing'
python "$kit/replay.py" --repo .
```

Скрипт за замовчуванням вибирає канал Chrome. Для явного шляху до браузера доступний такий варіант.

```powershell
$kit = 'reports/lr3-corrections/nestjs/concurrent-editing'
$browser = Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe'
python "$kit/replay.py" --repo . --browser "$browser" --phase both
```

Параметр `--phase before` перевіряє очікуване падіння, `--phase after` перевіряє патч і три браузерні тести, `--phase both` виконує обидві фази. Початковий процес тесту має повернути 1 із розбіжністю опису в збереженій заявці. Скрипт зараховує тільки відповідне `ERR_ASSERTION`. Інші причини падіння завершують відтворення з помилкою. Загальний код успішного відтворення — 0.

## Контроль в окремій чистій копії

Залишайте комплект у початковому репозиторії. Для перевірки із detached HEAD скопіюйте шлях до скрипта в змінну і передайте окрему Git-копію аргументом. Цей приклад залишає створений клон для перегляду.

```powershell
$runner = (Resolve-Path -LiteralPath 'reports/lr3-corrections/nestjs/concurrent-editing/replay.py').Path
$base = '90910cad0267ac2a63dc4e8c9caf1274a48dd907'
$copy = Join-Path ([IO.Path]::GetTempPath()) ('lr3-nest-control-' + [guid]::NewGuid().ToString('N'))
git clone --no-checkout --no-hardlinks --no-tags --local . "$copy"
if ($LASTEXITCODE) { throw 'Clone failed' }
git -C "$copy" -c core.autocrlf=false switch --detach $base
if ($LASTEXITCODE -or (git -C "$copy" rev-parse HEAD) -ne $base) { throw 'Wrong checkout' }
if (git -C "$copy" status --porcelain) { throw 'Dirty checkout' }
$browser = Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe'
python "$runner" --repo "$copy" --browser "$browser"
if ($LASTEXITCODE) { throw 'P1 reproduction failed' }
git -C "$copy" status --short --branch
```

[Контрольний клон](logs/control-clone.log) · [checkout](logs/control-checkout.log) · [журнал скрипта](logs/replay.log). Окремо в іншій чистій копії виконано [git apply --check](logs/clean-check.log) і [git apply](logs/clean-apply.log). Для перевірки застосовності вручну в чистій копії з LF можна використати `git -C "$copy" -c core.autocrlf=false apply --check "$patch"`, де `$patch` — абсолютний шлях до [fix.patch](fix.patch). Скрипт завжди бере оригінальний Git-об’єкт і сам застосовує патч для фази after.

## Що запускає скрипт

1. Через `git archive` експортує історичні backend, frontend, маніфести, lock-файл, ESLint, `.env.example` і `scripts/ensure-env.mjs`. Файли `.env` та локальні БД не копіюються. Перевіряє SHA-256 комплекту після нормалізації CRLF до LF у пам’яті.
2. У тимчасовому каталозі встановлює інструменти з окремого lock-файла через `npm ci --ignore-scripts --no-audit --no-fund`. Перевіряє TypeScript через `node node_modules/typescript/bin/tsc -p tsconfig.json`.
3. Для кожної фази створює новий контейнер, встановлює продукт через `npm ci --no-audit --no-fund --fetch-retries=2`. У фазі after додатково перевіряє патч, застосовує його і звіряє хеш єдиного зміненого файла. Виконує `npm test`, `npm run check`, `npm run lint`, `npm run build`. Окремо запускає ESLint файлів тестів у `frontend/lr3-tests`.
4. Штатний pretest створює тимчасовий ключ у контейнері. Запускається `node backend/dist/server.js` з окремою БД `/tmp/lr3-synthetic.db`. Клієнт працює через Vite preview. Назовні опубліковано тільки випадковий порт хоста на 127.0.0.1. API слухає 127.0.0.1 усередині контейнера. Дозволений origin точно відповідає адресі клієнта.
5. Перевіряє 200 для frontend та 401 для гостя на `/api/auth/me`. Передає адресу клієнта через `LR3_ORIGIN`, за потреби шлях браузера через `LR3_BROWSER_PATH`. У тимчасовому каталозі запускає `node --test --test-concurrency=1 --test-reporter=spec concurrent.test.ts`, у фазі after додає `editing.test.ts`. Не запускайте фікстури на робочому середовищі. Вони створюють синтетичні акаунти й дані.
6. Видаляє власні контейнери та тимчасові файли. Вивід потрапляє в консоль. Історичні й збережені журнали не перезаписуються.

## Відхилення середовища під час підготовки

- [Нативний npm ci у Windows](logs/nest-ci.log) завершився кодом 1. Для `better-sqlite3` запущено `node-gyp rebuild`, який не знайшов сумісного VC++ toolset. Linux-образ має потрібні інструменти. [Початкове](logs/linux-ci.log) та [повторне](logs/fixed-ci.log) встановлення за незмінним lock-файлом пройшли. Драйвер SQLite не замінювали.
- Під час підготовки окремого lock-файла автоматизації кеш npm дав [ETARGET для @types/node](logs/tool-lock.log). [Уточнення версії в реєстрі](logs/types-availability.log), [оновлення метаданих](logs/tool-lock-online.log) і [npm ci](logs/tool-ci.log) підтвердили доступність саме 24.19.5. Закріплену версію збережено. Попередження npm про застарілі пакети продукту залишено в журналах.
- Позначки `<ROOT>`, `<TEMP>`, `<PROFILE>`, `<PROGRAMS>`, `<WINDOWS>` і `<CHROME>` замінюють локальні шляхи. Час у UTC. Для `docker exec` робоча тека всередині контейнера — `/project`. Заголовок журналу позначає каталог процесу на хості.
