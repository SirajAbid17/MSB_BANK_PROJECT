const express = require("express");
const { Authmiddleware } = require("../middlewae/Authmiddleware");
const { 
  RequestCard, 
  GetUserCards,
  GetCardDetails,
  BlockCard, 
  ActivateCard,
  UpdateLimits,
  ChangePin,
  GetCardTransactions  
} = require("../controllers/cardcontroller");

const router = express.Router();

router.post("/request", Authmiddleware, RequestCard);
router.get("/user", Authmiddleware, GetUserCards);
router.get("/:cardId", Authmiddleware, GetCardDetails);
router.put("/block/:cardId", Authmiddleware, BlockCard);
router.put("/activate/:cardId", Authmiddleware, ActivateCard);
router.put("/limits/:cardId", Authmiddleware, UpdateLimits);
router.put("/pin/:cardId", Authmiddleware, ChangePin);
router.get("/transactions/:cardId", Authmiddleware, GetCardTransactions);  

module.exports = router;