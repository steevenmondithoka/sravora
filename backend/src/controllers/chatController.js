import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { askChat } from "../services/chatService.js";
import { env } from "../config/env.js";

export const chat = asyncHandler(async (req, res) => {
  const { reply, mode, reason } = await askChat({
    messages: req.body.messages,
    user: req.user || null,
  });
  // The failure reason is only exposed outside production, for debugging.
  return sendSuccess(res, 200, "OK", {
    reply,
    mode,
    ...(mode === "basic" && !env.isProd && reason ? { reason } : {}),
  });
});
