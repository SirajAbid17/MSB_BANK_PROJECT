const express = require("express")
const { Register, Login, Logout, GetCurrentUser } = require("../controllers/authcontroller")
const AuthRoute = express.Router()

AuthRoute.post('/register', Register)
AuthRoute.post('/login', Login)
AuthRoute.post('/logout', Logout)
AuthRoute.get('/me', GetCurrentUser)  

module.exports = AuthRoute