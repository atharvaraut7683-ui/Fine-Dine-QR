const { connectDB } = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const RestaurantSettings = require('../models/RestaurantSettings');
const Subscription = require('../models/Subscription');
const MenuCategory = require('../models/MenuCategory');
const Dish = require('../models/Dish');
const Table = require('../models/Table');
const Coupon = require('../models/Coupon');
const Quiz = require('../models/Quiz');
const QuizQuestion = require('../models/QuizQuestion');
const TouristPlace = require('../models/TouristPlace');
const Review = require('../models/Review');
const Order = require('../models/Order');
const { generateSecureQrToken } = require('./qrToken');
const { getPlanConfig } = require('../services/subscriptionService');

async function seedDemoData() {
  const existingSuper = await User.findOne({ email: 'superadmin@dineqr.com' });
  if (!existingSuper) {
    const hash = await User.hashPassword('Admin@12345');
    await User.create({
      name: 'DineQR Platform Owner',
      email: 'superadmin@dineqr.com',
      passwordHash: hash,
      role: 'super_admin',
      phone: '+91 9800000000',
    });
  }

  let lalKilla = await Restaurant.findOne({ slug: 'lal-killa' });
  if (!lalKilla) {
    const ownerHash = await User.hashPassword('Demo@12345');
    const owner = await User.create({
      name: 'Rajesh Deshmukh',
      email: 'owner@lalkilla.com',
      passwordHash: ownerHash,
      role: 'restaurant_admin',
      phone: '+91 9822011223',
    });

    lalKilla = await Restaurant.create({
      name: 'Lal Killa Heritage Kitchen',
      slug: 'lal-killa',
      ownerId: owner._id,
      logoUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=240&q=80',
      coverImageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=80',
      description: 'Authentic Maharashtrian & Mughlai heritage dining near Sinhagad Fort foothills.',
      cuisineTypes: ['Maharashtrian', 'North Indian', 'Tandoor'],
      address: {
        street: 'Fort Road, Donje Gaon',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411025',
        country: 'India',
        googleMapsUrl: 'https://maps.google.com/?q=Sinhagad+Fort+Pune',
      },
      contactNumber: '+919822011223',
      whatsappNumber: '919822011223',
      status: 'active',
      isPublished: true,
      onboardingStep: 8,
      planTier: 'PRO',
    });

    const proPlan = getPlanConfig('PRO');
    const [sub] = await Promise.all([
      Subscription.create({
        restaurantId: lalKilla._id,
        plan: 'PRO',
        status: 'active',
        amount: proPlan.monthlyPrice,
        features: proPlan.features,
      }),
      RestaurantSettings.create({
        restaurantId: lalKilla._id,
        currency: 'INR',
        currencySymbol: '₹',
        gstEnabled: true,
        gstPercentage: 5,
        defaultLanguage: 'en',
        supportedLanguages: ['en', 'hi', 'mr'],
      }),
    ]);

    owner.restaurantId = lalKilla._id;
    lalKilla.subscriptionId = sub._id;
    await Promise.all([owner.save(), lalKilla.save()]);

    const [catStarters, catMains, catBeverages] = await MenuCategory.insertMany([
      {
        restaurantId: lalKilla._id,
        name: 'Royal Starters',
        nameTranslations: { en: 'Royal Starters', hi: 'शाही स्टार्टर्स', mr: 'शाही स्टार्टर्स' },
        sortOrder: 1,
      },
      {
        restaurantId: lalKilla._id,
        name: 'Signature Mains',
        nameTranslations: { en: 'Signature Mains', hi: 'मुख्य व्यंजन', mr: 'मुख्य जेवण' },
        sortOrder: 2,
      },
      {
        restaurantId: lalKilla._id,
        name: 'Coolers & Solkadhi',
        nameTranslations: { en: 'Coolers & Solkadhi', hi: 'शीतल पेय व सोलकढ़ी', mr: 'शीतपेये व सोलकढी' },
        sortOrder: 3,
      },
    ]);

    const dishes = await Dish.insertMany([
      {
        restaurantId: lalKilla._id,
        categoryId: catStarters._id,
        name: 'Kothimbir Vadi Crisp',
        nameTranslations: { en: 'Kothimbir Vadi Crisp', hi: 'कोथिम्बीर वडी', mr: 'कोथिंबीर वडी' },
        description: 'Steamed & shallow-fried fresh coriander chickpea cakes tempered with sesame.',
        descriptionTranslations: {
          en: 'Steamed & shallow-fried fresh coriander chickpea cakes tempered with sesame.',
          hi: 'तिल और ताज़े धनिये से बनी कुरकुरी कोथिम्बीर वडी।',
          mr: 'तीळ आणि ताज्या कोथिंबिरीची कुरकुरीत खमंग वडी.',
        },
        price: 180,
        imageUrl: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80',
        ingredients: ['Fresh Coriander', 'Besan', 'Sesame Seeds', 'Green Chilli', 'Garlic'],
        dietaryType: 'veg',
        spicyLevel: 'medium',
        preparationTime: 12,
        isAvailable: true,
        isFeatured: true,
        isBestSeller: true,
        allergens: ['Sesame'],
        sauces: [
          { name: 'Mint Chutney', price: 0 },
          { name: 'Thecha Dip', price: 20 },
        ],
        addOns: [{ name: 'Extra Fried Green Chillies', price: 25 }],
        variants: [
          { name: 'Regular (6 pcs)', price: 180 },
          { name: 'Family Pack (12 pcs)', price: 320 },
        ],
      },
      {
        restaurantId: lalKilla._id,
        categoryId: catMains._id,
        name: 'Shahi Paneer Handi',
        nameTranslations: { en: 'Shahi Paneer Handi', hi: 'शाही पनीर हांडी', mr: 'शाही पनीर हांडी' },
        description: 'Slow-cooked cottage cheese in rich cashew-tomato gravy with roasted spices.',
        price: 340,
        imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=80',
        ingredients: ['Paneer', 'Cashew', 'Tomato', 'Cream', 'Garam Masala'],
        dietaryType: 'veg',
        spicyLevel: 'mild',
        preparationTime: 18,
        isAvailable: true,
        isFeatured: true,
        allergens: ['Dairy', 'Tree Nuts'],
        sauces: [{ name: 'Extra Makhani Gravy', price: 60 }],
        addOns: [
          { name: '2 Butter Tandoori Roti', price: 70 },
          { name: 'Jeera Rice Half', price: 110 },
        ],
        variants: [
          { name: 'Half Handi', price: 240 },
          { name: 'Full Handi', price: 340 },
        ],
      },
      {
        restaurantId: lalKilla._id,
        categoryId: catMains._id,
        name: 'Killa Special Mutton Thali',
        nameTranslations: {
          en: 'Killa Special Mutton Thali',
          hi: 'किला स्पेशल मटन थाली',
          mr: 'किल्ला स्पेशल मटण थाळी',
        },
        description: 'Traditional Tambda-Pandhra Rassa, slow-braised mutton sukka, bhakri, and indrayani rice.',
        price: 520,
        imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80',
        ingredients: ['Mutton', 'Coconut', 'Kolhapuri Masala', 'Jowar Bhakri', 'Indrayani Rice'],
        dietaryType: 'non-veg',
        spicyLevel: 'hot',
        preparationTime: 25,
        isAvailable: true,
        isBestSeller: true,
        allergens: [],
        sauces: [
          { name: 'Extra Tambda Rassa', price: 50 },
          { name: 'Extra Pandhra Rassa', price: 50 },
        ],
        addOns: [{ name: 'Extra Jowar Bhakri', price: 35 }],
        variants: [],
      },
      {
        restaurantId: lalKilla._id,
        categoryId: catBeverages._id,
        name: 'Konkani Kokum Solkadhi',
        nameTranslations: { en: 'Konkani Kokum Solkadhi', hi: 'कोंकणी सोलकढ़ी', mr: 'कोकणी सोलकढी' },
        description: 'Chilled digestive drink crafted from fresh coconut milk and sun-dried kokum.',
        price: 95,
        imageUrl: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80',
        ingredients: ['Kokum', 'Coconut Milk', 'Garlic', 'Coriander', 'Cumin'],
        dietaryType: 'vegan',
        spicyLevel: 'none',
        preparationTime: 5,
        isAvailable: true,
        allergens: [],
        sauces: [],
        addOns: [],
        variants: [],
      },
    ]);

    const tables = await Table.insertMany(
      [1, 2, 3, 4].map((num) => ({
        restaurantId: lalKilla._id,
        tableNumber: String(num),
        label: `Table ${num}`,
        capacity: num === 4 ? 6 : 4,
        qrToken: generateSecureQrToken(lalKilla._id, num),
        isActive: true,
      }))
    );

    const welcomeCoupon = await Coupon.create({
      restaurantId: lalKilla._id,
      code: 'KILLA10',
      title: '10% Off Heritage Feast',
      description: 'Get 10% off on orders above ₹400.',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 400,
      maxDiscountAmount: 150,
      source: 'admin',
      isActive: true,
    });

    const quizCoupon = await Coupon.create({
      restaurantId: lalKilla._id,
      code: 'QUIZ15',
      title: 'Quiz Champion 15% Off',
      description: 'Unlocked by scoring 60%+ in waiting-time trivia.',
      discountType: 'percentage',
      discountValue: 15,
      minOrderAmount: 300,
      maxDiscountAmount: 200,
      source: 'quiz_reward',
      isActive: true,
    });

    const quiz = await Quiz.create({
      restaurantId: lalKilla._id,
      title: 'Royal Indian Food Trivia',
      description: 'Test your spice and heritage knowledge while your food is freshly prepared!',
      category: 'indian_food',
      timeLimitSeconds: 90,
      passingScorePercent: 60,
      rewardPoints: 50,
      rewardCouponId: quizCoupon._id,
      isActive: true,
    });

    await QuizQuestion.insertMany([
      {
        restaurantId: lalKilla._id,
        quizId: quiz._id,
        questionText: 'Which coastal fruit gives Solkadhi its signature pink color and tang?',
        options: ['Tamarind', 'Kokum', 'Amla', 'Raw Mango'],
        correctOptionIndex: 1,
        points: 10,
        explanation: 'Sun-dried Kokum (Garcinia indica) gives Solkadhi its rosy hue and cooling properties.',
        sortOrder: 1,
      },
      {
        restaurantId: lalKilla._id,
        quizId: quiz._id,
        questionText: 'Pandhra Rassa in Kolhapuri cuisine is primarily made white using:',
        options: ['Yogurt', 'Coconut milk & cashew', 'Rice flour', 'Cornstarch'],
        correctOptionIndex: 1,
        points: 10,
        explanation: 'Fresh coconut milk, white sesame, and cashews form the aromatic white broth.',
        sortOrder: 2,
      },
      {
        restaurantId: lalKilla._id,
        quizId: quiz._id,
        questionText: 'What is the main herb used in Kothimbir Vadi?',
        options: ['Mint', 'Fenugreek', 'Fresh Coriander', 'Spinach'],
        correctOptionIndex: 2,
        points: 10,
        explanation: 'Kothimbir means fresh coriander leaves in Marathi.',
        sortOrder: 3,
      },
    ]);

    await TouristPlace.insertMany([
      {
        restaurantId: lalKilla._id,
        name: 'Sinhagad Fort',
        category: 'Heritage Fort',
        description: 'Historic hill fortress famous for Maratha heritage, panoramic Sahyadri views, and trekking trails.',
        photos: ['https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=800&q=80'],
        distance: '4.5 km',
        openingHours: '6:00 AM – 6:00 PM',
        entryFee: '₹50 per person / ₹100 per car',
        address: 'Sinhagad Ghat Rd, Thoptewadi, Pune',
        googleMapsUrl: 'https://maps.google.com/?q=Sinhagad+Fort',
        isFeatured: true,
        isVerifiedByAdmin: true,
      },
      {
        restaurantId: lalKilla._id,
        name: 'Khadakwasla Dam Backwaters',
        category: 'Scenic Lake',
        description: 'Popular evening promenade overlooking calm reservoir waters and sunset views.',
        photos: ['https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80'],
        distance: '3.2 km',
        openingHours: 'Open 24 Hours',
        entryFee: 'Free',
        address: 'Khadakwasla, Pune, Maharashtra',
        googleMapsUrl: 'https://maps.google.com/?q=Khadakwasla+Dam+Pune',
        isFeatured: false,
        isVerifiedByAdmin: true,
      },
    ]);

    await Review.insertMany([
      {
        restaurantId: lalKilla._id,
        customerName: 'Aarav Kulkarni',
        rating: 5,
        comment: 'The Mutton Thali and chilled Solkadhi after our Sinhagad trek were unforgettable!',
        dishTags: ['Killa Special Mutton Thali', 'Konkani Kokum Solkadhi'],
      },
      {
        restaurantId: lalKilla._id,
        customerName: 'Sneha Joshi',
        rating: 4,
        comment: 'Quick QR ordering right from the table and loved playing the trivia game while waiting.',
        dishTags: ['Kothimbir Vadi Crisp'],
      },
    ]);

    await Order.create({
      restaurantId: lalKilla._id,
      orderNumber: 'DQ-DEMO101',
      tableId: tables[0]._id,
      tableNumber: tables[0].tableNumber,
      tableLabel: tables[0].label,
      customerName: 'Aarav Kulkarni',
      customerPhone: '9822099887',
      items: [
        {
          dishId: dishes[0]._id,
          name: dishes[0].name,
          quantity: 1,
          unitPrice: 180,
          variant: { name: 'Regular (6 pcs)', price: 180 },
          addOns: [],
          sauces: [{ name: 'Mint Chutney', price: 0 }],
          itemTotal: 180,
        },
        {
          dishId: dishes[2]._id,
          name: dishes[2].name,
          quantity: 1,
          unitPrice: 520,
          addOns: [],
          sauces: [],
          itemTotal: 520,
        },
      ],
      subtotal: 700,
      gstAmount: 35,
      gstPercentage: 5,
      discountAmount: 0,
      totalAmount: 735,
      status: 'Preparing',
      statusHistory: [
        { status: 'Pending', note: 'Order placed via QR menu' },
        { status: 'Preparing', note: 'Kitchen started cooking' },
      ],
      orderChannel: 'whatsapp',
    });
  }

  return { lalKilla };
}

if (require.main === module) {
  connectDB()
    .then(() => seedDemoData())
    .then(() => {
      console.log('[DineQR] Demo seed completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[DineQR] Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDemoData };
