const mongoose = require('mongoose');

const proofFileSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  name: String,
  mimeType: String,
  size: Number,
  data: Buffer,
}, { timestamps: true });

module.exports = mongoose.model('ProofFile', proofFileSchema);