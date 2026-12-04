package com.taskapp.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true) // Angular may send an "id": ignore it, do not fail
public record SubtaskRequest(String title, @JsonProperty("isDone") boolean done) {}