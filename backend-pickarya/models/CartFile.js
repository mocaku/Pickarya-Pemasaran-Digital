const mongoose = require('mongoose');

const cartFileSchema = new mongoose.Schema({
  fileId: { type: String, required: true, unique: true },
  buyerId: { type: String, required: true },
  name: { type: String, required: true },
  mimeType: { type: String, default: 'application/octet-stream' },
  size: { type: Number, required: true },
  data: { type: Buffer, required: true },
}, { timestamps: true });

module.exports = mongoose.model('CartFile', cartFileSchema);