package com.taskapp;

import com.taskapp.client.GoClient;
import com.taskapp.config.AppConfig;
import com.taskapp.service.TaskService;
import com.taskapp.web.ApiRouter;
import com.taskapp.web.TaskHandler;
import io.vertx.core.AbstractVerticle;
import io.vertx.core.Promise;
import io.vertx.ext.web.client.WebClient;

public class MainVerticle extends AbstractVerticle {

    @Override
    public void start(Promise<Void> startPromise) {
        AppConfig config = AppConfig.fromEnv();

        // Wiring: create each object once and give it what it needs.
        // BEST PRACTICE: ONE shared WebClient for the whole app, never one per request.
        GoClient goClient = new GoClient(WebClient.create(vertx), config.goHost(), config.goPort());
        TaskHandler taskHandler = new TaskHandler(new TaskService(goClient));

        vertx.createHttpServer()
             .requestHandler(ApiRouter.create(vertx, taskHandler))
             .listen(config.httpPort())
             .onSuccess(server -> {
                 System.out.println("Java API on :" + config.httpPort()
                         + ", Go service at " + config.goHost() + ":" + config.goPort());
                 startPromise.complete();
             })
             .onFailure(startPromise::fail);
    }
}