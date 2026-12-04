package com.taskapp.validation;

import com.taskapp.model.StatusRequest;
import com.taskapp.model.SubtaskRequest;
import com.taskapp.model.TaskRequest;
import java.util.ArrayList;
import java.util.List;

// Pure rules: data in, list of messages out. No HTTP, no Vert.x.
public final class TaskValidator {

    // the single list of valid statuses. The report uses it too (Step 8).
    public static final List<String> STATUSES = List.of("TODO", "IN_PROGRESS", "DONE");

    // same limits as the database columns in schema.sql
    private static final int MAX_TITLE = 200;
    private static final int MAX_DESCRIPTION = 2000;
    private static final int MAX_ASSIGNEE = 100;

    private TaskValidator() {}

    // used by create and update
    public static List<String> validate(TaskRequest task) {
        List<String> errors = new ArrayList<>();

        if (isBlank(task.title())) {
            errors.add("title is required");
        } else if (task.title().length() > MAX_TITLE) {
            errors.add("title must be at most " + MAX_TITLE + " characters");
        }
        if (isLongerThan(task.description(), MAX_DESCRIPTION)) {
            errors.add("description must be at most " + MAX_DESCRIPTION + " characters");
        }
        if (isLongerThan(task.assignee(), MAX_ASSIGNEE)) {
            errors.add("assignee must be at most " + MAX_ASSIGNEE + " characters");
        }

        // status is optional (Go uses TODO), but if it is sent it must be valid
        if (task.status() != null && !STATUSES.contains(task.status())) {
            errors.add("status must be one of " + STATUSES);
        }

        if (task.subtasks() != null) {
            for (int i = 0; i < task.subtasks().size(); i++) {
                SubtaskRequest subtask = task.subtasks().get(i);
                if (subtask == null || isBlank(subtask.title())) {
                    errors.add("subtask " + (i + 1) + " needs a title");
                } else if (subtask.title().length() > MAX_TITLE) {
                    errors.add("subtask " + (i + 1) + " title must be at most " + MAX_TITLE + " characters");
                }
            }
        }
        return errors;
    }

    // used by the change status route: status is required here
    public static List<String> validateStatus(StatusRequest request) {
        List<String> errors = new ArrayList<>();
        if (request.status() == null || !STATUSES.contains(request.status())) {
            errors.add("status is required and must be one of " + STATUSES);
        }
        return errors;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static boolean isLongerThan(String value, int max) {
        return value != null && value.length() > max;
    }
}