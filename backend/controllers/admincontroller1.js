const User = require("../models/usermodel");
const Account = require("../models/accountmodel");
const Transaction = require("../models/transactionmodel");
const Ledger = require("../models/ledgermodel");
const Loan = require("../models/loanmodel");
const Card = require("../models/cardmodel");
const mongoose = require("mongoose");


const calculateTotalBalance = async (accounts) => {
  let total = 0;
  for (const account of accounts) {
    const balance = await account.getBalance();
    total += balance;
  }
  return total;
};


const getAccountsWithBalance = async (accounts) => {
  const accountsWithBalance = [];
  for (const account of accounts) {
    const balance = await account.getBalance();
    accountsWithBalance.push({
      id: account._id,
      status: account.status,
      currency: account.currency,
      balance: balance
    });
  }
  return accountsWithBalance;
};


const GetAllUsers = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    
    const users = await User.find()
      .select("-password")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });
    
    const totalUsers = await User.countDocuments();
  
    const usersWithAccounts = [];
    for (const user of users) {
      const accounts = await Account.find({ user: user._id });
      const accountsWithBalance = await getAccountsWithBalance(accounts);
      const totalBalance = await calculateTotalBalance(accounts);
      
      const loans = await Loan.find({ 
        account: { $in: accounts.map(a => a._id) },
        status: { $in: ["ACTIVE", "APPROVED"] }
      });
      
      const totalLoanAmount = loans.reduce((sum, loan) => sum + loan.amount, 0);
      const totalLoanPaid = loans.reduce((sum, loan) => sum + loan.paidAmount, 0);
      
      usersWithAccounts.push({
        _id: user._id,
        name: user.name,
        email: user.email,
        mobileNumber: user.mobileNumber,
        createdAt: user.createdAt,
        accounts: accountsWithBalance,
        totalBalance,
        totalLoans: loans.length,
        totalLoanAmount,
        totalLoanPaid
      });
    }
    
    res.json({
      success: true,
      users: usersWithAccounts,
      pagination: {
        page,
        limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit)
      }
    });
    
  } catch (error) {
    console.error("GetAllUsers Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const GetUserDetails = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { userId } = req.params;
    
    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    

    const accounts = await Account.find({ user: userId });
    
  
    const accountsWithBalance = [];
    let totalBalance = 0;
    for (const account of accounts) {
      const balance = await account.getBalance();
      totalBalance += balance;
      accountsWithBalance.push({
        ...account.toObject(),
        balance: balance
      });
    }
    

    const loans = await Loan.find({
      account: { $in: accounts.map(a => a._id) }
    }).sort({ createdAt: -1 });
    

    const transactionIds = await Ledger.find({
      account: { $in: accounts.map(a => a._id) }
    }).distinct("transaction");
    
    const transactions = await Transaction.find({
      _id: { $in: transactionIds }
    }).sort({ createdAt: -1 }).limit(50);
    

    const cards = await Card.find({
      account: { $in: accounts.map(a => a._id) }
    });
    
    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobileNumber: user.mobileNumber,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        isSystemUser: user.SystemUser || false
      },
      accounts: accountsWithBalance,
      totalBalance,
      loans,
      transactions: transactions.map(t => ({
        _id: t._id,
        amount: t.amount,
        status: t.status,
        createdAt: t.createdAt
      })),
      cards,
      stats: {
        totalAccounts: accounts.length,
        totalLoans: loans.length,
        activeLoans: loans.filter(l => l.status === "ACTIVE").length,
        totalCards: cards.length,
        activeCards: cards.filter(c => c.status === "ACTIVE").length
      }
    });
    
  } catch (error) {
    console.error("GetUserDetails Error:", error);
    res.status(500).json({ error: error.message });
  }
};

const UpdateUserStatus = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { userId } = req.params;
    const { action, reason } = req.body;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
  
    const accounts = await Account.find({ user: userId });
    
    for (const account of accounts) {
      account.status = action === "BLOCK" ? "FROZEN" : "ACTIVE";
      await account.save();
    }
    
    res.json({
      success: true,
      message: `User ${action === "BLOCK" ? "blocked" : "unblocked"} successfully`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      },
      accountsUpdated: accounts.length
    });
    
  } catch (error) {
    console.error("UpdateUserStatus Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const GetSystemStats = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    

    const totalUsers = await User.countDocuments();
    const totalAccounts = await Account.countDocuments();
    const totalCards = await Card.countDocuments();
    
   
    const accountStatus = await Account.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    
  
    const transactionStats = await Transaction.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }
      }
    ]);
    
    const totalTransactions = await Transaction.countDocuments();
    const totalTransactionVolume = await Transaction.aggregate([
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    
  
    const loanStats = await Loan.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalPaid: { $sum: "$paidAmount" }
        }
      }
    ]);
    
    const totalLoans = await Loan.countDocuments();
    const totalLoanAmount = await Loan.aggregate([
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    
   
    const ledgerStats = await Ledger.aggregate([
      { $group: { _id: "$type", total: { $sum: "$amount" } } }
    ]);
    
    const totalDebits = ledgerStats.find(t => t._id === "DEBIT")?.total || 0;
    const totalCredits = ledgerStats.find(t => t._id === "CREDIT")?.total || 0;
    const netBalance = totalCredits - totalDebits;
    
    
    const recentTransactions = await Transaction.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("fromaccount", "user")
      .populate("toaccount", "user");
    
    const recentUsers = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(10);
    
   
    const cardStats = await Card.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    
    res.json({
      success: true,
      overview: {
        totalUsers,
        totalAccounts,
        totalCards,
        totalLoans,
        totalTransactions,
        totalTransactionVolume: totalTransactionVolume[0]?.total || 0,
        totalLoanAmount: totalLoanAmount[0]?.total || 0,
        totalDebits,
        totalCredits,
        netBalance
      },
      accountStatus,
      transactionStats,
      loanStats,
      cardStats,
      recentTransactions: recentTransactions.map(t => ({
        _id: t._id,
        amount: t.amount,
        status: t.status,
        createdAt: t.createdAt
      })),
      recentUsers
    });
    
  } catch (error) {
    console.error("GetSystemStats Error:", error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = { 
  GetAllUsers,
  GetUserDetails,
  UpdateUserStatus,
  GetSystemStats
};