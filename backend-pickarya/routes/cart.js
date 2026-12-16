const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const authMiddleware = require('../Middleware/authmiddleware');

router.use(authMiddleware);

// Keranjang hanya untuk buyer
router.use((req, res, next) => {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ message: 'Hanya buyer yang bisa memakai keranjang' });
  }
  next();
});

// GET /api/cart -> draft milik buyer yang sedang login
router.get('/', async (req, res) => {
  try {
    const items = await Cart.find({ buyerId: req.user.id, state: 'draft' }).sort({ createdAt: -1 });
    res.json(items.map(i => ({ ...i.toObject(), id: i.key })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;