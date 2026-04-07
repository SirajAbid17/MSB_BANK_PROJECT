const User = require("../models/usermodel");
const Account = require("../models/accountmodel");
const Transaction = require("../models/transactionmodel");
const Ledger = require("../models/ledgermodel");
const Loan = require("../models/loanmodel");
const Card = require("../models/cardmodel");
const mongoose = require("mongoose");

const GetSystemHealth = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const dbStatus = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    
    const last24hTransactions = await Transaction.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });
    
    const failedTransactionsLast24h = await Transaction.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      status: "FAILED"
    });
    
    const activeUsers = await Account.countDocuments({ status: "ACTIVE" });
    const blockedUsers = await Account.countDocuments({ status: "FROZEN" });
    
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        name: mongoose.connection.name,
        host: mongoose.connection.host
      },
      performance: {
        last24hTransactions,
        failedTransactionsLast24h,
        failureRate: last24hTransactions ? (failedTransactionsLast24h / last24hTransactions * 100).toFixed(2) : 0
      },
      users: {
        active: activeUsers,
        blocked: blockedUsers,
        total: await User.countDocuments()
      },
      uptime: process.uptime()
    });
    
  } catch (error) {
    console.error("GetSystemHealth Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const MakeSystemUser = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { userId } = req.params;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.SystemUser) {
      return res.status(400).json({ message: "User is already a system user" });
    }
    
    user.SystemUser = true;
    await user.save();
    
    res.json({
      success: true,
      message: "User promoted to system admin",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        isSystemUser: true
      }
    });
    
  } catch (error) {
    console.error("MakeSystemUser Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const GetCardAnalytics = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const cardsByType = await Card.aggregate([
      { $group: { _id: "$cardType", count: { $sum: 1 } } }
    ]);
    
    const cardsByStatus = await Card.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    
    const expiringCards = await Card.find({
      expiryDate: { $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
      status: "ACTIVE"
    }).countDocuments();
    
    res.json({
      success: true,
      cardsByType,
      cardsByStatus,
      expiringCards,
      totalCards: await Card.countDocuments(),
      activeCards: await Card.countDocuments({ status: "ACTIVE" }),
      blockedCards: await Card.countDocuments({ status: "BLOCKED" })
    });
    
  } catch (error) {
    console.error("GetCardAnalytics Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const SearchUsers = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { query } = req.query;
    
    if (!query) {
      return res.status(400).json({ message: "Search query is required" });
    }
    
    const users = await User.find({
      $or: [
        { name: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
        { mobileNumber: { $regex: query, $options: "i" } }
      ]
    })
    .select("-password")
    .limit(20);
    
    res.json({
      success: true,
      users
    });
    
  } catch (error) {
    console.error("SearchUsers Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const GetDailyReport = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { date } = req.query;
    const reportDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(reportDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(reportDate);
    endOfDay.setHours(23, 59, 59, 999);
    

    const transactions = await Transaction.find({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });
    
    const totalVolume = transactions.reduce((sum, t) => sum + t.amount, 0);
    const successCount = transactions.filter(t => t.status === "SUCCESS").length;
    const failedCount = transactions.filter(t => t.status === "FAILED").length;
    
 
    const newUsers = await User.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });
    
   
    const newAccounts = await Account.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });
    
   
    const newLoans = await Loan.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });
    
    res.json({
      success: true,
      date: startOfDay.toISOString().split('T')[0],
      summary: {
        totalTransactions: transactions.length,
        totalVolume,
        successCount,
        failedCount,
        successRate: transactions.length ? (successCount / transactions.length * 100).toFixed(2) : 0,
        newUsers,
        newAccounts,
        newLoans
      }
    });
    
  } catch (error) {
    console.error("GetDailyReport Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const GetRevenueReport = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { fromDate, toDate } = req.query;
    
    let dateFilter = {};
    if (fromDate || toDate) {
      dateFilter.createdAt = {};
      if (fromDate) dateFilter.createdAt.$gte = new Date(fromDate);
      if (toDate) dateFilter.createdAt.$lte = new Date(toDate);
    }
 
    const loans = await Loan.find(dateFilter);
    const interestIncome = loans.reduce((sum, loan) => {
      const interest = loan.totalPayable - loan.amount;
      return sum + interest;
    }, 0);
    
  
    res.json({
      success: true,
      period: {
        from: fromDate || "All time",
        to: toDate || "Now"
      },
      revenue: {
        interestIncome,
        totalRevenue: interestIncome
      }
    });
    
  } catch (error) {
    console.error("GetRevenueReport Error:", error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = { 
  GetSystemHealth,
  MakeSystemUser,
  GetCardAnalytics,
  SearchUsers,
  GetDailyReport,
  GetRevenueReport
};