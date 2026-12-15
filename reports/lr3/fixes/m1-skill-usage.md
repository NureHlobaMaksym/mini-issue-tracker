# M1 · Застосування tracker-slice v1

## 1. Джерело й рішення до правки

План зафіксовано `2026-12-14T23:35:16.729Z` (UTC), після відтворення FAIL та до зміни реалізації. Використано [оригінальний SKILL.md](../../../.agents/skills/tracker-slice/SKILL.md) з тегу `lab02-implemented` та єдиний файл у [references/slices.md](../../../.agents/skills/tracker-slice/references/slices.md#L10). У фіксованому джерелі вказано `Tracker slice · v1`.

| Об’єкт | Git-ідентифікатор |
|---|---|
| Тег `lab02-implemented` (R0) | `b72512dc4ce1beafacfa08e7c57a44940c396a8f` |
| Тег `lab02-skill-v1` | `fe72b3ac98095e5df3bf42293da5b85f987c1ae2` |
| Спільне дерево Skill в обох тегах, T1 та M1 | `7f0a614d0c39c9bbec90312db3bfa109200ab444` |
| `SKILL.md` | `d7a2a09fff5f45154163b66b624ad97319d8c3c8` |
| `references/slices.md` | `7f748f0cc76fbbc3412f304eca70dc1475bf9230` |

Перевірено повний каталог, включно з references. `git diff --exit-code` повернув 0.

```powershell
git ls-tree -r lab02-implemented -- .agents/skills/tracker-slice
git show lab02-implemented:.agents/skills/tracker-slice/SKILL.md
git show lab02-implemented:.agents/skills/tracker-slice/references/slices.md
git rev-parse lab02-skill-v1:.agents/skills/tracker-slice lab02-implemented:.agents/skills/tracker-slice
git diff --exit-code lab02-skill-v1 lab02-implemented -- .agents/skills/tracker-slice
```

**Зріз B · «Редагування та стани».** Він охоплює [US-03–US-05](../../../docs/requirements.md#L51), AC-03-01–06, AC-04-01–05, AC-05-01–04 і сценарії T07–T10 та T14. Прочитано [життєвий цикл](../../../docs/requirements.md#L128), [часткове оновлення](../../../docs/requirements.md#L138), [порядок перевірок](../../../docs/requirements.md#L164), [формат помилки](../../../docs/api-contract.md#L27) і [контракт PATCH статусу](../../../docs/api-contract.md#L53). Ціль — FR-04, AC-04-02. Суміжні ризики — зміна інших восьми комбінацій, самопереходів і правил редагування закритої заявки за AC-03-04 та AC-05-04.

Зріз допускає `issue.controller.ts`, `issue.service.ts`, `issue.repository.ts`, `schemas/` і `constants/` у `backend/src/modules/issues/`, а також `backend/tests/issues.test.ts`. За умовами кроку 6 дозволена правка лише `backend/src/modules/issues/constants/status-transitions.ts` у `../lab03-m1-fixed`. Інші файли використано для читання та перевірок. Два додаткові файли T1 тимчасово відтворено з Git-об’єктів коміту `6f6007a460f350b74d2c0c37f854fd462266d36a` за допомогою `git cat-file blob`. Оригінальні тести і фікстура не редагуються.

## 2. Як правила Skill визначили місце виправлення

Входи діагностики — [картка](m1-diagnosis.md), [патч M1](../mutations/m1.patch), [експеримент](../mutation-experiment.md), [цільовий FAIL](m1-fail-target.log), [T1 на M1](m1-fail-t1.log) і [запити до правки](m1-fail-control.json). Відкрита діагностика за участю AI. Єдине падіння — [T09–T10, рядок 185](../../../backend/tests/issues.test.ts#L185). Очікувалося 409, отримано 200. Незалежний GET показав `OPEN`.

1. [Контролер](../../../backend/src/modules/issues/issue.controller.ts#L49) перевіряє шлях і [тіло](../../../backend/src/modules/issues/schemas/update-status.schema.ts#L3). `OPEN` є валідним значенням статусу. Загальна заборона цього значення у схемі порушила б дозволений самоперехід та дала б 422.
2. [Сервіс](../../../backend/src/modules/issues/issue.service.ts#L41) всередині транзакції спочатку знаходить заявку. Потім `STATUS_TRANSITIONS[issue.status].includes(status)` вирішує, чи має він повернути `409 state_conflict`. Для самопереходу повертається поточний об’єкт. Потрібне правило вже існує у сервісі. Помилкове значення задано в таблиці з `constants/`.
3. [Репозиторій](../../../backend/src/modules/issues/issue.repository.ts#L40) параметризовано оновлює статус на виклик сервісу. Правка таблиці зупинить обробку на перевірці стану, до SQL-запису. [Межі транзакції](../../../backend/src/database/database.ts#L29) зберігаються.

**План першої спроби.** Вилучити тільки `OPEN` із переліку дозволених переходів для `CLOSED`. Зберегти `CLOSED → CLOSED`, порядок перевірок і весь інший код. Заплановано не більше двох спроб згідно з пунктом 8 Skill.

```diff
-  CLOSED: ["CLOSED", "OPEN"],
+  CLOSED: ["CLOSED"],
```

## 3. План команд

Команди з каталогу `../lab03-m1-fixed`. Після `npm.cmd ci` перенесено два файли T1. Цільовий запуск і повний набір виконуються однаково до та після правки.

```powershell
Push-Location -LiteralPath backend
try {
    ..\node_modules\.bin\tsx.cmd --test --test-name-pattern=T09.T10 tests/issues.test.ts
} finally {
    Pop-Location
}
npm.cmd test --workspace backend
```

До виправлення перевіряється єдина причина падіння та виконується окремий контроль стану. Після виправлення додатково виконуються повтор T1, типізація, лінтинг і той самий контроль усіх дев’яти пар.

```powershell
npm.cmd test --workspace backend
npm.cmd run check
npm.cmd run lint
git diff --check
git diff -- backend/src/modules/issues/constants/status-transitions.ts
git diff --exit-code lab02-implemented -- backend/src frontend/src
```

**Технічний відбір тесту.** [Початковий фільтр](m1-target-selection.log) з прив’язкою повної назви до початку та кінця рядка дав exit 0 лише з назвою файла. Його виключено з оцінки. Фільтр `T09.T10` обирає один випадок. В обох фазах обов’язковий збіг фактичної повної назви з маніфестом. Зміна фільтра не змінює тест або реалізацію й не є спробою виправлення коду.

## 4. Перевірка виконання Skill після виправлення

| Інструкція v1 | Статус і докази |
|---|---|
| 1. Вибрати один зріз A–D | Виконано. Зріз B визначив матрицю станів та пов’язані заборони редагування. |
| 2. Прочитати розділи та визначити перевірки | Виконано. Використано US-03–05, матрицю дев’яти переходів, часткове оновлення та коди помилок. До і після виконано той самий T09–T10, повний T1 і окремий контроль стану. |
| 3. Скласти план та обмежити diff | Виконано. [Фактичний патч](m1-fix.patch) точно відповідає пропозиції в розділі 2. Вилучено один дозвіл в одному рядку єдиного дозволеного файла. |
| 4. Зберегти розподіл відповідальності | Виконано. Правило виправлено в таблиці, яку читає сервіс. Схема продовжує приймати валідний статус, контролер не отримав окремої перевірки для CLOSED. SQL не змінено. |
| 5. Валідація → наявність → стан → атомарний запис | Виконано. Залишився той самий порядок. Валідний заборонений перехід дає 409, невідомий статус — 422. Повторний GET підтвердив збереження стану. T14 у складі T1 перевіряє пріоритет валідації перед перевіркою наявності. |
| 6. Перевірки клієнтських розширень | Зміни розширень поза цим зрізом. У двох прогонах T1 додатково пройшли тести базових масивів T03, T04–T06, T11 та [Client pages](../../../backend/tests/issues.test.ts#L311) з `items/total` і українським пошуком різного регістру. Окремого браузерного прогону не проводили. |
| 7. Рев’ю diff та ризиків | Виконано. `git diff --check` та перевірка індексу пройшли. Немає зміни SQL, прив’язки параметрів, шляхів БД, транзакцій або зовнішніх викликів. [Технічне рев’ю](m1-fix-review.md). |
| 8. Виконати команди й обмежити спроби | Виконано. [Цільовий PASS](m1-pass-target.log), [T1](m1-pass-t1.log), [повтор](m1-pass-repeat.log), [check](m1-check.log), [lint](m1-lint.log) завершилися з кодом 0. Одна спроба зміни реалізації з двох дозволених. |
| 9. Зафіксувати результат і межі | Виконано. У підсумковій картці наведено FAIL, FIX, PASS та обмеження висновку. Командне перехресне рев’ю ще потребує фактичного підтвердження. |

Збережено документи ЛР1, базовий контракт, версії залежностей, Skill і тестові оракули. [npm ci](m1-ci.log) встановив 250 пакетів за початковим lock-файлом. FR-08, нові маршрути, авторизація, видалення, вкладення, інфраструктурні зміни не впроваджувалися. Фікстура та контрольні запити використовують тільки тимчасові SQLite. Підстав для додаткового погодження зміни не було.

## 5. Як виконано окремий контроль

Штатний [сценарій M1](../../../scripts/lr3/mutation-control.cjs#L120) з кроку 4 призначений для чистого R0 або гілки мутації. У цій копії під час FAIL є два тимчасові файли T1, а під час PASS також є незакомічений diff. Тому через стандартний ввід Node передано незмінні функції HTTP-контролю, зокрема `m1()`, з окремою обгорткою для цієї гілки. Вона перевіряє HEAD і цільовий diff та завантажує поточний TypeScript через tsx, щоб не використати застарілу збірку. Файли кроку 4 та тестові набори не редагувалися. Режим `fail` очікує відтворення симптома, `pass` — контрактну матрицю. Успішний контроль у фазі FAIL означає, що дефект відтворено.

Наведені фактичні команди виконано окремо у відповідних станах до коміту з `../lab03-m1-fixed`. Параметр `-` читає однаковий код зі стандартного вводу. Вихідні JSON захищено від перезапису. Для повторення потрібні окрема копія у відповідному стані та нові шляхи для журналів.

```powershell
node --import tsx --input-type=commonjs - fail ..\mini-issue-tracker-main\reports\lr3\fixes\m1-fail-control.json
node --import tsx --input-type=commonjs - pass ..\mini-issue-tracker-main\reports\lr3\fixes\m1-pass-control.json
```

Підготовка вмісту stdin через Python із кореня `lab03-testing`. Відносні шляхи та перевірки стосуються стану до коміту. Код після формування передавався як байти `input=code` у `subprocess.run`. SHA-256 в обох журналах — `fbfca47b86d206c71351a846c2cda637d9df34ed34c3972dc2baa37775a2991f`.

```python
from pathlib import Path
import hashlib
root = Path.cwd()
digest = lambda b: hashlib.sha256(b).hexdigest()
toolkit=(root/'scripts/lr3/mutation-control.cjs').read_bytes()
assert digest(toolkit)=='0c91d5ae4059ca9b68bb476bad3693944c765730c30328e42bb6116aa072d3f1'
text=toolkit.decode('utf8')
front=text[text.index('const assert ='):text.index('const base =')]
helper=text[text.index('let app;'):text.index('async function m2(')]
launch=text[text.index('async function main()'):].replace('backend/dist/app.js','backend/src/app.ts').replace('await { m1, m2, m3 }[scenario](dbPath)','await m1()')
adapter="""const [phase, output] = process.argv.slice(2);
onst scenario = "m1";
onst mutated = phase === "fail";
onst root = process.cwd();
onst git = (...args) => execFileSync("git", args, {encoding:"utf8"}).trim();
onst head = git("rev-parse","HEAD");
onst branch = git("branch","--show-current");
onst file = "backend/src/modules/issues/constants/status-transitions.ts";
ssert.ok(["fail","pass"].includes(phase));
ssert.equal(branch,"lab03-m1-fixed");
ssert.equal(head,"f454d6af025aafd8ec1be0c0c1dcff5af4975b63");
ssert.equal(git("diff","--name-only","HEAD"),mutated ? "" : file);
ssert.ok(!fs.existsSync(output));
onst log = {scenario, phase, head, branch, source:"backend/src/app.ts",
 targetBlob:git("hash-object",file), expected:"control behaviour of this phase",
 transport:"Fastify.inject", started:new Date().toISOString(), node:process.version,
 sqlite:process.versions.sqlite, exchanges:[]};
""
code=(front+adapter+helper+launch).encode()
```

[Журнал процесу FAIL](m1-fail-control.log) · [Відповіді FAIL](m1-fail-control.json) · [Журнал процесу PASS](m1-pass-control.log) · [Відповіді PASS](m1-pass-control.json).
