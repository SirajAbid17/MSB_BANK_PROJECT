const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  type: {
    type: String,
    enum: ["EMAIL", "SMS", "PUSH", "IN_APP"],
    required: true
  },
  title: String,
  message: String,
  data: mongoose.Schema.Types.Mixed,  
  isRead: {
    type: Boolean,
    default: false
  },
  sentAt: {
    type: Date,
    default: Date.now
  },
  deliveredAt: Date,
  status: {
    type: String,
    enum: ["PENDING", "SENT", "FAILED", "DELIVERED"],
    default: "PENDING"
  }
}, { timestamps: true });

module.exports = mongoose.model("Notification", NotificationSchema);