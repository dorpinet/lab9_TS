# Практична робота № 9

Варіант: 2 (книжковий онлайн-магазин)

Тема: реалізація автентифікації та рольової авторизації.

Опис: до сервісу каталогу книг з попередніх робіт додано підсистему безпеки: сутність користувача з ролями, реєстрацію та логін з видачею JWT Access Token, захист маршрутів через `@nestjs/passport` і стратегію `passport-jwt`, глобальний `JwtAuthGuard` з маркером `@Public()` та рольовий контроль доступу (RBAC) через `@Roles()` і `RolesGuard`.

Виконано рівні 1 та 2.

## Встановлення та запуск

```bash
git clone https://github.com/dorpinet/lab9_TS.git
cd lab9_TS
docker compose up -d
npm install
npm run migration:run
npm run start:dev
```

Сервер запускається за адресою: http://localhost:3000

PostgreSQL у контейнері доступний на порту `5433` хоста (у контейнері — `5432`).

Секрет підпису токена читається зі змінної середовища `JWT_ACCESS_SECRET`, за її відсутності використовується значення за замовчуванням.

Перевірка збірки без помилок:

```bash
npm run build
```

Ручне тестування: файл `requests.http` (розширення REST Client для VS Code).

Усі нові користувачі створюються з роллю `READER`. Для тестування адміністративних операцій роль користувача змінюється напряму в базі:

```bash
docker exec -it nest_store_db psql -U nest_user -d store_db -c "update users set role = 'EDITOR' where email = 'editor@example.com'"
```

Після зміни ролі користувач має залогінитись повторно, бо роль зашита в токен.

## Ролі та правила доступу (варіант 2)

Ролі (`enum Role`): `ADMIN`, `EDITOR`, `READER`. Роль за замовчуванням при реєстрації: `READER`.

| Маршрут | Доступ |
|---|---|
| `GET /`, `POST /auth/register`, `POST /auth/login` | публічний |
| `GET /books`, `GET /books/:id` | публічний |
| `GET /genres`, `GET /publishers`, `GET /publishers/:id` | публічний |
| `GET /auth/me` | будь-який авторизований користувач |
| `POST /books`, `PATCH /books/:id`, `DELETE /books/:id` | `EDITOR`, `ADMIN` |
| `POST /publishers` | `EDITOR`, `ADMIN` |

## Сутність користувача

Таблиця `users`:

| Поле | Тип PostgreSQL | Примітка |
|---|---|---|
| id | uuid | первинний ключ |
| email | varchar(255) | унікальне, зберігається в нижньому регістрі |
| passwordHash | varchar(255) | хеш `bcrypt`, відкритий пароль не зберігається |
| role | enum | `ADMIN`, `EDITOR`, `READER`; за замовчуванням `READER` |
| createdAt | timestamp with time zone | `@CreateDateColumn` |
| updatedAt | timestamp with time zone | `@UpdateDateColumn` |

## Структура змін

```
src/
├── app.module.ts                            (UsersModule, AuthModule, GenresModule)
├── app.controller.ts                        (@Public)
├── database/migrations/
│   └── <timestamp>-addusers.ts              (users + users_role_enum)
├── users/
│   ├── enums/role.enum.ts                   (Role)
│   ├── entities/user.entity.ts              (UserEntity)
│   ├── interfaces/public-user.interface.ts  (користувач без passwordHash)
│   ├── users.service.ts
│   └── users.module.ts
├── auth/
│   ├── auth.constants.ts                    (секрет, час життя токена, salt rounds)
│   ├── auth.controller.ts                   (register, login, me)
│   ├── auth.service.ts                      (bcrypt, JwtService)
│   ├── auth.module.ts                       (JwtModule, PassportModule, APP_GUARD)
│   ├── dto/register.dto.ts
│   ├── dto/login.dto.ts
│   ├── interfaces/jwt-payload.interface.ts
│   ├── interfaces/auth-user.interface.ts
│   ├── strategies/jwt.strategy.ts
│   ├── guards/jwt-auth.guard.ts             (глобальний, враховує @Public)
│   ├── guards/roles.guard.ts                (RBAC через Reflector)
│   └── decorators/
│       ├── current-user.decorator.ts
│       ├── public.decorator.ts
│       └── roles.decorator.ts
├── genres/                                  (GET /genres, публічний)
├── books/books.controller.ts                (@Public на читання, @Roles на запис)
└── publishers/publishers.controller.ts      (@Public на читання, @Roles на запис)
```

## Реалізація

**Рівень 1:**
- створено `UsersModule`, `UserEntity` та enum `Role`; таблицю `users` створено окремою міграцією `addusers` (`migration:generate` + `migration:run`), `synchronize` вимкнено;
- створено `AuthModule` з `JwtModule` (access token живе 15 хвилин) та `PassportModule`;
- `POST /auth/register`: `RegisterDto` перевіряє формат email та пароль (мінімум 6 символів, щонайменше одна літера і одна цифра, не більше 72 символів через обмеження bcrypt); email нормалізується до нижнього регістру і перевіряється на унікальність, при дублі `ConflictException` (`409`); пароль хешується через `bcrypt.hash` з 10 раундами солі; користувач зберігається з роллю `READER`, у відповіді поле `passwordHash` відсутнє;
- `POST /auth/login`: пошук за email, перевірка пароля через `bcrypt.compare`, при невідповідності `UnauthorizedException` (`401`); токен підписується з payload `{ sub, email, role }`;
- `JwtStrategy` витягує Bearer-токен із заголовка `Authorization`, перевіряє підпис та термін дії, а метод `validate()` формує `req.user`;
- `JwtAuthGuard` побудовано на `AuthGuard('jwt')`;
- `GET /auth/me` повертає профіль авторизованого користувача з бази без `passwordHash`.

