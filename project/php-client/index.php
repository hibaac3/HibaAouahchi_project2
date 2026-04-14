<?php
/**
 * php-client/index.php
 * PHP client for the Darija Translator REST API.
 *
 * Supports both browser (HTML form) and CLI usage:
 *   CLI : php index.php "Hello, how are you?"
 *   Web : Open in a browser with a web server
 */

// ─── Configuration ─────────────────────────────────────────────────────────
define('API_URL',  'http://localhost:8080/translator-service/api/translate');
define('API_USER', 'translator');
define('API_PASS', 'Darija@2025');

// ─── CLI mode ───────────────────────────────────────────────────────────────
if (php_sapi_name() === 'cli') {
    $text = $argv[1] ?? null;
    if (!$text) {
        echo "Usage: php index.php \"Text to translate\"\n";
        exit(1);
    }
    $result = callTranslatorApi($text);
    if (isset($result['translatedText'])) {
        echo "Original   : " . $result['originalText']   . "\n";
        echo "Translation: " . $result['translatedText'] . "\n";
    } else {
        echo "Error: " . ($result['error'] ?? 'Unknown error') . "\n";
        exit(1);
    }
    exit(0);
}

// ─── Web mode ───────────────────────────────────────────────────────────────
$translatedText = null;
$originalText   = null;
$errorMsg       = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $text = trim($_POST['text'] ?? '');

    if ($text === '') {
        $errorMsg = 'Please enter text to translate.';
    } else {
        $result = callTranslatorApi($text);

        if (isset($result['translatedText'])) {
            $originalText   = $result['originalText'];
            $translatedText = $result['translatedText'];
        } else {
            $errorMsg = $result['error'] ?? 'Unknown error from API.';
        }
    }
}

// ─── API helper ─────────────────────────────────────────────────────────────
/**
 * Calls the REST endpoint using cURL.
 *
 * @param string $text Text to translate
 * @return array Decoded JSON response
 */
function callTranslatorApi(string $text): array {
    $payload = json_encode(['text' => $text]);

    $ch = curl_init(API_URL);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_USERPWD        => API_USER . ':' . API_PASS,
        CURLOPT_HTTPAUTH       => CURLAUTH_BASIC,
        CURLOPT_TIMEOUT        => 30,
        // Allow self-signed certs in dev (remove in production)
        CURLOPT_SSL_VERIFYPEER => false,
    ]);

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error    = curl_error($ch);
    curl_close($ch);

    if ($error) {
        return ['error' => 'cURL error: ' . $error];
    }

    $decoded = json_decode($response, true);

    if ($httpCode === 401) {
        return ['error' => 'Authentication failed (401). Check API_USER / API_PASS.'];
    }

    if ($httpCode !== 200) {
        return ['error' => 'HTTP ' . $httpCode . ': ' . ($decoded['error'] ?? $response)];
    }

    return $decoded ?: ['error' => 'Empty response from server'];
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Darija Translator — PHP Client</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; max-width: 680px;
           margin: 40px auto; padding: 0 16px; color: #202124; }
    h1   { color: #1a73e8; margin-bottom: 24px; }
    label { display: block; font-weight: 600; margin-bottom: 6px; }
    textarea { width: 100%; padding: 10px; border: 1px solid #dadce0;
               border-radius: 6px; font-size: 15px; resize: vertical; }
    button { background: #1a73e8; color: #fff; border: none; padding: 10px 24px;
             border-radius: 6px; font-size: 15px; cursor: pointer; margin-top: 12px; }
    button:hover { background: #1558b0; }
    .result { margin-top: 24px; background: #f8f9fa; border: 1px solid #dadce0;
              border-radius: 8px; padding: 16px; }
    .result h2 { font-size: 16px; color: #5f6368; margin-bottom: 8px; }
    .result p  { font-size: 18px; line-height: 1.6; }
    .error  { color: #ea4335; font-weight: 600; }
    .badge  { display: inline-block; font-size: 11px; padding: 2px 8px;
              border-radius: 12px; margin-left: 8px; font-weight: 400; }
    .en     { background: #e8f0fe; color: #1a73e8; }
    .da     { background: #fce8e6; color: #c5221f; }
  </style>
</head>
<body>
  <h1>🌍 Darija Translator <span style="font-size:14px;color:#5f6368;">PHP Client</span></h1>

  <form method="POST">
    <label for="text">Text to translate <span class="badge en">English</span></label>
    <textarea id="text" name="text" rows="5"
              placeholder="Enter English text here…"><?= htmlspecialchars($_POST['text'] ?? '') ?></textarea>
    <button type="submit">Translate to Darija ➜</button>
  </form>

  <?php if ($errorMsg): ?>
    <div class="result"><p class="error">⚠ <?= htmlspecialchars($errorMsg) ?></p></div>
  <?php elseif ($translatedText): ?>
    <div class="result">
      <h2>Original <span class="badge en">English</span></h2>
      <p><?= htmlspecialchars($originalText) ?></p>
    </div>
    <div class="result">
      <h2>Translation <span class="badge da">Darija</span></h2>
      <p><?= htmlspecialchars($translatedText) ?></p>
    </div>
  <?php endif; ?>
</body>
</html>
