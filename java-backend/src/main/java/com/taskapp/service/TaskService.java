package com.taskapp.service;

import java.util.List;

import com.taskapp.client.GoClient;
import com.taskapp.error.ApiException;
import com.taskapp.model.StatusRequest;
import com.taskapp.model.TaskRequest;
import com.taskapp.validation.TaskValidator;

import io.vertx.core.Future;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

public class TaskService {

    private final GoClient goClient;

    public TaskService(GoClient goClient) {
        this.goClient = goClient;
    }

    public Future<JsonArray> list(String q) {
        return goClient.listTasks(q);
    }

    public Future<JsonObject> create(TaskRequest task) {
        List<String> errors = TaskValidator.validate(task);
        if (!errors.isEmpty()) {
            return Future.failedFuture(ApiException.badRequest(errors)); // Go is never called
        }
        return goClient.createTask(task);
    }

        public Future<JsonObject> get(int id) {
        return goClient.getTask(id);
    }

    public Future<JsonObject> update(int id, TaskRequest task) {
        List<String> errors = TaskValidator.validate(task); // same rules as create
        if (!errors.isEmpty()) {
            return Future.failedFuture(ApiException.badRequest(errors));
        }
        return goClient.updateTask(id, task);
    }

    public Future<JsonObject> changeStatus(int id, StatusRequest request) {
        List<String> errors = TaskValidator.validateStatus(request);
        if (!errors.isEmpty()) {
            return Future.failedFuture(ApiException.badRequest(errors));
        }
        return goClient.changeStatus(id, request);
    }

    public Future<Void> delete(int id) {
        return goClient.deleteTask(id);
    }
}