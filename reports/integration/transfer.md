# Подальше перенесення в main після погодження

Команди підготовлено для Windows PowerShell. Під час інтеграції commit, merge та push не виконувалися. У цій копії HEAD від’єднано на тому самому коміті, що й main. До фіксації збережіть робочу копію на місці. Не видаляйте її через worktree remove.

## 1. Звірити базу

```powershell
Set-Location -LiteralPath 'C:\KHNURE\ШІуПІ\lab03-final-integration'
$base = '90910cad0267ac2a63dc4e8c9caf1274a48dd907'
git status --short --branch
git worktree list
git fetch --no-tags origin main
if ($LASTEXITCODE) { throw 'Fetch failed' }
foreach ($ref in 'HEAD','main','origin/main','FETCH_HEAD','lab02-final^{commit}') {
    if ((git rev-parse --verify $ref) -ne $base) { throw "Review changed base $ref" }
}
git diff --cached --quiet
if ($LASTEXITCODE) { throw 'Review existing staged changes' }
```

Якщо змінилася база або main зайнята іншою копією, зупиніться для повторного порівняння. Не перезаписуйте чужі зміни. За незмінної бази можна переключити цю копію без злиття історій. Наступний блок змінює гілку робочої копії й готує індекс.

## 2. Звірити вміст перед комітом

```powershell
git switch main
if ($LASTEXITCODE) { throw 'Cannot switch safely' }
git add -- .dockerignore .gitattributes .gitignore Dockerfile.test README.md backend docs e2e eslint.config.mjs frontend package.json package-lock.json scripts archive reports
if ($LASTEXITCODE) { throw 'Stage failed' }
git diff --cached --check
if ($LASTEXITCODE) { throw 'Review diagnostics' }
git diff --cached --stat
git diff --cached -- backend/src frontend/src package.json backend/package.json
git status --short --branch
git write-tree
```

Звірте останній хеш дерева з наведеним у підсумку інтеграції. За розбіжності зупиніться та перегляньте відмінності. Окремо перевірте відсутність `.env`, SQLite та приватних даних. Архів і сирі журнали зберігають первинні завершення рядків та пробіли. Для перевірки знімка є [інструкція SHA-256](../../archive/README.md).

## 3. Після перегляду індексу

```powershell
if ((git branch --show-current) -ne 'main' -or (git rev-parse HEAD) -ne $base) { throw 'Unexpected branch or base' }
git commit -m "Integrate verified NestJS corrections, tests and LR3 evidence"
if ($LASTEXITCODE) { throw 'Commit failed' }
git show --stat -1
git status --short --branch
```

## 4. Публікація лише після окремого рішення

```powershell
git fetch --no-tags origin main
if ($LASTEXITCODE -or (git rev-parse FETCH_HEAD) -ne $base) { throw 'Remote advanced' }
if ((git branch --show-current) -ne 'main' -or (git rev-parse 'HEAD^') -ne $base) { throw 'Check local history' }
git push --dry-run origin main:main
if ($LASTEXITCODE) { throw 'Dry run failed' }
git push origin main:main
```

За відмови сервера залиште локальний коміт та узгодьте наступні дії. Примусові оновлення й зміни історичних тегів для цієї процедури не потрібні.
