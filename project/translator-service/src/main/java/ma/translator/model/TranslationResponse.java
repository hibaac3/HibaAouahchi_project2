package ma.translator.model;

/**
 * Represents a translation response payload.
 */
public class TranslationResponse {
    private String originalText;
    private String translatedText;
    private String sourceLang;
    private String targetLang;
    private long timestamp;

    public TranslationResponse() {
        this.timestamp = System.currentTimeMillis();
    }

    public TranslationResponse(String originalText, String translatedText,
                                String sourceLang, String targetLang) {
        this();
        this.originalText   = originalText;
        this.translatedText = translatedText;
        this.sourceLang     = sourceLang;
        this.targetLang     = targetLang;
    }

    public String getOriginalText()    { return originalText; }
    public void setOriginalText(String v) { this.originalText = v; }

    public String getTranslatedText()    { return translatedText; }
    public void setTranslatedText(String v) { this.translatedText = v; }

    public String getSourceLang()    { return sourceLang; }
    public void setSourceLang(String v) { this.sourceLang = v; }

    public String getTargetLang()    { return targetLang; }
    public void setTargetLang(String v) { this.targetLang = v; }

    public long getTimestamp()    { return timestamp; }
    public void setTimestamp(long v) { this.timestamp = v; }
}
