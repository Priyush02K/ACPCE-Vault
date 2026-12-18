const GOOGLE_SCRIPT_URL =
  "https://script.google.com/a/macros/acpce.ac.in/s/AKfycbyL0d-Rgay6BCnDLa7LlIJDrZjr7fDyl45dmq3lX_KTTMpbuDsmtCeRF4GhiYUHPIRJ2A/exec";

const TEACHER_LOGIN_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwC-WYCjyLdO6C4tcoODslrW4iYMJM2ae4rdQ9U522esh4HxXYs3QmtOzgG4KTHEQMZ/exec";

async function sendToEndpoint(url, payload) {
  try {
    const response = await fetch(url, {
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
          "Google Apps Script returned an invalid response. Check deployment settings (set Who has access to Anyone).",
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

async function sendToGoogleSheet(payload) {
  return sendToEndpoint(GOOGLE_SCRIPT_URL, payload);
}

// STUDENT REGISTRATION (Users Sheet)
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

// USER LOGIN — FACULTY goes to TeacherLogin Sheet; STUDENT & ADMIN go to Users Sheet
export async function authenticateUserFromSheet(email, password, role = "STUDENT") {
  if (String(role || "").toUpperCase() === "FACULTY") {
    return sendToEndpoint(TEACHER_LOGIN_SCRIPT_URL, {
      action: "facultyLogin",
      email,
      password,
    });
  }

  return sendToGoogleSheet({
    action: "login",
    email,
    password,
  });
}

// ADMIN: FETCH ALL USERS (Users Sheet)
export async function fetchAllUsersFromSheet() {
  return sendToGoogleSheet({
    action: "getAllUsers",
  });
}

// ADMIN: UPDATE USER ROLE (Users Sheet)
export async function updateUserRoleInSheet(email, newRole) {
  return sendToGoogleSheet({
    action: "updateUserRole",
    email,
    newRole,
  });
}

// ADMIN: CREATE FACULTY ACCOUNT -> Saves to TeacherLogin Sheet + Sends Email
export async function createFacultyAccountInSheet(facultyPayload) {
  return sendToEndpoint(TEACHER_LOGIN_SCRIPT_URL, {
    action: "createTeacherLogin",
    ...facultyPayload,
  });
}