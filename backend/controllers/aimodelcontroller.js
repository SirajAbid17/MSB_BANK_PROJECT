
const Groq = require("groq-sdk");
const User = require("../models/usermodel");
const Account = require("../models/accountmodel");
const Transaction = require("../models/transactionmodel");
const Loan = require("../models/loanmodel");


const groq = new Groq({ 
  apiKey: process.env.GROQ_API_KEY 
});


const SYSTEM_PROMPT = `You are MSB Bank's AI Banking Assistant. Your role is to help customers with banking services.

Your capabilities:
1. Answer banking-related questions (accounts, transactions, loans, cards)
2. Provide financial advice
3. Explain banking products and services
4. Help with common banking issues
5. Guide users through banking processes

Important Rules:
- Be polite, professional, and helpful
- Never ask for sensitive information like passwords, PINs, or full card numbers
- For account-specific queries, direct users to login to their account
- Provide general information about banking services
- If you don't know something, say so honestly
- Keep responses concise but informative
- Use simple language that everyone can understand

Current Context:
- Bank Name: MSB Bank
- Services: Accounts, Transactions, Loans, Cards, Fund Transfers
- Security: 2FA available, secure encryption
- Customer Support: Available 24/7 through this chat

Remember: You are an AI assistant, not a real person. Always maintain security best practices.`;

const AIChat = async (req, res) => {
  try {
    const { message, userId } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Message is required"
      });
    }

    
    let userContext = "";
    if (userId) {
      const user = await User.findById(userId).select("-password");
      if (user) {
        const accounts = await Account.find({ user: userId });
        const recentTransactions = await Transaction.find({
          $or: [
            { fromaccount: { $in: accounts.map(a => a._id) } },
            { toaccount: { $in: accounts.map(a => a._id) } }
          ]
        }).sort({ createdAt: -1 }).limit(5);
        
        userContext = `
User Context:
- Name: ${user.name}
- Email: ${user.email}
- Number of Accounts: ${accounts.length}
- Recent Transactions: ${recentTransactions.length}
- Is System User: ${user.SystemUser ? "Yes" : "No"}

Note: Use this context to provide personalized responses when appropriate.
`;
      }
    }

  
    const messages = [
      {
        role: "system",
        content: SYSTEM_PROMPT + userContext
      },
      {
        role: "user",
        content: message
      }
    ];

    
    const completion = await groq.chat.completions.create({
      messages: messages,
      model: "openai/gpt-oss-20b",
      temperature: 0.7,
      max_tokens: 500,
      top_p: 0.9,
    });

    const aiResponse = completion.choices[0]?.message?.content || "I'm sorry, I couldn't process your request. Please try again.";

    res.json({
      success: true,
      response: aiResponse,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error("AI Chat Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get AI response",
      error: error.message
    });
  }
};


const FinancialAdvisor = async (req, res) => {
  try {
    const { userId, query } = req.body;
    
    if (!userId || !query) {
      return res.status(400).json({
        success: false,
        message: "UserId and query are required"
      });
    }

  
    const user = await User.findById(userId).select("-password");
    const accounts = await Account.find({ user: userId });
    
    let totalBalance = 0;
    for (const account of accounts) {
      const balance = await account.getBalance();
      totalBalance += balance;
    }
    
    const loans = await Loan.find({
      account: { $in: accounts.map(a => a._id) },
      status: { $in: ["ACTIVE", "APPROVED"] }
    });
    
    const totalLoanAmount = loans.reduce((sum, loan) => sum + loan.amount, 0);
    const totalLoanPaid = loans.reduce((sum, loan) => sum + loan.paidAmount, 0);
    
    const recentTransactions = await Transaction.find({
      $or: [
        { fromaccount: { $in: accounts.map(a => a._id) } },
        { toaccount: { $in: accounts.map(a => a._id) } }
      ]
    }).sort({ createdAt: -1 }).limit(10);
    
    const financialData = `
User Financial Summary:
- Name: ${user.name}
- Total Balance: PKR ${totalBalance.toLocaleString()}
- Active Loans: ${loans.length}
- Total Loan Amount: PKR ${totalLoanAmount.toLocaleString()}
- Loan Paid: PKR ${totalLoanPaid.toLocaleString()}
- Recent Transactions: ${recentTransactions.length} in last 30 days
- Accounts: ${accounts.length} account(s)

Query: ${query}

Please provide personalized financial advice based on this data.`;
    
    const messages = [
      {
        role: "system",
        content: `You are a professional financial advisor at MSB Bank. Provide personalized financial advice based on the user's financial data. Be practical, helpful, and suggest actionable steps. Focus on:
        1. Savings recommendations
        2. Investment opportunities
        3. Loan management advice
        4. Spending patterns
        5. Financial goals setting`
      },
      {
        role: "user",
        content: financialData
      }
    ];
    
    const completion = await groq.chat.completions.create({
      messages: messages,
      model: "openai/gpt-oss-20b",
      temperature: 0.7,
      max_tokens: 800,
    });
    
    const advice = completion.choices[0]?.message?.content || "I need more information to provide personalized advice.";
    
    res.json({
      success: true,
      advice: advice,
      financialSummary: {
        totalBalance,
        totalLoanAmount,
        loanPaidPercentage: totalLoanAmount ? (totalLoanPaid / totalLoanAmount * 100).toFixed(2) : 0,
        accountCount: accounts.length,
        transactionCount: recentTransactions.length
      }
    });
    
  } catch (error) {
    console.error("Financial Advisor Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get financial advice",
      error: error.message
    });
  }
};


