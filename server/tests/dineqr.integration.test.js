process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_dineqr_integration_suite';
process.env.QR_SIGNING_SECRET = 'test_qr_secret_for_dineqr';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const User = require('../models/User');
const { seedDemoData } = require('../utils/seed');

let mongod;
let superAdminToken;
let tokenA;
let tokenB;
let restaurantA;
let restaurantB;
let categoryAId;
let dishAId;
let tableA;
let tableB;
let quizAId;
let orderA;

describe('DineQR Multi-Tenant SaaS End-to-End Integration Suite', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDemoData();

    // Create Super Admin login token
    const superLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'superadmin@dineqr.com', password: 'Admin@12345' });
    assert.equal(superLogin.status, 200);
    superAdminToken = superLogin.body.data.token;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('Phase 1 & 2: Registers two independent restaurants and verifies JWT & tenant isolation', async () => {
    const regA = await request(app).post('/api/auth/register').send({
      ownerName: 'Owner Alpha',
      email: 'alpha@dineqr.test',
      password: 'Password123!',
      phone: '9876543210',
      restaurantName: 'Alpha Spice House',
    });
    assert.equal(regA.status, 201);
    tokenA = regA.body.data.token;
    restaurantA = regA.body.data.restaurant;

    const regB = await request(app).post('/api/auth/register').send({
      ownerName: 'Owner Beta',
      email: 'beta@dineqr.test',
      password: 'Password123!',
      phone: '9123456780',
      restaurantName: 'Beta Grill',
    });
    assert.equal(regB.status, 201);
    tokenB = regB.body.data.token;
    restaurantB = regB.body.data.restaurant;

    assert.notEqual(restaurantA._id, restaurantB._id);
    assert.notEqual(restaurantA.slug, restaurantB.slug);

    // Publish both restaurants via onboarding update
    const pubA = await request(app)
      .put('/api/restaurant/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        whatsappNumber: '919876543210',
        address: { city: 'Pune', state: 'Maharashtra' },
        isPublished: true,
        onboardingStep: 8,
        settings: { gstEnabled: true, gstPercentage: 5, currencySymbol: '₹' },
      });
    assert.equal(pubA.status, 200);
    assert.equal(pubA.body.data.restaurant.isPublished, true);

    const pubB = await request(app)
      .put('/api/restaurant/me')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ isPublished: true, whatsappNumber: '919123456780' });
    assert.equal(pubB.status, 200);
  });

  it('Phase 3: Creates menu categories & dishes and enforces cross-tenant isolation', async () => {
    const catRes = await request(app)
      .post('/api/menu/categories')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Starters',
        nameTranslations: { en: 'Starters', hi: 'स्टार्टर्स', mr: 'स्टार्टर्स' },
        restaurantId: restaurantB._id, // Spoof attempt: must be ignored!
      });
    assert.equal(catRes.status, 201);
    categoryAId = catRes.body.data._id;
    assert.equal(catRes.body.data.restaurantId, restaurantA._id);

    // Restaurant B must NOT be able to create a dish in Restaurant A's category
    const crossDish = await request(app)
      .post('/api/menu/dishes')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ categoryId: categoryAId, name: 'Stolen Dish', price: 100 });
    assert.equal(crossDish.status, 404);

    // Restaurant A creates a dish with variants, addOns, sauces
    const dishRes = await request(app)
      .post('/api/menu/dishes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        categoryId: categoryAId,
        name: 'Paneer Tikka',
        price: 250,
        dietaryType: 'veg',
        spicyLevel: 'medium',
        preparationTime: 15,
        ingredients: ['Paneer', 'Yogurt', 'Spices'],
        allergens: ['Dairy'],
        variants: [{ name: 'Full Plate', price: 250 }, { name: 'Jumbo', price: 400 }],
        addOns: [{ name: 'Extra Cheese', price: 50 }],
        sauces: [{ name: 'Mint Chutney', price: 20 }],
      });
    assert.equal(dishRes.status, 201);
    dishAId = dishRes.body.data._id;

    // Restaurant B cannot update or delete Restaurant A's dish
    const crossUpdate = await request(app)
      .put(`/api/menu/dishes/${dishAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ price: 1 });
    assert.equal(crossUpdate.status, 404);
  });

  it('Phase 4: Creates tables with secure QR tokens and rejects cross-restaurant QR tokens', async () => {
    const tA = await request(app)
      .post('/api/tables')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ tableNumber: '1', label: 'Table 1', capacity: 4 });
    assert.equal(tA.status, 201);
    tableA = tA.body.data;
    assert.ok(tableA.qrDataUrl.startsWith('data:image/png;base64,'));

    const tB = await request(app)
      .post('/api/tables')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ tableNumber: '1', label: 'Table 1', capacity: 4 });
    assert.equal(tB.status, 201);
    tableB = tB.body.data;

    // Scanning Restaurant A's menu with Restaurant B's table token must fail table binding
    const badScan = await request(app).get(
      `/api/public/menu/${restaurantA.slug}?table=${encodeURIComponent(tableB.qrToken)}`
    );
    assert.equal(badScan.status, 200);
    assert.equal(badScan.body.data.table, null);
    assert.ok(badScan.body.data.tableError);
  });

  it('Phase 5 & 6: Public menu, backend price calculation, WhatsApp wa.me order, and order status workflow', async () => {
    const menuRes = await request(app).get(
      `/api/public/menu/${restaurantA.slug}?table=${encodeURIComponent(tableA.qrToken)}`
    );
    assert.equal(menuRes.status, 200);
    assert.equal(menuRes.body.data.table.tableNumber, '1');
    assert.equal(menuRes.body.data.dishes.length, 1);

    // Place order with tampered frontend price (must be ignored by backend!)
    const orderRes = await request(app)
      .post(`/api/public/menu/${restaurantA.slug}/orders`)
      .send({
        tableToken: tableA.qrToken,
        customerName: 'Rohan',
        customerPhone: '9988776655',
        items: [
          {
            dishId: dishAId,
            quantity: 2,
            unitPrice: 1, // Attempted price tampering
            variantName: 'Full Plate',
            addOnNames: ['Extra Cheese'],
            sauceNames: ['Mint Chutney'],
            specialInstructions: 'Less oil',
          },
        ],
      });
    assert.equal(orderRes.status, 201);
    orderA = orderRes.body.data.order;

    // Authoritative total: (250 + 50 + 20) * 2 = 640 subtotal, 5% GST = 32, total = 672
    assert.equal(orderA.subtotal, 640);
    assert.equal(orderA.gstAmount, 32);
    assert.equal(orderA.totalAmount, 672);
    assert.ok(orderRes.body.data.whatsappUrl.startsWith('https://wa.me/919876543210?text='));
    assert.ok(orderRes.body.data.clickToChatNotice.includes('press Send'));

    // Restaurant B cannot see or update Restaurant A's orders
    const bOrders = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(bOrders.status, 200);
    assert.equal(bOrders.body.data.orders.length, 0);

    const crossStatus = await request(app)
      .patch(`/api/orders/${orderA._id}/status`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ status: 'Accepted' });
    assert.equal(crossStatus.status, 404);

    // Restaurant A updates order status
    const statusUpdate = await request(app)
      .patch(`/api/orders/${orderA._id}/status`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Preparing' });
    assert.equal(statusUpdate.status, 200);
    assert.equal(statusUpdate.body.data.status, 'Preparing');
  });

  it('Phase 7: Quiz hides answers from public, grades on backend, and blocks duplicate reward claims', async () => {
    const couponRes = await request(app)
      .post('/api/engagement/coupons')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        code: 'WIN20',
        title: 'Winner 20% Off',
        discountType: 'percentage',
        discountValue: 20,
        source: 'quiz_reward',
      });
    assert.equal(couponRes.status, 201);

    const quizRes = await request(app)
      .post('/api/engagement/quizzes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Spice Trivia',
        category: 'food_trivia',
        passingScorePercent: 50,
        rewardPoints: 40,
        rewardCouponId: couponRes.body.data._id,
        questions: [
          {
            questionText: 'Which spice is known as red gold?',
            options: ['Turmeric', 'Saffron', 'Cumin', 'Cardamom'],
            correctOptionIndex: 1,
            points: 10,
          },
        ],
      });
    assert.equal(quizRes.status, 201);
    quizAId = quizRes.body.data._id;
    const questionId = quizRes.body.data.questions[0]._id;

    // Public fetch must NOT expose correctOptionIndex
    const publicQuiz = await request(app).get(`/api/public/menu/${restaurantA.slug}/quizzes/${quizAId}`);
    assert.equal(publicQuiz.status, 200);
    assert.equal(publicQuiz.body.data.questions[0].correctOptionIndex, undefined);

    // First valid attempt unlocks reward
    const attempt1 = await request(app)
      .post(`/api/public/menu/${restaurantA.slug}/quizzes/${quizAId}/submit`)
      .send({
        playerSessionId: 'session_player_001',
        playerName: 'Rohan',
        answers: [{ questionId, selectedOptionIndex: 1 }],
        timeTakenSeconds: 12,
      });
    assert.equal(attempt1.status, 201);
    assert.equal(attempt1.body.data.passed, true);
    assert.equal(attempt1.body.data.rewardClaimed, true);
    assert.equal(attempt1.body.data.rewardCouponCode, 'WIN20');

    // Duplicate attempt same day same session must NOT re-claim reward
    const attempt2 = await request(app)
      .post(`/api/public/menu/${restaurantA.slug}/quizzes/${quizAId}/submit`)
      .send({
        playerSessionId: 'session_player_001',
        playerName: 'Rohan',
        answers: [{ questionId, selectedOptionIndex: 1 }],
        timeTakenSeconds: 8,
      });
    assert.equal(attempt2.status, 201);
    assert.equal(attempt2.body.data.rewardClaimed, false);
    assert.equal(attempt2.body.data.rewardCouponCode, '');
  });

  it('Phase 8 & 9: Tourist attractions, customer reviews, analytics, and subscriptions', async () => {
    const tp = await request(app)
      .post('/api/engagement/tourist-places')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Shaniwar Wada', distance: '2.5 km', entryFee: '₹25' });
    assert.equal(tp.status, 201);

    const rev = await request(app)
      .post(`/api/public/menu/${restaurantA.slug}/reviews`)
      .send({ customerName: 'Meera', rating: 5, comment: 'Delicious!' });
    assert.equal(rev.status, 201);

    const analytics = await request(app)
      .get('/api/engagement/analytics')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(analytics.status, 200);
    assert.equal(analytics.body.data.summary.todayOrders, 1);
    assert.equal(analytics.body.data.summary.todayRevenue, 672);

    const subRes = await request(app)
      .get('/api/engagement/subscription')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(subRes.status, 200);
    assert.equal(subRes.body.data.plans.length, 3);
  });

  it('Phase 10: Super Admin controls & NoSQL injection sanitization', async () => {
    // Attempt NoSQL operator injection on login
    const sqli = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: { $ne: '' } });
    assert.equal(sqli.status, 400);

    // Super admin overview
    const overview = await request(app)
      .get('/api/super-admin/overview')
      .set('Authorization', `Bearer ${superAdminToken}`);
    assert.equal(overview.status, 200);
    assert.ok(overview.body.data.metrics.totalRestaurants >= 3);

    // Suspend Restaurant B and verify it cannot access admin routes or public menu
    const suspendRes = await request(app)
      .patch(`/api/super-admin/restaurants/${restaurantB._id}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'suspended' });
    assert.equal(suspendRes.status, 200);

    const blockedAdmin = await request(app)
      .get('/api/menu/categories')
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(blockedAdmin.status, 403);

    const blockedPublic = await request(app).get(`/api/public/menu/${restaurantB.slug}`);
    assert.equal(blockedPublic.status, 403);
  });
});
