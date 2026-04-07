
const mongoose = require("mongoose");

const CardSchema = new mongoose.Schema({
  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    required: true
  },
  cardNumber: {
    type: String,
    required: true,
    unique: true
  },
  cardType: {
    type: String,
    enum: ["DEBIT", "CREDIT", "PREPAID"],
    required: true
  },
  expiryDate: {
    type: Date,
    required: true
  },
  cvv: {
    type: String,
    required: true,
    select: false
  },
  status: {
    type: String,
    enum: ["ACTIVE", "BLOCKED", "EXPIRED", "CANCELLED"],
    default: "ACTIVE"
  },
  dailyLimit: {
    type: Number,
    default: 50000
  },
  monthlyLimit: {
    type: Number,
    default: 500000
  },
  issuedAt: {
    type: Date,
    default: Date.now
  },
  blockedReason: String
}, { timestamps: true });

module.exports = mongoose.model("Card", CardSchema);