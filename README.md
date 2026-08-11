# Announcements Bulletin Board API

REST API для дошки оголошень на базі Node.js
Застосунок дозволяє користувачам реєструватися, авторизуватися за допомогою JWT, публікувати, редагувати та видаляти власні оголошення (у тому числі з фото), а також переглядати та шукати оголошення інших користувачів з пагінацією. У цій версії застосунок доопрацьований для production середовища: додано базову безпеку, логування, завантаження фото на Cloudinary та базові тести

---

## Встановлення та запуск

1. **Клонувати репозиторій та перейти в папку проєкту:**
   ```bash
   git clone https://github.com/Dishonored1402/REST-API.git
   cd REST-API/hw

2. **Встановити залежності:**
   ```bash
   npm install

3. **Налаштувати змінні середовища:**
   Створіть файл `.env` у корені проєкту (за зразком `.env.example`):

   ```bash
   PORT=3000
   DATABASE_URL="file:./dev.db"
   JWT_SECRET="your_jwt_secret_key_here"
   JWT_REFRESH_SECRET="your_jwt_refresh_secret_key_here"
   CLOUDINARY_CLOUD_NAME="your_cloud_name"
   CLOUDINARY_API_KEY="your_api_key"
   CLOUDINARY_API_SECRET="your_api_secret"
   ALLOWED_ORIGINS="http://localhost:5173,http://localhost:3000"

   Дані для Cloudinary (`CLOUD_NAME`, `API_KEY`, `API_SECRET`) видаються безкоштовно після реєстрації на [cloudinary.com](https://cloudinary.com) — беруться зі сторінки Dashboard

4. **Виконати міграції бази даних (Prisma):**
   ```bash
   npx prisma migrate dev

## Запустити проект:

1. В режимі розробки (з гарячим перезавантаженням):

   ```bash
   npm run dev

2. В продакшн режимі (компіляція та запуск):

   ```bash
   npm run build
   npm start

