const mongoose=require("mongoose")
const dotenv=require("dotenv")
dotenv.config()

const DbConnected=async ()=>{
    try {
        await mongoose.connect(process.env.MONGODB_URL)
        console.log("dbconnected successfully!!!")
    } catch (error) {
        console.log(error)
    }
}

module.exports={DbConnected}