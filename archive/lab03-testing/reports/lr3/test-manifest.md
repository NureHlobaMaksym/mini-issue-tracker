# ЛР3 · Реєстр тестів T1

Базова версія R0 — `lab02-implemented` (`b72512dc4ce1beafacfa08e7c57a44940c396a8f`). У T1 є **31 окремий випадок Node.js Test Runner**. Назви звірено з [першим](t1-test.log) і [повторним](t1-repeat-test.log) прогонами. Номер у реєстрі задає порядок перегляду. Порядок виконання файлів може відрізнятися.

| Походження | Кількість | Джерело |
|---|---:|---|
| Успадкований T0 | 15 | Два тестові файли R0. [Початковий аудит](t0-acceptance-audit.md) |
| Прийнятий AI | 7 | AI-01–AI-05, AI-07, AI-08 із [первинної пропозиції](t-ai-draft.txt), без змістовних правок |
| Допрацьований AI | 1 | Для AI-06 після перевірки 201 та ID спочатку читається збережена назва через GET. Далі перевіряється назва у POST. [Рев’ю](t-ai-review.md) і [diff](t-ai.diff) |
| Додатковий S | 8 | S-01–S-08 реалізовано за [погодженим планом](supplemental-scenarios.md) із допомогою AI |

Опис фіксує походження тестів. Персональне авторство та підтвердження людського рев’ю не встановлюються.

## Реєстр

Шляхи наведено від [backend/tests/](../../backend/tests/). Посилання ведуть до рядків оголошення тестів. Хеш у кожному рядку — SHA-256 усього тестового файла у форматі Git (LF), без заголовка Git-об’єкта. Відповідність контрольним сумам локальних файлів наведено нижче.

Позначки FR/AC охоплюють прямі й допоміжні перевірки. Повноту оцінено за сукупністю доказів у [аудиті всіх 34 AC](t1-acceptance-audit.md). У T02 чотири ітерації реєструють чотири окремі випадки. T04–T06 і T09–T10 містять по одному виклику `test()`. Сценарій Client pages належить до клієнтського розширення списку заявок FR-02. Окремого AC ЛР1 для сторінок і пошуку немає.

