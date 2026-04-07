const jwt = require("jsonwebtoken")
const dotenv = require("dotenv")
const User = require("../models/usermodel")
dotenv.config()

async function Authmiddleware(req, res, next) {
    try {
        const token = req.cookies?.token || req.headers.authorization?.split(" ")[1]

        if (!token) {
            return res.status(401).json({ message: "Token not found. Unauthorized" })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        const user = await User.findById(decoded.userid) 

        if (!user) {
            return res.status(401).json({ message: "User not found" })
        }

        req.user = user
        next()

    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" })
    }
}

async function SystemAuthmiddleware(req, res, next) {
    try {
        const token = req.cookies?.token || req.headers.authorization?.split(" ")[1]

        if (!token) {
            return res.status(401).json({ message: "Token not found. Unauthorized" })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        const user = await User.findById(decoded.userid).select("+SystemUser")  

        if (!user) {
            return res.status(401).json({ message: "User not found" })
        }

        if (!user.SystemUser) {
            return res.status(403).json({ message: "Only system users can access this route" })
        }

        req.user = user
        next()

    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" })
    }
}

module.exports = { Authmiddleware, SystemAuthmiddleware }