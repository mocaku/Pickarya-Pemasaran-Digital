const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Artist = require('../models/Artist');
const authMiddleware = require('../Middleware/authmiddleware');
const ProofFile = require('../models/ProofFile');
const CartFile = require('../models/CartFile');
const crypto = require('crypto');

router.use(authMiddleware);

// ====== Pembantu keamanan ======
// Apakah user yang login adalah buyer / artist pemilik pesanan ini?
async function ownsOrder(req, order, role) {
  if (role === 'buyer') {
    return req.user.role === 'buyer' && String(order.buyerId) === String(req.user.id);
  }
  if (req.user.role !== 'artist') return false;
  const artist = await Artist.findOne({ userId: req.user.id });
  const ids = [String(req.user.id), artist && String(artist._id)];
  return ids.includes(String(order.artistId));
}

// Muat pesanan + pastikan peran, kepemilikan, dan status sesuai
async function loadOrder(req, res, role, allowed) {
  if (req.user.role !== role) {
    res.status(403).json({ message: 'Aksi ini hanya untuk ' + role });
    return null;
  }
  const order = await Order.findById(req.params.id).catch(() => null);
  if (!order) {
    res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    return null;
  }
  if (!(await ownsOrder(req, order, role))) {
    res.status(403).json({ message: 'Ini bukan pesanan kamu' });
    return null;
  }
  if (!allowed.includes(order.status)) {
    res.status(400).json({ message: 'Status pesanan tidak sesuai untuk aksi ini' });
    return null;
  }
  return order;
}

// Link harus http(s), supaya tidak bisa menyimpan javascript:...
function cleanLink(value) {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^https?:\/\/\S{1,1000}$/i.test(s) ? s : null;
}
const BAD_LINK = 'Link tidak valid, harus diawali http:// atau https://';

