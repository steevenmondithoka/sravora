import mongoose from "mongoose";

// Simple key/value counters for public site statistics (e.g. visitors).
const siteStatSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    count: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

export const SiteStat = mongoose.model("SiteStat", siteStatSchema);
