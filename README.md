# Cooperative Intelligence Playground / LifeX

Веб-приложение «биржа лайфхаков кооперативного интеллекта»: каталог идей, игровые IQC/SPK-балансы, покупка/продажа долей, портфель, пре-модерация, эволюция идей, импорт/экспорт крипто-патентов и панель ИИ-агентов.

Проект теперь поддерживает **2 режима работы**:

1. **Online production** — общий сервер Express + общий API + общее состояние для всех посетителей.
2. **Static autonomous** — полностью автономная PWA без сервера, данные хранятся в IndexedDB браузера пользователя.

---

## 1. Полноценный интернет-режим с общим backend

Это основной режим для реального публичного запуска, где все пользователи видят один общий каталог, транзакции, модерацию и импортированные патенты.

### Локальный запуск production-модели

```bash
npm install
npm run build
npm start
```

По умолчанию сервер стартует на `http://localhost:3000`.

Проверка API:

```bash
curl http://localhost:3000/api/health
```

### Переменные окружения

| Переменная | Обязательна | Назначение |
|---|---:|---|
| `PORT` | нет | Порт Express-сервера. По умолчанию `3000`. |
| `NODE_ENV` | желательно | Для production укажите `production`. |
| `DATA_FILE_PATH` | желательно | Путь к JSON-файлу общей базы. На хостинге лучше указывать путь на persistent disk. |
| `GEMINI_API_KEY` | нет | Если задан — backend использует Gemini. Если нет — приложение работает через demo AI. |

Пример:

```bash
NODE_ENV=production PORT=3000 DATA_FILE_PATH=/var/data/database.json npm start
```

### Деплой на Render

В проект добавлен `render.yaml`. Он поднимает Node-сервис, собирает frontend/backend и хранит `database.json` на persistent disk:

```yaml
buildCommand: npm install && npm run build
startCommand: npm start
healthCheckPath: /api/health
DATA_FILE_PATH: /var/data/database.json
```

Шаги:

1. Загрузите проект в GitHub/GitLab.
2. Render → New → Blueprint → выберите репозиторий.
3. При необходимости задайте `GEMINI_API_KEY` в dashboard Render.
4. После деплоя откройте выданный URL.

> Важно: для общего состояния нужен backend с постоянным хранилищем. Статический Vercel-хостинг не даёт общей базы без внешней БД.

---

## 2. Static autonomous / PWA fallback

Этот режим подходит для демо, офлайн-использования и бесплатного статического хостинга. Каждый пользователь получает свою локальную базу в браузере.

```bash
npm install
npm run dev
```

Сборка статического автономного сайта:

```bash
npm run build:static
npm run preview
```

Для Vercel статический режим уже настроен в `vercel.json`:

```bash
npm run deploy:static
```

---

## Архитектура

| Слой | Online production | Static autonomous |
|---|---|---|
| UI | React 19 + Vite | React 19 + Vite |
| API | Express `server.ts` | `localApiRouter.ts` перехватывает `/api/*` |
| Состояние | `database.json` на сервере / persistent disk | IndexedDB через `localDb.ts` |
| ИИ | Gemini на backend или mock fallback | demo / WebLLM / Gemini с устройства |
| PWA | `public/manifest.webmanifest`, `public/sw.js` | `public/manifest.webmanifest`, `public/sw.js` |
| Крипто-патенты | Web Crypto на клиенте + проверка подписи на backend | Web Crypto на клиенте + локальный импорт |

```mermaid
flowchart TB
  UI[React UI] --> API[/api/*]
  API --> Remote{VITE_API_MODE}
  Remote -->|remote| Express[Express backend]
  Express --> FileDb[(database.json / persistent disk)]
  Express --> Gemini[Gemini API optional]
  Remote -->|local| LocalRouter[localApiRouter]
  LocalRouter --> Engine[localEngine]
  Engine --> IDB[(IndexedDB)]
```

---

## Основные функции

- общий каталог лайфхаков;
- фильтр, поиск и сортировка лотов;
- покупка/продажа долей в IQC;
- портфель и история транзакций;
- добавление нового лайфхака через AI-аудит;
- pending/approved/rejected модерация;
- AI-брейншторм и повышение версии лайфхака;
- импорт/экспорт крипто-патентов с ECDSA-подписью;
- проверка уникальности через bag-of-words и optional Gemini embeddings;
- PWA manifest + service worker;
- demo AI fallback без ключей и внешних сервисов.

---

## Скрипты

| Команда | Назначение |
|---|---|
| `npm run dev` | Автономный Vite dev-режим без backend. |
| `npm run dev:server` | Dev-режим через Express backend и общий API. |
| `npm run build` | Production online-сборка: frontend `remote` + backend bundle. |
| `npm start` | Запуск production Express-сервера из `dist-server/server.js`. |
| `npm run build:static` | Статическая автономная сборка для Vercel/Netlify/etc. |
| `npm run preview` | Preview статической автономной сборки. |
| `npm run deploy:static` | Сборка и деплой автономной версии на Vercel. |
| `npm run lint` | Проверка TypeScript. |
| `npm run clean` | Очистка build-артефактов. |

---

## Ограничения и следующий production-этап

Текущая online-модель полноценна для одного Node-сервиса с persistent disk. Для high-load/multi-region production следующим шагом стоит заменить JSON-файл на облачную БД: Supabase/Postgres/Firebase. API-слой уже отделён, поэтому переход можно выполнить без переписывания UI.
