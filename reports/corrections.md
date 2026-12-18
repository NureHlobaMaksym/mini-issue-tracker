# Додаткові виправлення ЛР1 та ЛР2 у межах ЛР3

[Початковий аудит із джерелами й пріоритетами](../archive/lab03-testing/reports/lr3-corrections/audit/README.md) охоплює 28 пунктів. Нижче наведено статус кожного пункту в гілці `main`. Результати коду підтверджує [фінальний запуск](integration/logs/all.log). Історичні методологічні недоліки залишаються відкритими. Незалежного приймання людиною за результатами цієї інтеграції не було.

## Вимоги ЛР1

| ID | Статус | Що відомо, як перевірено |
|---|---|---|
| R1 | Відкрито | Немає нових первинних незалежних списків неоднозначностей до AI. [AI-01 і AI-05](../archive/lab01-spec/docs/ai-log.md) не встановлюють такого авторства. Автотест цього не доводить |
| R2 | Відкрито | У [журналі рішень](../archive/lab01-spec/docs/requirements.md) немає окремих вихідних списків для порівняння знахідок студентів і AI. Розподіл не реконструювали |
| R3 | Усунено | У [FR-03](../docs/requirements.md) додано AC-03-07 для зміни тільки пріоритету. [F1](../backend/tests-acceptance/functional.test.ts#L5) та [окремий контроль чутливості Fastify](../archive/lab03-testing/reports/lr3-corrections/README.md) |
| R4 | Усунено для ID заявки | [Контракт](../docs/api-contract.md) задає 1…9007199254740991, 404 і 422. [F5](../backend/tests-acceptance/functional.test.ts#L100) охоплює сім маршрутів, повторний GET та стан коментарів. Токен запрошення має власний формат |

## Реалізація ЛР2

| ID | Статус | Дія та доказ |
|---|---|---|
| P1 | Усунено для різних полів | Зберігаємо лише змінені поля. [Fastify, етап 2](../archive/lab03-testing/reports/lr3-corrections/regression/concurrent-editing/README.md) і [NestJS, етап 3](../archive/lab03-testing/reports/lr3-corrections/nestjs/concurrent-editing/README.md) мають окремі патчі. [Два контексти](../e2e/concurrent.test.ts) та [форми](../e2e/editing.test.ts) перевіряють запити й повторні читання. Одне поле — last-write-wins |
| P2 | Усунено у перевірених сценаріях | [F1–F3](../backend/tests-acceptance/functional.test.ts) і [оракул PATCH](../backend/tests-acceptance/fixture.ts) порівнюють усі поля у відповіді та GET. Включено зміни у CLOSED, перепризначення, null та відмову в повторному відкритті |
| P3 | Усунено | [F1](../backend/tests-acceptance/functional.test.ts#L5) підтвердив medium → high → low у OPEN, для кожного запису інші сім полів незмінні |
| P4 | Усунено доповненням | [F4](../backend/tests-acceptance/functional.test.ts#L63) зчитує еталон перед змішаним PATCH, перевіряє 422 і повну рівність заявки, коментарів та учасників одразу й після перезапуску. Старий T13 збережено |
| P5 | Усунено для заданих сценаріїв, частково для всього набору | [S1–S4](../backend/tests-acceptance/access.test.ts) і [матриця етапу 4](../archive/lab03-testing/reports/lr3-corrections/nestjs/acceptance-testing/matrix.md) охоплюють вхід, вихід, повтор старої cookie, 19 прямих операцій на особу, авторство, запрошення, права й виключення. Стан повторно читає власник. [Успадковані 21](../backend/tests/context.ts) мають тестову ідентичність |
| P6 | Усунено | [Оновлено архітектуру](../docs/architecture.md), [специфікацію](../docs/requirements.md) і [контракт](../docs/lr3-current.md). [P6](../backend/tests-remaining/contract.test.ts#L65) порівняв таблицю з усіма 34 операціями Nest |
| P7 | Усунено | [Swagger](../backend/src/docs/swagger.ts), [контрактні тести](../backend/tests-remaining/contract.test.ts#L103) і [E2E](../e2e/swagger.test.ts) перевірили схему, 42 відповіді та виконання GET /health. [Compose](integration/logs/compose-smoke.log) віддав еталонну схему |
| P8 | Усунено в межах одного сервера | [Репозиторій](../backend/src/modules/issues/issue.repository.ts) враховує м’яко видалені записи. [Два тести](../backend/tests-remaining/numbering.test.ts) охопили пошук, 82 різні ID у двох проєктах і рестарт. [Стара БД](integration/logs/upgrade.log) підтвердила одноразову зміну номера |
| P9 | Усунено для відкритої картки | [Клієнт](../frontend/src/hooks/use-comments.ts) дочитує сторінки після запису й опитує видиму гілку в кінці списку. [E2E](../e2e/comments.test.ts) перевірив 22 різні коментарі у двох сесіях, порядок і чернетку |
| P10 | Усунено на перевірених полях | Прибрано передчасне обрізання UTF-16. [API](../backend/tests-remaining/unicode.test.ts), [форми заявки й коментарів](../e2e/unicode-ui.test.ts), [профіль, проєкт і пошук](../e2e/extensions.test.ts), [пряме читання SQLite](../e2e/storage.cjs) підтвердили кодові точки й збереження тексту |

[Реєстр P6–P10](../archive/lab03-testing/reports/lr3-corrections/nestjs/remaining-issues/register.md) містить прив’язку до вимог, [первинні невдачі](../archive/lab03-testing/reports/lr3-corrections/nestjs/remaining-issues/logs/before.log), [патчі](../archive/lab03-testing/reports/lr3-corrections/nestjs/remaining-issues/patches/) і [повтор](../archive/lab03-testing/reports/lr3-corrections/nestjs/remaining-issues/logs/after.log). Для P2–P5 змінено доказову базу через нові тести. Дефектів сервера для цих сценаріїв під час етапу 4 не виявлено.

## Методологія ЛР2

Для A1–A9 застосовні первинні документи й людські свідчення. Функціональні тести системи не можуть замінити їх. Повторного мікроексперименту AI/no-AI не проводили.

| ID | Статус | Підстава та межа висновку |
|---|---|---|
| A1 | Відкрито | Завеликий [початковий патч](https://github.com/NureHlobaMaksym/mini-issue-tracker/commit/61e8d941c03767f4ab7001cf9cbc5cad8c66020a) охопив 34 файли. Локальні виправлення ЛР3 не змінюють цей історичний факт |
| A2 | Відкрито | Початкова реалізація охопила A–D за [картою v0](../archive/lab02-skill-v0/tracker-slice/references/slices.md). Окремий [приклад застосування Skill до M1](../archive/lab03-testing/reports/lr3/fixes/m1-skill-usage.md) належить ЛР3 |
| A3 | Відкрито | Наявність [v0](../archive/lab02-skill-v0/tracker-slice/SKILL.md) до реалізації підтверджена. Перевірка AI-20 у [журналі](../archive/lab02-final/docs/ai-log.md) стосується v1. Перевірку v0 до першого коміту не доведено |
| A4 | Відкрито | Є [розподіл завдань](../archive/lab02-final/docs/experiment-lr2.csv), протокол жеребкування відсутній |
| A5 | Відкрито | За [записами часу](../archive/lab02-final/docs/experiment-lr2.csv) неможливо встановити одночасний старт або незалежно перевірити ручний час |
| A6 | Відкрито | [CSV](../archive/lab02-final/docs/experiment-lr2.csv) вказує Codex як виконавця й рецензента AI-варіанта. Незалежне людське приймання не підтверджено |
| A7 | Відкрито | За [аудитом](../archive/lab03-testing/reports/lr3-corrections/audit/README.md) код обох предикатів і спільні тести недоступні. Декларовані 14/14 не відтворювали |
| A8 | Відкрито | [SQL-фільтрація](../backend/src/modules/issues/issue.repository.ts) та [її тести](../backend/tests/issues.test.ts#L60) підтверджують поведінку продукту. Перенесення результатів мікроексперименту в продукт не доведено |
| A9 | Відкрито | Позитивні відповіді у [AI-24–25](../archive/lab02-final/docs/ai-log.md) не дають незалежної перевірки конкретного diff із зауваженнями учасників. Нових людських звітів немає |

## Супутні зауваження ЛР3

| ID | Статус | Що перевірено |
|---|---|---|
| L1 | Усунено в актуальній редакції | [Матриця](../docs/traceability.csv) веде на початки тестів цієї версії, включно з рядками 263 та 399. [Матрицю ЛР2](../archive/lab02-final/docs/traceability.csv) залишено як була |
| L2 | Усунено розділенням | [Оцінка 34 первинних AC](../archive/lab03-testing/reports/lr3/t1-acceptance-audit.md) належить T1. AC-03-07 та розширення винесено окремо. Нового відсотка покриття AC не обчислювали |
| L3 | Відкрито | [Маніфест](../archive/lab03-testing/reports/lr3/test-manifest.md) та [контрольний список](../archive/lab03-testing/reports/lr3/submission-checklist.md) не встановлюють індивідуальних гіпотез до AI чи незалежного людського рев’ю |
| L4 | Відкрито в історичній версії | [Fastify](../archive/lab03-testing/backend/src/server.ts) виводить 3000 за іншого PORT. Архів не змінено. [NestJS](../backend/src/server.ts) читає API_PORT для запуску й повідомлення |
| L5 | Компенсовано окремою перевіркою | Історичний [replay](../archive/lab03-testing/scripts/lr3/replay.cjs) збережено. Додатково виконані цільові цикли [M1](integration/logs/historical-m1-pass.log) та [M3](integration/logs/historical-m3-pass.log) на тимчасових копіях. [Інструкція](integration/README.md) |

Технічні результати стосуються вказаних версій, тестових даних і сценаріїв. У гілці `main` опубліковано виправлення (`53fc253`) та [актуальний звіт ЛР3 (PDF)](../docs/lab-03.pdf) (`d4086ff`).
