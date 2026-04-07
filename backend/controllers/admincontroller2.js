const User = require("../models/usermodel");
const Account = require("../models/accountmodel");
const Transaction = require("../models/transactionmodel");
const Ledger = require("../models/ledgermodel");
const Loan = require("../models/loanmodel");
const Card = require("../models/cardmodel");
const mongoose = require("mongoose");

const GetTransactionAnalytics = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { period = "week" } = req.query; 
    
    let dateFormat;
    let groupBy;
    
    switch(period) {
      case "day":
        dateFormat = "%Y-%m-%d %H:00:00";
        groupBy = { hour: { $hour: "$createdAt" } };
        break;
      case "week":
        dateFormat = "%Y-%m-%d";
        groupBy = { day: { $dayOfMonth: "$createdAt" } };
        break;
      case "month":
        dateFormat = "%Y-%m-%d";
        groupBy = { day: { $dayOfMonth: "$createdAt" } };
        break;
      default:
        dateFormat = "%Y-%m-%d";
        groupBy = { day: { $dayOfMonth: "$createdAt" } };
    }
    
    const transactionsByDate = await Transaction.aggregate([
      {
        $group: {
          _id: {
            date: { $dateToString: { format: dateFormat, date: "$createdAt" } }
          },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          successCount: { $sum: { $cond: [{ $eq: ["$status", "SUCCESS"] }, 1, 0] } },
          failedCount: { $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] } }
        }
      },
      { $sort: { "_id.date": 1 } }
    ]);
    
  
    const topUsersByVolume = await Transaction.aggregate([
      {
        $lookup: {
          from: "accounts",
          localField: "fromaccount",
          foreignField: "_id",
          as: "fromAccount"
        }
      },
      { $unwind: "$fromAccount" },
      {
        $group: {
          _id: "$fromAccount.user",
          totalAmount: { $sum: "$amount" },
          transactionCount: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: "$user" },
      {
        $project: {
          userName: "$user.name",
          userEmail: "$user.email",
          totalAmount: 1,
          transactionCount: 1
        }
      }
    ]);
    
    res.json({
      success: true,
      period,
      transactionsByDate,
      topUsersByVolume,
      summary: {
        totalTransactions: transactionsByDate.reduce((sum, t) => sum + t.count, 0),
        totalVolume: transactionsByDate.reduce((sum, t) => sum + t.totalAmount, 0),
        successRate: transactionsByDate.length ? (transactionsByDate.reduce((sum, t) => sum + t.successCount, 0) / 
                     transactionsByDate.reduce((sum, t) => sum + t.count, 0)) * 100 : 0
      }
    });
    
  } catch (error) {
    console.error("GetTransactionAnalytics Error:", error);
    res.status(500).json({ error: error.message });
  }
};

