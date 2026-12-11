const QRCode = require('qrcode');
const Table = require('../models/Table');
const Restaurant = require('../models/Restaurant');
const { generateSecureQrToken } = require('../utils/qrToken');
const { getEnv } = require('../config/env');

function buildTableMenuUrl(slug, qrToken, originOverride) {
  const { clientUrl } = getEnv();
  const baseUrl = (originOverride || clientUrl).replace(/\/$/, '');
  return `${baseUrl}/menu/${slug}?table=${encodeURIComponent(qrToken)}`;
}

async function listTables(req, res, next) {
  try {
    const [tables, restaurant] = await Promise.all([
      Table.find({ restaurantId: req.restaurantId }).sort({ tableNumber: 1, createdAt: 1 }).lean(),
      Restaurant.findById(req.restaurantId).select('slug name logoUrl').lean(),
    ]);

    const originOverride = req.query.origin || '';
    const enriched = await Promise.all(
      tables.map(async (table) => {
        const menuUrl = buildTableMenuUrl(restaurant.slug, table.qrToken, originOverride);
        const qrDataUrl = await QRCode.toDataURL(menuUrl, {
          width: 400,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        return {
          ...table,
          menuUrl,
          qrDataUrl,
        };
      })
    );

    return res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
}

async function createTable(req, res, next) {
  try {
    const { tableNumber, label, capacity } = req.body;
    const restaurant = await Restaurant.findById(req.restaurantId).select('slug');

    const numStr = String(tableNumber).trim();
    const existing = await Table.exists({ restaurantId: req.restaurantId, tableNumber: numStr });
    if (existing) {
      return res.status(409).json({ success: false, message: `Table ${numStr} already exists` });
    }

    const qrToken = generateSecureQrToken(req.restaurantId, numStr);
    const table = await Table.create({
      restaurantId: req.restaurantId,
      tableNumber: numStr,
      label: label ? String(label).trim() : `Table ${numStr}`,
      capacity: Number(capacity) || 4,
      qrToken,
      isActive: true,
    });

    const menuUrl = buildTableMenuUrl(restaurant.slug, table.qrToken, req.body.origin);
    const qrDataUrl = await QRCode.toDataURL(menuUrl, { width: 400, margin: 2 });

    return res.status(201).json({
      success: true,
      data: {
        ...table.toObject(),
        menuUrl,
        qrDataUrl,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createBulkTables(req, res, next) {
  try {
    const count = Math.min(50, Math.max(1, Number(req.body.count) || 5));
    const startFrom = Math.max(1, Number(req.body.startFrom) || 1);
    const capacity = Math.max(1, Number(req.body.capacity) || 4);
    const restaurant = await Restaurant.findById(req.restaurantId).select('slug');

    const created = [];
    for (let i = 0; i < count; i += 1) {
      const numStr = String(startFrom + i);
      const exists = await Table.exists({ restaurantId: req.restaurantId, tableNumber: numStr });
      if (exists) continue;

      const qrToken = generateSecureQrToken(req.restaurantId, numStr);
      const table = await Table.create({
        restaurantId: req.restaurantId,
        tableNumber: numStr,
        label: `Table ${numStr}`,
        capacity,
        qrToken,
        isActive: true,
      });

      const menuUrl = buildTableMenuUrl(restaurant.slug, table.qrToken, req.body.origin);
      const qrDataUrl = await QRCode.toDataURL(menuUrl, { width: 400, margin: 2 });
      created.push({ ...table.toObject(), menuUrl, qrDataUrl });
    }

    return res.status(201).json({
      success: true,
      message: `${created.length} table(s) created`,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

async function updateTable(req, res, next) {
  try {
    const { id } = req.params;
    const { label, capacity, isActive, regenerateQr } = req.body;
    const table = await Table.findOne({ _id: id, restaurantId: req.restaurantId });
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    if (label !== undefined) table.label = String(label).trim();
    if (capacity !== undefined) table.capacity = Math.max(1, Number(capacity) || 4);
    if (typeof isActive === 'boolean') table.isActive = isActive;
    if (regenerateQr === true) {
      table.qrToken = generateSecureQrToken(req.restaurantId, table.tableNumber);
    }

    await table.save();
    const restaurant = await Restaurant.findById(req.restaurantId).select('slug');
    const menuUrl = buildTableMenuUrl(restaurant.slug, table.qrToken, req.body.origin);
    const qrDataUrl = await QRCode.toDataURL(menuUrl, { width: 400, margin: 2 });

    return res.json({
      success: true,
      data: { ...table.toObject(), menuUrl, qrDataUrl },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTable(req, res, next) {
  try {
    const { id } = req.params;
    const table = await Table.findOneAndDelete({ _id: id, restaurantId: req.restaurantId });
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }
    return res.json({ success: true, message: 'Table deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listTables,
  createTable,
  createBulkTables,
  updateTable,
  deleteTable,
};
