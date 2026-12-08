package com.taskapp.web;

import java.util.Map;

import io.vertx.core.Vertx;
import io.vertx.ext.web.Router;
import io.vertx.ext.web.handler.BodyHandler;
import io.vertx.ext.web.handler.LoggerHandler;

// All the routes in one place, like routes/api.php.
public final class ApiRouter {

    private ApiRouter() {}

    public static Router create(Vertx vertx, TaskHandler taskHandler) {
        Router router = Router.router(vertx);

        router.route().handler(LoggerHandler.create());
        router.route().handler(BodyHandler.create().setBodyLimit(100 * 1024));

        router.get("/api/health").handler(ctx -> Responses.sendJson(ctx, 200, Map.of("status", "UP")));

        // everything that starts with /api/tasks goes to the task router
        router.route("/api/tasks*").subRouter(taskRoutes(vertx, taskHandler));
        // when the report exists: router.route("/api/reports/*").subRouter(reportRoutes(...));

        router.route().failureHandler(Responses::handleFailure);
        router.errorHandler(404, ctx -> Responses.sendError(ctx, 404, "backend route not found"));

        return router;
    }

    // All the /api/tasks routes. The paths here are relative: "/" means /api/tasks.
    private static Router taskRoutes(Vertx vertx, TaskHandler taskHandler) {
        Router tasks = Router.router(vertx);

        tasks.get("/").handler(taskHandler::list);                   // GET    /api/tasks
        tasks.post("/").handler(taskHandler::create);                // POST   /api/tasks
        tasks.get("/:id").handler(taskHandler::get);                 // GET    /api/tasks/{id}
        tasks.put("/:id").handler(taskHandler::update);              // PUT    /api/tasks/{id}
        tasks.patch("/:id/status").handler(taskHandler::changeStatus); // PATCH /api/tasks/{id}/status
        tasks.delete("/:id").handler(taskHandler::delete);           // DELETE /api/tasks/{id}

        return tasks;
    }
}