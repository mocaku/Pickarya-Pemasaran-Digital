
const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const Cart = require('../models/Cart');
const CartFile = require('../models/CartFile');
const Order = require('../models/Order');
const Artist = require('../models/Artist');
const User = require('../models/User');
const authMiddleware = require('../Middleware/authmiddleware');

const MAX_FILES = 3;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'pdf', 'ppt', 'pptx', 'doc', 'docx'];

const bad = (message) => Object.assign(new Error(message), { status: 400 });
const fail = (res, err) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Permintaan ganda, coba lagi' });
  res.status(err.status || 500).json({ message: err.message });
};

router.use(authMiddleware);


const MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

// GET /api/cart/files/:id/:fileId -> unduh lampiran brief
// Buyer: file miliknya. Artist: hanya lampiran dari pesanan yang ditujukan kepadanya.
router.get('/files/:id/:fileId', async (req, res) => {
  try {
    const file = await CartFile.findOne({ fileId: req.params.fileId });
    if (!file) return res.status(404).json({ message: 'File tidak ditemukan' });

    let allowed = false;
    if (req.user.role === 'buyer') {
      allowed = String(file.buyerId) === String(req.user.id);
    } else if (req.user.role === 'artist') {
      const order = await Order.findById(req.params.id).catch(() => null);
      if (order && [...order.briefFiles, ...(order.revisionFiles || [])].some(f => f.id === file.fileId)) {
        const artist = await Artist.findOne({ userId: req.user.id });
        const ids = [String(req.user.id), artist && String(artist._id)];
        allowed = ids.includes(String(order.artistId));
      }
    }
    if (!allowed) return res.status(403).json({ message: 'Tidak boleh mengakses file ini' });

    const ext = String(file.name).split('.').pop().toLowerCase();
    res.set({
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Disposition': 'attachment',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(file.data);
  } catch (err) {
    fail(res, err);
  }
});
// Keranjang hanya untuk buyer
router.use((req, res, next) => {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ message: 'Hanya buyer yang bisa memakai keranjang' });
  }
  next();
});

function validDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) return false;
  return v >= new Date().toISOString().slice(0, 10);
}

function readDraft(body) {
  const quantity = Number(body.quantity);
  const description = String(body.description || '').trim();
  if (!body.artistId || !body.product || !description) {
    throw bad('Artist, produk, dan deskripsi wajib diisi');
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw bad('Jumlah tidak valid');
  if (body.requestedDeadline && !validDate(body.requestedDeadline)) {
    throw bad('Ekspektasi deadline tidak valid');
  }
  return {
    artistId: String(body.artistId),
    artistName: String(body.artistName || ''),
    product: String(body.product),
    productCoverImageUrl: String(body.productCoverImageUrl || ''),
    price: String(body.price || ''),
    quantity,
    description,
    requestedDeadline: body.requestedDeadline || '',
  };
}

async function saveFiles(files, buyerId) {
  if (files === undefined) return [];
  if (!Array.isArray(files) || files.length > MAX_FILES) throw bad('Maksimal 3 lampiran');
  const saved = [];
  for (const f of files) {
    const name = String(f.name || '');
    const ext = name.split('.').pop().toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) throw bad('Tipe file tidak diizinkan: ' + name);
    const buf = Buffer.from(String(f.data || ''), 'base64');
    if (!buf.length || buf.length > MAX_FILE_BYTES) throw bad('Ukuran file tidak valid: ' + name);
    const fileId = crypto.randomUUID();
    await CartFile.create({ fileId, buyerId, name, size: buf.length, data: buf });
    saved.push({ id: fileId, name, size: buf.length });
  }
  return saved;
}

async function createOrderFromCart(cart, userId) {
  const artist = await Artist.findById(cart.artistId).catch(() => null);
  if (!artist) throw bad('Artist tidak ditemukan');
  if (artist.acceptingOrders === false) throw bad('Artist sedang tidak menerima pesanan baru');
  const user = await User.findById(userId);
  if (!user) throw bad('Akun tidak ditemukan');

  const order = await Order.create({
    artistId: String(artist._id),
    artist: artist.name,
    buyer: user.username,
    buyerId: String(user._id),
    buyerEmail: user.email,
    product: cart.product,
    productCoverImageUrl: cart.productCoverImageUrl,
    priceRange: cart.price,
    quantity: cart.quantity,
    description: cart.description,
    requestedDeadline: cart.requestedDeadline,
    briefFiles: cart.files.map(f => ({ id: f.id, name: f.name })),
    status: 'waiting',
  });

  cart.state = 'submitted';
  cart.orderId = String(order._id);
  cart.version += 1;
  await cart.save();
  return order;
}