| № | Назва в журналі | Файл і рядок | Походження | FR та AC | SHA-256 файла (LF) |
|---:|---|---|---|---|---|
| 1 | `T01: minimal creation trims title and sets defaults` | [issues.test.ts#L6](../../backend/tests/issues.test.ts#L6) | Успадкований T0 | FR-01 · AC-01-01 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 2 | `T02: Unicode title boundary 2` | [issues.test.ts#L31](../../backend/tests/issues.test.ts#L31) | Успадкований T0 | FR-01 · AC-01-02 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 3 | `T02: Unicode title boundary 3` | [issues.test.ts#L31](../../backend/tests/issues.test.ts#L31) | Успадкований T0 | FR-01 · AC-01-03 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 4 | `T02: Unicode title boundary 120` | [issues.test.ts#L31](../../backend/tests/issues.test.ts#L31) | Успадкований T0 | FR-01 · AC-01-03 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 5 | `T02: Unicode title boundary 121` | [issues.test.ts#L31](../../backend/tests/issues.test.ts#L31) | Успадкований T0 | FR-01 · AC-01-03 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 6 | `T03: list and details, missing and invalid IDs` | [issues.test.ts#L40](../../backend/tests/issues.test.ts#L40) | Успадкований T0 | FR-02 · AC-02-03, AC-02-05 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 7 | `T04–T06: separate filters, AND, empty and invalid query` | [issues.test.ts#L50](../../backend/tests/issues.test.ts#L50) | Успадкований T0 | FR-02 · AC-02-01, AC-02-04 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 8 | `T07: partial update, strict null and atomic validation` | [issues.test.ts#L81](../../backend/tests/issues.test.ts#L81) | Успадкований T0 | FR-03 · AC-03-01, AC-03-02, AC-03-05, AC-03-06 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 9 | `T08: assign, reassign, preserve omission and unassign` | [issues.test.ts#L118](../../backend/tests/issues.test.ts#L118) | Успадкований T0 | FR-05 · AC-05-01, AC-05-02, AC-05-03 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 10 | `T09–T10: complete status matrix and CLOSED editing` | [issues.test.ts#L164](../../backend/tests/issues.test.ts#L164) | Успадкований T0 | FR-03 · AC-03-04<br>FR-04 · AC-04-01, AC-04-02, AC-04-03, AC-04-04<br>FR-05 · AC-05-04 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 11 | `T13: file persistence, idempotent init and failed PATCH across restart` | [issues.test.ts#L209](../../backend/tests/issues.test.ts#L209) | Успадкований T0 | FR-07 · AC-07-01, AC-07-03 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 12 | `T14: forbidden properties, invalid JSON and validation precedence` | [issues.test.ts#L251](../../backend/tests/issues.test.ts#L251) | Успадкований T0 | FR-03 · AC-03-03, AC-03-05, AC-03-06 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 13 | `Client pages: stable offsets, totals and literal search` | [issues.test.ts#L311](../../backend/tests/issues.test.ts#L311) | Успадкований T0 | FR-02 · розширення без AC ЛР1 | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| 14 | `T11: valid comments preserve text, order, strict author and length` | [comments.test.ts#L4](../../backend/tests/comments.test.ts#L4) | Успадкований T0 | FR-06 · AC-06-01, AC-06-02, AC-06-03, AC-06-04, AC-06-05 | `11239EFD63051BB79838F834F64DC6438900AD9853A8FCBB303102A0E0BC4D7A` |
| 15 | `T12: missing issue, CLOSED allows comments` | [comments.test.ts#L35](../../backend/tests/comments.test.ts#L35) | Успадкований T0 | FR-06 · AC-06-01, AC-06-04, AC-06-05 | `11239EFD63051BB79838F834F64DC6438900AD9853A8FCBB303102A0E0BC4D7A` |
| 16 | `AI-01: description boundaries and rejected writes` | [lr3-ai.test.ts#L75](../../backend/tests/lr3-ai.test.ts#L75) | Прийнятий AI | FR-01 · AC-01-04 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 17 | `AI-02: two valid filters have an empty intersection` | [lr3-ai.test.ts#L99](../../backend/tests/lr3-ai.test.ts#L99) | Прийнятий AI | FR-02 · AC-02-01, AC-02-02<br>FR-04 · AC-04-01 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 18 | `AI-03: equal timestamps use ascending IDs with filters` | [lr3-ai.test.ts#L110](../../backend/tests/lr3-ai.test.ts#L110) | Прийнятий AI | FR-02 · AC-02-01, AC-02-06<br>FR-04 · AC-04-01 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 19 | `AI-04: invalid status bodies preserve the entire issue` | [lr3-ai.test.ts#L135](../../backend/tests/lr3-ai.test.ts#L135) | Прийнятий AI | FR-04 · AC-04-05 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 20 | `AI-05: rejected HIGH creates no issue across restart` | [lr3-ai.test.ts#L153](../../backend/tests/lr3-ai.test.ts#L153) | Прийнятий AI | FR-07 · AC-07-02 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 21 | `AI-06: Save button and O'Brien survive POST and GET exactly` | [lr3-ai.test.ts#L169](../../backend/tests/lr3-ai.test.ts#L169) | Допрацьований AI | FR-01 · AC-01-01<br>FR-02 · AC-02-03 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 22 | `AI-07: unknown assignee prevents a valid priority change` | [lr3-ai.test.ts#L191](../../backend/tests/lr3-ai.test.ts#L191) | Прийнятий AI | FR-03 · AC-03-02<br>FR-05 · AC-05-01, AC-05-02 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 23 | `AI-08: failed mixed PATCH preserves pre-request state across restart` | [lr3-ai.test.ts#L213](../../backend/tests/lr3-ai.test.ts#L213) | Прийнятий AI | FR-03 · AC-03-02<br>FR-07 · AC-07-03 | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| 24 | `S-01: normalized Unicode titles, defaults and rejected writes` | [lr3-supplemental.test.ts#L132](../../backend/tests/lr3-supplemental.test.ts#L132) | Додатковий S | FR-01 · AC-01-01, AC-01-02, AC-01-03 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| 25 | `S-02: missing issue and field-specific filter errors` | [lr3-supplemental.test.ts#L165](../../backend/tests/lr3-supplemental.test.ts#L165) | Додатковий S | FR-02 · AC-02-03, AC-02-04 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| 26 | `S-03: CLOSED preserves title and assignee after each conflict` | [lr3-supplemental.test.ts#L183](../../backend/tests/lr3-supplemental.test.ts#L183) | Додатковий S | FR-03 · AC-03-04<br>FR-05 · AC-05-04 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| 27 | `S-04: clearing description preserves every other field` | [lr3-supplemental.test.ts#L204](../../backend/tests/lr3-supplemental.test.ts#L204) | Додатковий S | FR-03 · AC-03-06 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| 28 | `S-05: each self-transition preserves the full stored issue` | [lr3-supplemental.test.ts#L215](../../backend/tests/lr3-supplemental.test.ts#L215) | Додатковий S | FR-04 · AC-04-01, AC-04-03 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| 29 | `S-06: CLOSED comment lifecycle, missing issue and invalid author` | [lr3-supplemental.test.ts#L241](../../backend/tests/lr3-supplemental.test.ts#L241) | Додатковий S | FR-06 · AC-06-01, AC-06-04, AC-06-05 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| 30 | `S-07: raw comment length includes spaces and tied times use ID order` | [lr3-supplemental.test.ts#L283](../../backend/tests/lr3-supplemental.test.ts#L283) | Додатковий S | FR-06 · AC-06-03, AC-06-06 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| 31 | `S-08: restart preserves the issue, comment and exact user directory` | [lr3-supplemental.test.ts#L314](../../backend/tests/lr3-supplemental.test.ts#L314) | Додатковий S | FR-05 · AC-05-01<br>FR-07 · AC-07-01 | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |

В AI-06 обидві допустимі назви (`Save button` та `O'Brien`) розширюють контроль створення й читання. AI-07 перевіряє загальне правило атомарності FR-03 на іншій парі полів, ніж приклад AC-03-02. AC-05-02 у цьому сценарії перевірено для невідомого ID 999, значення 3 охоплює T08. У S-07 застосовано DEC-02 та DEC-04.

## Контрольні суми файлів під час вимірювання

У початковому робочому дереві T0 та фікстура мають CRLF, додані файли — LF. Нижче наведено SHA-256 фактичних байтів до коміту, як у [звіті T1](t1-summary.md). У чистій копії з LF слід звіряти стовпець LF. `context.ts` містить спільну фікстуру ізольованої SQLite й не додає тестового випадку.

| Файл | Закінчення рядків до коміту | SHA-256 до коміту | SHA-256 з LF |
|---|---|---|---|
| [issues.test.ts](../../backend/tests/issues.test.ts) | CRLF | `9D4DD1403BACC255D5665FFFCFAD539A35780914E07E456070B3ABDF200A7C0E` | `E54BBB6BD5C1F28EFEFB25F7EAA144F11A3E9D310870AB421B7F1C92494D8B5E` |
| [comments.test.ts](../../backend/tests/comments.test.ts) | CRLF | `B4EFE93942E6967A34771C404423F9658011EC5AEE1F5D3294421F195A410CCD` | `11239EFD63051BB79838F834F64DC6438900AD9853A8FCBB303102A0E0BC4D7A` |
| [lr3-ai.test.ts](../../backend/tests/lr3-ai.test.ts) | LF | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` | `C5C2E1A48A7AC9574E97E5BF5C50AA767FD5DF31219C97909F35AED619540285` |
| [lr3-supplemental.test.ts](../../backend/tests/lr3-supplemental.test.ts) | LF | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` | `B531C283795893F698CFAE616ACF583F391D1B0DD0C38EDFCB83AD393D699C51` |
| [context.ts](../../backend/tests/context.ts) | CRLF | `C6070937B81951D1A50C49597F61CE84EA186C89D92D75DF87FB51B9DB83EA28` | `33D427C28339D4DB4A41D60129E0C769DCF989D0E41A62A8FF144088557EF5D3` |

SHA-256 [первинної пропозиції](t-ai-draft.txt) з LF — `F5DEC016C9BC4C8F45A03CF7261A5E4F45FEA140EB71D15A3A3D04671B85D22A`.

Для повторного розрахунку з кореня репозиторію ця команда читає файли як UTF-8 і нормалізує тільки CRLF у пам’яті.

```powershell
node -e "const fs=require('node:fs'), crypto=require('node:crypto'); for(const name of fs.readdirSync('backend/tests').map(n=>'backend/tests/'+n).concat('reports/lr3/t-ai-draft.txt')) console.log(crypto.createHash('sha256').update(fs.readFileSync(name,'utf8').replace(/\r\n/g,'\n')).digest('hex').toUpperCase(),name)"
```

[Інструкція з відтворення вимірювань](../../scripts/lr3/README.md)
