const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  key: { type: String, required: true },            // id item dari frontend (UUID)
  buyerId: { type: String, required: true },
  artistId: { type: String, required: true },
  artistName: { type: String, default: '' },
  product: { type: String, required: true },
  productCoverImageUrl: { type: String, default: '' },
  price: { type: String, default: '' },
  quantity: { type: Number, required: true, min: 1 },
  description: { type: String, required: true },
  requestedDeadline: { type: String, default: '' },
  files: [{ _id: false, id: String, name: String, mimeType: String, size: Number }],
  state: { type: String, enum: ['draft', 'submitted'], default: 'draft' },
  orderId: { type: String, default: null },
  version: { type: Number, default: 1 },
}, { timestamps: true });

cartSchema.index({ buyerId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('Cart', cartSchema);