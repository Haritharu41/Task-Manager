package com.taskapp.client;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.taskapp.error.ApiException;
import com.taskapp.model.GoStats;
import com.taskapp.model.StatusRequest;
import com.taskapp.model.TaskRequest;

import io.vertx.core.Future;
import io.vertx.core.buffer.Buffer;
import io.vertx.core.http.HttpMethod;
import io.vertx.core.json.DecodeException;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;
import io.vertx.ext.web.client.HttpRequest;
import io.vertx.ext.web.client.HttpResponse;
import io.vertx.ext.web.client.WebClient;

public class GoClient {

    private static final Logger log = LoggerFactory.getLogger(GoClient.class);
    private static final long TIMEOUT_MS = 5000;

    private final WebClient client;
    private final String host;
    private final int port;

    public GoClient(WebClient client, String host, int port) {
        this.client = client;
        this.host = host;
        this.port = port;
    }

    // ---- one method per Go endpoint ----

    public Future<JsonArray> listTasks(String q) {
        String path = "/db/tasks";

    if (q != null && !q.isBlank()) {
        path += "?q=" + URLEncoder.encode(q.trim(), StandardCharsets.UTF_8);
    }

    return send(HttpMethod.GET, path, null).map(Buffer::toJsonArray);
    }

    public Future<JsonObject> getTask(int id) {
        return send(HttpMethod.GET, "/db/tasks/" + id, null).map(Buffer::toJsonObject);
    }

    public Future<JsonObject> createTask(TaskRequest task) {
        return send(HttpMethod.POST, "/db/tasks", JsonObject.mapFrom(task)).map(Buffer::toJsonObject);
    }

    public Future<JsonObject> updateTask(int id, TaskRequest task) {
        return send(HttpMethod.PUT, "/db/tasks/" + id, JsonObject.mapFrom(task)).map(Buffer::toJsonObject);
    }

    public Future<Void> deleteTask(int id) {
        return send(HttpMethod.DELETE, "/db/tasks/" + id, null).mapEmpty(); // 204 has no body
    }

    public Future<JsonObject> changeStatus(int id, StatusRequest request) {
        return send(HttpMethod.PATCH, "/db/tasks/" + id + "/status", JsonObject.mapFrom(request))
                .map(Buffer::toJsonObject);
    }

    public Future<GoStats> getStats() {
        return send(HttpMethod.GET, "/db/stats", null).map(body -> body.toJsonObject().mapTo(GoStats.class));
    }

    // ---- the one place that sends requests ----

    private Future<Buffer> send(HttpMethod method, String path, JsonObject body) {
        // BEST PRACTICE: always set a timeout, or a stuck Go service hangs our requests forever
        HttpRequest<Buffer> request = client.request(method, port, host, path).timeout(TIMEOUT_MS);

        Future<HttpResponse<Buffer>> call = (body == null) ? request.send() : request.sendJsonObject(body);

        return call
                // could not connect, or timed out: Go is the problem, so 502 Bad Gateway
                .recover(err -> {
                    log.error("Cannot reach Go service: {}", err.getMessage());
                    return Future.failedFuture(new ApiException(502, "Go service is not reachable"));
                })
                .compose(this::checkResponse);
    }

    // Go answered. 2xx is success. Anything else becomes an ApiException.
    private Future<Buffer> checkResponse(HttpResponse<Buffer> response) {
        int status = response.statusCode();
        if (status >= 200 && status < 300) {
            return Future.succeededFuture(response.body());
        }

        // Go sends errors as {"error":"..."}
        String message = "Go service error";
        Buffer raw = response.body();
        if (raw != null) {
            try {
                message = raw.toJsonObject().getString("error", message);
            } catch (DecodeException e) {
                // the body was not JSON, keep the default message
            }
        }

        // BEST PRACTICE: do not show raw database errors (like ORA-02290) to the client.
        // Log the real message, return a safe one.
        if (status >= 500) {
            log.error("Go service returned {}: {}", status, message);
            message = "database service error";
        }
        return Future.failedFuture(new ApiException(status, message));
    }
}