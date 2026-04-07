
const express = require("express");
const { Authmiddleware } = require("../middlewae/Authmiddleware");
const {
  AIChat,
  FinancialAdvisor,
  AnalyzeTransactions,
  CheckLoanEligibility
} = require("../controllers/aimodelcontroller");

const router = express.Router();


router.post("/chat", AIChat);


router.post("/financial-advisor", Authmiddleware, FinancialAdvisor);
router.post("/analyze-transactions", Authmiddleware, AnalyzeTransactions);
router.post("/check-eligibility", Authmiddleware, CheckLoanEligibility);

module.exports = router;