/**
 * sidepanel.js — Logic for the Darija Translator side panel
 *
 * Features:
 *  - Load credentials/URL from chrome.storage.sync
 *  - Auto-paste text injected by the context-menu handler
 *  - Call the REST endpoint with HTTP Basic Auth
 *  - Copy result to clipboard
 *  - Read Aloud (Text-to-Speech) for the translated text
 */

// ─── DOM refs ────────────────────────────────────────────────────────────────
const apiUrlInput   = document.getElementById("apiUrl");
const apiUserInput  = document.getElementById("apiUser");
const apiPassInput  = document.getElementById("apiPass");
const saveSettingsBtn = document.getElementById("saveSettings");
const sourceText    = document.getElementById("sourceText");
const resultText    = document.getElementById("resultText");
const translateBtn  = document.getElementById("translateBtn");
const clearBtn      = document.getElementById("clearBtn");
const copyBtn       = document.getElementById("copyBtn");
const speakBtn      = document.getElementById("speakBtn");
const spinner       = document.getElementById("spinner");
const statusBar     = document.getElementById("statusBar");

// ─── Load saved settings ─────────────────────────────────────────────────────
chrome.storage.sync.get(["apiUrl", "apiUser", "apiPass"], (data) => {
  if (data.apiUrl)  apiUrlInput.value  = data.apiUrl;
  if (data.apiUser) apiUserInput.value = data.apiUser;
  if (data.apiPass) apiPassInput.value = data.apiPass;
});

// ─── Save settings ───────────────────────────────────────────────────────────
saveSettingsBtn.addEventListener("click", () => {
  chrome.storage.sync.set({
    apiUrl:  apiUrlInput.value.trim(),
    apiUser: apiUserInput.value.trim(),
    apiPass: apiPassInput.value,
  });
  showStatus("Settings saved ✓", "success");
});

// ─── Auto-paste text from context-menu ───────────────────────────────────────
chrome.storage.session.get("pendingText", ({ pendingText }) => {
  if (pendingText) {
    sourceText.value = pendingText;
    chrome.storage.session.remove("pendingText");
    // Auto-translate when opened via context menu
    doTranslate();
  }
});

// ─── Translate ────────────────────────────────────────────────────────────────
translateBtn.addEventListener("click", doTranslate);

async function doTranslate() {
  const text = sourceText.value.trim();
  if (!text) { showStatus("Please enter text to translate.", "error"); return; }

  const url  = apiUrlInput.value.trim();
  const user = apiUserInput.value.trim();
  const pass = apiPassInput.value;

  if (!url) { showStatus("API URL is not configured.", "error"); return; }

  const basicAuth = btoa(`${user}:${pass}`);

  setLoading(true);
  resultText.value = "";

  try {
    const response = await fetch(url, {
      method:  "POST",
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Basic ${basicAuth}`,
      },
      body: JSON.stringify({ text }),
    });

    if (response.status === 401) {
      showStatus("Authentication failed — check username/password.", "error");
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      showStatus(data.error || "Translation failed.", "error");
      return;
    }

    resultText.value = data.translatedText;
    showStatus("Translation complete ✓", "success");

  } catch (err) {
    showStatus("Network error: " + err.message, "error");
  } finally {
    setLoading(false);
  }
}

// ─── Clear ────────────────────────────────────────────────────────────────────
clearBtn.addEventListener("click", () => {
  sourceText.value = "";
  resultText.value = "";
  statusBar.textContent = "";
});

// ─── Copy to clipboard ────────────────────────────────────────────────────────
copyBtn.addEventListener("click", async () => {
  const text = resultText.value.trim();
  if (!text) { showStatus("Nothing to copy.", "error"); return; }
  await navigator.clipboard.writeText(text);
  showStatus("Copied to clipboard ✓", "success");
});

// ─── Read Aloud (Text-to-Speech) ──────────────────────────────────────────────
speakBtn.addEventListener("click", () => {
  const text = resultText.value.trim();
  if (!text) { showStatus("Nothing to read.", "error"); return; }

  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    speakBtn.textContent = "🔊 Read Aloud";
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  // Prefer Arabic voice if available
  const voices = speechSynthesis.getVoices();
  const arabicVoice = voices.find(v => v.lang.startsWith("ar"));
  if (arabicVoice) utterance.voice = arabicVoice;
  utterance.lang = "ar-MA";
  utterance.rate = 0.9;

  utterance.onend   = () => { speakBtn.textContent = "🔊 Read Aloud"; };
  utterance.onerror = () => { speakBtn.textContent = "🔊 Read Aloud"; };

  speakBtn.textContent = "⏹ Stop";
  speechSynthesis.speak(utterance);
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function setLoading(on) {
  spinner.classList.toggle("hidden", !on);
  translateBtn.disabled = on;
  translateBtn.textContent = on ? "Translating…" : "Translate ➜";
}

function showStatus(msg, type = "info") {
  statusBar.textContent = msg;
  statusBar.className = "status-bar " + type;
  setTimeout(() => { statusBar.textContent = ""; statusBar.className = "status-bar"; }, 4000);
}
