# TingBox Monorepo

TingBox la he thong full-stack quan ly nguoi dung, khach hang, nha cung cap, dia diem va chuyen di theo blueprint trong README goc.

Stack duoc trien khai:
- Backend: Java 17, Spring Boot 3.3, Spring Security, JWT, Spring Data JPA, Flyway, PostgreSQL, Redis, SSE/WebSocket, Swagger
- Frontend: Angular 17 standalone, RxJS, reactive forms, route guards, HTTP interceptor
- DevOps: Docker, Docker Compose, Nginx reverse proxy

## Tinh nang da hoan thanh

- Auth: register, verify OTP, activate account, login, forgot/reset password, change password
- RBAC: roles, permissions, assign roles cho user
- Account: xem/cap nhat profile ca nhan
- Customer: CRUD profile, contacts, documents, passenger profiles, activity logs
- Provider: CRUD provider va provider endpoints
- Location: CRUD location va location codes
- Trip: CRUD trip, search trip, trip detail
- Realtime: SSE `/api/v1/realtime/trips` va WebSocket `/ws/trips`
- Observability/co ban: actuator health, request correlation id, rate limiting auth endpoints, global exception handling

## Tai khoan mau local

- Admin: `admin@tingbox.local` / `Admin@12345`
- User: `user@tingbox.local` / `User@12345`

OTP duoc tra ve trong response khi chay local (`OTP_EXPOSE_IN_RESPONSE=true`) de test luong kich hoat/reset ma khong can email service.

## Cau truc du an

```text
.
|-- .env.example
|-- docker-compose.yml
|-- README.md
|-- backend
|   |-- Dockerfile
|   |-- mvnw
|   |-- mvnw.cmd
|   |-- pom.xml
|   |-- src
|   |   |-- main
|   |   |   |-- java/com/tingbox
|   |   |   |   |-- bootstrap/BootstrapData.java
|   |   |   |   |-- common/
|   |   |   |   |-- config/
|   |   |   |   |-- security/
|   |   |   |   |-- modules/
|   |   |   |   |   |-- activity/
|   |   |   |   |   |-- auth/
|   |   |   |   |   |-- customer/
|   |   |   |   |   |-- location/
|   |   |   |   |   |-- provider/
|   |   |   |   |   |-- realtime/
|   |   |   |   |   |-- trip/
|   |   |   |   |   |-- user/
|   |   |   |-- resources
|   |   |   |   |-- application.yml
|   |   |   |   |-- db/migration/V1__init_schema.sql
|   |   |-- test/java/com/tingbox/security/JwtServiceTest.java
|-- frontend
|   |-- Dockerfile
|   |-- angular.json
|   |-- nginx.conf
|   |-- package.json
|   |-- proxy.conf.json
|   |-- src
|   |   |-- app
|   |   |   |-- app.component.ts
|   |   |   |-- app.routes.ts
|   |   |   |-- core/
|   |   |   |   |-- guards/
|   |   |   |   |-- interceptors/
|   |   |   |   |-- models/app.models.ts
|   |   |   |   |-- services/
|   |   |   |-- features/
|   |   |   |   |-- account/
|   |   |   |   |-- admin/
|   |   |   |   |-- auth/
|   |   |   |   |-- customer/
|   |   |   |   |-- home/
|   |   |   |   |-- trip/
|   |   |-- environments/
|   |   |-- index.html
|   |   |-- main.ts
|   |   |-- styles.scss
```

## API chinh

### Auth/User
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/verify-otp`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `POST /api/v1/auth/activate`
- `POST /api/v1/auth/change-password`
- `GET /api/v1/users`
- `GET /api/v1/users/me`
- `PUT /api/v1/users/me`
- `PUT /api/v1/users/{id}/roles`
- `GET /api/v1/roles`
- `POST /api/v1/roles`
- `PUT /api/v1/roles/{id}`
- `DELETE /api/v1/roles/{id}`

### Customer
- `GET /api/v1/customers`
- `GET /api/v1/customers/{id}`
- `POST /api/v1/customers`
- `PUT /api/v1/customers/{id}`
- `GET|POST|PUT|DELETE /api/v1/customers/{id}/contacts`
- `GET|POST|PUT|DELETE /api/v1/customers/{id}/documents`
- `POST /api/v1/customers/{id}/documents/{docId}/verify`
- `GET|POST|PUT|DELETE /api/v1/customers/{id}/passengers`
- `GET /api/v1/customers/{id}/activities`

### Provider / Location / Trip / Realtime
- `GET|POST|PUT|DELETE /api/v1/providers`
- `GET|POST|PUT|DELETE /api/v1/providers/{id}/endpoints`
- `GET|POST|PUT|DELETE /api/v1/locations`
- `GET|POST|PUT|DELETE /api/v1/locations/{id}/codes`
- `GET|POST|PUT|DELETE /api/v1/trips`
- `GET /api/v1/trips/search?from=&to=&date=&type=`
- `GET /api/v1/trips/{id}`
- `GET /api/v1/realtime/trips`
- `WS /ws/trips`

## Chay local

### 1. Chay ha tang

```bash
docker compose up -d postgres redis
```

### 2. Chay backend

Mac/Linux:

```bash
cd backend
./mvnw clean spring-boot:run
```

Windows CMD:

```bat
cd backend
mvnw.cmd clean spring-boot:run
```

### 3. Chay frontend

```bash
cd frontend
npm install
npm start
```

Neu PowerShell bi chan `npm.ps1`, dung:

```powershell
cmd /c npm install
cmd /c npm start
```

## URL local

- Frontend dev: `http://localhost:4200`
- Backend API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Actuator health: `http://localhost:8080/actuator/health`
- SSE realtime: `http://localhost:8080/api/v1/realtime/trips`

## Chay bang Docker

Full stack:

```bash
docker compose up --build
```

Sau khi chay:
- Frontend/Nginx: `http://localhost:4200`
- Backend API: `http://localhost:8080`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

## Build va test

Backend:

```bash
cd backend
./mvnw test
./mvnw package -DskipTests
```

Frontend:

```bash
cd frontend
npm run build
```

## Bien moi truong chinh

Copy `.env.example` thanh `.env` neu muon tuy chinh compose.

Gia tri quan trong:
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- `BACKEND_PORT`, `FRONTEND_PORT`
- `JWT_SECRET`
- `CORS_ALLOWED_ORIGINS`
- `OTP_EXPOSE_IN_RESPONSE`

## Ghi chu thuc thi

- Flyway la source of truth cho schema database.
- Backend tu bootstrap role, permission, tai khoan mau va sample trip data khi database rong.
- Frontend dung proxy khi chay `ng serve`, nen goi API qua duong dan tuong doi `/api/...`.
- Nginx container reverse proxy frontend -> backend cho `/api`, `/ws`, `/swagger-ui`, `/v3/api-docs`, `/actuator`.
"# daovantu" 
"# daovantu" 
