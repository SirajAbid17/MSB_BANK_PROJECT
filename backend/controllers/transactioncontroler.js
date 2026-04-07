const mongoose = require("mongoose");
const Account = require("../models/accountmodel");
const Transaction = require("../models/transactionmodel");
const Ledger = require("../models/ledgermodel");
const User = require("../models/usermodel");


const CreateTransaction = async (req, res) => {
  const { fromaccount, toaccount, amount, idempotencykey } = req.body;

  if (!fromaccount || !toaccount || !amount || !idempotencykey) {
    return res.status(400).json({
      success: false,
      message: "fromaccount, toaccount, amount and idempotencykey are required"
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
   
    const fromuser = await Account.findOne({ _id: fromaccount });
    const touser = await Account.findOne({ _id: toaccount });

    if (!fromuser || !touser) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: "Invalid fromaccount or toaccount"
      });
    }

    
    const existingTransaction = await Transaction.findOne({ idempotencykey });
    
    if (existingTransaction) {
      await session.abortTransaction();
      session.endSession();
      
      const statusMessages = {
        "SUCCESS": "Transaction Already Processed",
        "PENDING": "Transaction processing",
        "FAILED": "Transaction FAILED",
        "REVERSED": "Transaction REVERSED"
      };
      
      return res.status(400).json({
        success: false,
        message: statusMessages[existingTransaction.status] || "Transaction already exists",
        transaction: existingTransaction
      });
    }

   
    if (fromuser.status !== "ACTIVE" || touser.status !== "ACTIVE") {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: "Both fromaccount and toaccount must be active"
      });
    }

   
    const balance = await fromuser.getBalance();
    
    if (balance < amount) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: `Insufficient Balance. Current Balance ${balance}, Requested amount is ${amount}`
      });
    }

    
    const transaction = await Transaction.create([{
      fromaccount,
      toaccount,
      amount,
      idempotencykey,
      status: "PENDING"
    }], { session, ordered: true });  

 
    await Ledger.create([
      {
        account: fromaccount,
        amount: amount,
        transaction: transaction[0]._id,
        type: "DEBIT"
      },
      {
        account: toaccount,
        amount: amount,
        transaction: transaction[0]._id,
        type: "CREDIT"
      }
    ], { session, ordered: true });  

    
    transaction[0].status = "SUCCESS";
    await transaction[0].save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(201).json({
      success: true,
      message: "Transaction Completed Successfully",
      transaction: transaction[0]
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    
    console.error("Transaction error:", error);
    
    return res.status(500).json({
      success: false,
      message: "Transaction failed",
      error: error.message
    });
  }
};


const FundTransAction = async (req, res) => {
  const { toaccount, amount, idempotencykey } = req.body;

  if (!toaccount || !amount || !idempotencykey) {
    return res.status(400).json({
      success: false,
      message: "toaccount, amount and idempotencykey are required"
    });
  }

  if (!req.user || !req.user.SystemUser) {
    return res.status(403).json({
      success: false,
      message: "Only system users can perform this action"
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
   
    const existingTransaction = await Transaction.findOne({ idempotencykey });
    if (existingTransaction) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: "Transaction already exists with this idempotency key",
        transaction: existingTransaction
      });
    }


    const toUserAccount = await Account.findOne({ _id: toaccount });
    if (!toUserAccount) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: "Target account not found"
      });
    }


    let fromuseraccount = await Account.findOne({ user: req.user._id });
    
  
    if (!fromuseraccount) {
     
      const newAccount = await Account.create([{
        user: req.user._id,
        currency: "PKR",
        status: "ACTIVE"
      }], { session, ordered: true });
      
      fromuseraccount = newAccount[0];
    }

  
    const transaction = await Transaction.create([{
      fromaccount: fromuseraccount._id,
      toaccount,
      amount,
      idempotencykey,
      status: "PENDING"
    }], { session, ordered: true });  

    
    await Ledger.create([
      {
        account: fromuseraccount._id,
        amount: amount,
        transaction: transaction[0]._id,
        type: "DEBIT"
      },
      {
        account: toaccount,
        amount: amount,
        transaction: transaction[0]._id,
        type: "CREDIT"
      }
    ], { session, ordered: true });  

    
    transaction[0].status = "SUCCESS";
    await transaction[0].save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(201).json({
      success: true,
      message: "Funds added successfully!",
      transaction: transaction[0]
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error("Transaction error:", error);
    return res.status(500).json({
      success: false,
      message: "Transaction failed",
      error: error.message
    });
  }
};


const GetUserTransactions = async (req, res) => {
  try {
  
    const userAccounts = await Account.find({ user: req.user._id });
    
    if (!userAccounts || userAccounts.length === 0) {
      return res.status(200).json({
        success: true,
        transactions: [],
        message: "No accounts found"
      });
    }

    const accountIds = userAccounts.map(account => account._id);

  
    const transactions = await Transaction.find({
      $or: [
        { fromaccount: { $in: accountIds } },
        { toaccount: { $in: accountIds } }
      ]
    })
    .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      transactions: transactions,
      count: transactions.length
    });

  } catch (error) {
    console.error("Error fetching user transactions:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch transactions",
      error: error.message
    });
  }
};

const GetTransactionHistory = async (req, res) => {
  const { accountId } = req.params;

  try {
    
    const account = await Account.findOne({ 
      _id: accountId, 
      user: req.user._id 
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Account not found or doesn't belong to you"
      });
    }

    const transactions = await Transaction.find({
      $or: [
        { fromaccount: accountId },
        { toaccount: accountId }
      ]
    })
    .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      transactions: transactions
    });

  } catch (error) {
    console.error("Error fetching transaction history:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch transaction history",
      error: error.message
    });
  }
};

module.exports = { 
  CreateTransaction, 
  FundTransAction,
  GetUserTransactions,
  GetTransactionHistory
};