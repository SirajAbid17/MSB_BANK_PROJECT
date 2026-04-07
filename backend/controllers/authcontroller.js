const User = require("../models/usermodel")
const jwt = require("jsonwebtoken")
const dotenv = require("dotenv")
const { sendregisteremail } = require("../services/email")

dotenv.config()

const Register = async (req, res) => {
    const { email, name, password, mobileNumber } = req.body

    const existuser = await User.findOne({ 
      $or: [{ email: email }, { mobileNumber: mobileNumber }] 
    })

    if (existuser) {
      if (existuser.email === email) {
        return res.status(400).json({
          message: "User with this email already exists",
          status: "failed"
        })
      }
      if (existuser.mobileNumber === mobileNumber) {
        return res.status(400).json({
          message: "User with this mobile number already exists",
          status: "failed"
        })
      }
    }

    const user = await User.create({
        name,
        email,
        password,
        mobileNumber
    })

    const token = jwt.sign({ userid: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: "7d" })
    
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax'
    })
    
    await sendregisteremail(user.email, user.name)
   
    res.status(201).json({
      message: "User Successfully Registered",
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        mobileNumber: user.mobileNumber,
        SystemUser: user.SystemUser 
      }
    })
}

const Login = async (req, res) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email }).select("+password +SystemUser")
    
    if (!user) {
      return res.status(400).json({ message: "Email or password is invalid" })
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(400).json({ message: "Email or password is invalid" })
    }

    const token = jwt.sign({ userid: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: "7d" })
    
    
    res.cookie("token", token, {
      httpOnly: true,
      secure: false,  
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, 
      path: '/' 
    })

    console.log('✅ Login - Cookie set with token');
    console.log('✅ Login - Token expires in 7 days');

    res.status(200).json({
      message: "Login successful",
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        mobileNumber: user.mobileNumber,
        SystemUser: user.SystemUser || false
      }
    })

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: error.message })
  }
}

const Logout = async (req, res) => {
  res.cookie("token", "", {
    httpOnly: true,
    expires: new Date(0),
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  })
  res.status(200).json({ message: "Logged out successfully" })
}


const GetCurrentUser = async (req, res) => {
  try {
    console.log('🔵 GetCurrentUser - Cookies:', req.cookies);
    
    const token = req.cookies?.token
    
    if (!token) {
      console.log('❌ No token found in cookies');
      return res.status(401).json({ message: "Not authenticated" })
    }

    console.log('✅ Token found in cookies');

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
    console.log('✅ Token decoded:', decoded);
    
    const user = await User.findById(decoded.userid).select("-password")
    
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    res.status(200).json({
      _id: user._id,
      email: user.email,
      name: user.name,
      mobileNumber: user.mobileNumber,
      SystemUser: user.SystemUser || false
    })

  } catch (error) {
    console.error('GetCurrentUser error:', error);
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: "Invalid token" })
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: "Token expired" })
    }
    res.status(500).json({ message: error.message })
  }
}

module.exports = { Register, Login, Logout, GetCurrentUser }