const mongoose = require("mongoose")

const transactionSchema = new mongoose.Schema({
  fromaccount:{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    required: [true, "Transaction must be associated with a from account"],
    index: true
  },

  toaccount:{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    required: [true, "Transaction must be associated with a to account"],
    index: true
  },

  status:{
    type: String,
    enum: {
      values: ["PENDING", "SUCCESS", "FAILED", "REVERSED"],
      message: "Status must be either PENDING, SUCCESS, FAILED or REVERSED"
    },
    default: "PENDING"
  },

  amount:{
    type: Number,
    required: [true, "Amount is required"],
    min: [1, "Amount must be greater than 0"]
  },

  idempotencykey:{
    type: String,
    required: [true, "idempotencykey is required for creating a transaction"],
    unique: true,
    index: true
  }

},{ timestamps: true })

const Transaction = mongoose.model("Transaction", transactionSchema)

module.exports = Transaction