3. Запустити тести:

   ```bash
   npm test

# Інтерактивна документація (Swagger UI)
**Після запуску сервера документація OpenAPI доступна за адресою:**
http://localhost:3000/api-docs

У Swagger UI ви можете протестувати всі маршрути прямо з браузера, включаючи авторизацію за допомогою кнопки Authorize (Bearer JWT) та завантаження фото до оголошень (multipart/form-data)

## Маршрути API

### Автентифікація (/auth)
> Захищено rate limiting — не більше 10 запитів з однієї IP за 15 хвилин, інакше `429`

POST /auth/register — Реєстрація нового користувача. Хешує пароль за допомогою bcrypt, зберігає користувача та повертає пару токенів (accessToken, refreshToken)

POST /auth/login — Вхід користувача. Перевіряє username та password, повертає нову пару токенів. Старий refreshToken у базі замінюється новим

POST /auth/refresh — Оновлення accessToken. Приймає refreshToken, перевіряє його валідність та наявність у БД, видаляє старий та створює новий token (Token Rotation)

POST /auth/logout (Protected) — Вихід з системи. Видаляє refreshToken поточного користувача з бази даних

GET /auth/me (Protected) — Отримання профілю поточного автентифікованого користувача (без поля password)

### Оголошення (/announcements)
GET /announcements (Public) — Отримання списку оголошень

## Подтримує query-параметри:

page (по замовчуванню 1) — номер сторінки

limit (по замовчуванню 10) — кількість записів на сторінку

search — регістронезалежний пошук по заголовку (title)

sort (newest або oldest) — сортування за датою створення

## Повертає масив оголошень data з інформацією про автора та об'єкт пагінації pagination

GET /announcements/:id (Public) — Отримання одного оголошення за id разом із даними автора

POST /announcements (Protected) — Створення нового оголошення. Надсилається як `multipart/form-data`: поля title, description, price, category та опціональне фото image. userId автоматично береться з JWT-токена. Фото зберігається тимчасово через Multer, завантажується на Cloudinary, а у БД зберігається лише отриманий imageUrl

PATCH /announcements/:id (Protected, Ownership) — Часткове оновлення власного оголошення, у тому числі заміна фото (`multipart/form-data`). Перевіряє, чи є поточний користувач автором оголошення (інакше повертає 403 Forbidden)

DELETE /announcements/:id (Protected, Ownership) — Видалення власного оголошення. Повертає 204 No Content

## Безпека

- **Helmet** — встановлює безпечні HTTP-заголовки (CSP, X-Frame-Options, X-Content-Type-Options тощо) для всіх відповідей сервера
- **CORS** — дозволяє звернення лише з origins, перелічених у змінній `ALLOWED_ORIGINS`; запити з інших джерел відхиляються
- **Rate limiting** — обмежує auth-маршрути до 10 запитів з однієї IP за 15 хвилин; при перевищенні повертається `429 Too many requests, please try again later`

## Логування (Pino)

Логер ініціалізується один раз у `src/logger.ts` і використовується у всьому застосунку. Кожен HTTP-запит логується автоматично через `pino-http` middleware. Додатково в контролерах логуються ключові події: реєстрація користувача, вхід, створення/оновлення/видалення оголошення та завантаження фото на Cloudinary.

## Завантаження фото

- Multer тимчасово зберігає файл на диску в директорії `uploads/`
- Після успішного завантаження на Cloudinary тимчасовий файл видаляється через `fs.unlink()`
- У базі даних зберігається лише URL, отриманий від Cloudinary (поле `imageUrl`)
- Поле `imageUrl` опціональне — оголошення можна створити і без фото

## Тестування

Базові тести реалізовані через **Vitest** (`npm test`). Покриття включає перевірку хешування паролів (bcrypt), а також роботу з конфігурацією застосунку.

## Архітектура та технічні деталі
TypeScript & Express: Забезпечують сувору типізацію та надійну структуру контролерів, маршрутів і middleware

Prisma ORM: Використовується для взаємодії з БД, автоматичного керування міграціями та зв'язками між моделями (User, RefreshToken, Announcement)

JWT & Token Rotation: Реалізовано безпечну схему автентифікації. accessToken діє короткий проміжок часу, а при використанні refreshToken відбувається його одноразове оновлення з інвалідацією попереднього

Zod Validation Middleware: Усі вхідні дані (body, query, params) проходять сувору перевірку за допомогою Zod схем через окремі middleware (validateBody, validateQuery, validateParams)

Multer + Cloudinary: Обробка та зберігання фото оголошень без збереження постійних локальних копій

Pino / pino-http: Структуроване логування HTTP-запитів та бізнес-подій

Helmet / CORS / express-rate-limit: Базовий рівень захисту застосунку для production середовища

OpenAPI / Swagger: Автоматично згенерована документація за допомогою @asteasolutions/zod-to-openapi на основі використовуваних Zod-схем, включно з multipart/form-data для маршрутів із фото

Vitest: Фреймворк для написання та запуску тестів

## Структура проєкту
``` Plaintext
hw/
├── prisma/
│   ├── migrations/
│   │   └── 20260808110522_init/
│   │       ├── migration.sql
│   │       └── migration_lock.toml
│   ├── client.ts                    # Ініціалізація Prisma Client
│   ├── dev.db                       # Локальна база даних SQLite
│   └── schema.prisma                # Схема моделей (User, RefreshToken, Announcement)
├── src/
│   ├── controllers/                 # Обробники запитів
│   │   ├── auth.controller.ts
│   │   └── announcements.controller.ts
│   ├── middleware/                  # Middleware (авторизація, валідація, завантаження фото)
│   │   ├── authenticate.ts
│   │   ├── validate.ts
│   │   └── upload.ts                # новий — конфігурація Multer
│   ├── routes/                      # Маршрути API
│   │   ├── auth.routes.ts
│   │   └── announcements.routes.ts
│   ├── validators/                  # Zod-схеми валідації
│   │   ├── auth.validator.ts
│   │   └── announcements.validator.ts
│   ├── logger.ts                    # новий — ініціалізація Pino
│   └── openapi.ts                   # Конфігурація Swagger / OpenAPI
├── tests/
│   └── auth.test.ts                 # новий — тести Vitest
├── uploads/                         # нова директорія — тимчасове зберігання фото
├── .env                             # Локальні змінні середовища
├── .env.example                     # Шаблон змінних середовища для репозиторію
├── .gitignore                       # Список виключень для Git
├── app.ts                           # Точка входу в застосунок Express
├── package-lock.json                # Фіксація точних версій залежностей
├── package.json                     # Залежності та скрипти проєкту
├── README.md                        # Документація проєкту
├── vitest.config.ts                 # новий — конфігурація Vitest
└── tsconfig.json                    # Налаштування TypeScript
```