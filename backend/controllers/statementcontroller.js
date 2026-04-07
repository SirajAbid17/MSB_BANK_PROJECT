
const Account = require("../models/accountmodel");
const Ledger = require("../models/ledgermodel");
const PDFDocument = require("pdfkit"); 

const GetStatement = async (req, res) => {
  try {
    const { accountId } = req.params;
    const { fromDate, toDate } = req.query;
    
    const account = await Account.findOne({
      _id: accountId,
      user: req.user._id
    }).populate("user", "name email");
    
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }
    
    const query = { account: accountId };
    
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) query.createdAt.$gte = new Date(fromDate);
      if (toDate) query.createdAt.$lte = new Date(toDate);
    }
    
    const transactions = await Ledger.find(query)
      .populate("transaction")
      .sort({ createdAt: -1 });
    
    const balance = await account.getBalance();
    
    res.json({
      account: {
        id: account._id,
        holder: account.user.name,
        email: account.user.email
      },
      currentBalance: balance,
      fromDate: fromDate || "All time",
      toDate: toDate || "Now",
      transactions: transactions.map(t => ({
        date: t.createdAt,
        type: t.type,
        amount: t.amount,
        description: `Transaction ${t.transaction?._id}`,
        status: t.transaction?.status
      }))
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const DownloadStatementPDF = async (req, res) => {
  try {
    const { accountId } = req.params;
    
    const account = await Account.findOne({
      _id: accountId,
      user: req.user._id
    }).populate("user", "name email");
    
    const transactions = await Ledger.find({ account: accountId })
      .populate("transaction")
      .sort({ createdAt: -1 });
    
    const balance = await account.getBalance();
    
   
    const doc = new PDFDocument();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=statement-${accountId}.pdf`);
    
    doc.pipe(res);
    
    doc.fontSize(20).text("Account Statement", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`Account Holder: ${account.user.name}`);
    doc.text(`Email: ${account.user.email}`);
    doc.text(`Account ID: ${account._id}`);
    doc.text(`Current Balance: PKR ${balance}`);
    doc.moveDown();
    
    doc.text("Transactions:", { underline: true });
    doc.moveDown();
    
    transactions.forEach(t => {
      doc.text(`${t.createdAt.toLocaleDateString()} - ${t.type}: PKR ${t.amount}`);
    });
    
    doc.end();
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { GetStatement, DownloadStatementPDF };