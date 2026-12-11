# DineQR REST API Documentation

Base URL: `http://localhost:5000/api` (or `https://<your-backend>.vercel.app/api`)

All protected tenant endpoints require `Authorization: Bearer <JWT>`.
`restaurantId` is **never** accepted from client payloads for authenticated tenant endpoints — it is always derived from the verified JWT user record.

---

## 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register restaurant owner + create restaurant, default settings & FREE subscription.
- `POST /api/auth/login` — Authenticate user (`super_admin` or `restaurant_admin`) and return JWT.
- `GET /api/auth/me` — Fetch authenticated user, restaurant, settings, and subscription.
- `PUT /api/auth/profile` — Update user name, phone, or password.

## 2. Restaurant Onboarding & Media (`/api/restaurant`)
- `GET /api/restaurant/me` — Get restaurant profile, settings, and 8-step onboarding readiness.
- `PUT /api/restaurant/me` — Update restaurant info, address, WhatsApp number, theme colors, GST, currency, language, or `isPublished`.
- `POST /api/restaurant/upload` — Upload `multipart/form-data` (`image` field) to Cloudinary (5MB max, JPEG/PNG/WebP).

## 3. Menu Management (`/api/menu`)
- `GET /api/menu/categories` — List restaurant categories with dish counts.
- `POST /api/menu/categories` — Create category (supports `nameTranslations`: `{ en, hi, mr }`).
- `PUT /api/menu/categories/:id` — Update category.
- `DELETE /api/menu/categories/:id?force=true` — Delete category.
- `GET /api/menu/dishes` — List dishes (filter by `categoryId`, `search`, `dietaryType`, `isAvailable`).
- `POST /api/menu/dishes` — Create dish with ingredients, allergens, variants, addOns, sauces.
- `PUT /api/menu/dishes/:id` — Update dish or toggle availability.
- `DELETE /api/menu/dishes/:id` — Delete dish.

## 4. Table Management & QR (`/api/tables`)
- `GET /api/tables?origin=<url>` — List tables with signed QR URLs & PNG data URLs.
- `POST /api/tables` — Create single table with HMAC-signed `qrToken`.
- `POST /api/tables/bulk` — Create multiple sequential tables.
- `PUT /api/tables/:id` — Update table or rotate QR token (`regenerateQr: true`).
- `DELETE /api/tables/:id` — Delete table.

## 5. Orders (`/api/orders`)
- `GET /api/orders?status=Pending` — List tenant orders and status counts.
- `PATCH /api/orders/:id/status` — Transition order (`Pending`, `Accepted`, `Preparing`, `Ready`, `Served`, `Completed`, `Cancelled`).

## 6. Engagement, Analytics & Billing (`/api/engagement`)
- `GET / POST / PUT / DELETE /api/engagement/coupons`
- `GET / POST /api/engagement/quizzes`, `POST /api/engagement/quizzes/:quizId/questions`, `PATCH /api/engagement/quizzes/:id/toggle`, `DELETE /api/engagement/quizzes/:id`
- `GET / POST / PUT / DELETE /api/engagement/tourist-places`
- `GET /api/engagement/reviews`, `PATCH /api/engagement/reviews/:id`
- `GET /api/engagement/customers`
- `GET /api/engagement/analytics` — Today/weekly/monthly revenue, AOV, popular dishes, categories, tables, 7-day trend.
- `GET /api/engagement/subscription`, `POST /api/engagement/subscription/checkout`, `POST /api/engagement/subscription/verify`

## 7. Public Customer Menu (`/api/public`)
- `GET /api/public/menu/:slug?table=<qrToken>` — Fetch published menu, resolve verified table token, categories, dishes, offers, reviews, tourist places, and quizzes (answers excluded).
- `POST /api/public/menu/:slug/validate-coupon` — Validate coupon code against backend subtotal.
- `POST /api/public/menu/:slug/orders` — Backend-verified price & GST calculation, MongoDB persistence, and `wa.me` click-to-chat URL generation.
- `GET /api/public/menu/:slug/orders/:orderNumber` — Live order status lookup.
- `POST /api/public/menu/:slug/reviews` — Submit customer review.
- `GET /api/public/menu/:slug/quizzes/:quizId` — Fetch quiz questions without `correctOptionIndex`.
- `POST /api/public/menu/:slug/quizzes/:quizId/submit` — Backend-graded quiz submission with daily duplicate reward protection.
- `GET /api/public/menu/:slug/leaderboard` — Daily quiz leaderboard.

## 8. Super Admin (`/api/super-admin`)
- `GET /api/super-admin/overview` — Platform totals (restaurants, active/suspended, orders, customers, GMV).
- `GET /api/super-admin/restaurants` — Search & filter all tenants.
- `PATCH /api/super-admin/restaurants/:id/status` — Activate or suspend a restaurant.
- `PATCH /api/super-admin/restaurants/:id/subscription` — Update tenant plan (`FREE`, `BASIC`, `PRO`).