// GET /api/cart -> draft milik buyer yang sedang login
router.get('/', async (req, res) => {
  try {
    const items = await Cart.find({ buyerId: req.user.id, state: 'draft' }).sort({ createdAt: -1 });
    res.json(items.map(i => ({ ...i.toObject(), id: i.key })));
  } catch (err) {
    fail(res, err);
  }
});

// POST /api/cart/:mode/:key  (mode: new = simpan draft, direct = langsung kirim)
router.post('/:mode/:key', async (req, res, next) => {
  const { mode, key } = req.params;
  if (!['new', 'direct'].includes(mode)) return next();
  try {
    if (!/^[A-Za-z0-9-]{8,64}$/.test(key)) throw bad('Kunci tidak valid');
    const buyerId = req.user.id;

    // Kirim ulang / klik dua kali dengan key yang sama: jangan buat duplikat
    let cart = await Cart.findOne({ buyerId, key });
    if (cart && cart.state === 'submitted') {
      return res.json(await Order.findById(cart.orderId));
    }

    if (!cart) {
      const draft = readDraft(req.body);
      const files = await saveFiles(req.body.files, buyerId);
      cart = await Cart.create({ ...draft, key, buyerId, files });
    }

    if (mode === 'new') return res.status(201).json({ ...cart.toObject(), id: key });

    const order = await createOrderFromCart(cart, buyerId);
    res.status(201).json(order);
  } catch (err) {
    fail(res, err);
  }
});

// POST /api/cart/:id/submit -> kirim draft dari keranjang jadi order
router.post('/:id/submit', async (req, res) => {
  try {
    const cart = await Cart.findOne({ buyerId: req.user.id, key: req.params.id });
    if (!cart) return res.status(404).json({ message: 'Item keranjang tidak ditemukan' });

    // Sudah pernah dikirim: kembalikan order yang sama, jangan buat ganda
    if (cart.state === 'submitted') return res.json(await Order.findById(cart.orderId));

    if (Number(req.body.version) !== cart.version) {
      return res.status(409).json({ message: 'Item sudah berubah, muat ulang keranjang' });
    }

    const order = await createOrderFromCart(cart, req.user.id);
    res.status(201).json(order);
  } catch (err) {
    fail(res, err);
  }
});

// PUT /api/cart/:id -> simpan perubahan Edit Brief
router.put('/:id', async (req, res) => {
  try {
    const cart = await Cart.findOne({ buyerId: req.user.id, key: req.params.id, state: 'draft' });
    if (!cart) return res.status(404).json({ message: 'Item keranjang tidak ditemukan' });
    if (Number(req.body.version) !== cart.version) {
      return res.status(409).json({ message: 'Item sudah berubah, muat ulang keranjang' });
    }

    const draft = readDraft(req.body);
    const oldIds = cart.files.map(f => f.id);
    const newFiles = req.body.files === undefined
      ? cart.files
      : await saveFiles(req.body.files, req.user.id);

    Object.assign(cart, draft);
    cart.files = newFiles;
    cart.version += 1;
    await cart.save();

    // Lampiran lama baru dihapus setelah penyimpanan berhasil
    if (req.body.files !== undefined) {
      await CartFile.deleteMany({ buyerId: req.user.id, fileId: { $in: oldIds } });
    }
    res.json({ ...cart.toObject(), id: cart.key });
  } catch (err) {
    fail(res, err);
  }
});

// DELETE /api/cart/:id?version=  -> hapus draft (tong sampah)
router.delete('/:id', async (req, res) => {
  try {
    const cart = await Cart.findOne({ buyerId: req.user.id, key: req.params.id, state: 'draft' });
    if (!cart) return res.status(404).json({ message: 'Item keranjang tidak ditemukan' });
    if (req.query.version && Number(req.query.version) !== cart.version) {
      return res.status(409).json({ message: 'Item sudah berubah, muat ulang keranjang' });
    }
    await CartFile.deleteMany({ buyerId: req.user.id, fileId: { $in: cart.files.map(f => f.id) } });
    await cart.deleteOne();
    res.status(204).end();
  } catch (err) {
    fail(res, err);
  }
});


module.exports = router;