import mongoose from "mongoose";

// One document per day: how many emails this website sent that day.
const emailUsageSchema = new mongoose.Schema({
  day: { type: String, required: true, unique: true }, // YYYY-MM-DD
  sent: { type: Number, default: 0 },
  failed: { type: Number, default: 0 },
  // Old days are removed automatically after 90 days.
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 90 },
});

export const EmailUsage = mongoose.model("EmailUsage", emailUsageSchema);
