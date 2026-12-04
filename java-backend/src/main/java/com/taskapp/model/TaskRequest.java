package com.taskapp.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TaskRequest(String title, String description, String status, String assignee,
                          List<SubtaskRequest> subtasks) {}