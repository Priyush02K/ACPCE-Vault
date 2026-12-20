// Dedicated API service for the CsesaDashboard Google Sheet & Google Drive Vault
const CSESA_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwRlJOaSdxKjBX3ASAAdGelVnZedRBd6pmOsFmVDtrY4cZB7sLljOxYV8ECGRVIh4ZdEA/exec";

async function sendToCsesaSheet(payload) {
  try {
    const response = await fetch(CSESA_SCRIPT_URL, {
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
        message: result.message || "CSESA sheet request failed.",
      };
    }

    return result;
  } catch (error) {
    console.error("CSESA Sheet API error:", error);
    return {
      status: "error",
      message: "Unable to connect to CsesaDashboard Google Sheet. Please try again.",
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

export async function uploadCsesaDocument(docPayload) {
  return sendToCsesaSheet({
    action: "uploadCsesaDoc",
    ...docPayload,
  });
}

export async function fetchCsesaDocuments() {
  return sendToCsesaSheet({
    action: "getCsesaDocs",
  });
}

export async function deleteCsesaDocument(recordId) {
  return sendToCsesaSheet({
    action: "deleteCsesaDoc",
    recordId,
  });
}