const express=require("express")
const { CreateAccount, GetBalance, GetUserAccount } = require("../controllers/accountcontroller")
const { Authmiddleware } = require("../middlewae/Authmiddleware")
const AccountRoute=express.Router()


AccountRoute.post('/',Authmiddleware,CreateAccount)
AccountRoute.get('/balance/:id', Authmiddleware, GetBalance)
AccountRoute.get('/getuser', Authmiddleware, GetUserAccount)


module.exports=AccountRoute