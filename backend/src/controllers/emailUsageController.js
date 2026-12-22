import { PlatformSetting } from "../models/PlatformSetting.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getEmailUsage } from "../services/emailUsageService.js";

// Super admin: how many emails were sent today vs the daily limit.
export const getEmailUsageStats = asyncHandler(async (_req, res) => {
  const [usage, settings] = await Promise.all([
    getEmailUsage(),
    PlatformSetting.findOne({ key: "default" })
      .select("loginOtpEnabled")
      .lean(),
  ]);
  return sendSuccess(res, 200, "Email usage fetched", {
    usage: { ...usage, loginOtpEnabled: settings?.loginOtpEnabled !== false },
  });
});
