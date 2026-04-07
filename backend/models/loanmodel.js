
const mongoose = require("mongoose");

const LoanSchema = new mongoose.Schema({
  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 1000,
    max: 10000000
  },
  interestRate: {
    type: Number,
    required: true,
    default: 0.12
  },
  tenureMonths: {
    type: Number,
    required: true,
    min: 1,
    max: 60
  },
  status: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED", "ACTIVE", "CLOSED"],
    default: "PENDING"
  },
  monthlyPayment: Number,
  totalPayable: Number,
  paidAmount: {
    type: Number,
    default: 0
  },
  purpose: String,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  approvedAt: Date,
  repayments: [{
    date: Date,
    amount: Number,
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction"
    }
  }]
}, { timestamps: true });

module.exports = mongoose.model("Loan", LoanSchema);