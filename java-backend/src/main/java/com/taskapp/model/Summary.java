package com.taskapp.model;

import java.util.List;

public record Summary(int total, List<CountRow> byStatus, List<CountRow> byAssignee) {}
