const Card = require("../models/cardmodel");
const Account = require("../models/accountmodel");

const GenerateCardNumber = () => {
  return Math.random().toString().slice(2, 18).padEnd(16, "0");
};

const GenerateCVV = () => {
  return Math.floor(100 + Math.random() * 900).toString();
};


const RequestCard = async (req, res) => {
  try {
    const { accountId, cardType } = req.body;
    
    const account = await Account.findOne({
      _id: accountId,
      user: req.user._id
    });
    
    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }
    
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 5); 
    
    const card = await Card.create({
      account: accountId,
      cardNumber: GenerateCardNumber(),
      cardType,
      expiryDate,
      cvv: GenerateCVV(),
      status: "ACTIVE",
      dailyLimit: 50000,
      monthlyLimit: 500000
    });
    

    const cardResponse = card.toObject();
    delete cardResponse.cvv;
    
    res.status(201).json({
      success: true,
      message: "Card created successfully",
      card: cardResponse
    });
    
  } catch (error) {
    console.error("Card creation error:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};

const GetUserCards = async (req, res) => {
  try {
   
    const accounts = await Account.find({ user: req.user._id }).distinct("_id");
    
    const cards = await Card.find({ 
      account: { $in: accounts } 
    }).populate('account', 'currency');
    
    res.json({
      success: true,
      cards
    });
    
  } catch (error) {
    console.error("Error fetching cards:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};


const GetCardDetails = async (req, res) => {
  try {
    const { cardId } = req.params;
    
    const card = await Card.findOne({
      _id: cardId,
      account: { $in: await Account.find({ user: req.user._id }).distinct("_id") }
    }).populate('account');
    
    if (!card) {
      return res.status(404).json({ 
        success: false,
        message: "Card not found" 
      });
    }
    
    res.json({
      success: true,
      card
    });
    
  } catch (error) {
    console.error("Error fetching card:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};


const BlockCard = async (req, res) => {
  try {
    const { cardId } = req.params;
    const { reason } = req.body;
    
    const card = await Card.findOne({
      _id: cardId,
      account: { $in: await Account.find({ user: req.user._id }).distinct("_id") }
    });
    
    if (!card) {
      return res.status(404).json({ 
        success: false,
        message: "Card not found" 
      });
    }
    
    card.status = "BLOCKED";
    card.blockedReason = reason;
    await card.save();
    
    res.json({
      success: true,
      message: "Card blocked successfully",
      card
    });
    
  } catch (error) {
    console.error("Error blocking card:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};

const ActivateCard = async (req, res) => {
  try {
    const { cardId } = req.params;
    
    const card = await Card.findOne({
      _id: cardId,
      account: { $in: await Account.find({ user: req.user._id }).distinct("_id") }
    });
    
    if (!card) {
      return res.status(404).json({ 
        success: false,
        message: "Card not found" 
      });
    }
    
    card.status = "ACTIVE";
    card.blockedReason = undefined;
    await card.save();
    
    res.json({
      success: true,
      message: "Card activated successfully",
      card
    });
    
  } catch (error) {
    console.error("Error activating card:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};

const UpdateLimits = async (req, res) => {
  try {
    const { cardId } = req.params;
    const { dailyLimit, monthlyLimit } = req.body;
    
    const card = await Card.findOne({
      _id: cardId,
      account: { $in: await Account.find({ user: req.user._id }).distinct("_id") }
    });
    
    if (!card) {
      return res.status(404).json({ 
        success: false,
        message: "Card not found" 
      });
    }
    
    if (dailyLimit) card.dailyLimit = dailyLimit;
    if (monthlyLimit) card.monthlyLimit = monthlyLimit;
    await card.save();
    
    res.json({
      success: true,
      message: "Limits updated successfully",
      card
    });
    
  } catch (error) {
    console.error("Error updating limits:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};


const ChangePin = async (req, res) => {
  try {
    const { cardId } = req.params;
    const { currentPin, newPin } = req.body;
    
    const card = await Card.findOne({
      _id: cardId,
      account: { $in: await Account.find({ user: req.user._id }).distinct("_id") }
    }).select('+cvv');
    
    if (!card) {
      return res.status(404).json({ 
        success: false,
        message: "Card not found" 
      });
    }
    
    if (card.cvv !== currentPin) { 
      return res.status(400).json({
        success: false,
        message: "Current PIN is incorrect"
      });
    }
    
   
    card.cvv = newPin;
    await card.save();
    
    res.json({
      success: true,
      message: "PIN changed successfully"
    });
    
  } catch (error) {
    console.error("Error changing PIN:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};




const GetCardTransactions = async (req, res) => {
  try {
    const { cardId } = req.params;
   
    const card = await Card.findOne({
      _id: cardId,
      account: { $in: await Account.find({ user: req.user._id }).distinct("_id") }
    });
    
    if (!card) {
      return res.status(404).json({ 
        success: false,
        message: "Card not found" 
      });
    }
    

    const Transaction = require("../models/transactionmodel");
    
    
    const transactions = await Transaction.find({
      $or: [
        { fromaccount: card.account },
        { toaccount: card.account }
      ]
    })
    .sort({ createdAt: -1 })
    .limit(50); 
    
    res.json({
      success: true,
      transactions
    });
    
  } catch (error) {
    console.error("Error fetching card transactions:", error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
};


module.exports = { 
  RequestCard, 
  GetUserCards,
  GetCardDetails,
  BlockCard, 
  ActivateCard,
  UpdateLimits,
  ChangePin,
  GetCardTransactions  
};