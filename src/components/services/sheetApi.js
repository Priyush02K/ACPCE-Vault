
const GOOGLE_SCRIPT_URL =
  "https://script.google.com/a/macros/acpce.ac.in/s/AKfycbyL0d-Rgay6BCnDLa7LlIJDrZjr7fDyl45dmq3lX_KTTMpbuDsmtCeRF4GhiYUHPIRJ2A/exec";

async function sendToGoogleSheet(payload) {
  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    const rawText = await response.text();

    let result;
    try {
      result = JSON.parse(rawText);
    } catch {
      return {
        status: "error",
        message:
          "Google Apps Script returned an invalid response. Check deployment settings.",
      };
    }

    if (!response.ok) {
      return {
        status: "error",
        message: result.message || "Request failed.",
      };
    }

    return result;
  } catch (error) {
    console.error("Google Sheet API error:", error);

    return {
      status: "error",
      message: "Unable to connect to Google Sheets. Please try again.",
    };
  }
}

// STUDENT REGISTRATION
export async function saveUserToSheet(userData) {
  return sendToGoogleSheet({
    action: "register",
    role: "STUDENT",
    name: userData.name,
    email: userData.email,
    identifier: userData.identifier,
    semesterOrDesig: userData.semesterOrDesig,
    password: userData.password,
  });
}

// STUDENT LOGIN
export async function authenticateUserFromSheet(email, password) {
  return sendToGoogleSheet({
    action: "login",
    email,
    password,
  });
}
