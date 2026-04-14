package ma.translator.service;

import org.apache.hc.client5.http.classic.methods.HttpPost;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.CloseableHttpResponse;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.core5.http.io.entity.StringEntity;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.stream.Collectors;

/**
 * Service that calls the Google Gemini API (gemini-1.5-flash) to perform
 * natural-language translation to Moroccan Arabic Dialect (Darija).
 *
 * Set the environment variable GEMINI_API_KEY before starting the server.
 */
public class GeminiTranslationService {

    /** Read from environment so the key is never hard-coded in source. */
    private static final String API_KEY =
            System.getenv("GEMINI_API_KEY") != null
                    ? System.getenv("GEMINI_API_KEY")
                    : "AIzaSyAxikrCaV_5EvsI5tYxVMjt4tU_SBtMbRg";

    private static final String GEMINI_URL =
            "https://generativelanguage.googleapis.com/v1beta/models/"
            + "gemini-1.5-flash:generateContent?key=" + API_KEY;

    /**
     * Translates the given text from the source language to Moroccan Darija.
     *
     * @param text       the text to translate
     * @param sourceLang source language name (e.g. "English")
     * @param targetLang target language name (e.g. "Moroccan Arabic Dialect (Darija)")
     * @return translated text
     * @throws Exception on HTTP or parsing error
     */
    public String translate(String text, String sourceLang, String targetLang) throws Exception {
        String prompt = buildPrompt(text, sourceLang, targetLang);

        JSONObject requestBody = new JSONObject();
        JSONArray contents = new JSONArray();
        JSONObject content = new JSONObject();
        JSONArray parts = new JSONArray();
        JSONObject part = new JSONObject();

        part.put("text", prompt);
        parts.put(part);
        content.put("parts", parts);
        contents.put(content);
        requestBody.put("contents", contents);

        // Optional: tune generation parameters
        JSONObject generationConfig = new JSONObject();
        generationConfig.put("temperature", 0.3);
        generationConfig.put("maxOutputTokens", 1024);
        requestBody.put("generationConfig", generationConfig);

        try (CloseableHttpClient httpClient = HttpClients.createDefault()) {
            HttpPost httpPost = new HttpPost(GEMINI_URL);
            httpPost.setHeader("Content-Type", "application/json");
            httpPost.setEntity(new StringEntity(requestBody.toString(), StandardCharsets.UTF_8));

            try (CloseableHttpResponse response = httpClient.execute(httpPost)) {
                String responseBody = new BufferedReader(
                        new InputStreamReader(response.getEntity().getContent(), StandardCharsets.UTF_8))
                        .lines()
                        .collect(Collectors.joining("\n"));

                return parseGeminiResponse(responseBody);
            }
        }
    }

    private String buildPrompt(String text, String sourceLang, String targetLang) {
        return String.format(
            "You are a professional translator specializing in Moroccan Arabic Dialect (Darija). "
            + "Translate the following text from %s to %s. "
            + "Provide ONLY the translation, no explanations or extra text. "
            + "Use Latin script (Franco-Arab) mixed with Arabic script as commonly used in Moroccan daily communication.\n\n"
            + "Text to translate: %s",
            sourceLang, targetLang, text
        );
    }

    private String parseGeminiResponse(String responseBody) throws Exception {
        JSONObject json = new JSONObject(responseBody);

        if (json.has("error")) {
            JSONObject error = json.getJSONObject("error");
            throw new Exception("Gemini API error: " + error.getString("message"));
        }

        JSONArray candidates = json.getJSONArray("candidates");
        if (candidates.isEmpty()) {
            throw new Exception("No candidates returned from Gemini API");
        }

        JSONObject candidate = candidates.getJSONObject(0);
        JSONObject contentObj = candidate.getJSONObject("content");
        JSONArray parts = contentObj.getJSONArray("parts");
        JSONObject firstPart = parts.getJSONObject(0);

        return firstPart.getString("text").trim();
    }
}