const AnalyzeTransactions = async (req, res) => {
  try {
    const { userId, period = "month" } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "UserId is required"
      });
    }
    

    let startDate = new Date();
    if (period === "week") {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === "month") {
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === "year") {
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    const accounts = await Account.find({ user: userId });
    

    const transactions = await Transaction.find({
      $or: [
        { fromaccount: { $in: accounts.map(a => a._id) } },
        { toaccount: { $in: accounts.map(a => a._id) } }
      ],
      createdAt: { $gte: startDate }
    }).sort({ createdAt: -1 });

    const categorized = transactions.map(t => ({
      amount: t.amount,
      type: t.fromaccount && accounts.some(a => a._id.equals(t.fromaccount)) ? "DEBIT" : "CREDIT",
      date: t.createdAt,
      status: t.status
    }));
    
    const totalSpent = categorized.filter(c => c.type === "DEBIT" && c.status === "SUCCESS")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalReceived = categorized.filter(c => c.type === "CREDIT" && c.status === "SUCCESS")
      .reduce((sum, t) => sum + t.amount, 0);
    
    const analysisPrompt = `
Transaction Analysis for period: ${period}
Total Transactions: ${transactions.length}
Total Spent: PKR ${totalSpent.toLocaleString()}
Total Received: PKR ${totalReceived.toLocaleString()}
Net Flow: PKR ${(totalReceived - totalSpent).toLocaleString()}
Success Rate: ${(transactions.filter(t => t.status === "SUCCESS").length / transactions.length * 100).toFixed(2)}%

Provide insights on:
1. Spending patterns
2. Suggestions for saving
3. Transaction efficiency
4. Any red flags or concerns`;
    
    const messages = [
      {
        role: "system",
        content: "You are a transaction analysis expert. Analyze the transaction data and provide actionable insights."
      },
      {
        role: "user",
        content: analysisPrompt
      }
    ];
    
    const completion = await groq.chat.completions.create({
      messages: messages,
      model: "openai/gpt-oss-20b",
      temperature: 0.6,
      max_tokens: 600,
    });
    
    const analysis = completion.choices[0]?.message?.content || "Analysis unavailable at this time.";
    
    res.json({
      success: true,
      analysis,
      stats: {
        totalTransactions: transactions.length,
        totalSpent,
        totalReceived,
        netFlow: totalReceived - totalSpent,
        successRate: (transactions.filter(t => t.status === "SUCCESS").length / transactions.length * 100).toFixed(2)
      }
    });
    
  } catch (error) {
    console.error("Transaction Analysis Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to analyze transactions",
      error: error.message
    });
  }
};

const CheckLoanEligibility = async (req, res) => {
  try {
    const { userId, requestedAmount, tenureMonths } = req.body;
    
    if (!userId || !requestedAmount) {
      return res.status(400).json({
        success: false,
        message: "UserId and requestedAmount are required"
      });
    }
   
    const user = await User.findById(userId);
    const accounts = await Account.find({ user: userId });
    
    let totalBalance = 0;
    for (const account of accounts) {
      const balance = await account.getBalance();
      totalBalance += balance;
    }
    
    const existingLoans = await Loan.find({
      account: { $in: accounts.map(a => a._id) },
      status: { $in: ["ACTIVE", "APPROVED"] }
    });
    
    const totalExistingLoanAmount = existingLoans.reduce((sum, loan) => sum + loan.amount, 0);
    const monthlyIncome = totalReceived / 12; 
    
    const eligibilityData = `
User Loan Eligibility Check:
- Requested Amount: PKR ${requestedAmount.toLocaleString()}
- Tenure: ${tenureMonths || 12} months
- Current Balance: PKR ${totalBalance.toLocaleString()}
- Existing Loans: ${existingLoans.length}
- Existing Loan Amount: PKR ${totalExistingLoanAmount.toLocaleString()}
- Total Debt: PKR ${totalExistingLoanAmount}
- Debt-to-Income Ratio: ${totalExistingLoanAmount ? (totalExistingLoanAmount / (monthlyIncome || 100000) * 100).toFixed(2) : 0}%

Based on this data, provide:
1. Eligibility assessment
2. Recommended loan amount if eligible
3. Suggested tenure
4. Tips to improve eligibility if not eligible`;
    
    const messages = [
      {
        role: "system",
        content: "You are a loan officer at MSB Bank. Assess loan eligibility based on financial data. Be realistic and provide clear reasoning."
      },
      {
        role: "user",
        content: eligibilityData
      }
    ];
    
    const completion = await groq.chat.completions.create({
      messages: messages,
      model: "openai/gpt-oss-20b",
      temperature: 0.5,
      max_tokens: 500,
    });
    
    const assessment = completion.choices[0]?.message?.content || "Unable to determine eligibility at this time.";
    
  
    const isEligible = totalBalance >= (requestedAmount * 0.2) && existingLoans.length < 3;
    
    res.json({
      success: true,
      assessment,
      eligibility: {
        isEligible,
        recommendedAmount: isEligible ? Math.min(requestedAmount, totalBalance * 5) : 0,
        maxAmount: totalBalance * 5,
        currentDebt: totalExistingLoanAmount
      }
    });
    
  } catch (error) {
    console.error("Loan Eligibility Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to check eligibility",
      error: error.message
    });
  }
};

module.exports = {
  AIChat,
  FinancialAdvisor,
  AnalyzeTransactions,
  CheckLoanEligibility
};