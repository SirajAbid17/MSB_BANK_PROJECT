const express = require("express");
const app = express();
const dotenv = require("dotenv");
const path = require("path");

const { DbConnected } = require("./config/DB");

const AuthRoute = require("./routes/authroutes");
const AccountRoute = require("./routes/accountroutes");
const TransactionRoute = require("./routes/transactionroutes");
const LoanRoute = require("./routes/loanroutes");
const CardRoute = require("./routes/cardroutes");
const AdminRoute = require("./routes/adminroutes");
const StatementRoute = require("./routes/statementroutes");
const AIRoute = require("./routes/airoutes");

const cookieparser = require("cookie-parser");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const moment = require("moment");

dotenv.config();

// Security
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: [
      "http://localhost:4200",
      "https://msb-bank-project.vercel.app",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests from this IP, please try again later.",
});

app.use("/api", limiter);

// Middleware
app.use(express.json());
app.use(cookieparser());

// API Routes
app.use("/api/auth", AuthRoute);
app.use("/api/accounts", AccountRoute);
app.use("/api/transaction", TransactionRoute);
app.use("/api/loans", LoanRoute);
app.use("/api/cards", CardRoute);
app.use("/api/admin", AdminRoute);
app.use("/api/statements", StatementRoute);
app.use("/api/ai", AIRoute);

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Angular Production Frontend
const publicPath = path.join(__dirname, "public");

app.use(express.static(publicPath));

// Angular Router Fallback
app.get("/{*splat}", (req, res, next) => {
  res.sendFile(path.join(publicPath, "index.html"), (err) => {
    if (err) {
      next(err);
    }
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl,
    method: req.method,
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err.stack);

  res.status(500).json({
    success: false,
    message: "Internal server error",
    error:
      process.env.NODE_ENV === "development"
        ? err.message
        : {},
  });
});

const PORT = process.env.PORT || 3000;

// Database Connection & Server Start
DbConnected()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(
        `Server started at: ${moment().format("YYYY-MM-DD HH:mm:ss")}`
      );
      console.log(`Frontend: http://localhost:${PORT}`);
      console.log(`API: http://localhost:${PORT}/api`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });

module.exports = app;
