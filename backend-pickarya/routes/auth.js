const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../Middleware/authmiddleware');
const Artist = require('../models/Artist');
const Order = require('../models/Order');
const Review = require('../models/Review');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// ✅ Sekarang terima artist optional, untuk include data bank
const userResponse = (user, artist = null) => ({
  id: user._id,
  email: user.email,
  username: user.username,
  role: user.role,
  artistLevel: user.artistLevel,
  phone: user.phone || '',
  gender: user.gender || '',
  bankName: artist?.bankName || '',
  bankAccount: artist?.bankAccount || '',
  bankHolder: artist?.bankHolder || '',
});

// POST /api/auth/check-email
router.post('/check-email', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    res.json({ exists: !!user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, password, username, role, artistLevel, phone, bankName, bankAccountNumber } = req.body;

    const emailExists = await User.findOne({ email: email.toLowerCase() });
    if (emailExists) return res.status(400).json({ message: 'Email sudah terdaftar/digunakan' });

    const usernameExists = await User.findOne({ username: username.toLowerCase() });
    if (usernameExists) return res.status(400).json({ message: 'Username sudah digunakan' });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      email: email.toLowerCase(),
      password: hashedPassword,
      username: username.toLowerCase(),
      role,
      artistLevel: artistLevel || null,
      phone: phone || '',
    });

    let artist = null;
    if (role === 'artist') {
      artist = await Artist.create({
        userId: user._id,
        name: username.toLowerCase(),
        rating: 0,
        duration: '',
        tags: [],
        portfolio: [],
        products: [],
        phone: phone || '',
        bankName: bankName || '',
        bankAccount: bankAccountNumber || '',
        level: artistLevel || 'beginner',
      });
    }

    const token = generateToken(user);
    res.status(201).json({ token, user: userResponse(user, artist) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ message: 'Password/email salah' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Password/email salah' });

    // ✅ Ambil data Artist untuk include bank info
    let artist = null;
    if (user.role === 'artist') {
      artist = await Artist.findOne({ userId: user._id });
    }

    const token = generateToken(user);
    res.json({ token, user: userResponse(user, artist) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/me', authMiddleware, async (req, res) => {
  try {
    const { phone, gender, bankName, bankAccount, username } = req.body;
    const userChanges = {};
    const artistChanges = {};
    let newUsername = null;

    if (username !== undefined) {
      const current = await User.findById(req.user.id);
      if (!current) return res.status(404).json({ message: 'Akun tidak ditemukan' });
      const next = String(username).trim().toLowerCase();
      if (next !== current.username) {
        if (!/^[a-z0-9_.]{3,20}$/.test(next)) {
          return res.status(400).json({ message: 'Username harus 3-20 karakter: huruf kecil, angka, titik, atau garis bawah' });
        }
        if (current.usernameChangedAt) {
          const bolehLagi = new Date(current.usernameChangedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
          if (Date.now() < bolehLagi.getTime()) {
            const tgl = bolehLagi.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
            return res.status(400).json({ message: `Username baru bisa diganti lagi mulai ${tgl}` });
          }
        }
        const dipakai = await User.findOne({ username: next, _id: { $ne: req.user.id } });
        if (dipakai) return res.status(400).json({ message: 'Username sudah digunakan' });
        userChanges.username = next;
        userChanges.usernameChangedAt = new Date();
        artistChanges.name = next;
        newUsername = next;
      }
    }

    if (phone !== undefined) {
      const p = String(phone).trim();
      if (!/^\+?\d{8,15}$/.test(p)) {
        return res.status(400).json({ message: 'Nomor WhatsApp tidak valid' });
      }
      userChanges.phone = p;
      artistChanges.phone = p;
    }
    if (gender !== undefined) userChanges.gender = String(gender).slice(0, 20);
    if (bankName !== undefined) artistChanges.bankName = String(bankName).trim().slice(0, 50);
    if (bankAccount !== undefined) {
      const acc = String(bankAccount).trim();
      if (!/^\d{5,30}$/.test(acc)) {
        return res.status(400).json({ message: 'Nomor rekening harus berupa angka' });
      }
      artistChanges.bankAccount = acc;
    }

    const updatedUser = await User.findByIdAndUpdate(req.user.id, userChanges, { new: true });
    if (!updatedUser) return res.status(404).json({ message: 'Akun tidak ditemukan' });

    let artist = null;
    if (updatedUser.role === 'artist') {
      artist = await Artist.findOneAndUpdate({ userId: req.user.id }, artistChanges, { new: true });
    }

    // Samakan nama di pesanan dan ulasan lama
    if (newUsername) {
      const uid = String(req.user.id);
      if (updatedUser.role === 'buyer') {
        await Order.updateMany({ buyerId: uid }, { buyer: newUsername });
        await Review.updateMany({ buyerId: uid }, { buyer: newUsername });
      } else {
        const ids = [uid, ...(artist ? [String(artist._id)] : [])];
        await Order.updateMany({ artistId: { $in: ids } }, { artist: newUsername });
        await Review.updateMany({ artistUserId: uid }, { artist: newUsername });
      }
    }

    res.json({ user: userResponse(updatedUser, artist) });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'Username sudah digunakan' });
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me -> data akun yang sedang login
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

    let artist = null;
    if (user.role === 'artist') {
      artist = await Artist.findOne({ userId: user._id });
    }

    res.json({ user: userResponse(user, artist) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/auth/me -> hapus akun sendiri
router.delete('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (user && user.role === 'artist') {
      await Artist.findOneAndDelete({ userId: req.user.id });
    }
    await User.findByIdAndDelete(req.user.id);
    res.json({ message: 'Akun berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;