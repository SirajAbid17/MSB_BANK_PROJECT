const express = require("express");
const { Authmiddleware, SystemAuthmiddleware } = require("../middlewae/Authmiddleware");
const { 
  ApplyForLoan, 
  ApproveLoan,
  GetUserLoans,        
  GetLoanDetails       
} = require("../controllers/loancontroller");

const router = express.Router();

router.post("/apply", Authmiddleware, ApplyForLoan);

router.get("/user", Authmiddleware, GetUserLoans);

router.get("/:loanId", Authmiddleware, GetLoanDetails);


router.put("/approve/:loanId", SystemAuthmiddleware, ApproveLoan);

module.exports = router;