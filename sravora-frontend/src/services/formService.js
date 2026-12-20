import { apiRequest } from "./apiClient.js";

export class FormError extends Error {
  constructor(message) {
    super(message);
    this.userMessage = message;
  }
}

export async function submitForm(type, data) {
  try {
    if (type === "contact") {
      return await apiRequest("/contact", {
        method: "POST",
        body: {
          name: data.name,
          email: data.email,
          phone: data.phone || "",
          service: data.service,
          message: data.message,
          website: "",
        },
      });
    }

    if (type === "career") {
      // Career applications include a resume file, so they go as multipart.
      const payload = new FormData();
      payload.append("name", data.name);
      payload.append("email", data.email);
      payload.append("phone", data.phone || "");
      payload.append("role", data.role || "general");
      payload.append("skills", data.skills || "");
      payload.append("link", data.link || "");
      payload.append("message", data.message);
      payload.append("website", "");
      if (data.resume?.[0]) payload.append("resume", data.resume[0]);
      return await apiRequest("/careers", {
        method: "POST",
        body: payload,
        isFormData: true,
      });
    }

    throw new FormError("Unsupported form type.");
  } catch (err) {
    throw new FormError(
      err.userMessage ||
        "Something went wrong while sending. Please try again.",
    );
  }
}
