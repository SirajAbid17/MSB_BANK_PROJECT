const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const UserSchema = new mongoose.Schema({

  email:{
    type:String,
    required:[true,'Email is required for creating a user'],
    trim:true,
    lowercase:true,
    unique:true,
    match:[
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      "Please enter a valid email"
    ]
  },

  name:{
    type:String,
    required:[true,"Name is required for creating account"],
    trim:true
  },

  password:{
    type:String,
    required:[true,"Password is required for creating an account"],
    minlength:[6,"Password should contain at least 6 characters"],
    select:false
  },
  
  
  mobileNumber:{
    type:String,
    required:[true,"Mobile number is required for creating an account"],
    trim:true,

  },
  
  SystemUser:{
    type:Boolean,
    default:false,
    immutable:true,
    // select:false
  }

},{timestamps:true})

UserSchema.pre("save", async function() {
  if(!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
})

UserSchema.methods.comparePassword = async function(password){
  return await bcrypt.compare(password, this.password)
}

const User = mongoose.model("User",UserSchema)

module.exports = User