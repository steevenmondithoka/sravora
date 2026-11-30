import { apiRequest, getAccessToken, refreshAuthSession } from "./apiClient.js";

const OFFLINE_FOOTER =
  "\n\n— AI service temporarily unavailable; showing limited offline guidance.";
const LEGACY_FOOTER =
  "\n\n— AI service temporarily unavailable; this is the limited offline assistant.";

// The chat endpoint treats an expired token as "anonymous" instead of
// answering 401, so apiClient's automatic refresh never fires. Refresh here so
// a signed-in user keeps getting their own account data in answers.
function tokenNeedsRefresh(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && exp * 1000 - Date.now() < 30 * 1000;
  } catch {
    return false;
  }
}

async function ensureFreshToken() {
  const token = getAccessToken();
  if (token && tokenNeedsRefresh(token)) {
    await refreshAuthSession();
  }
}

/**
 * Sends the recent conversation and returns a user-facing reply.
 * Strips offline-mode disclaimers before sending history back to the backend,
 * and caps the payload to avoid exceeding the backend's 30-message validator.
 */
export async function sendChatMessage(messages) {
  const payload = messages.slice(-12).map(({ role, content }) => ({
    role,
    content: String(content || "")
      .split(OFFLINE_FOOTER)[0]
      .split(LEGACY_FOOTER)[0]
      .trim(),
  }));

  await ensureFreshToken();

  const res = await apiRequest("/chat", {
    method: "POST",
    body: { messages: payload },
  });

  const reply = String(res.data?.reply || "").trim();
  if (!reply) {
    const e = new Error(
      "The assistant returned an empty response. Please try again.",
    );
    e.userMessage = e.message;
    throw e;
  }

  if (res.data?.mode === "basic") {
    // `reason` is only sent by the backend outside production.
    const why = res.data?.reason ? ` [${res.data.reason}]` : "";
    return `${reply}${OFFLINE_FOOTER}${why}`;
  }

  return reply;
}
