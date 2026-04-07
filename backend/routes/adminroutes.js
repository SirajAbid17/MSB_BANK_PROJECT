const express = require("express");
const { SystemAuthmiddleware } = require("../middlewae/Authmiddleware");
const { 
  GetAllUsers,
  GetUserDetails,
  UpdateUserStatus,
  GetSystemStats
} = require("../controllers/admincontroller1");
const {
  GetTransactionAnalytics,
  GetLoanAnalytics,
  AdminApproveLoan,
  GetAllTransactions
} = require("../controllers/admincontroller2");
const {
  GetSystemHealth,
  MakeSystemUser,
  GetCardAnalytics,
  SearchUsers,
  GetDailyReport,
  GetRevenueReport
} = require("../controllers/admincontroller3");

const router = express.Router();

router.use(SystemAuthmiddleware);
router.get("/stats", GetSystemStats);
router.get("/health", GetSystemHealth);

router.get("/users", GetAllUsers);
router.get("/users/search", SearchUsers);
router.get("/users/:userId", GetUserDetails);
router.put("/users/:userId/status", UpdateUserStatus);
router.put("/users/:userId/make-admin", MakeSystemUser);

router.get("/transactions", GetAllTransactions);
router.get("/analytics/transactions", GetTransactionAnalytics);

router.get("/analytics/loans", GetLoanAnalytics);
router.put("/loans/:loanId/approve", AdminApproveLoan);

router.get("/analytics/cards", GetCardAnalytics);

router.get("/reports/daily", GetDailyReport);
router.get("/reports/revenue", GetRevenueReport);

module.exports = router;