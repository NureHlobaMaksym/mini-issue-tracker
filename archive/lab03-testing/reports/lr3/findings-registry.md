# ЛР3 · Реєстр висновків AI та статичного аналізатора

[Машинозчитуваний CSV](findings-registry.csv) містить **33 записи**. Це 11 висновків із попередніх матеріалів ЛР3 та 22 фактичні повідомлення нових сканувань. У CSV для кожного запису наведено повний хеш, джерело та первинний текст або стислий зміст з посиланням, рішення, доказ і межі перевірки. Кодування UTF-8 з BOM, роздільник — кома. У цьому документі всі записи використовують таблицю хешів нижче. Для повторів спільний розбір подано один раз за ID місця.

| Версія у записах | Повний хеш Git |
| --- | --- |
| R0 | `b72512dc4ce1beafacfa08e7c57a44940c396a8f` |
| T1 | `6f6007a460f350b74d2c0c37f854fd462266d36a` |
| M1 | `f454d6af025aafd8ec1be0c0c1dcff5af4975b63` |
| M2 | `ad2262a293bb752875956540d0b3ccbdbefc2329` |
| M3 | `bd4c77cf0c49df489782819b48cd8d5a549cad93` |
| M1-fixed | `4ac66ec0d9dae52235943e9c55fbfc88403a617a` |
| M3-fixed | `2bc711dd2d3a1106815dbe5d661101f69d97dbe9` |

## 1. Як рахували

| Джерело | Одиниці після групування | TP | FP | Не перевірено | Precision |
| --- | --- | --- | --- | --- | --- |
| AI | 11 | 10 | 0 | 1 | 10 / 10 = 100,00 % |
| Статичний аналізатор | 8 | 1 | 7 | 0 | 1 / 8 = 12,50 % |

**Precision = TP / (TP + FP).** За відсутності перевірених тверджень результат був би N/A. `counted=1` у CSV позначає єдиний зарахований запис перевіреної групи. Решта записів збережена для простежуваності. Неперевірені гіпотези виключено зі знаменника. Нижче пояснено різні одиниці обліку, тому порівнювати два відсотки як рейтинг інструментів некоректно.

- **AI.** Одиниця — окреме вихідне твердження або пропозиція. П’ять відсутніх сценаріїв A01 враховано одним висновком згідно з їх групуванням у вихідному аудиті. Діагноз і придатність патча мають різні критерії та окремі докази. A04 стосується наявності розбіжності в описі межі, A05 — тексту в коді. A11 залишається гіпотезою. Підстави для оцінок — код, diff, первинні тести, результати запусків і відповіді, а не повторення висновку в іншому звіті.
- **Сканер.** Одиниця — один конкретний виклик чи доступ у початковому коді. У 7 + 8 + 7 повідомленнях є 8 різних місць і 14 повторів. Ключ групи враховує відносний файл, правило, вираз та контекст використання. Зміщення рядків після M3 і зміна абсолютного кореня не створюють нових груп. Для S03 і S05 вираз однаковий, але різні операції відбору та зв’язування. У [вихідному security-r0.json](security-r0.json) ті самі сім записів S01–S07, що й у повторі R0, з однаковими координатами, рівнями і текстами. Він служить еталоном і не є четвертим новим запуском.
- **Що означає FP для сканера.** Обрано критерій практичного ризику в поточній моделі довіри. TP позначає місце з підтвердженою проблемою безпечного програмування. FP тут означає відхилену за результатами огляду підозру щодо небезпечного потоку даних. Точний текст ESLint наведено окремо від перевіреного ризику. Усі 22 синтаксичні збіги справжні. Сім відхилених підозр не є помилками розпізнавання конструкцій, а правило SQL прямо просить ручної перевірки. S08 зараховано за втрату параметризації з реальною втратою символу. Показник 12,50 % характеризує частку місць із підтвердженою проблемою за цим критерієм. Точність виявлення експлуатованих SQL-ін’єкцій не оцінювали.