const GetLoanAnalytics = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const loansByStatus = await Loan.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalPaid: { $sum: "$paidAmount" }
        }
      }
    ]);
    
    const loansByMonth = await Loan.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }
      },
      { $sort: { "_id": 1 } }
    ]);
    
    const pendingApprovals = await Loan.find({ status: "PENDING" })
      .populate("account")
      .populate({
        path: "account",
        populate: { path: "user", select: "name email" }
      });
    
    res.json({
      success: true,
      loansByStatus,
      loansByMonth,
      pendingApprovals: pendingApprovals.map(loan => ({
        _id: loan._id,
        amount: loan.amount,
        tenureMonths: loan.tenureMonths,
        purpose: loan.purpose,
        appliedAt: loan.createdAt,
        user: loan.account?.user?.name || "Unknown",
        email: loan.account?.user?.email
      })),
      summary: {
        totalLoans: loansByStatus.reduce((sum, l) => sum + l.count, 0),
        totalLoanAmount: loansByStatus.reduce((sum, l) => sum + l.totalAmount, 0),
        totalPaidAmount: loansByStatus.reduce((sum, l) => sum + l.totalPaid, 0),
        pendingCount: loansByStatus.find(l => l._id === "PENDING")?.count || 0
      }
    });
    
  } catch (error) {
    console.error("GetLoanAnalytics Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const AdminApproveLoan = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const { loanId } = req.params;
    const { action, reason } = req.body; 
    
    const loan = await Loan.findById(loanId).populate("account");
    
    if (!loan) {
      return res.status(404).json({ message: "Loan not found" });
    }
    
    if (loan.status !== "PENDING") {
      return res.status(400).json({ message: `Loan is already ${loan.status}` });
    }
    
    if (action === "APPROVE") {
     
      const systemAccount = await Account.findOne({ user: req.user._id });
      
      if (!systemAccount) {
        return res.status(404).json({ message: "System account not found" });
      }
      
      const session = await mongoose.startSession();
      session.startTransaction();
      
      try {
       
        loan.status = "APPROVED";
        loan.approvedBy = req.user._id;
        loan.approvedAt = new Date();
        await loan.save({ session });
        
        
        const transaction = await Transaction.create([{
          fromaccount: systemAccount._id,
          toaccount: loan.account._id,
          amount: loan.amount,
          idempotencykey: `LOAN_${loan._id}_${Date.now()}`,
          status: "SUCCESS"
        }], { session, ordered: true });
        
      
        await Ledger.create([
          {
            account: systemAccount._id,
            amount: loan.amount,
            transaction: transaction[0]._id,
            type: "DEBIT"
          },
          {
            account: loan.account._id,
            amount: loan.amount,
            transaction: transaction[0]._id,
            type: "CREDIT"
          }
        ], { session, ordered: true });
        
        await session.commitTransaction();
        session.endSession();
        
        res.json({
          success: true,
          message: "Loan approved successfully",
          loan: {
            _id: loan._id,
            amount: loan.amount,
            status: loan.status,
            transactionId: transaction[0]._id
          }
        });
        
      } catch (error) {
        await session.abortTransaction();
        session.endSession();
        throw error;
      }
      
    } else if (action === "REJECT") {
      loan.status = "REJECTED";
      await loan.save();
      
      res.json({
        success: true,
        message: "Loan rejected successfully",
        loan: {
          _id: loan._id,
          amount: loan.amount,
          status: loan.status,
          reason
        }
      });
    } else {
      res.status(400).json({ message: "Invalid action. Use 'APPROVE' or 'REJECT'" });
    }
    
  } catch (error) {
    console.error("AdminApproveLoan Error:", error);
    res.status(500).json({ error: error.message });
  }
};


const GetAllTransactions = async (req, res) => {
  try {
    if (!req.user.SystemUser) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status;
    const fromDate = req.query.fromDate;
    const toDate = req.query.toDate;
    
    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) query.createdAt.$gte = new Date(fromDate);
      if (toDate) query.createdAt.$lte = new Date(toDate);
    }
    
    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("fromaccount", "user")
      .populate("toaccount", "user")
      .populate({
        path: "fromaccount",
        populate: { path: "user", select: "name email" }
      })
      .populate({
        path: "toaccount",
        populate: { path: "user", select: "name email" }
      });
    
    const totalTransactions = await Transaction.countDocuments(query);
    
    res.json({
      success: true,
      transactions: transactions.map(t => ({
        _id: t._id,
        amount: t.amount,
        status: t.status,
        createdAt: t.createdAt,
        fromUser: t.fromaccount?.user?.name || "System",
        fromEmail: t.fromaccount?.user?.email,
        toUser: t.toaccount?.user?.name,
        toEmail: t.toaccount?.user?.email
      })),
      pagination: {
        page,
        limit,
        totalTransactions,
        totalPages: Math.ceil(totalTransactions / limit)
      }
    });
    
  } catch (error) {
    console.error("GetAllTransactions Error:", error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  GetTransactionAnalytics,
  GetLoanAnalytics,
  AdminApproveLoan,
  GetAllTransactions
};