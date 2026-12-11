# DineQR — Multi-Tenant Restaurant QR Ordering SaaS

DineQR is a production-ready, multi-tenant MERN SaaS application enabling independent restaurants to register, build multilingual digital menus (English, Hindi, Marathi), generate cryptographically signed table-specific QR codes (PNG + branded A5 PDF cards), receive itemized WhatsApp orders, manage live kitchen orders, entertain guests with waiting-time trivia quizzes, showcase verified nearby tourist attractions, and track restaurant-specific analytics.

---

## Tech Stack (JavaScript Only)

- **Database:** MongoDB Atlas + Mongoose
- **Backend:** Node.js + Express.js (`vercel`-serverless compatible + optional Socket.IO in stateful Node mode)
- **Frontend:** React.js + Vite + Tailwind CSS + React Router + Axios + Lucide React
- **Security:** JWT, bcrypt (12 salt rounds), Helmet, CORS, Express Rate Limit, Express Validator, NoSQL operator sanitization, HMAC-signed table QR tokens, backend-only price & tax calculation
- **Media & QR:** Cloudinary (`multer` memory storage), `qrcode`, `jspdf`

---

## Project Structure

```text
dineqr/
├── client/
│   ├── src/
│   │   ├── components/     # DietaryBadge, StatusBadge, AnalyticsCharts, DishDetailModal, CartDrawer, CustomerQuizSection
│   │   ├── context/        # AuthContext, CartContext
│   │   ├── layouts/        # AdminLayout, SuperAdminLayout
│   │   ├── pages/          # LandingPage, LoginPage, RegisterPage, admin/*, public/*, superadmin/*
│   │   ├── services/       # api.js (Axios)
│   │   ├── utils/          # i18n.js (EN/HI/MR), pdfQrCard.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json
│   └── .env.example
├── server/
│   ├── api/index.js        # Vercel serverless Express entry point
│   ├── config/             # db.js (cached serverless connection), env.js, cloudinary.js
│   ├── controllers/        # auth, restaurant, menu, table, order, engagement, public, superAdmin
│   ├── middleware/         # auth (protect, authorize, tenantScope), validate, upload, errorHandler
│   ├── models/             # 15 Mongoose models scoped to restaurantId
│   ├── routes/
│   ├── services/           # cloudinaryService, subscriptionService, whatsappCloudService, realtimeService
│   ├── tests/              # Integration tests using mongodb-memory-server + supertest
│   ├── utils/              # jwt, qrToken, sanitize, slugify, whatsapp, seed
│   ├── app.js
│   ├── server.js           # Stateful Node + Socket.IO entry point
│   ├── vercel.json
│   └── .env.example
├── API_DOCS.md
└── README.md
```

---

## MongoDB Atlas Setup Instructions

1. Create a free or dedicated cluster in **MongoDB Atlas**.
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your deployment IPs (for Vercel serverless, allow `0.0.0.0/0` or configure Atlas VPC peering).
4. Copy the connection string (`mongodb+srv://<username>:<password>@<cluster>.mongodb.net/dineqr?retryWrites=true&w=majority`) into `dineqr/server/.env` as `MONGODB_URI`.

---

## Local Development Setup

### 1. Backend
```bash
cd dineqr/server
cp .env.example .env
# Edit .env with your MONGODB_URI, JWT_SECRET, QR_SIGNING_SECRET, and Cloudinary keys
npm install
npm run seed   # Seeds Super Admin + Demo Restaurant (/menu/lal-killa)
npm run dev
```

Demo Accounts created by `npm run seed`:
- **Super Admin:** `superadmin@dineqr.com` / `Admin@12345`
- **Restaurant Admin (Lal Killa):** `owner@lalkilla.com` / `Demo@12345`
- **Public Demo Menu:** `http://localhost:5173/menu/lal-killa`

### 2. Frontend
```bash
cd dineqr/client
cp .env.example .env
npm install
npm run dev
```

### 3. Automated Integration Tests
Runs all 10 phases against an isolated in-memory MongoDB instance (`mongodb-memory-server`) and verifies multi-tenant isolation, backend pricing, QR token validation, quiz grading, and security rules:
```bash
cd dineqr/server
npm test
```

---

## WhatsApp Ordering Behavior

- **Click-to-Chat (`wa.me`):** When a customer clicks **"Place Order on WhatsApp"**, DineQR first persists the order in MongoDB (calculating all item prices, variants, add-ons, sauces, coupons, and GST exclusively on the backend), then opens `https://wa.me/<restaurant_whatsapp>?text=<encoded_summary>`.
- **Important:** WhatsApp Click-to-Chat pre-fills the message, and **the customer must press Send in WhatsApp** to deliver the message. DineQR does not claim to send WhatsApp messages silently without user action.
- **WhatsApp Business Cloud API Readiness:** `server/services/whatsappCloudService.js` and `RestaurantSettings.whatsappConfig` are structured to support automated Cloud API notifications once `WHATSAPP_CLOUD_API_TOKEN` and `WHATSAPP_CLOUD_PHONE_NUMBER_ID` are configured.

---

## Vercel Deployment (Frontend & Backend Separated)

### Backend (`dineqr/server`)
1. Import `dineqr/server` as a Vercel project (framework: Other).
2. `vercel.json` routes all requests to `api/index.js` (`@vercel/node`).
3. Add Environment Variables in Vercel: `MONGODB_URI`, `JWT_SECRET`, `QR_SIGNING_SECRET`, `CLIENT_URL` (your deployed frontend URL), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
4. Note: Serverless deployments do not keep persistent Socket.IO memory state; the Order Management dashboard automatically falls back to 15-second auto-sync polling and a manual Refresh button.

### Frontend (`dineqr/client`)
1. Import `dineqr/client` as a separate Vercel project (Vite preset, `npm run build`, output `dist`).
2. `vercel.json` rewrites SPA routes (`/menu/lal-killa`, `/admin/*`) to `/index.html`.
3. Set `VITE_API_URL=https://<your-server-domain>.vercel.app/api`.