**Рівень 2:**
- створено параметричний декоратор `@CurrentUser()`, який повертає або весь об'єкт користувача, або окреме поле (`@CurrentUser('id')`), та маркерний декоратор `@Public()`, що записує метадані `isPublic`;
- `JwtAuthGuard` зареєстровано глобально через токен `APP_GUARD`: він читає метадані через `Reflector.getAllAndOverride` і пропускає лише маршрути, позначені `@Public()`; для решти перевіряє токен;
- створено декоратор `@Roles(...roles)` (`SetMetadata`) та `RolesGuard`, який порівнює роль з `req.user` із дозволеними ролями маршруту і при невідповідності кидає `ForbiddenException` (`403`); гард також зареєстровано глобально після `JwtAuthGuard`, тому на маршрутах достатньо одного декоратора `@Roles()`;
- у `BooksController` маршрути `GET /books` та `GET /books/:id` позначено `@Public()`, а `POST`, `PATCH`, `DELETE` обмежено ролями `EDITOR` та `ADMIN`;
- публічними зроблено також перегляд видавництв і додано `GenresModule` з публічним `GET /genres`, щоб покрити пункт варіанта «перегляд книг та жанрів»; створення видавництва доступне лише `EDITOR` та `ADMIN`;
- перевірено, що користувач із роллю `READER` отримує `403 Forbidden` при спробі створити або змінити ресурс, а запит без токена до закритого маршруту отримує `401 Unauthorized`.

## Скріншоти

### Рівень 1

Застосування міграції `addusers` (`npm run migration:run`):

![migration:run addusers](screenshots/Screenshot%202026-12-06%20143644.png)

Перелік таблиць у базі, з'явилась таблиця `users`:

![\dt](screenshots/Screenshot%202026-12-06%20143652.png)

Реєстрація користувача `POST /auth/register` → `201 Created`, роль `READER`, без `passwordHash`:

![register](screenshots/Screenshot%202026-12-06%20144158.png)

Повторна реєстрація з тим самим email → `409 Conflict`:

![register duplicate](screenshots/Screenshot%202026-12-06%20144205.png)

Некоректний email та слабкий пароль → `400 Bad Request`:

![register validation](screenshots/Screenshot%202026-12-06%20144213.png)

Результат перевірки валідації `POST /auth/register`:

![register validation 2](screenshots/Screenshot%202026-12-06%20144222.png)

`GET /auth/me` без токена → `401 Unauthorized`:

![me without token](screenshots/Screenshot%202026-12-06%20144245.png)

Логін з неправильним паролем → `401 Unauthorized`:

![login wrong password](screenshots/Screenshot%202026-12-06%20144345.png)

`GET /auth/me` з Bearer-токеном → `200 OK`, профіль користувача:

![me with token](screenshots/Screenshot%202026-12-06%20144409.png)

### Рівень 2

Застосунок успішно запущено з глобальними гардами:

![app started](screenshots/Screenshot%202026-12-06%20144824.png)

Підвищення ролі користувача до `EDITOR` у базі (`UPDATE 1`):

![update role](screenshots/Screenshot%202026-12-06%20144926.png)

Логін редактора `POST /auth/login` → `200 OK`, видано `accessToken`:

![login editor](screenshots/Screenshot%202026-12-06%20144949.png)

Публічний `GET /books` без токена → `200 OK`:

![public books](screenshots/Screenshot%202026-12-06%20145008.png)

Публічний `GET /genres` без токена → `200 OK`:

![public genres](screenshots/Screenshot%202026-12-06%20145016.png)

Публічний `GET /publishers` без токена → `200 OK`:

![public publishers](screenshots/Screenshot%202026-12-06%20145025.png)

`POST /books` з токеном ролі `READER` → `403 Forbidden`:

![reader post forbidden](screenshots/Screenshot%202026-12-06%20145222.png)

`POST /books` з токеном ролі `EDITOR` → `201 Created`:

![editor post](screenshots/Screenshot%202026-12-06%20145230.png)

`PATCH /books/:id` з токеном `EDITOR` → `200 OK`, ціну змінено:

![editor patch](screenshots/Screenshot%202026-12-06%20145238.png)

`DELETE /books/:id` з токеном `EDITOR` → `204 No Content`:

![editor delete](screenshots/Screenshot%202026-12-06%20145244.png)

`POST /publishers` з токеном ролі `READER` → `403 Forbidden`:

![reader post publisher forbidden](screenshots/Screenshot%202026-12-06%20145256.png)

# Висновки

Під час роботи каталог книг доповнено повноцінною підсистемою безпеки. Паролі зберігаються лише у вигляді солоних хешів `bcrypt`, автентифікація виконується через підписаний JWT Access Token, а його перевірка винесена в `JwtStrategy` на базі `passport-jwt`. Глобальний `JwtAuthGuard` закриває всі маршрути за замовчуванням, а вибіркове відкриття здійснюється декоратором `@Public()`, що знижує ризик випадково залишити незахищений ендпоінт. Рольовий контроль доступу реалізовано через метадані `@Roles()` та `RolesGuard` з використанням `Reflector`: читання каталогу доступне всім, а керування книгами лише ролям `EDITOR` та `ADMIN`, що підтверджено відповідями `403 Forbidden` для звичайного користувача. Схему бази змінено міграцією, а не автоматичною синхронізацією.
