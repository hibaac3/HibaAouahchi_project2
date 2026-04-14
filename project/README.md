#  Darija Translator — LLM-Powered RESTful Web Service

> **Mini Project 2**
> Translates text from English to **Moroccan Arabic Dialect (Darija)** using Google Gemini 1.5 Flash  
> Secured with **Jakarta Authentication (HTTP Basic Auth)**

---

##  Table of Contents

1. [Project Overview](#-project-overview)
2. [Architecture](#-architecture)
3. [Project Structure](#-project-structure)
4. [Prerequisites](#-prerequisites)
5. [REST Web Service Setup](#-rest-web-service-setup-maven-wildfly)
6. [Testing with Postman / cURL](#-testing-with-postman--curl)
7. [Chrome Extension Setup](#-chrome-extension-setup)
8. [PHP Client](#-php-client)
9. [Python Client](#-python-client)
10. [React Native Mobile App](#-react-native-mobile-app)
11. [UML Diagrams](#-uml-diagrams)
12. [API Reference](#-api-reference)
13. [Security Notes](#-security-notes)

---

##  Project Overview

This project implements a full-stack, LLM-powered translation system:

| Component | Technology |
|-----------|-----------|
| REST Web Service | Jakarta EE 10, JAX-RS (WildFly 30) |
| LLM Backend | Google Gemini 1.5 Flash |
| Authentication | Jakarta Authentication — HTTP Basic Auth |
| Chrome Extension | Manifest V3, `chrome.sidePanel` API |
| PHP Client | PHP 8 + cURL |
| Python Client | Python 3.10+ + `requests` |
| Mobile App | React Native (Expo ~50) |

---

## Architecture

```
[Chrome Extension]  ──┐
[PHP Client]        ──┤  HTTP POST /api/translate        ┌──────────────────────────┐
[Python Client]     ──┼─ (Basic Auth) ──────────────────►│  WildFly Application     │
[React Native App]  ──┘  JSON: { "text": "Hello" }       │  ┌────────────────────┐  │
                                                          │  │ TranslatorResource │  │
[Postman/cURL]      ──── (test) ─────────────────────────│  │ (JAX-RS)           │  │
                                                          │  └────────┬───────────┘  │
                                                          │           │              │
                                                          │  ┌────────▼───────────┐  │
                                                          │  │ GeminiTranslation  │  │
                                                          │  │ Service            │  │
                                                          │  └────────┬───────────┘  │
                                                          └───────────┼──────────────┘
                                                                      │ HTTPS
                                                                      ▼
                                                          ┌──────────────────────────┐
                                                          │  Google Gemini 1.5 Flash  │
                                                          │  REST API (Google Cloud)  │
                                                          └──────────────────────────┘
```

---

##  Project Structure

```
project/
├── translator-service/                  # ✅ Maven WAR project
│   ├── pom.xml
│   └── src/main/
│       ├── java/ma/translator/
│       │   ├── resource/
│       │   │   ├── TranslatorApplication.java   # @ApplicationPath("/api")
│       │   │   └── TranslatorResource.java      # @Path("/translate")
│       │   ├── service/
│       │   │   └── GeminiTranslationService.java
│       │   ├── security/
│       │   │   └── CorsFilter.java
│       │   └── model/
│       │       ├── TranslationRequest.java
│       │       └── TranslationResponse.java
│       └── webapp/WEB-INF/
│           ├── web.xml                          # Basic Auth config
│           └── jboss-web.xml                   # WildFly realm mapping
│
├── chrome-extension/                   # ✅ Manifest V3 Chrome Extension
│   ├── manifest.json
│   ├── background.js                   # Service worker + context menu
│   ├── sidepanel.html                  # Side panel UI
│   ├── sidepanel.js                    # Translation logic + TTS
│   ├── sidepanel.css
│   └── icons/                          # icon16.png, icon48.png, icon128.png
│
├── php-client/                         # ✅ PHP Web Client
│   └── index.php
│
├── python-client/                      # ✅ Python CLI Client
│   ├── client.py
│   └── requirements.txt
│
├── react-native-client/                # ✅ React Native Mobile App
│   ├── App.js
│   └── package.json
│
└── uml/                                # ✅ UML Diagrams
    ├── ClassDiagram.puml / .html
    ├── DeploymentDiagram.puml / .html
    └── SequenceDiagram.puml
```

---

##  Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| JDK | 17+ | Compile & run Java REST service |
| Maven | 3.9+ | Build the WAR |
| WildFly | 30+ | Application server |
| Google Gemini API Key | Free | LLM translation (get at https://ai.google.dev) |
| PHP | 8.0+ | PHP client |
| Python | 3.10+ | Python client |
| Node.js | 18+ | React Native / Expo |
| Chrome | 114+ | Chrome extension |

---

##  REST Web Service Setup (Maven + WildFly)

### 1. Get your Gemini API Key

1. Go to https://ai.google.dev/pricing#1_5flash
2. Create a project and generate a free API key
3. Set as environment variable:
   ```bash
   # Linux / macOS
   export GEMINI_API_KEY=your_key_here

   # Windows (PowerShell)
   $env:GEMINI_API_KEY="your_key_here"
   ```

### 2. Build the WAR

```bash
cd translator-service
mvn clean package
# Output: target/translator-service.war
```

### 3. Configure WildFly — Add application user

```bash
# In WildFly's bin/ directory:
./add-user.sh
# Choose: (b) Application User
# Username: translator
# Password: Darija@2025
# Roles:    translator
```

### 4. Deploy to WildFly

```bash
# Option A: copy to deployments folder
cp target/translator-service.war $WILDFLY_HOME/standalone/deployments/

# Option B: using WildFly CLI
$WILDFLY_HOME/bin/jboss-cli.sh --connect \
  --command="deploy target/translator-service.war"
```

### 5. Start WildFly

```bash
$WILDFLY_HOME/bin/standalone.sh
```

Service will be available at: `http://localhost:8080/translator-service/api/translate`

---

##  Testing with Postman / cURL

### Health Check (no auth required)
```bash
curl http://localhost:8080/translator-service/api/translate/health
# → {"status":"UP","service":"Translator REST API"}
```

### POST Translation (JSON body)
```bash
curl -X POST \
  http://localhost:8080/translator-service/api/translate \
  -H "Content-Type: application/json" \
  -u translator:Darija@2025 \
  -d '{"text": "Hello, how are you?"}'
```

**Expected response:**
```json
{
  "originalText":   "Hello, how are you?",
  "translatedText": "Salam, kidayr?",
  "sourceLang":     "English",
  "targetLang":     "Moroccan Arabic Dialect (Darija)",
  "timestamp":      1712345678000
}
```

### GET Translation (query param)
```bash
curl -u translator:Darija@2025 \
  "http://localhost:8080/translator-service/api/translate?text=Good+morning"
```

---

##  Chrome Extension Setup

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer Mode** (top-right toggle)
3. Click **Load unpacked** → select the `chrome-extension/` folder
4. Add `icons/` folder with PNG icons (16×16, 48×48, 128×128)
5. The extension icon appears in the toolbar

**Usage:**
- Select text on any webpage → right-click → **"Translate to Darija"**
- The side panel opens automatically with the text pre-filled
- Click **Translate** (or it auto-translates from context menu)
- Use **🔊 Read Aloud** for text-to-speech
- Use **📋 Copy** to copy the result

**Configure API credentials** in the extension's ⚙️ Settings section.

---

##  PHP Client

```bash
# Web mode (requires a web server)
php -S localhost:8888 php-client/index.php
# Open: http://localhost:8888

# CLI mode
php php-client/index.php "Good morning"
```

Edit `API_URL`, `API_USER`, `API_PASS` constants at the top of `index.php` to match your server.

---

##  Python Client

```bash
cd python-client
pip install -r requirements.txt

# Interactive CLI
python client.py

# Single translation
python client.py "Thank you very much"

# Import as module
from client import translate
data = translate("See you tomorrow")
print(data['translatedText'])
```

---

##  React Native Mobile App

```bash
cd react-native-client
npm install
npx expo start

# Run on Android emulator
npx expo start --android

# Run on iOS simulator
npx expo start --ios
```

> **Android emulator note:** The emulator uses `10.0.2.2` to reach localhost on your host machine.  
> The default API URL is pre-configured as `http://10.0.2.2:8080/translator-service/api/translate`.  
> For a real device, replace with your machine's local IP (e.g., `http://192.168.1.x:8080/...`).

---

##  UML Diagrams

Open the HTML files in any browser for a rendered view:

| Diagram | File | Description |
|---------|------|-------------|
| Class Diagram | `uml/ClassDiagram.html` | Software structure & class relationships |
| Deployment Diagram | `uml/DeploymentDiagram.html` | Physical network nodes & communication |
| Sequence Diagram | `uml/SequenceDiagram.puml` | Request flow (PlantUML source) |

---

##  API Reference

**Base URL:** `http://localhost:8080/translator-service/api`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/translate/health` | None | Service health check |
| GET | `/translate?text=...` | Basic | Translate via query param |
| POST | `/translate` | Basic | Translate via JSON body |

**Request body (POST):**
```json
{
  "text":       "string (required)",
  "sourceLang": "string (optional, default: English)",
  "targetLang": "string (optional, default: Moroccan Arabic Dialect (Darija))"
}
```

**Response (200 OK):**
```json
{
  "originalText":   "string",
  "translatedText": "string",
  "sourceLang":     "string",
  "targetLang":     "string",
  "timestamp":      "long (Unix ms)"
}
```

**Error responses:**

| Code | Meaning |
|------|---------|
| 400 | Missing or empty `text` field |
| 401 | Invalid Basic Auth credentials |
| 500 | LLM call failed (check API key / network) |

---

##  Security Notes

- **HTTP Basic Authentication** is configured via `web.xml` using Jakarta Authentication Specification.
- The `/api/translate/health` endpoint is intentionally **public** for monitoring.
- All other endpoints require the **`translator`** role.
- The `GEMINI_API_KEY` is read from an **environment variable** — never hard-code it in source files.
- For production: enable **HTTPS** by uncommenting the `<transport-guarantee>CONFIDENTIAL</transport-guarantee>` section in `web.xml`.

---

##  Author

**Hiba Aouahchi**
