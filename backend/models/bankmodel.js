
const mongoose = require("mongoose");

const BankSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    default: "My Bank"
  },
  code: {
    type: String,
    required: true,
    unique: true
  },
  swiftCode: String,
  totalAssets: {
    type: Number,
    default: 0
  },
  interestRate: {
    type: Number,
    default: 0.05  
  },
  transactionFee: {
    type: Number,
    default: 0  
  },
  currency: {
    type: String,
    default: "PKR"
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model("Bank", BankSchema);