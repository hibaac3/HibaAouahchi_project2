package ma.translator.model;

/**
 * Represents a translation request payload.
 */
public class TranslationRequest {
    private String text;
    private String sourceLang = "English";
    private String targetLang  = "Moroccan Arabic Dialect (Darija)";

    public TranslationRequest() {}

    public TranslationRequest(String text) {
        this.text = text;
    }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public String getSourceLang() { return sourceLang; }
    public void setSourceLang(String sourceLang) { this.sourceLang = sourceLang; }

    public String getTargetLang() { return targetLang; }
    public void setTargetLang(String targetLang) { this.targetLang = targetLang; }
}
