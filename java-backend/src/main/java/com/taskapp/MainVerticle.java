package com.taskapp;
import com.taskapp.client.GoClient;
import com.taskapp.service.TaskService;
import com.taskapp.web.TaskHandler;
import com.taskapp.config.AppConfig;
import com.taskapp.web.Responses;
import io.vertx.core.AbstractVerticle;
import io.vertx.core.Promise;
import io.vertx.ext.web.Router;
import io.vertx.ext.web.client.WebClient;
import io.vertx.ext.web.handler.BodyHandler;
import io.vertx.ext.web.handler.LoggerHandler;
import java.util.Map;

public class MainVerticle extends AbstractVerticle {

    @Override
    public void start(Promise<Void> startPromise) {
        AppConfig config = AppConfig.fromEnv();

        vertx.createHttpServer()
             .requestHandler(createRouter(config))
             .listen(config.httpPort())
             .onSuccess(server -> {
                 System.out.println("Java API on :" + config.httpPort()
                         + ", Go service at " + config.goHost() + ":" + config.goPort());
                 startPromise.complete();
             })
             .onFailure(startPromise::fail);
    }

    private Router createRouter(AppConfig config) {
        Router router = Router.router(vertx);

        // prints one line per request (method, path, status, time), like the Go Logger
        router.route().handler(LoggerHandler.create());
        // reads the request body. BEST PRACTICE: a size limit (100 KB) so nobody sends a huge body
        router.route().handler(BodyHandler.create().setBodyLimit(100 * 1024));

        router.get("/api/health").handler(ctx -> Responses.sendJson(ctx, 200, Map.of("status", "UP")));

        // WIRING AND ROUTES GO HERE (added in the next steps)
        // BEST PRACTICE: ONE shared WebClient for the whole app, never one per request
        GoClient goClient = new GoClient(WebClient.create(vertx), config.goHost(), config.goPort());
        TaskService taskService = new TaskService(goClient);
        TaskHandler taskHandler = new TaskHandler(taskService);

        router.get("/api/tasks").handler(taskHandler::list);
        router.post("/api/tasks").handler(taskHandler::create);
        router.get("/api/tasks/:id").handler(taskHandler::get);
        router.put("/api/tasks/:id").handler(taskHandler::update);
        router.patch("/api/tasks/:id/status").handler(taskHandler::changeStatus);
        router.delete("/api/tasks/:id").handler(taskHandler::delete);
        // one place that turns every failure into a JSON error
        router.route().failureHandler(Responses::handleFailure);
        router.errorHandler(404, ctx -> Responses.sendError(ctx, 404, "route not found"));

        return router;
    }
}