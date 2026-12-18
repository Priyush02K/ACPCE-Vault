// Dedicated API service for the StudentDashboard Google Sheet & Google Drive Vault
const STUDENT_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbxWPg6ryhv90Cx-5spe6ClQWbPUEEVlLEMtSBT4Ui_0EpU76uQ2ACnOyKNYQAZuYuxk/exec";

async function sendToStudentSheet(payload) {
  try {
    const response = await fetch(STUDENT_SCRIPT_URL, {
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
          "Google Apps Script returned an invalid response. Check Web App deployment & access settings.",
      };
    }

    if (!response.ok) {
      return {
        status: "error",
        message: result.message || "Student sheet request failed.",
      };
    }

    return result;
  } catch (error) {
    console.error("Student Sheet API error:", error);
    return {
      status: "error",
      message: "Unable to connect to StudentDashboard Google Sheet. Please try again.",
    };
  }
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = (error) => reject(error);
  });
}

export async function uploadStudentDocument(docPayload) {
  return sendToStudentSheet({
    action: "uploadDocument",
    ...docPayload,
  });
}

export async function fetchStudentDocuments(email, prn) {
  return sendToStudentSheet({
    action: "getStudentDocs",
    email,
    prn,
  });
}

export async function deleteStudentDocument(recordId) {
  return sendToStudentSheet({
    action: "deleteStudentDoc",
    recordId,
  });
}

// ==========================================
// FACULTY VERIFICATION DESK APIs
// ==========================================
export async function fetchAllStudentDocuments() {
  return sendToStudentSheet({
    action: "getAllStudentDocs",
  });
}

// Approve or request revision + trigger auto email alert to the student's login email
export async function verifyStudentDocument(recordId, status, remarks, emailMeta = {}) {
  return sendToStudentSheet({
    action: "verifyStudentDoc",
    recordId,
    status,
    remarks,
    studentEmail: emailMeta.studentEmail || "",
    studentName: emailMeta.studentName || "",
    docTitle: emailMeta.docTitle || "",
    facultyName: emailMeta.facultyName || "Faculty Coordinator",
    sendEmail: emailMeta.sendEmail !== false,
  });
}

// Send manual reminder email directly to the student's login email
export async function sendStudentReminderEmail(payload) {
  try {
    return await sendToStudentSheet({
      action: "sendReminderEmail",
      studentEmail: payload.studentEmail || "",
      studentName: payload.studentName || "Student",
      docTitle: payload.docTitle || "",
      category: payload.category || "",
      academicYear: payload.academicYear || "",
      message: payload.message || "",
      facultyName: payload.facultyName || "Faculty Coordinator",
    });
  } catch (error) {
    console.error("Reminder email API error:", error);
    return {
      status: "error",
      message: "Unable to send reminder email. Please try again.",
    };
  }
}