Дані AI відібрано з наявних матеріалів, це не випадкова чи повна вибірка всіх відповідей. AI отримував відомі симптоми, зміни та результати невдалих тестів. Оцінюється правильність пояснення і придатність патча в цьому відкритому експерименті. Незалежний пошук прихованих дефектів не вимірювали. [Mutation Score](mutation-experiment.md#L9) рахує виявлені мутації серед M1–M3. Його знаменник не використано у precision.

## 2. Висновки AI

### A01 · R0 · підтверджено

**[Первинне твердження](baseline-summary.md#L100).** У T0 немає цільових перевірок AC-01-04, AC-02-02, AC-02-06, AC-04-05 та AC-07-02.

**Доказ.** Переглянуто T0. Межі опису пропущено, порожній список перевірено за одним фільтром, спільний час не задається. Матриця статусів має валідні тіла. Після HIGH не перевіряється перезапуск. У T1 відповідні перевірки AI-01–05 пройшли. Джерела — [issues.test.ts#L6](../../backend/tests/issues.test.ts#L6), [issues.test.ts#L50](../../backend/tests/issues.test.ts#L50), [issues.test.ts#L164](../../backend/tests/issues.test.ts#L164), [issues.test.ts#L209](../../backend/tests/issues.test.ts#L209), [lr3-ai.test.ts#L75](../../backend/tests/lr3-ai.test.ts#L75), [t1-test.log](t1-test.log).

**Рішення.** Зберегти п’ять сценаріїв у T1. **Межа.** Один узагальнений висновок аудиту. Прогалина тестів не доводить дефект застосунку.

### A02 · R0 · підтверджено

**[Первинне твердження](t0-acceptance-audit.md#L115).** У T0 немає створення O'Brien з дослівним порівнянням після GET за поверненим ID.

**Доказ.** У вихідних тестах T0 ця назва відсутня. На M3 усі 15 пройшли, а AI-06 зупинився на порівнянні назви. Джерела — [issues.test.ts](../../backend/tests/issues.test.ts), [comments.test.ts](../../backend/tests/comments.test.ts), [main-t0-m3.log](mutation-runs/main-t0-m3.log), [m3-fail-target.log](fixes/m3-fail-target.log).

**Рішення.** Зберегти доопрацьований AI-06. **Межа.** Окремий сценарій ЛР3 поза підрахунком 34 AC.

### A03 · R0 · підтверджено

**[Первинне твердження](t0-acceptance-audit.md#L97).** T13 пропускає перевірку коду відмови та зчитує еталон уже після некоректного PATCH.

**Доказ.** У T13 запит на рядках 229–233, перше читання before на рядку 234, потім перезапуск. Помилково записане значення могло б ввійти в обидві частини порівняння. AI-08 читає еталон заздалегідь. Джерела — [issues.test.ts#L229](../../backend/tests/issues.test.ts#L229), [lr3-ai.test.ts#L213](../../backend/tests/lr3-ai.test.ts#L213), [t1-test.log](t1-test.log).

**Рішення.** Зберегти T13 та додатковий AI-08 без змін. **Межа.** Це слабкість оракула. T07 окремо перевіряє відмову без рестарту.

### A04 · R0 · підтверджено

**[Первинне твердження](baseline-summary.md#L95).** Є потенційна розбіжність щодо максимально допустимого ID. Реалізація обмежена Number.isSafeInteger, у тексті ЛР1 немає явної верхньої межі.

**Доказ.** Порівняння вимоги, коду, T03 та V18–V19. GET для відсутнього 9007199254740991 дав 404, наступне значення дало 422. Джерела — [requirements.md#L126](../../docs/requirements.md#L126), [api-contract.md#L39](../../docs/api-contract.md#L39), [parse.ts#L17](../../backend/src/shared/validation/parse.ts#L17), [issues.test.ts#L47](../../backend/tests/issues.test.ts#L47), [http-controls.log#L30](security-logs/http-controls.log#L30).

**Рішення.** Узгодити граничне представлення ID окремо. **Межа.** Підтверджена відмінність формулювання й реалізації. Остаточний нормативний статус поза межами Number не визначений.

### A05 · R0 · підтверджено

**[Первинне твердження](baseline-summary.md#L96).** Порт береться з PORT, але повідомлення про готовність завжди вказує 3000.

**Доказ.** Параметр listen обчислюється на рядку 9. У console.log на рядку 11 міститься сталий рядок із 3000. Джерела — [server.ts#L7](../../backend/src/server.ts#L7).

**Рішення.** Залишити як окреме спостереження для подальшого погодження. **Межа.** Перевірено статично. Мережевий сервер на іншому порту не запускали.

### A06 · M1 · підтверджено

**[Первинне твердження](fixes/m1-diagnosis.md#L25).** Додатковий дозвіл CLOSED → OPEN пропускає заборонене повторне відкриття до запису.

**Доказ.** Зміна матриці підтверджена diff. T09–T10 отримав 200 замість 409, незалежний GET показав OPEN. Джерела — [m1.patch](mutations/m1.patch), [issue.service.ts#L41](../../backend/src/modules/issues/issue.service.ts#L41), [m1-fail-target.log](fixes/m1-fail-target.log), [m1-fail-control.json](fixes/m1-fail-control.json).

**Рішення.** Підтвердити причину й зберегти регресійну перевірку. **Межа.** Відома контрольована зміна, ознаки збою були доступні.

### A07 · M2 · підтверджено

**[Первинне твердження](mutations-preparation.md#L58).** Для відкритої заявки оновлення пріоритету фіксується раніше за відмову повної схеми через невідомого виконавця.

**Доказ.** Патч показує окремий виклик updatePriorityFirst. Після 422 AI-07 прочитав high замість medium. Окремі GET та SQLite показали high і виконавця 1. Джерела — [m2.patch](mutations/m2.patch), [database.ts#L29](../../backend/src/database/database.ts#L29), [main-t1-m2.log#L65](mutation-runs/main-t1-m2.log#L65), [mutant-m2.json](mutations/mutant-m2.json).

**Рішення.** Прийняти аналіз атомарності. Зберегти M2 без виправлення. **Межа.** Підтверджено послідовний сценарій для заданої пари полів.

### A08 · M3 · підтверджено

**[Первинне твердження](fixes/m3-diagnosis.md#L26).** Ручне видалення апострофа перед INSERT змінює назву до збереження.

**Доказ.** У M3 є replaceAll і лише три параметри. AI-06 та окремі POST і GET повернули OBrien для O'Brien. S08 позначає цей INSERT. Джерела — [m3.patch](mutations/m3.patch), [m3-fail-target.log](fixes/m3-fail-target.log), [mutant-m3.json](mutations/mutant-m3.json), [security-m3.json](security-m3.json).

**Рішення.** Підтвердити порушення параметризації та цілісності. **Межа.** Цей доказ не встановлює можливості SQL-ін’єкції.

### A09 · M1-fixed · підтверджено

**[Первинне твердження](fixes/m1-diagnosis.md#L27).** Для відновлення поведінки достатньо вилучити додатковий дозвіл CLOSED → OPEN.

**Доказ.** Один патч. Цільовий тест пройшов. У контролі дев’яти пар заборонений перехід дав 409 і CLOSED, T1 двічі 31/31. Дерево збігається з R0. Джерела — [m1-fix.patch](fixes/m1-fix.patch), [m1-pass-target.log](fixes/m1-pass-target.log), [m1-pass-control.json](fixes/m1-pass-control.json), [m1-pass-t1.log](fixes/m1-pass-t1.log), [m1-pass-repeat.log](fixes/m1-pass-repeat.log).

**Рішення.** Патч придатний у перевіреному обсязі. **Межа.** Перевірено з локальним SQLite та незмінним T1.

### A10 · M3-fixed · підтверджено

**[Первинне твердження](fixes/m3-diagnosis.md#L28).** Відновлення чотирьох параметрів INSERT без ручної зміни title усуне втрату символу.

**Доказ.** AI-06 пройшов. Обидві назви збігаються у POST і GET, T1 двічі 31/31. S08 відсутнє, дерево збігається з R0. Джерела — [m3-fix.patch](fixes/m3-fix.patch), [m3-pass-target.log](fixes/m3-pass-target.log), [m3-pass-control.json](fixes/m3-pass-control.json), [m3-pass-t1.log](fixes/m3-pass-t1.log), [m3-pass-repeat.log](fixes/m3-pass-repeat.log), [security-m3-fixed.json](security-m3-fixed.json).

**Рішення.** Патч придатний у перевіреному обсязі. **Межа.** Результати обмежені перевіреними назвами, шляхом INSERT і набором T1.

### A11 · M2 · не перевірено

**[Первинне твердження](fixes/m2-analysis.md#L51).** Гіпотеза про спостереження проміжного стану конкурентним клієнтом між двома записами M2.

**Доказ.** Окреме підключення SQLite читало дані після відповіді. Перевірено кінцевий стан. Координації конкурентних клієнтів у досліді немає. Джерела — [mutation-control.cjs#L177](../../scripts/lr3/mutation-control.cjs#L177), [mutant-m2.json](mutations/mutant-m2.json).

**Рішення.** Залишити відкритою гіпотезою. Виключити з precision. **Межа.** V21 перевіряє обробку блокування на R0. Він не відтворює конкурентний PATCH M2.

## 3. Усі фактичні повідомлення сканера

| ID запису | Звіт | Правило | Файл, рядок і колонка | Статус ризику | Враховано один раз |
| --- | --- | --- | --- | --- | --- |
| S01-R0 | [R0](security-r0-repeat.json) | `security/detect-non-literal-fs-filename` | `backend/src/database/database.ts:6:3` | спростовано | так |
| S02-R0 | [R0](security-r0-repeat.json) | `no-restricted-syntax` | `backend/src/modules/comments/comment.repository.ts:23:19` | спростовано | так |
| S03-R0 | [R0](security-r0-repeat.json) | `security/detect-object-injection` | `backend/src/modules/issues/issue.repository.ts:32:23` | спростовано | так |
| S04-R0 | [R0](security-r0-repeat.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:33:5` | спростовано | так |
| S05-R0 | [R0](security-r0-repeat.json) | `security/detect-object-injection` | `backend/src/modules/issues/issue.repository.ts:37:33` | спростовано | так |
| S06-R0 | [R0](security-r0-repeat.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:69:7` | спростовано | так |
| S07-R0 | [R0](security-r0-repeat.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:74:19` | спростовано | так |
| S01-M3 | [M3](security-m3.json) | `security/detect-non-literal-fs-filename` | `backend/src/database/database.ts:6:3` | спростовано | повтор |
| S02-M3 | [M3](security-m3.json) | `no-restricted-syntax` | `backend/src/modules/comments/comment.repository.ts:23:19` | спростовано | повтор |
| S08-M3 | [M3](security-m3.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:16:20` | підтверджено | так |
| S03-M3 | [M3](security-m3.json) | `security/detect-object-injection` | `backend/src/modules/issues/issue.repository.ts:27:23` | спростовано | повтор |
| S04-M3 | [M3](security-m3.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:28:5` | спростовано | повтор |
| S05-M3 | [M3](security-m3.json) | `security/detect-object-injection` | `backend/src/modules/issues/issue.repository.ts:32:33` | спростовано | повтор |
| S06-M3 | [M3](security-m3.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:64:7` | спростовано | повтор |
| S07-M3 | [M3](security-m3.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:69:19` | спростовано | повтор |
| S01-M3-fixed | [M3-fixed](security-m3-fixed.json) | `security/detect-non-literal-fs-filename` | `backend/src/database/database.ts:6:3` | спростовано | повтор |
| S02-M3-fixed | [M3-fixed](security-m3-fixed.json) | `no-restricted-syntax` | `backend/src/modules/comments/comment.repository.ts:23:19` | спростовано | повтор |
| S03-M3-fixed | [M3-fixed](security-m3-fixed.json) | `security/detect-object-injection` | `backend/src/modules/issues/issue.repository.ts:32:23` | спростовано | повтор |
| S04-M3-fixed | [M3-fixed](security-m3-fixed.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:33:5` | спростовано | повтор |
| S05-M3-fixed | [M3-fixed](security-m3-fixed.json) | `security/detect-object-injection` | `backend/src/modules/issues/issue.repository.ts:37:33` | спростовано | повтор |
| S06-M3-fixed | [M3-fixed](security-m3-fixed.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:69:7` | спростовано | повтор |
| S07-M3-fixed | [M3-fixed](security-m3-fixed.json) | `no-restricted-syntax` | `backend/src/modules/issues/issue.repository.ts:74:19` | спростовано | повтор |

Стовпець статусу відображає перевірку окремо сформульованого ризику за наведеною вище методикою. У сирих даних усі повідомлення мають рівень `warning`. Повні фрагменти з вихідного коду, координати початку й кінця та порівняння трьох версій зібрано в [security-comparison.md](security-comparison.md).

## 4. Рішення за кожним місцем

### S01 · Довільний шлях із HTTP до файлової системи

**Точне повідомлення для R0, M3, M3-fixed** — «Found mkdirSync from package "node:fs" with non literal argument at index 0». Рівень `warning` (1). **Оцінка ризику — спростовано.**

**Шлях.** Конфігурація DATABASE_PATH або локальний ./data/app.db → createApp(dbPath) → openDatabase(path) → dirname → mkdirSync. Фікстура надає окремий шлях.

**Доказ.** У цьому API HTTP-запит не обирає каталог. Передбачена довіра до локальної конфігурації та процесу запуску. Джерела — [server.ts#L2](../../backend/src/server.ts#L2), [app.ts#L15](../../backend/src/app.ts#L15), [database.ts#L5](../../backend/src/database/database.ts#L5), [context.ts#L6](../../backend/tests/context.ts#L6).

**Рішення.** Залишити як є. Контролювати права на каталог і джерело конфігурації. **Межа.** Доступ до конфігурації ОС, права та символьні посилання не перевіряли.

### S02 · Дані клієнта як SQL-код у списку коментарів

**Точне повідомлення для R0, M3, M3-fixed** — «SQLite: review nonliteral SQL and verify value binding.». Рівень `warning` (1). **Оцінка ризику — спростовано.**

**Шлях.** ID маршруту та параметри сторінки → parseId і pageQuerySchema → CommentRepository.list. У SQL обирається порожній рядок або стала LIMIT ? OFFSET ?.

**Доказ.** ID, limit та offset передаються у .all() окремими значеннями. Гілка лише вибирає статичний фрагмент. Джерела — [comment.controller.ts#L19](../../backend/src/modules/comments/comment.controller.ts#L19), [issue-query.schema.ts#L14](../../backend/src/modules/issues/schemas/issue-query.schema.ts#L14), [comment.repository.ts#L23](../../backend/src/modules/comments/comment.repository.ts#L23), [comments.test.ts#L4](../../backend/tests/comments.test.ts#L4).

**Рішення.** Зберегти прив’язування та дві дозволені форми запиту. **Межа.** Висновок обмежений поточними двома варіантами пагінації.

### S03 · Вибір довільного ключа під час відбору полів

**Точне повідомлення для R0, M3, M3-fixed** — «Generic Object Injection Sink». Рівень `warning` (1). **Оцінка ризику — спростовано.**

**Шлях.** JSON PATCH → updateIssueSchema.strictObject → IssueService.update → фільтр дозволених імен у IssueRepository.update.

**Доказ.** key перебирає лише title, description, priority та assignee_id. Зчитування data[key] перевіряє наявність значення. V05 підтвердив відмову для extra. Джерела — [update-issue.schema.ts#L7](../../backend/src/modules/issues/schemas/update-issue.schema.ts#L7), [issue.repository.ts#L28](../../backend/src/modules/issues/issue.repository.ts#L28), [http-controls.log#L17](security-logs/http-controls.log#L17).

**Рішення.** Залишити закритий список і сувору схему. **Межа.** Оцінено шлях із HTTP за поточним списком ключів.

### S04 · Довільний SQL у SET під час PATCH

**Точне повідомлення для R0, M3, M3-fixed** — «SQLite: review nonliteral SQL and verify value binding.». Рівень `warning` (1). **Оцінка ризику — спростовано.**

**Шлях.** Схема PATCH → дозволені ключі з фіксованого списку → імена колонок та знаки ? у SET → .run(...значення, id).

**Доказ.** Список визначено в коді. SQL отримує тільки ідентифікатори зі списку. Значення і ID прив’язані окремо. V05 та V11–V12 відхилено без змін. Джерела — [issue.repository.ts#L28](../../backend/src/modules/issues/issue.repository.ts#L28), [issue.controller.ts#L40](../../backend/src/modules/issues/issue.controller.ts#L40), [http-controls.log#L23](security-logs/http-controls.log#L23).

**Рішення.** Зберегти обмеження імен та прив’язування значень. **Межа.** Потрібна повторна перевірка, якщо зміниться джерело імен колонок.

### S05 · Довільне індексування під час прив’язування

**Точне повідомлення для R0, M3, M3-fixed** — «Generic Object Injection Sink». Рівень `warning` (1). **Оцінка ризику — спростовано.**

**Шлях.** Відфільтрований список ключів → keys.map → data[key] → .run(..., id).

**Доказ.** Під час другого читання ключі надходять із того самого фіксованого масиву. SQLInputValue є анотацією TypeScript. Значення перевіряє схема та прив’язує драйвер. Джерела — [issue.repository.ts#L30](../../backend/src/modules/issues/issue.repository.ts#L30), [update-issue.schema.ts#L7](../../backend/src/modules/issues/schemas/update-issue.schema.ts#L7), [issues.test.ts#L81](../../backend/tests/issues.test.ts#L81).

**Рішення.** Залишити спільний порядок колонок і значень. **Межа.** Висновок стосується зчитування із вже перевіреного об’єкта.

### S06 · Вставка тексту клієнта в COUNT

**Точне повідомлення для R0, M3, M3-fixed** — «SQLite: review nonliteral SQL and verify value binding.». Рівень `warning` (1). **Оцінка ризику — спростовано.**

**Шлях.** Query → схеми фільтрів і сторінки → умови status, priority, search → з’єднання фіксованих виразів через AND.

**Доказ.** У WHERE потрапляють задані розробником фрагменти з ?. Аргументи зберігаються у values і передаються через .get(...values). V16–V17 дали 422. Джерела — [issue-query.schema.ts#L10](../../backend/src/modules/issues/schemas/issue-query.schema.ts#L10), [issue.repository.ts#L46](../../backend/src/modules/issues/issue.repository.ts#L46), [http-controls.log#L28](security-logs/http-controls.log#L28).

**Рішення.** Зберегти відокремлення фрагментів від значень. **Межа.** Стосується чинного набору умов і функцій пошуку.

### S07 · Вставка тексту клієнта в SELECT списку заявок

**Точне повідомлення для R0, M3, M3-fixed** — «SQLite: review nonliteral SQL and verify value binding.». Рівень `warning` (1). **Оцінка ризику — спростовано.**

**Шлях.** Ті самі фіксовані умови WHERE → заданий ORDER BY created_at ASC, id ASC → необов’язкова пагінація.

**Доказ.** Фрагмент LIMIT ? OFFSET ? обирається за наявністю limit. Значення фільтрів, пошуку, limit та offset надходять через .all(). Сортування задає код. Джерела — [issue.repository.ts#L67](../../backend/src/modules/issues/issue.repository.ts#L67), [issue-query.schema.ts#L14](../../backend/src/modules/issues/schemas/issue-query.schema.ts#L14), [issues.test.ts#L311](../../backend/tests/issues.test.ts#L311).

**Рішення.** Залишити сталий порядок та параметри. **Межа.** Довільного клієнтського сортування в цій версії немає.

### S08 · Втрата параметризації title і псування даних

**Точне повідомлення для M3** — «SQLite: review nonliteral SQL and verify value binding.». Рівень `warning` (1). **Оцінка ризику — підтверджено.**

**Шлях.** POST /issues → createIssueSchema і trim → IssueService.create → IssueRepository.create → replaceAll і підстановка назви в INSERT.

**Доказ.** Замість чотирьох параметрів M3 використовує три. Ручна зміна видаляє U+0027 до INSERT. AI-06 і незалежний GET за ID 2 зафіксували OBrien. У M3-fixed повернуто чотири параметри. Джерела — [m3.patch](mutations/m3.patch), [m3-fail-target.log](fixes/m3-fail-target.log), [m3-fail-control.json](fixes/m3-fail-control.json), [m3-fix.patch](fixes/m3-fix.patch), [m3-pass-control.json](fixes/m3-pass-control.json).

**Рішення.** Прийняти раніше перевірений патч M3-fixed. Зберегти AI-06. **Межа.** Встановлено порушення параметризації та цілісності. Можливість SQL-ін’єкції не доведено.

## 5. Межі висновку

Серед восьми місць одне потребувало відновлення зв’язування значення, сім відхилено в межах перевіреного шляху, нерозібраних спрацювань немає. Ризик довільного впливу на конфігурацію ОС, доступ до файлів поза API та загальну безпечність розгорнутого середовища не встановлювали. [Додаткові перевірки кроків 10–11](security-checks.md) використано як докази. Нові результати стосовно профілю, приватності, помилок і прав доступу не зараховували як первинні прогнози AI.
