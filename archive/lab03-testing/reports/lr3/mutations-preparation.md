# ЛР3 · Розділ 3, крок 4. Підготовка незалежних копій M1–M3

**15 грудня 2026 року · Mini Issue Tracker · відкритий режим.** Місця й очікувані наслідки змін відомі заздалегідь. Усі три копії успішно зібралися, запустилися та відтворили призначену їм відмінність від R0. Контролі відповідають карткам §8 методички, [вимогам ЛР1](../../docs/requirements.md) і [контракту API](../../docs/api-contract.md).

Позначка `passed: true` у журналі означає, що конкретна версія показала **очікуваний для цієї версії** результат. Для дефектних копій це підтвердження наявності контрольованого дефекту. На цьому кроці T0 і T1 на мутаціях не запускалися. Виявлення дефектів успадкованими чи доданими тестами не оцінювалося.

## 1. Походження та ізоляція

| Версія | Гілка або тег | Повний хеш коміту | Каталог від кореня основної копії |
|---|---|---|---|
| R0 | `lab02-implemented` | `b72512dc4ce1beafacfa08e7c57a44940c396a8f` | Початковий HEAD кожної із трьох копій |
| T1 | `lab03-testing` | `6f6007a460f350b74d2c0c37f854fd462266d36a` | `.` |
| M1 | `lab03-m1` | `f454d6af025aafd8ec1be0c0c1dcff5af4975b63` | `../lab03-m1` |
| M2 | `lab03-m2` | `ad2262a293bb752875956540d0b3ccbdbefc2329` | `../lab03-m2` |
| M3 | `lab03-m3` | `bd4c77cf0c49df489782819b48cd8d5a549cad93` | `../lab03-m3` |

До створення перевірено назви гілок, зареєстровані worktree та сусідні каталоги. Для кожного N від 1 до 3 виконано `git worktree add -b lab03-mN ../lab03-mN b72512dc4ce1beafacfa08e7c57a44940c396a8f` з відповідним номером. На чистому R0 у кожній копії виконано `npm.cmd ci`, `npm.cmd run check` та `npm.cmd run build`. Лише після окремого контролю R0 у всіх трьох робочих копіях внесено локальні зміни.

- Git підтвердив рівно одного батька R0 для кожної мутації, `git rev-list --count R0..Mx` повернув 1. Для всіх шести пар із M1, M2, M3, T1 результат `git merge-base` дорівнює R0.
- Для всіх Mx Git-дерево `backend/tests` збігається з T0, `c21bdaec82e7c9613df204e48b2cae1f37e8863c`. Маніфести, `package-lock.json`, frontend і специфікація без змін. SHA-256 локального lock-файла до та після команд — `10d5e630a7019375de4043344325544f1796b08a8603dab14e93cb45358daeac`.
- Патчі отримано через `git diff --no-ext-diff --no-color --full-index --binary R0 Mx`. Для кожного проведено перевірку застосовності, а також зібрано дерево в окремому тимчасовому Git-індексі через `git read-tree`, `git apply --cached` та `git write-tree`. Кожне отримане дерево збігається з деревом свого коміту.
- [Контрольний скрипт](../../scripts/lr3/mutation-control.cjs) завантажує `backend/dist/app.js` відповідної копії. Використано Node.js 24.12.0, npm 11.6.2, SQLite 3.50.4 і Fastify `inject`. Усі дев’ять запусків (три R0, три до комітів і три повтори після комітів) мали різні тимчасові файли SQLite. Застосунок досяг `ready`, `listening` було `false`. Після закриття кожну тимчасову теку видалено. Використовувалися тільки синтетичні дані.
- У журналі `exchanges` збережено метод, шлях, передане тіло, фактичний HTTP-код, заголовки і JSON відповіді. `observed` містить підсумок сценарію. SHA-256 охоплюють цільові вихідні файли, їх зібраний JavaScript, точку входу та lock-файл. Ці хеші до й після відповідного коміту збігаються. Час у JSON наведено в UTC.

## 2. M1 · Помилкове повторне відкриття

