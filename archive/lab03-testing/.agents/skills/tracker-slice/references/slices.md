# Зрізи

Шляхи від кореня репозиторію. Контракти не копіюються в Skill.

## A · Створення та читання
- Файли: backend/src/modules/issues/{issue.controller,issue.service,issue.repository}.ts, schemas/; backend/tests/issues.test.ts.
- Читати: docs/api-contract.md#маршрути; docs/requirements.md — US-01, US-02, US-07.
- Критерії: AC-01-01–04, AC-02-03/05/06, AC-07-01–03. Сценарії T01–03, T13.

## B · Редагування та стани
- Файли: backend/src/modules/issues/issue.{controller,service,repository}.ts, schemas/, constants/; backend/tests/issues.test.ts.
- Читати: docs/requirements.md#життєвий-цикл-заявки, #часткове-оновлення, US-03–05; docs/api-contract.md#коди-й-формат-помилок.
- Критерії: AC-03-01–06, AC-04-01–05, AC-05-01–04. Сценарії T07–10, T14.

## C · Коментарі
- Файли: backend/src/modules/comments/; backend/tests/comments.test.ts.
- Читати: docs/requirements.md — US-06, контракт даних; docs/api-contract.md#маршрути.
- Критерії: AC-06-01–06. Сценарії T11–12.

## D · Фільтри
- Для пошуку клієнта дозволений також backend/src/database/database.ts (лише Unicode-функція, без міграцій контракту).
- Файли: backend/src/modules/issues/issue.{controller,service,repository}.ts, schemas/; backend/tests/issues.test.ts.
- Читати: docs/requirements.md — US-02, DEC-04/06; docs/api-contract.md#маршрути.
- Критерії: AC-02-01/02/04/06. Сценарії T04–06.
