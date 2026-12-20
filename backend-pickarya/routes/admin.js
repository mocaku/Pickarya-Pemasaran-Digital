const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const router = express.Router();
const Order = require('../models/Order');
const ProofFile = require('../models/ProofFile');

// Bandingkan teks tanpa bocor lewat waktu respons
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const ADMIN_USER = process.env.ADMIN_USERNAME;
  const ADMIN_PASS = process.env.ADMIN_PASSWORD;

  // Tanpa variabel di server, login admin ditolak (tidak ada password cadangan)
  if (!ADMIN_USER || !ADMIN_PASS || !process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: 'Login admin belum dikonfigurasi di server' });
  }

  if (safeEqual(username, ADMIN_USER) && safeEqual(password, ADMIN_PASS)) {
    const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '8h' });
    return res.json({ success: true, token });
  }
  return res.status(401).json({ success: false, message: 'Username atau password salah' });
});

// GET /api/admin/orders — semua order
router.get('/orders', adminGuard, async (req, res) => {
  try {
    const User = require('../models/User');
    const orders = await Order.find().sort({ createdAt: -1 });
    
    // ambil nomor telepon buyer dari User collection
    const ordersWithPhone = await Promise.all(orders.map(async (order) => {
      const orderObj = order.toObject();
       console.log('buyerId:', order.buyerId)
      if (order.buyerId) {
        const buyer = await User.findById(order.buyerId).select('phone');
        console.log('buyer found:', buyer)
        orderObj.buyerPhone = buyer?.phone || '-';
      }
      return orderObj;
    }));

    res.json(ordersWithPhone);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/admin/orders/:id/confirm-payment
router.patch('/orders/:id/confirm-payment', adminGuard, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    if (order.status !== 'buyer_confirmed_payment') {
      return res.status(400).json({ message: 'Pesanan tidak sedang menunggu konfirmasi pembayaran' });
    }
    const current = (order.paymentProof && order.paymentProof.version) || 0;
    if (Number(req.body.proofVersion || 0) !== current) {
      return res.status(409).json({ message: 'Bukti pembayaran berubah, periksa bukti terbaru' });
    }
    order.status = 'paid_confirmed';
    order.processedAt = new Date();
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/orders/:id/proof-file -> admin mengunduh bukti pembayaran
router.get('/orders/:id/proof-file', adminGuard, async (req, res) => {
  try {
    const file = await ProofFile.findOne({ orderId: String(req.params.id) });
    if (!file) return res.status(404).json({ message: 'Bukti belum ada' });
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': 'attachment',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(file.data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Penjaga admin: token harus JWT asli yang diterbitkan login admin
function adminGuard(req, res, next) {
  try {
    const payload = jwt.verify(req.headers['x-admin-token'] || '', process.env.JWT_SECRET);
    if (payload.role === 'admin') return next();
  } catch (e) {
    // token salah atau kedaluwarsa
  }
  return res.status(403).json({ error: 'Unauthorized' });
}

module.exports = router;