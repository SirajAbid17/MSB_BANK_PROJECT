const mongoose = require("mongoose")
const Ledger = require("./ledgermodel")

const AccountSchema = new mongoose.Schema({

  user:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"User",
    required:[true,"Account must be associated with a user"],
    index:true
  },

  status:{
    type:String,
    enum:{
      values:["ACTIVE","FROZEN","CLOSED"],
      message:"Status can be either ACTIVE, FROZEN or CLOSED"
    },
    default:"ACTIVE"
  },

  currency:{
    type:String,
    required:[true,"Currency is required for creating an account"],
    default:"PKR"
  },

  

},{timestamps:true})



AccountSchema.index({user:1,status:1})

AccountSchema.methods.getBalance=async function() {
  const balancedata=await Ledger.aggregate([
    {$match:{
      account:this._id
    }},
   {
  $group: {
    _id: null,
    totalDebits: {
      $sum: { $cond: [{ $eq: ["$type", "DEBIT"] }, "$amount", 0] }
    },
    totalCredits: {
      $sum: { $cond: [{ $eq: ["$type", "CREDIT"] }, "$amount", 0] }
    }
  },

    },

   {
  $project: {
    _id: 0,
    balance: { $subtract: ["$totalCredits", "$totalDebits"] }
  }}
  ])

  if(balancedata.length===0){
    return 0
  }
  return balancedata[0].balance
}

const Account = mongoose.model("Account",AccountSchema)



module.exports = Account