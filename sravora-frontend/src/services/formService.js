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
      return await apiRequest("/careers", {
        method: "POST",
        body: {
          name: data.name,
          email: data.email,
          phone: data.phone || "",
          role: data.role || "general",
          link: data.link || "",
          message: data.message,
          website: "",
        },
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
