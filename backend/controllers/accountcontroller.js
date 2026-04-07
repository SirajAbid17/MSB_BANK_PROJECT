const Account = require("../models/accountmodel")

const CreateAccount=async(req,res)=>{

    const user=req.user
    const account=await Account.create({
        user:user._id
    })
     res.status(201).json({
      message: "Account created successfully",
      account
    })
}

const GetBalance = async (req, res) => {
  try {
    let account;
    
   
    if (req.params.accountid) {
      account = await Account.findOne({
        _id: req.params.accountid,
        user: req.user._id
      });
    } 
  
    else {
      account = await Account.findOne({ user: req.user._id });
    }
    
    if (!account) {
      return res.status(404).json({
        message: "Account Not Found"
      });
    }
    
    const balance = await account.getBalance();  
    res.status(200).json({
      accountid: account._id,
      balance: balance
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const GetUserAccount=async(req,res)=>{
  const account=await Account.find({
    user:req.user._id
  })
  res.status(200).json({
    account
  })
}

module.exports={CreateAccount,GetBalance,GetUserAccount}