const dotenv = require("dotenv")
dotenv.config()
const nodemailer = require("nodemailer")
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    type: "OAUTH2",
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  }
})
transporter.verify((error, success) => {
  if (error) {
   
  } else {
    console.log("Nodemailer transporter is ready:", success)
  }
})
const Sendemail = async (to, subject, text, html) => {
  try {

    const info = await transporter.sendMail({
      from: `"Bank_Transition" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      text: text,
      html: html
    })

    console.log("Message sent:", info.messageId)

  } catch (error) {
    console.log("Email error:", error)
  }
}
const sendregisteremail = async (useremail, name) => {

  const subject = "Welcome to Bank Transaction"

  const text = `Hello ${name}, Welcome to our bank app.`

  const html = `
        <h2>Hello ${name}</h2>
        <p>Welcome to <b>Bank Transaction</b> 🎉</p>
        <p>Your account has been successfully created.</p>
    `

  await Sendemail(useremail, subject, text, html)
}

const sendTransactionSuccessEmail = async (email, name, amount) => {

  const subject = "Transaction Successful"

  const text = `Hello ${name}, your transaction of ${amount} PKR was successful.`

  const html = `
    <h2>Hello ${name}</h2>
    <p>Your transaction was <b style="color:green;">SUCCESSFUL</b></p>
    <p>Amount: <b>${amount} PKR</b></p>
    <p>Thank you for using Bank Transaction App.</p>
  `

  await Sendemail(email, subject, text, html)
}

const sendTransactionFailedEmail = async (email, name, amount) => {

  const subject = "Transaction Failed"

  const text = `Hello ${name}, your transaction of ${amount} PKR failed.`

  const html = `
    <h2>Hello ${name}</h2>
    <p>Your transaction was <b style="color:red;">FAILED</b></p>
    <p>Amount: <b>${amount} PKR</b></p>
    <p>Please try again or contact support.</p>
  `

  await Sendemail(email, subject, text, html)
}


module.exports = {
  sendregisteremail,
  sendTransactionSuccessEmail,
  sendTransactionFailedEmail
}
