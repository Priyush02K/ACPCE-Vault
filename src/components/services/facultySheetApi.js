// Dedicated API service for the FacultyDashboard Google Sheet & Google Drive Vault
const FACULTY_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyxB-m_6OIKDZnIIObJUAwLm3LzQt0iz7lHrmNZFA2dwlFKMjmfhpdegSB3IjezDf7M/exec";

async function sendToFacultySheet(payload) {
  try {
    const response = await fetch(FACULTY_SCRIPT_URL, {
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
          "Faculty Apps Script returned an invalid response. Check Web App deployment settings.",
      };
    }

    if (!response.ok) {
      return {
        status: "error",
        message: result.message || "Faculty sheet request failed.",
      };
    }

    return result;
  } catch (error) {
    console.error("Faculty Sheet API error:", error);
    return {
      status: "error",
      message: "Unable to connect to FacultyDashboard Google Sheet. Please try again.",
    };
  }
}

export async function uploadFacultyDocument(docPayload) {
  return sendToFacultySheet({
    action: "uploadFacultyDoc",
    ...docPayload,
  });
}

export async function fetchFacultyDocuments(email, facultyId) {
  return sendToFacultySheet({
    action: "getFacultyDocs",
    email,
    facultyId,
  });
}

export async function deleteFacultyDocument(recordId) {
  return sendToFacultySheet({
    action: "deleteFacultyDoc",
    recordId,
  });
}

export async function fetchAllFacultyDocuments() {
  return sendToFacultySheet({
    action: "getAllFacultyDocs",
  });
}