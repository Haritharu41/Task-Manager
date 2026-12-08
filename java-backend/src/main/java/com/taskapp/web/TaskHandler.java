package com.taskapp.web;

import com.taskapp.error.ApiException;
import com.taskapp.model.StatusRequest;
import com.taskapp.model.TaskRequest;
import com.taskapp.service.TaskService;

import io.vertx.core.json.DecodeException;
import io.vertx.core.json.JsonObject;
import io.vertx.ext.web.RoutingContext;

public class TaskHandler {

    private final TaskService taskService;

    public TaskHandler(TaskService taskService) {
        this.taskService = taskService;
    }

    // GET /api/tasks
    public void list(RoutingContext ctx) {
          String q = ctx.request().getParam("q");   // null if not in the URL
        taskService.list(q)
                .onSuccess(tasks -> Responses.sendJson(ctx, 200, tasks))
                .onFailure(ctx::fail); // sends the error to Responses.handleFailure
    }

        // POST /api/tasks
    public void create(RoutingContext ctx) {
        TaskRequest task = readBody(ctx, TaskRequest.class);

        taskService.create(task)
                .onSuccess(created -> Responses.sendJson(ctx, 201, created))
                .onFailure(ctx::fail);
    }

    // ---- helpers ----

    // Read the JSON body into a record, or throw 400.
    // Vert.x catches an exception thrown in a handler and sends it to the failure handler.
    private <T> T readBody(RoutingContext ctx, Class<T> type) {
        JsonObject json;
        try {
            json = ctx.body().asJsonObject();
        } catch (DecodeException e) {
            throw new ApiException(400, "body must be valid JSON");
        }
        if (json == null) {
            throw new ApiException(400, "request body is required");
        }
        try {
            return json.mapTo(type);
        } catch (IllegalArgumentException e) {
            throw new ApiException(400, "invalid request body"); // for example subtasks is not a list
        }
    }

    // read {id} from the URL, or throw 400
    private int parseId(RoutingContext ctx) {
        try {
            return Integer.parseInt(ctx.pathParam("id"));
        } catch (NumberFormatException e) {
            throw new ApiException(400, "invalid id");
        }
    }


        // GET /api/tasks/{id}
    public void get(RoutingContext ctx) {
        int id = parseId(ctx);

        taskService.get(id)
                .onSuccess(task -> Responses.sendJson(ctx, 200, task))
                .onFailure(ctx::fail); // Go's 404 becomes our 404
    }

    // PUT /api/tasks/{id}  (replaces the task and its subtasks)
    public void update(RoutingContext ctx) {
        int id = parseId(ctx);
        TaskRequest task = readBody(ctx, TaskRequest.class);

        taskService.update(id, task)
                .onSuccess(updated -> Responses.sendJson(ctx, 200, updated))
                .onFailure(ctx::fail);
    }

    // PATCH /api/tasks/{id}/status   body: {"status":"DONE"}
    public void changeStatus(RoutingContext ctx) {
        int id = parseId(ctx);
        StatusRequest request = readBody(ctx, StatusRequest.class);

        taskService.changeStatus(id, request)
                .onSuccess(result -> Responses.sendJson(ctx, 200, result))
                .onFailure(ctx::fail);
    }

    // DELETE /api/tasks/{id}
    public void delete(RoutingContext ctx) {
        int id = parseId(ctx);

        taskService.delete(id)
                .onSuccess(v -> Responses.sendNoContent(ctx)) // 204
                .onFailure(ctx::fail);
    }
}