package ma.translator.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import ma.translator.model.TranslationRequest;
import ma.translator.model.TranslationResponse;
import ma.translator.service.GeminiTranslationService;

/**
 * TranslatorResource — the main RESTful endpoint.
 *
 * Base URL  : /api/translate
 * Security  : HTTP Basic Authentication (configured in web.xml)
 *
 * Endpoints:
 *   POST /api/translate          — translate a JSON body
 *   GET  /api/translate?text=... — translate via query param (handy for testing)
 *   GET  /api/translate/health   — health check (public)
 */
@Path("/translate")
@RolesAllowed("translator")
public class TranslatorResource {

    // Using a simple non-CDI instantiation for portability.
    // Replace with @Inject if CDI is fully configured.
    private final GeminiTranslationService translationService = new GeminiTranslationService();

    // -----------------------------------------------------------------------
    // Health check (unauthenticated)
    // -----------------------------------------------------------------------

    /**
     * Public health-check endpoint.
     * GET /api/translate/health
     */
    @GET
    @Path("/health")
    @Produces(MediaType.APPLICATION_JSON)
    @PermitAll
    public Response healthCheck() {
        return Response.ok("{\"status\":\"UP\",\"service\":\"Translator REST API\"}").build();
    }

    // -----------------------------------------------------------------------
    // POST  /api/translate
    // Body: { "text": "Hello, how are you?" }
    // -----------------------------------------------------------------------

    /**
     * Translates the given JSON request body.
     *
     * @param request JSON body with at minimum a "text" field
     * @return JSON response with original text and Darija translation
     */
    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public Response translate(TranslationRequest request) {
        if (request == null || request.getText() == null || request.getText().isBlank()) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity("{\"error\":\"Request body must include a non-empty 'text' field.\"}")
                    .build();
        }
        return performTranslation(request.getText(),
                                  request.getSourceLang(),
                                  request.getTargetLang());
    }

    // -----------------------------------------------------------------------
    // GET  /api/translate?text=Hello&sourceLang=English
    // -----------------------------------------------------------------------

    /**
     * Translates via query parameter — useful for quick tests / GET clients.
     *
     * @param text       text to translate (required)
     * @param sourceLang source language (optional, default: English)
     * @param targetLang target language (optional, default: Moroccan Arabic Dialect (Darija))
     */
    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response translateGet(
            @QueryParam("text")       String text,
            @QueryParam("sourceLang") @DefaultValue("English") String sourceLang,
            @QueryParam("targetLang") @DefaultValue("Moroccan Arabic Dialect (Darija)") String targetLang) {

        if (text == null || text.isBlank()) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity("{\"error\":\"Query parameter 'text' is required.\"}")
                    .build();
        }
        return performTranslation(text, sourceLang, targetLang);
    }

    // -----------------------------------------------------------------------
    // Shared translation logic
    // -----------------------------------------------------------------------

    private Response performTranslation(String text, String sourceLang, String targetLang) {
        try {
            String translated = translationService.translate(text, sourceLang, targetLang);
            TranslationResponse response =
                    new TranslationResponse(text, translated, sourceLang, targetLang);
            return Response.ok(response).build();

        } catch (Exception e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity("{\"error\":\"Translation failed: " + escapeJson(e.getMessage()) + "\"}")
                    .build();
        }
    }

    private String escapeJson(String msg) {
        if (msg == null) return "unknown error";
        return msg.replace("\"", "\\\"").replace("\n", "\\n");
    }
}
