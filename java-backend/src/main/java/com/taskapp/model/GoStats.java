package com.taskapp.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.Map;

// what Go returns from GET /db/stats
@JsonIgnoreProperties(ignoreUnknown = true)
public record GoStats(Map<String, Integer> byStatus, Map<String, Integer> byAssignee) {}