// Satu bentuk untuk semua aksi PATCH: cek -> ubah -> simpan
function action(role, allowed, apply) {
  return async (req, res) => {
    try {
      const order = await loadOrder(req, res, role, allowed);
      if (!order) return;
      const problem = await apply(order, req.body || {});
      if (problem) return res.status(400).json({ message: problem });
      await order.save();
      res.json(order);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };
}

// ====== Baca pesanan ======
// GET /api/orders -> hanya pesanan milik user yang login (query buyerId/artistId diabaikan)
router.get('/', async (req, res) => {
  try {
    let filter;
    if (req.user.role === 'buyer') {
      filter = { buyerId: String(req.user.id) };
    } else if (req.user.role === 'artist') {
      const artist = await Artist.findOne({ userId: req.user.id });
      const ids = [String(req.user.id)];
      if (artist) ids.push(String(artist._id));
      filter = { artistId: { $in: ids } };
    } else {
      return res.json([]);
    }
    res.json(await Order.find(filter).sort({ createdAt: -1 }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).catch(() => null);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    const allowed = (await ownsOrder(req, order, 'buyer')) || (await ownsOrder(req, order, 'artist'));
    if (!allowed) return res.status(403).json({ message: 'Ini bukan pesanan kamu' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ====== Alur status ======
router.patch('/:id/cancel', action('buyer', ['waiting', 'accepted'], (o) => {
  o.status = 'cancelled_by_buyer';
  o.cancelledAt = new Date();
}));

router.patch('/:id/accept', action('artist', ['waiting'], (o, b) => {
  o.status = 'accepted';
  o.acceptedAt = new Date();
  if (b.totalPrice !== undefined) o.totalPrice = String(b.totalPrice).slice(0, 50);
  o.offeredDeadline = String(b.offeredDeadline || '').slice(0, 20);
  o.artistNote = String(b.artistNote || '').slice(0, 1000);
}));

router.patch('/:id/reject', action('artist', ['waiting'], (o, b) => {
  o.status = 'rejected_by_artist';
  o.rejectedAt = new Date();
  o.cancelledAt = new Date();
  o.rejectionReason = String(b.rejectionReason || '').slice(0, 1000);
}));

router.patch('/:id/upload-result', action('artist', ['paid_confirmed'], (o, b) => {
  const link = cleanLink(b.resultLink);
  if (!link) return BAD_LINK;
  o.status = 'result_uploaded';
  o.resultUploadedAt = new Date();
  o.resultLink = link;
}));

router.patch('/:id/update-result-link', action('artist', ['result_uploaded'], (o, b) => {
  const link = cleanLink(b.resultLink);
  if (!link) return BAD_LINK;
  o.resultLink = link;
}));

const REV_EXT = ['jpg', 'jpeg', 'png', 'pdf', 'ppt', 'pptx', 'doc', 'docx'];
async function saveRevisionFiles(files, buyerId) {
  if (files === undefined) return [];
  if (!Array.isArray(files) || files.length > 3) throw new Error('Maksimal 3 lampiran');
  const saved = [];
  for (const f of files) {
    const name = String(f.name || '');
    const ext = name.split('.').pop().toLowerCase();
    if (!REV_EXT.includes(ext)) throw new Error('Tipe file tidak diizinkan: ' + name);
    const buf = Buffer.from(String(f.data || ''), 'base64');
    if (!buf.length || buf.length > 5 * 1024 * 1024) throw new Error('Ukuran file tidak valid: ' + name);
    const fileId = crypto.randomUUID();
    await CartFile.create({ fileId, buyerId: String(buyerId), name, size: buf.length, data: buf });
    saved.push({ id: fileId, name });
  }
  return saved;
}

router.patch('/:id/request-revision', action('buyer', ['result_uploaded'], async (o, b) => {
  const support = b.revisionSupportLink ? cleanLink(b.revisionSupportLink) : '';
  if (support === null) return BAD_LINK;
  let saved;
  try { saved = await saveRevisionFiles(b.files, o.buyerId); }
  catch (err) { return err.message; }
  o.status = 'revision_requested';
  o.revisionRequestedAt = new Date();
  o.revisionDescription = String(b.revisionDescription || '').slice(0, 2000);
  o.revisionSupportLink = support;
  o.revisionFiles = saved;
}));

router.patch('/:id/upload-revision', action('artist', ['revision_requested'], (o, b) => {
  const link = cleanLink(b.revisionLink);
  if (!link) return BAD_LINK;
  o.status = 'revision_uploaded';
  o.revisionUploadedAt = new Date();
  o.revisionLink = link;
}));

router.patch('/:id/update-revision-link', action('artist', ['revision_uploaded'], (o, b) => {
  const link = cleanLink(b.revisionLink);
  if (!link) return BAD_LINK;
  o.revisionLink = link;
}));

router.patch('/:id/complete', action('buyer', ['result_uploaded', 'revision_uploaded'], (o) => {
  o.status = 'completed';
  o.completedAt = new Date();
}));

// ====== Bukti pembayaran ======
const proofBody = express.raw({ type: ['image/png', 'image/jpeg', 'application/pdf'], limit: '5mb' });

async function saveProof(req, res, replacing) {
  if (req.user.role !== 'buyer') return res.status(403).json({ message: 'Hanya buyer yang bisa mengunggah bukti' });
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
  if (String(order.buyerId) !== String(req.user.id)) return res.status(403).json({ message: 'Ini bukan pesanan kamu' });

  const needStatus = replacing ? 'buyer_confirmed_payment' : 'accepted';
  if (order.status !== needStatus) {
    return res.status(400).json({
      message: replacing ? 'Bukti hanya bisa diganti sebelum admin mengonfirmasi' : 'Pesanan belum bisa dibayar',
    });
  }

  const data = req.body;
  if (!Buffer.isBuffer(data) || !data.length) {
    return res.status(400).json({ message: 'File bukti tidak valid (JPG, PNG, atau PDF, maks. 5 MB)' });
  }
  let name = '';
  try { name = decodeURIComponent(req.headers['x-file-name'] || ''); } catch (e) { name = ''; }
  name = (name || 'bukti').slice(0, 120);
  const mimeType = String(req.headers['content-type']).split(';')[0];

  await ProofFile.findOneAndUpdate(
    { orderId: String(order._id) },
    { name, mimeType, size: data.length, data },
    { upsert: true }
  );
  order.paymentProof = { name, mimeType, size: data.length, version: ((order.paymentProof && order.paymentProof.version) || 0) + 1 };
  if (!replacing) {
    order.status = 'buyer_confirmed_payment';
    order.paymentConfirmedAt = new Date();
  }
  await order.save();
  res.json({ paymentProof: order.paymentProof });
}

router.post('/:id/proof-file', proofBody, async (req, res) => {
  try { await saveProof(req, res, false); } catch (err) { res.status(500).json({ message: err.message }); }
});
router.put('/:id/proof-file', proofBody, async (req, res) => {
  try { await saveProof(req, res, true); } catch (err) { res.status(500).json({ message: err.message }); }
});

// Unduh bukti: hanya buyer pemilik atau artist pemilik pesanan
router.get('/:id/proof-file', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    const artist = await Artist.findOne({ userId: req.user.id });
    const isBuyer = String(order.buyerId) === String(req.user.id);
    const isArtist = req.user.role === 'artist' &&
      [String(req.user.id), artist && String(artist._id)].includes(String(order.artistId));
    if (!isBuyer && !isArtist) return res.status(403).json({ message: 'Tidak boleh mengakses bukti ini' });

    const file = await ProofFile.findOne({ orderId: String(order._id) });
    if (!file) return res.status(404).json({ message: 'Bukti belum ada' });
    res.set({ 'Content-Type': file.mimeType, 'Content-Disposition': 'attachment', 'X-Content-Type-Options': 'nosniff' });
    res.send(file.data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;