const express = require('express');
const router = express.Router();
const Artist = require('../models/Artist');
const authMiddleware = require('../Middleware/authmiddleware');

const isOwner = async (req, res, next) => {

  try {
    const artist = await Artist.findById(req.params.id);
    if (!artist) return res.status(404).json({ message: 'Artist tidak ditemukan' });
    if (String(artist.userId) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Ini bukan akun kamu' });
    }
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const PUBLIC_FIELDS = '-bankName -bankAccount -bankHolder -phone';

// GET semua artist yang sudah published      
// // baris 7 (sudah ada)


// GET semua artist yang sudah published
router.get('/', async (req, res) => {
  try {
    const { all } = req.query;
    const filter = all ? {} : { isPublished: true };
    const artists = await Artist.find(filter).select(PUBLIC_FIELDS).sort({ updatedAt: -1 });
    const mapped = artists.map(a => ({
      ...a.toObject(),
      id: String(a._id),
    }));
    
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ HARUS di atas /:id
router.get('/user/:userId', async (req, res) => {
  try {
    const artist = await Artist.findOne({ userId: req.params.userId });
    if (!artist) return res.status(404).json({ message: 'Artist tidak ditemukan' });
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET artist by ID — di bawah /user/:userId
router.get('/:id', async (req, res) => {
  try {
    const artist = await Artist.findById(req.params.id);
    if (!artist) return res.status(404).json({ message: 'Artist tidak ditemukan' });
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT upload/update portfolio
router.put('/:id/portfolio', authMiddleware, isOwner, async (req, res) => {
  try {
    const { title, durationMin, durationMax, pages, products } = req.body;

    const tags = [...new Set(
      (products || []).map(p => {
        const cleanTag = String(p.tag || '').replace('#', '').trim();
        return cleanTag.charAt(0).toUpperCase() + cleanTag.slice(1).toLowerCase();
      })
    )];

    const coverImageUrl = pages?.[0]?.imageUrl || '';

    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      {
        title,
        durationMin,
        durationMax,
        duration: `${durationMin}-${durationMax} hari`,
        portfolioPages: pages,
        coverImageUrl,
        tags,
        products: products || [],
      },
      { new: true }
    );

    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH publish portfolio
router.patch('/:id/publish', authMiddleware, isOwner, async (req, res) => {
  try {
    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      { isPublished: true },
      { new: true }
    );
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH unpublish portfolio
router.patch('/:id/unpublish', authMiddleware, isOwner, async (req, res) => {
  try {
    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      { isPublished: false },
      { new: true }
    );
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
// PATCH clear/reset portfolio (hapus konten tapi tidak hapus dokumen Artist)
router.patch('/:id/clear', authMiddleware, isOwner, async (req, res) => {
  try {
    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      {
        isPublished: false,
        portfolioPages: [],
        products: [],
        tags: [],
        coverImageUrl: '',
        title: '',
      },
      { new: true }
    );
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
// Tambahkan di backend-pickarya/routes/artists.js
// PATCH update profile (phone, bank)
router.patch('/:id/profile', authMiddleware, isOwner, async (req, res) => {
  try {
    const { phone, bankName, bankAccount, bankHolder } = req.body;

    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      { phone, bankName, bankAccount, bankHolder },
      { new: true }
    );

    if (!artist) return res.status(404).json({ message: 'Artist tidak ditemukan' });
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// PATCH update profile photo
router.patch('/:id/photo', authMiddleware, isOwner, async (req, res) => {
  try {
    const { profilePhotoUrl } = req.body;
    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      { profilePhotoUrl },
      { new: true }
    );
    res.json(artist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/artists/:id/accepting -> artist membuka/menutup penerimaan pesanan
router.patch('/:id/accepting', authMiddleware, isOwner, async (req, res) => {
  try {
    if (typeof req.body.acceptingOrders !== 'boolean') {
      return res.status(400).json({ message: 'acceptingOrders harus true atau false' });
    }
    const artist = await Artist.findByIdAndUpdate(
      req.params.id,
      { acceptingOrders: req.body.acceptingOrders },
      { new: true }
    );
    res.json({ acceptingOrders: artist.acceptingOrders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;