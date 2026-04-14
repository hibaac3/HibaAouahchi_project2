package ma.translator.resource;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;

/**
 * JAX-RS Application configuration class.
 * All REST endpoints are served under the /api base path.
 */
@ApplicationPath("/api")
public class TranslatorApplication extends Application {
    // Jakarta RESTful Web Services will auto-discover resources
}
