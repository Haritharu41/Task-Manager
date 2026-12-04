package com.taskapp.web;

import com.taskapp.error.ApiException;
import io.vertx.core.json.Json;
import io.vertx.ext.web.RoutingContext;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class Responses {

    private static final Logger log = LoggerFactory.getLogger(Responses.class);

    private Responses() {} // only static helpers, nobody creates this class

    public static void sendJson(RoutingContext ctx, int status, Object body) {
        ctx.response()
           .setStatusCode(status)
           .putHeader("Content-Type", "application/json")
           .end(Json.encode(body));
    }

    public static void sendNoContent(RoutingContext ctx) {
        ctx.response().setStatusCode(204).end(); // 204 = success, no body
    }

    public static void sendError(RoutingContext ctx, int status, String message) {
        sendJson(ctx, status, Map.of("error", message));
    }

    // Every failure in the app ends here, like Laravel's exception Handler.
    public static void handleFailure(RoutingContext ctx) {
        Throwable failure = ctx.failure();

        // an error we created on purpose: 400, 404, 502 ...
        if (failure instanceof ApiException e) {
            sendError(ctx, e.getStatus(), e.getMessage());
            return;
        }

        // Vert.x failed with only a status code (for example 413 body too large)
        if (failure == null) {
            int status = ctx.statusCode() > 0 ? ctx.statusCode() : 500;
            sendError(ctx, status, "request failed");
            return;
        }

        // a real bug: log the details for us, show a generic message to the user.
        // BEST PRACTICE: never send stack traces or internal messages to the client.
        log.error("Unexpected error", failure);
        sendError(ctx, 500, "internal server error");
    }
}