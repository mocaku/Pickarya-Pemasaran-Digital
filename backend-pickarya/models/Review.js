const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true }, // unique = 1 pesanan hanya 1 ulasan
  buyerId: { type: String, required: true },
  buyer: { type: String, default: '' },
  artistId: { type: String, default: '' },
  artistUserId: { type: String, default: '' },
  artist: { type: String, default: '' },
  product: { type: String, default: '' },
  stars: { type: Number, required: true, min: 1, max: 5 },
  text: { type: String, default: '', maxlength: 2000 },
  image: { type: String, default: '' },
  reply: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);