**FR-04, [AC-04-02](../../docs/requirements.md#L67).** У [матриці STATUS_TRANSITIONS](../../backend/src/modules/issues/constants/status-transitions.ts#L8) у файлі `backend/src/modules/issues/constants/status-transitions.ts` до рядка `CLOSED` додано `OPEN`. [IssueService.setStatus](../../backend/src/modules/issues/issue.service.ts#L41) використовує цю матрицю. Загальну валідацію, сервіс і заборону звичайного редагування закритої заявки залишено без змін. [Патч M1](mutations/m1.patch) містить одну заміну рядка.

`experiment(lr3): introduce M1 invalid status transition`

**Очікування.** Після створення і закриття заявки R0 має відповісти 409 на повторне відкриття й зберегти `CLOSED`. У M1 очікувалися 200 та `OPEN`.

**Спостереження.** Перші чотири запити в [R0](mutations/r0-m1.json) і [M1](mutations/mutant-m1.json) стосуються заявки 1. POST повернув 201, закриття — 200. На `PATCH /issues/1/status` з `{"status":"OPEN"}` R0 відповів 409 з `state_conflict`, M1 повернув 200 і заявку `OPEN`. Повторний GET повернув 200 в обох випадках і підтвердив відповідні стани.

| Початковий → запитаний стан | R0 · PATCH / стан у GET | M1 · PATCH / стан у GET |
|---|---|---|
| OPEN → OPEN | 200 / OPEN | 200 / OPEN |
| OPEN → IN_PROGRESS | 200 / IN_PROGRESS | 200 / IN_PROGRESS |
| OPEN → CLOSED | 200 / CLOSED | 200 / CLOSED |
| IN_PROGRESS → OPEN | 409 / IN_PROGRESS | 409 / IN_PROGRESS |
| IN_PROGRESS → IN_PROGRESS | 200 / IN_PROGRESS | 200 / IN_PROGRESS |
| IN_PROGRESS → CLOSED | 200 / CLOSED | 200 / CLOSED |
| **CLOSED → OPEN** | **409 / CLOSED** | **200 / OPEN** |
| CLOSED → IN_PROGRESS | 409 / CLOSED | 409 / CLOSED |
| CLOSED → CLOSED | 200 / CLOSED | 200 / CLOSED |

[Сценарій M1](../../scripts/lr3/mutation-control.cjs#L120) окремо готує кожну з дев’яти заявок і звіряє весь об’єкт після переходу. На закритій заявці зміна назви й призначення виконавця дали 409 та незмінний GET. Невідомий статус дав 422 з `body.status` без додаткової зміни даних. Різниця останнього GET заявки 1 пояснюється її попереднім повторним відкриттям у M1.

## 3. M2 · Частковий запис після відхиленого PATCH

**FR-03, FR-05, [атомарність](../../docs/requirements.md#L151), [AC-03-02](../../docs/requirements.md#L56), [AC-05-01 та AC-05-02](../../docs/requirements.md#L76).** Картка M2 поширює правило атомарності на іншу пару полів. Дослівний приклад AC-03-02 використовує правильну нову назву та `priority=urgent`. Приклад AC-05-02 використовує ID 3. Обидва приклади додатково перевірені окремо.

**Шлях R0.** [Контролер PATCH](../../backend/src/modules/issues/issue.controller.ts#L45) перевіряє ID і передає тіло до [updateIssueSchema](../../backend/src/modules/issues/schemas/update-issue.schema.ts#L13). [userIdField](../../backend/src/modules/issues/schemas/issue-fields.ts#L14) приймає цілі 1 і 2, а поле виконавця допускає також `null` або пропуск. Для 999 валідація завершується 422 до виклику сервісу. Для валідного тіла [IssueService.update](../../backend/src/modules/issues/issue.service.ts#L30) перевіряє наявність та стан, викликає [IssueRepository.update](../../backend/src/modules/issues/issue.repository.ts#L28) в одній [транзакції](../../backend/src/database/database.ts#L29). Успіх завершується COMMIT, виняток — ROLLBACK.

**Зміна.** [Патч M2](mutations/m2.patch) містить 12 доданих рядків у двох файлах одного шляху PATCH.

- `backend/src/modules/issues/issue.controller.ts`, `issueController` — вузька попередня схема `priorityPair` розпізнає тільки два поля, допустимий пріоритет та додатний цілий ID. Перевірка відомого виконавця залишається у штатній повній схемі.
- `backend/src/modules/issues/issue.service.ts`, `IssueService.updatePriorityFirst` — лише для наявної `OPEN` спочатку викликає штатне транзакційне оновлення одного пріоритету. Після фіксації цього запису повна перевірка відхиляє невідомого виконавця. Початковий запис уже завершено. Глобальні транзакції, зовнішні ключі та правила перевірки вхідних даних збережено.

Це один поведінковий дефект. Для валідної пари на відкритій заявці теж відбувається попередній запис пріоритету, після якого проходить звичайне повне оновлення. Підсумковий стан валідної пари перевірено. Конкурентний доступ між записами не досліджувався.

`experiment(lr3): introduce M2 partial PATCH persistence`

**Очікування і спостереження.** У [R0](mutations/r0-m2.json) та [M2](mutations/mutant-m2.json) запити 1–5 створюють відкриту заявку, призначають виконавця 1, зчитують початковий стан, передають один `PATCH /issues/1` з `{"priority":"high","assignee_id":999}` і виконують GET. Обидві відповіді на PATCH містять `validation_error`, `body.assignee_id` та «Невідомий користувач.».

| Перевірка | R0 | M2 |
|---|---|---|
| POST / призначення / GET до запиту | 201 / 200 / 200 | 201 / 200 / 200 |
| Перед PATCH | medium, 1 | medium, 1 |
| Очікувані PATCH та подальший стан | 422 · medium, 1 | 422 · high, 1 |
| Фактичні PATCH та GET 200 | 422 · medium, 1 | 422 · **high**, 1 |
| Пряме читання окремим з’єднанням SQLite | medium, 1 | **high**, 1 |

[Сценарій M2](../../scripts/lr3/mutation-control.cjs#L167) порівняв усі поля, включно з ID, статусом та часом. `observed.persisted` отримано відкриттям тієї самої БД для читання через друге з’єднання. Воно підтвердило зафіксований частковий запис. Повторний GET наприкінці сценарію дав той самий стан.

Додатково перевірено 422 та незмінний стан для `urgent`, невідомого виконавця без пріоритету, рядкового ID і зайвого поля. Валідна пара `low, 2` дала 200 та очікуваний GET. Для закритої заявки невалідне тіло дало 422, валідна зміна — 409. Для відсутньої заявки отримано 422 та 404 відповідно.

## 4. M3 · Втрата апострофа у назві

**FR-01, FR-02, [AC-01-01](../../docs/requirements.md#L35), [AC-02-03](../../docs/requirements.md#L46) та додаткова перевірка точності збереження за §8 ЛР3.** Обрано SQL-варіант для `node:sqlite` зі спотворенням тексту.

[Патч M3](mutations/m3.patch) змінює тільки [IssueRepository.create](../../backend/src/modules/issues/issue.repository.ts#L15) у `backend/src/modules/issues/issue.repository.ts`. Для `title` прибрано окреме зв’язування значення під час INSERT. У текст запиту включено літерал із вилученими прямими апострофами U+0027. Опис, пріоритет і час залишаються окремими параметрами. Збережено схему перевірки, транзакцію, читання, PATCH і решту операцій. Це навмисна втрата даних у навчальній копії. Контроль перевіряє цілісність тексту, можливість виконання стороннього SQL не досліджувалася.

`experiment(lr3): introduce M3 unsafe title persistence`

| Вхід | Очікування R0 / M3 | [Фактичний R0](mutations/r0-m3.json) | [Фактична M3](mutations/mutant-m3.json) |
|---|---|---|---|
| `Save button` | В обох точний текст | 201, ID 1, GET 200 · `Save button` | 201, ID 1, GET 200 · `Save button` |
| `O'Brien` | У R0 точний текст, у M3 спотворення | 201, ID 2, GET 200 · `O'Brien` | 201, ID 2, GET 200 · **`OBrien`** |

У [сценарії M3](../../scripts/lr3/mutation-control.cjs#L239) відповіді POST і GET узгоджені між собою в обох версіях. Для ID 2 у M3 апостроф відсутній в обох відповідях. Порівняння з незалежним вхідним текстом виявляє втрату навіть за 201. Додатково перевірено нормалізацію крайніх пробілів, точний опис `O'Brien`, пріоритет `high`, збереження назви `O'Brien` через PATCH та 422 без нового запису для двосимвольної назви.

## 5. Журнали та відтворення

| Копія | Чистий R0 | До коміту | Після коміту | Запитів за один запуск |
|---|---|---|---|---:|
| M1 | [збірка](mutations/m1-r0-build.log) · [HTTP](mutations/r0-m1.json) | [збірка](mutations/m1-candidate-build.log) · [HTTP](mutations/candidate-m1.json) | [збірка](mutations/m1-final.log) · [HTTP](mutations/mutant-m1.json) | 39 |
| M2 | [збірка](mutations/m2-r0-build.log) · [HTTP](mutations/r0-m2.json) | [збірка](mutations/m2-candidate-build.log) · [HTTP](mutations/candidate-m2.json) | [збірка](mutations/m2-final.log) · [HTTP](mutations/mutant-m2.json) | 24 |
| M3 | [збірка](mutations/m3-r0-build.log) · [HTTP](mutations/r0-m3.json) | [збірка](mutations/m3-candidate-build.log) · [HTTP](mutations/candidate-m3.json) | [збірка](mutations/m3-final.log) · [HTTP](mutations/mutant-m3.json) | 11 |

У кожному журналі `candidate` HEAD ще дорівнює R0. Поля `changed` і `sha256` фіксують зміни до коміту. У `mutant` наведено власний HEAD мутації. До та після комітів `npm.cmd run check`, `npm.cmd run build` і `npm.cmd run lint` завершилися з кодом 0. Типізація охоплює тести без їх виконання. Попередження npm про застарілі пакети та `ExperimentalWarning` для `node:sqlite` не зупинили роботу.

Команди нижче повторюють контроль на наявних трьох зібраних гілках та окремій чистій копії R0. Запускати з кореня `lab03-testing`. Вивід записується в нову тимчасову теку. Скрипт відмовляється перезаписувати наявний JSON. Він читає скомпільований код, тому після зміни копії потрібна нова збірка.

```powershell
$r0 = 'b72512dc4ce1beafacfa08e7c57a44940c396a8f'
$out = Join-Path ([IO.Path]::GetTempPath()) ('lr3-controls-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $out | Out-Null
$clean = Join-Path $out 'r0'
git clone --no-hardlinks --no-tags --no-checkout . "$clean"
if ($LASTEXITCODE) { throw 'Clone failed' }
git -C "$clean" switch --detach $r0
if ($LASTEXITCODE) { throw 'R0 checkout failed' }
Push-Location -LiteralPath $clean
try {
    npm.cmd ci
    if ($LASTEXITCODE) { throw 'Install failed' }
    npm.cmd run build
    if ($LASTEXITCODE) { throw 'Build failed' }
} finally {
    Pop-Location
}
foreach ($n in 1,2,3) {
    $branch = "../lab03-m$n"
    Push-Location -LiteralPath $branch
    try {
        npm.cmd run build
        if ($LASTEXITCODE) { throw 'Build failed' }
    } finally {
        Pop-Location
    }
    node .\scripts\lr3\mutation-control.cjs "m$n" r0 "$clean" "$out\r0-m$n.json"
    if ($LASTEXITCODE) { throw 'R0 control failed' }
    node .\scripts\lr3\mutation-control.cjs "m$n" mutant "$branch" "$out\mutant-m$n.json"
    if ($LASTEXITCODE) { throw 'Mutation control failed' }
}
Write-Output $out
```

**Перевірка інструкції.** Блок PowerShell вище виконано повністю. Поза дев’ятьма основними запусками проведено ще шість контрольних повторів, по одному для кожної пари «сценарій і версія». Усі 148 HTTP-обмінів цих повторів збіглися з відповідними журналами R0 і зафіксованих M1–M3 після вилучення лише динамічних `date` і `created_at` під час порівняння. Оригінальні часові позначки в журналах збережено. SHA-256 відповідних файлів збіглися. Використано загалом 15 різних тимчасових SQLite, після завершення жодної з цих тестових БД не залишилося.

Під час первинної підготовки між зміною коду й комітом використовувався режим `candidate`. До `backend/tests` сценарії контролю не додавалися. Усі нові матеріали підготовки залишено у `lab03-testing` без коміту. У трьох експериментальних гілках зафіксовано тільки вказані зміни реалізації. Виправлень, злиттів, нових тегів і push не виконано.
