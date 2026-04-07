const express = require("express");
const { 
  CreateTransaction, 
  FundTransAction,
  GetUserTransactions,
  GetTransactionHistory
} = require("../controllers/transactioncontroler");
const { Authmiddleware, SystemAuthmiddleware } = require("../middlewae/Authmiddleware");

const TransactionRoute = express.Router();

TransactionRoute.post('/', Authmiddleware, CreateTransaction);
TransactionRoute.get('/user', Authmiddleware, GetUserTransactions);
TransactionRoute.get('/history/:accountId', Authmiddleware, GetTransactionHistory);


TransactionRoute.post('/system', SystemAuthmiddleware, FundTransAction);

module.exports = TransactionRoute;