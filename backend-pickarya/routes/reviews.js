const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const Order = require('../models/Order');
const Artist = require('../models/Artist');
const authMiddleware = require('../Middleware/authmiddleware');
// GET /api/reviews/artist/:artistId -> ulasan publik satu artist (tanpa login)
router.get('/artist/:artistId', async (req, res) => {
  try {
    const artist = await Artist.findById(req.params.artistId).catch(() => null);
    if (!artist) return res.json([]);
    const rows = await Review.find({ artistUserId: String(artist.userId) })
      .sort({ createdAt: -1 })
      .select('orderId buyer product stars text image reply createdAt');
    res.json(rows.map(r => ({
      _id: r.orderId,
      buyer: r.buyer,
      product: r.product,
      stars: r.stars,
      text: r.text,
      image: r.image,
      reply: r.reply,
      createdAt: r.createdAt,
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.use(authMiddleware);

const bad = (message, status = 400) => Object.assign(new Error(message), { status });
const fail = (res, err) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Pesanan ini sudah diulas' });
  res.status(err.status || 500).json({ message: err.message });
};
// Frontend mengenali ulasan lewat ID pesanan
const toClient = (r) => {
  const o = r.toObject();
  return { ...o, _id: o.orderId, id: o.orderId };
};

// GET /api/reviews -> ulasan milik user yang sedang login
router.get('/', async (req, res) => {
  try {
    const filter = req.user.role === 'artist'
      ? { artistUserId: String(req.user.id) }
      : { buyerId: String(req.user.id) };
    const rows = await Review.find(filter).sort({ createdAt: -1 });
    res.json(rows.map(toClient));
  } catch (err) {
    fail(res, err);
  }
});

// POST /api/reviews/:orderId -> buyer memberi ulasan
router.post('/:orderId', async (req, res) => {
  try {
    if (req.user.role !== 'buyer') throw bad('Hanya buyer yang bisa memberi ulasan', 403);

    const order = await Order.findById(req.params.orderId).catch(() => null);
    if (!order) throw bad('Pesanan tidak ditemukan', 404);
    if (String(order.buyerId) !== String(req.user.id)) throw bad('Ini bukan pesanan kamu', 403);
    if (order.status !== 'completed') throw bad('Hanya pesanan selesai yang bisa diulas');

    const stars = Number(req.body.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw bad('Rating harus 1 sampai 5');
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (text.length > 2000) throw bad('Komentar maksimal 2000 karakter');

    const image = typeof req.body.image === 'string' ? req.body.image : '';
    if (image && (!/^data:image\/(png|jpeg);base64,/.test(image) || image.length > 1500000)) {
      throw bad('Foto harus JPG atau PNG, maksimal 1 MB');
    }

    // Cari pemilik artist (artistId pesanan bisa ID artist atau ID user)
    let artist = await Artist.findById(order.artistId).catch(() => null);
    if (!artist) artist = await Artist.findOne({ userId: order.artistId });

    const review = await Review.create({
      orderId: String(order._id),
      buyerId: String(req.user.id),
      buyer: order.buyer,
      artistId: String(order.artistId || ''),
      artistUserId: artist ? String(artist.userId) : '',
      artist: order.artist,
      product: order.product,
      stars,
      text,
      image,
    });
    res.status(201).json(toClient(review));
  } catch (err) {
    fail(res, err);
  }
});

// POST /api/reviews/:id/reply -> artist membalas, sekali saja
router.post('/:id/reply', async (req, res) => {
  try {
    if (req.user.role !== 'artist') throw bad('Hanya artist yang bisa membalas', 403);
    const review = await Review.findOne({ orderId: req.params.id });
    if (!review) throw bad('Ulasan tidak ditemukan', 404);
    if (review.artistUserId !== String(req.user.id)) throw bad('Ini bukan ulasan untukmu', 403);
    if (review.reply) throw bad('Ulasan ini sudah dibalas', 409);

    const reply = typeof req.body.reply === 'string' ? req.body.reply.trim() : '';
    if (!reply || reply.length > 1000) throw bad('Balasan wajib diisi, maksimal 1000 karakter');

    review.reply = reply;
    await review.save();
    res.json(toClient(review));
  } catch (err) {
    fail(res, err);
  }
});

module.exports = router;