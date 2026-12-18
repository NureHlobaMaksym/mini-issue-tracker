# M3 · Застосування tracker-slice v1

## Вибір і план до правки

Зафіксовано `2026-12-14T23:53:20.735Z` (UTC). Застосування Skill для другого циклу є додатковим. Використано його процедуру для виправлення API. [Діагноз](m3-diagnosis.md) підготовлено до правки, [окремий AI-06](m3-fail-target.log), [повний T1](m3-fail-t1.log) і [контроль](m3-fail-control.json) відтворили втрату апострофа.

Оригінали прочитано з `lab02-implemented` (`b72512dc4ce1beafacfa08e7c57a44940c396a8f`) командами `git show lab02-implemented:.agents/skills/tracker-slice/SKILL.md` і `git show lab02-implemented:.agents/skills/tracker-slice/references/slices.md`. Тег `lab02-skill-v1` вказує на `fe72b3ac98095e5df3bf42293da5b85f987c1ae2`. Перевірка `git diff lab02-implemented lab02-skill-v1 -- .agents/skills/tracker-slice` дала порожній diff. Дерево каталогу в обох тегах, T1 та M3 має ID `7f0a614d0c39c9bbec90312db3bfa109200ab444`.

| Джерело | Git blob |
|---|---|
| [SKILL.md](../../../.agents/skills/tracker-slice/SKILL.md) | `d7a2a09fff5f45154163b66b624ad97319d8c3c8` |
| [references/slices.md](../../../.agents/skills/tracker-slice/references/slices.md#L5) | `7f748f0cc76fbbc3412f304eca70dc1475bf9230` |

1. Зріз **A · Створення та читання** охоплює створення і повторне читання заявки. Відкрито [маршрути](../../../docs/api-contract.md#L41), [US-01 і US-02](../../../docs/requirements.md#L31), [US-07](../../../docs/requirements.md#L92) та [контракт даних](../../../docs/requirements.md#L112).
2. Основні критерії — AC-01-01 і AC-02-03, додаткова перевірка ЛР3 — точне збереження назв у AI-06. Решта зрізу охоплює AC-01-02–04, AC-02-05/06 та AC-07-01–03. Наявні T01–03 і T13 доповнено в замороженому T1 перевірками меж, порядку, назв і перезапуску. Зміни тестів не потрібні.
3. План обмежено `IssueRepository.create()` у `backend/src/modules/issues/issue.repository.ts`. Зв’язати чотири значення у порядку `title`, `description`, `priority`, `created_at`, вилучити ручну обробку апострофа. Перевірити diff і запустити ті самі перевірки до порівняння з R0.
4. [Контролер](../../../backend/src/modules/issues/issue.controller.ts#L15) викликає [схему створення](../../../backend/src/modules/issues/schemas/create-issue.schema.ts#L3) і повертає 201. [Поле назви](../../../backend/src/modules/issues/schemas/issue-fields.ts#L3) застосовує `trim()` і перевіряє довжину. [Сервіс](../../../backend/src/modules/issues/issue.service.ts#L21) керує транзакцією, [репозиторій](../../../backend/src/modules/issues/issue.repository.ts#L15) виконує INSERT і читає запис за новим ID. Причину локалізовано в SQL.
5. Зберегти валідацію перед записом і транзакцію для створення. Перевірки наявності й стану застосовні до операцій над раніше створеною заявкою. Для GET контролер перевіряє ID, сервіс перевіряє наявність запису. Маршрути редагування поза зміною.
6. Клієнтські розширення не змінювали. У повному T1 окремі наявні сценарії T03 і T04–T06 перевірили базові відповіді, а `Client pages` — сторінки `items/total`, пошук `зАяВкА` серед назв `Заявка` та буквальний пошук знака відсотка.
7. За [diff](m3-fix.patch) зміни обмежено двома місцями одного методу, SQL у `.prepare()` і значеннями у `.run()`. Шляхи БД, транзакції, зовнішні виклики, сервіс, контролер та схема залишилися без змін. `git diff --check` та перевірка індексу пройшли.
8. Виконано одну спробу виправлення за ліміту дві. Запущено `npm.cmd test --workspace backend` до правки і двічі після неї, [`npm.cmd run check`](m3-check.log) і [`npm.cmd run lint`](m3-lint.log). Обидві останні команди завершилися з кодом 0.
9. Результати AI-06 — 0/1 до правки та 1/1 після. T1 — 30/31, далі 31/31 двічі. Фактичні значення, ідентичність тестів та посилання на всі журнали наведено в [підсумковій картці](m3-fix-review.md). Невиконаних перевірок у межах погодженого циклу немає. Підтвердження командного перехресного рев’ю відсутнє.

## Перевірка змін

Коміт `2bc711dd2d3a1106815dbe5d661101f69d97dbe9` має єдиного батька M3. Дерево каталогу Skill залишилось тим самим. До індексу потрапив лише `backend/src/modules/issues/issue.repository.ts`. Для переданих даних немає ручного вилучення чи екранування апострофів. Очікування AI-06 і код фікстури збережені. Тести використовували тимчасову SQLite, а контрольні запити — окрему тимчасову БД для кожної фази. Повторний GET повернув `O'Brien` дослівно. Доведений результат стосується цілісності назви.

## Як повторено контроль кроку 4

[Початковий сценарій](../../../scripts/lr3/mutation-control.cjs#L239) має SHA-256 усього файла `0c91d5ae4059ca9b68bb476bad3693944c765730c30328e42bb6116aa072d3f1`. Взято незмінені функції запитів та `m3()`. Для перевірки в копії з тимчасовими файлами T1 використано адаптер у пам’яті. Він перевіряє гілку, HEAD та змінений шлях, завантажує `backend/src/app.ts` через `tsx` і викликає лише `m3()`. Код на диску не редагували. Адаптер запускався до коміту з кореня `../lab03-m3-fixed` через `node --import tsx --input-type=commonjs -` з аргументами фази та шляху до нового JSON. Повні команди наведено в [журналі FAIL](m3-fail-control.log) і [журналі PASS](m3-pass-control.log).

У фазі `fail` початковий сценарій перевіряє відомий прояв мутації, у фазі `pass` — поведінку R0. Код 0 в обох журналах означає відповідність спостережень конкретній фазі. Критерій приймання AI-06 в обох запусках однаковий. В обидві фази через stdin передано той самий вміст із SHA-256 `3f6d5efcc329b24bb91ae368dea1cd064cf1be4aac484e18ec565c1b8d28f21b`.

Для відтворення вмісту stdin наведено фактичну збірку з наявного джерела. Змінна `text` містить байти `scripts/lr3/mutation-control.cjs`, декодовані як UTF-8 без перетворення кінців рядків. У режимі `pass` HEAD ще вказує на M3, а в робочому дереві вже застосовано патч. Команда не перезаписує наявний JSON.

```python
front = text[text.index('const assert ='):text.index('const base =')]
helper = (text[text.index('let app;'):text.index('async function m1(')]
          + text[text.index('async function m3('):text.index('async function main()')])
launch = (text[text.index('async function main()'):]
          .replace('backend/dist/app.js', 'backend/src/app.ts')
          .replace('await { m1, m2, m3 }[scenario](dbPath)', 'await m3()'))
adapter = '''const [phase, output] = process.argv.slice(2);
const scenario = "m3";
const mutated = phase === "fail";
const root = process.cwd();
const git = (...args) => execFileSync("git", args, {encoding:"utf8"}).trim();
const head = git("rev-parse","HEAD");
const branch = git("branch","--show-current");
const file = "backend/src/modules/issues/issue.repository.ts";
assert.ok(["fail","pass"].includes(phase));
assert.equal(branch,"lab03-m3-fixed");
assert.equal(head,"bd4c77cf0c49df489782819b48cd8d5a549cad93");
assert.equal(git("diff","--name-only","HEAD"),mutated ? "" : file);
assert.ok(!fs.existsSync(output));
const log = {scenario, phase, head, branch, source:"backend/src/app.ts",
  targetBlob:git("hash-object",file), expected:"control behaviour of this phase",
  transport:"Fastify.inject", started:new Date().toISOString(), node:process.version,
  sqlite:process.versions.sqlite, exchanges:[]};
'''
code = (front + adapter + helper + launch).encode('utf8')
```
