
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Artist = require('../models/Artist');
const authMiddleware = require('../Middleware/authmiddleware');
const ProofFile = require('../models/ProofFile');

router.use(authMiddleware);

// CREATE order baru
router.post('/', async (req, res) => {
  try {
    const newOrder = new Order(req.body);
    const savedOrder = await newOrder.save();
    res.status(201).json(savedOrder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET semua order
router.get('/', async (req, res) => {
  try {
    const { buyerId, artistId } = req.query;
    const filter = {};
    if (buyerId) filter.buyerId = buyerId;
    if (artistId) {
      const artistDoc = await Artist.findOne({ userId: artistId });
      if (artistDoc) {
        filter.$or = [
          { artistId: String(artistDoc._id) },
          { artistId: artistId },
        ];
      } else {
        filter.artistId = artistId;
      }
    }
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET 1 order by ID
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE order
router.put('/:id', async (req, res) => {
  try {
    const updatedOrder = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedOrder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE order
router.delete('/:id', async (req, res) => {
  try {
    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: 'Order deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH cancel
router.patch('/:id/cancel', async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled_by_buyer', cancelledAt: new Date() },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Pastikan yang login adalah artist pemilik pesanan ini
async function loadOwnOrder(req, res) {
  if (req.user.role !== 'artist') {
    res.status(403).json({ error: 'Hanya artist yang bisa melakukan ini' });
    return null;
  }
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return null;
  }
  const artist = await Artist.findOne({ userId: req.user.id });
  const owner = [String(req.user.id), artist && String(artist._id)];
  if (!owner.includes(String(order.artistId))) {
    res.status(403).json({ error: 'Ini bukan pesanan kamu' });
    return null;
  }
  if (order.status !== 'waiting') {
    res.status(400).json({ error: 'Pesanan sudah diproses' });
    return null;
  }
  return order;
}

router.patch('/:id/accept', async (req, res) => {
  try {
    const order = await loadOwnOrder(req, res);
    if (!order) return;
    const { totalPrice, offeredDeadline, artistNote } = req.body;
    order.status = 'accepted';
    order.acceptedAt = new Date();
    if (totalPrice !== undefined) order.totalPrice = String(totalPrice);
    order.offeredDeadline = String(offeredDeadline || '');
    order.artistNote = String(artistNote || '').slice(0, 1000);
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id/reject', async (req, res) => {
  try {
    const order = await loadOwnOrder(req, res);
    if (!order) return;
    order.status = 'rejected_by_artist';
    order.rejectedAt = new Date();
    order.cancelledAt = new Date();
    order.rejectionReason = String(req.body.rejectionReason || '').slice(0, 1000);
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH reject
router.patch('/:id/reject', async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected_by_artist', 
        rejectedAt: new Date(),
        cancelledAt: new Date()
      },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH buyer-confirm-payment
router.patch('/:id/buyer-confirm-payment', async (req, res) => {
  try {
    const { paymentProofLink } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { 
        status: 'buyer_confirmed_payment', 
        paymentConfirmedAt: new Date(),
        paymentProofLink: paymentProofLink || ''
      },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH upload-result
router.patch('/:id/upload-result', async (req, res) => {
  try {
    const { resultLink } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'result_uploaded', resultUploadedAt: new Date(), resultLink },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH request-revision
router.patch('/:id/request-revision', async (req, res) => {
  try {
    const { revisionDescription, revisionSupportLink } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'revision_requested', revisionRequestedAt: new Date(), revisionDescription, revisionSupportLink },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH upload-revision
router.patch('/:id/upload-revision', async (req, res) => {
  try {
    const { revisionLink } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'revision_uploaded', revisionUploadedAt: new Date(), revisionLink },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH complete
router.patch('/:id/complete', async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'completed', completedAt: new Date() },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// PATCH update-payment-proof
router.patch('/:id/update-payment-proof', async (req, res) => {
  try {
    const { paymentProofLink } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { paymentProofLink },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH update-result-link
router.patch('/:id/update-result-link', async (req, res) => {
  try {
    const { resultLink } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { resultLink },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH update-revision-link
router.patch('/:id/update-revision-link', async (req, res) => {
  try {
    const { revisionLink } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { revisionLink },
      { new: true }
    );
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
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