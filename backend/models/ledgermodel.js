const mongoose = require("mongoose")

const LedgerSchema = new mongoose.Schema({

  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    required: [true, "Ledger must be associated with an account"],
    index: true,
    immutable: true
  },

  amount: {
    type: Number,
    required: [true, "Amount is required"],
    min: [0, "Amount must be greater than 0"],
    immutable: true
  },

  transaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Transaction",
    required: [true, "Ledger entry must be associated with a transaction"],
    index: true,
    immutable: true
  },

  type: {
    type: String,
    enum: {
      values: ["DEBIT", "CREDIT"],
      message: "Type must be either DEBIT or CREDIT"
    },
    required: true,
    immutable: true
  }

}, { timestamps: true })


function PreventLedgerModification(next) {
  next(new Error("Ledger entries cannot be modified or deleted"))
}

LedgerSchema.pre('findOneAndUpdate', PreventLedgerModification)
LedgerSchema.pre('updateOne', PreventLedgerModification)
LedgerSchema.pre('deleteOne', PreventLedgerModification)
LedgerSchema.pre('remove', PreventLedgerModification)
LedgerSchema.pre('deleteMany', PreventLedgerModification)
LedgerSchema.pre('UpdateMany', PreventLedgerModification)
LedgerSchema.pre('findOneAndDelete', PreventLedgerModification)
LedgerSchema.pre('findOneAndReplace', PreventLedgerModification)

const Ledger = mongoose.model("Ledger", LedgerSchema)

module.exports = Ledger