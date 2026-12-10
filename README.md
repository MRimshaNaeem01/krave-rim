# KraveRim (MVP scaffold)

KraveRim is a food delivery platform for **Bahawalnagar, Pakistan** (COD-only MVP).

This repository contains a working **NestJS + MongoDB backend scaffold** and a **Next.js 15 frontend scaffold** (App Router) aligned to the master spec. The backend implements the core domain model, auth/RBAC, restaurant/menu/order/rider flows, seed data, and Swagger docs. The frontend is scaffolded and ready for UI implementation.

> Status: **Phase 1–6 backend foundation implemented (code-complete scaffold, not fully QA'd end-to-end).** Frontend UI, full docs/Postman, and production hardening remain.

## Stack
- Frontend: Next.js 15 (App Router), React 19, TypeScript, Tailwind v4, TanStack Query, Zustand, Axios, RHF+Zod, Framer Motion, next-themes, react-hot-toast.
- Backend: NestJS 10, Node.js, TypeScript, MongoDB/Mongoose, JWT + refresh cookie, Passport, argon2, Swagger (`/api/docs`), class-validator, Multer+Cloudinary.
- DB: MongoDB (Atlas or local).

## Repo structure
```
kraverim/
  frontend/        # Next.js 15 app (scaffold)
  backend/         # NestJS API (modular monolith)
    src/
      auth/ users/ restaurants/ menu/ categories/ addresses/ carts/
      orders/ riders/ deliveries/ reviews/ coupons/ notifications/
      uploads/ settings/ analytics/ audit-logs/ common/ database/
  docs/            # (to be completed)
  postman/         # (to be completed)
```

## Prerequisites
- Node.js 20+ (20.18 works for this scaffold; Nest CLI v11 prefers >=20.19)
- npm
- MongoDB (local) or MongoDB Atlas URI

## Backend setup
```bash
cd backend
cp .env.example .env   # edit MONGODB_URI and JWT secrets
npm install
npm run start:dev
```
- API: http://localhost:4000/api/v1
- Swagger: http://localhost:4000/api/docs
- Health: http://localhost:4000/api/v1/health

### Seed demo data (development only)
```bash
cd backend
npm run seed          # safe if empty
npm run seed:reset    # clears KraveRim collections then seeds
```

### Demo accounts (development only)
| Role | Email | Password |
|---|---|---|
| Admin | admin@kraverim.local | Admin@123 |
| Customer | customer@kraverim.local | Customer@123 |
| Restaurant | restaurant@kraverim.local | Restaurant@123 |
| Rider | rider@kraverim.local | Rider@123 |

## Frontend setup
```bash
cd frontend
npm install
npm run dev
```
Create `frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_APP_NAME=KraveRim
```

## Implemented backend modules (scaffold)
- Auth: register/login/logout/refresh(me), JWT access + HttpOnly refresh cookie rotation, forgot/reset password stubs (MVP).
- RBAC: `JwtAuthGuard` + `RolesGuard`, ownership checks in services.
- Users: profile read/update (no role escalation).
- Restaurants: public list/detail, owner create/update own profile, admin list/approve/update/commission.
- Categories/Menu: restaurant-owner CRUD, public menu listing.
- Addresses: customer CRUD with default handling.
- Orders: COD checkout with backend price validation, single-restaurant enforcement, coupon/zone/fee/commission snapshot, status machine with role/ownership checks, order events, notifications, rider assignment (admin), rider/restaurant/admin views.
- Riders: admin create/list/update, rider profile/availability.
- Deliveries: delivery record created/updated on assignment/status.
- Reviews: customer review for delivered orders, rating recalculation.
- Coupons: admin CRUD + public validate.
- Notifications: list/unread/read/read-all.
- Settings: public settings + admin settings/zones.
- Uploads: Cloudinary image upload with dev fallback (data URL when creds missing).
- Analytics: admin overview metrics from real DB.
- Audit logs: schema/service (hookup to admin actions can be expanded).
- Swagger: global setup at `/api/docs` with bearer auth.

## Key business rules enforced (backend)
- COD only; backend is source of truth for totals.
- Single-restaurant cart/checkout (items validated against one restaurant).
- Order status transitions validated per role; order events recorded.
- Ownership enforced (customer own orders/addresses, restaurant own data/orders, rider own deliveries).
- Password hashes/refresh tokens never returned.

## Known limitations / next work
- Frontend UI pages (customer/restaurant/rider/admin) not built yet beyond Next scaffold.
- Postman collection/environment and full API_PAYLOADS/RESPONSES docs not generated yet.
- Forgot/reset password is stubbed (no email delivery).
- No real-time Socket.IO; notifications are in-app/polling-ready.
- Upload local-fallback returns data URLs (dev only); configure Cloudinary for real uploads.
- Tests: Jest configured but test cases need to be written.
- Audit logging is available but not wired into every admin mutation yet.
- Needs end-to-end QA against a running MongoDB.

## Security notes
- Do not use demo credentials in production.
- Set strong JWT secrets and real MongoDB/Cloudinary credentials via env.
- CORS restricted to `FRONTEND_URL`.
