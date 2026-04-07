const Loan = require("../models/loanmodel");
const Account = require("../models/accountmodel");
const Transaction = require("../models/transactionmodel");
const Ledger = require("../models/ledgermodel");
const User = require("../models/usermodel");
const mongoose = require("mongoose");


const ApplyForLoan = async (req, res) => {
  try {
    const { accountId, amount, tenureMonths, purpose } = req.body;

    if (!accountId || !amount || !tenureMonths) {
      return res.status(400).json({
        message: "accountId, amount and tenureMonths are required"
      });
    }

   
    const account = await Account.findOne({
      _id: accountId,
      user: req.user._id
    });

    if (!account) {
      return res.status(404).json({
        message: "Account not found or doesn't belong to you"
      });
    }

  
    if (account.status !== "ACTIVE") {
      return res.status(400).json({
        message: "Account is not active"
      });
    }

    if (amount < 1000) {
      return res.status(400).json({
        message: "Minimum loan amount is 1000 PKR"
      });
    }

    if (amount > 10000000) {
      return res.status(400).json({
        message: "Maximum loan amount is 10,000,000 PKR"
      });
    }

    if (tenureMonths < 1 || tenureMonths > 60) {
      return res.status(400).json({
        message: "Tenure must be between 1 and 60 months"
      });
    }


    const existingLoan = await Loan.findOne({
      account: accountId,
      status: { $in: ["PENDING", "APPROVED", "ACTIVE"] }
    });

    if (existingLoan) {
      return res.status(400).json({
        message: `You already have a ${existingLoan.status.toLowerCase()} loan`,
        existingLoan
      });
    }

   
    const interestRate = 0.12;
    const monthlyRate = interestRate / 12;
    
 
    const monthlyPayment = Math.round(
      (amount * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / 
      (Math.pow(1 + monthlyRate, tenureMonths) - 1)
    );
    
    const totalPayable = monthlyPayment * tenureMonths;

   
    const loan = await Loan.create({
      account: accountId,
      amount,
      interestRate,
      tenureMonths,
      purpose: purpose || "Personal Loan",
      monthlyPayment,
      totalPayable,
      status: "PENDING"
    });

    res.status(201).json({
      message: "Loan application submitted successfully",
      loan: {
        _id: loan._id,
        amount: loan.amount,
        interestRate: loan.interestRate,
        tenureMonths: loan.tenureMonths,
        monthlyPayment: loan.monthlyPayment,
        totalPayable: loan.totalPayable,
        status: loan.status,
        purpose: loan.purpose,
        appliedAt: loan.createdAt
      }
    });

  } catch (error) {
    console.error("ApplyForLoan Error:", error);
    res.status(500).json({
      message: "Failed to apply for loan",
      error: error.message
    });
  }
};

const GetUserLoans = async (req, res) => {
  try {
    
    const accounts = await Account.find({ user: req.user._id });
    const accountIds = accounts.map(acc => acc._id);

   
    const loans = await Loan.find({ 
      account: { $in: accountIds } 
    })
    .populate('account', 'accountNumber currency')
    .sort({ createdAt: -1 });

  
    const formattedLoans = loans.map(loan => ({
      _id: loan._id,
      amount: loan.amount,
      interestRate: loan.interestRate,
      tenureMonths: loan.tenureMonths,
      monthlyPayment: loan.monthlyPayment,
      totalPayable: loan.totalPayable,
      paidAmount: loan.paidAmount,
      status: loan.status,
      purpose: loan.purpose,
      appliedAt: loan.createdAt,
      approvedAt: loan.approvedAt,
      account: {
        id: loan.account._id,
        number: loan.account.accountNumber,
        currency: loan.account.currency
      }
    }));

    res.status(200).json({
      loans: formattedLoans
    });

  } catch (error) {
    console.error("GetUserLoans Error:", error);
    res.status(500).json({
      message: "Failed to get loans",
      error: error.message
    });
  }
};

const GetLoanDetails = async (req, res) => {
  try {
    const { loanId } = req.params;

    const loan = await Loan.findById(loanId)
      .populate('account')
      .populate('approvedBy', 'name email')
      .populate('repayments.transactionId');

    if (!loan) {
      return res.status(404).json({
        message: "Loan not found"
      });
    }

    const account = await Account.findOne({
      _id: loan.account._id,
      user: req.user._id
    });

    if (!account && !req.user.SystemUser) {
      return res.status(403).json({
        message: "You don't have permission to view this loan"
      });
    }

    res.status(200).json({
      loan: {
        _id: loan._id,
        amount: loan.amount,
        interestRate: loan.interestRate,
        tenureMonths: loan.tenureMonths,
        monthlyPayment: loan.monthlyPayment,
        totalPayable: loan.totalPayable,
        paidAmount: loan.paidAmount,
        status: loan.status,
        purpose: loan.purpose,
        appliedAt: loan.createdAt,
        approvedAt: loan.approvedAt,
        approvedBy: loan.approvedBy ? {
          name: loan.approvedBy.name,
          email: loan.approvedBy.email
        } : null,
        account: {
          id: loan.account._id,
          number: loan.account.accountNumber,
          currency: loan.account.currency
        },
        repayments: loan.repayments
      }
    });

  } catch (error) {
    console.error("GetLoanDetails Error:", error);
    res.status(500).json({
      message: "Failed to get loan details",
      error: error.message
    });
  }
};

const ApproveLoan = async (req, res) => {
  try {
    const { loanId } = req.params;

    
    const loan = await Loan.findById(loanId).populate("account");
    
    if (!loan) {
      return res.status(404).json({
        message: "Loan not found"
      });
    }

    if (loan.status !== "PENDING") {
      return res.status(400).json({
        message: `Loan is already ${loan.status}`
      });
    }

    const systemAccount = await Account.findOne({ 
      user: req.user._id 
    });

    if (!systemAccount) {
      return res.status(404).json({
        message: "System account not found"
      });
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

     
      const user = await User.findById(loan.account.user);

      res.status(200).json({
        message: "Loan approved successfully",
        loan: {
          _id: loan._id,
          amount: loan.amount,
          status: loan.status,
          approvedBy: req.user.name,
          approvedAt: loan.approvedAt,
          borrower: {
            name: user?.name,
            email: user?.email
          },
          transaction: {
            id: transaction[0]._id,
            amount: transaction[0].amount
          }
        }
      });

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }

  } catch (error) {
    console.error("ApproveLoan Error:", error);
    res.status(500).json({
      message: "Failed to approve loan",
      error: error.message
    });
  }
};

module.exports = { 
  ApplyForLoan, 
  GetUserLoans,
  GetLoanDetails,
  ApproveLoan 
};