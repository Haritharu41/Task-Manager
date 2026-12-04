package com.taskapp;

import io.vertx.core.Vertx;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class Main {

    private static final Logger log = LoggerFactory.getLogger(Main.class);

    public static void main(String[] args) {
        Vertx vertx = Vertx.vertx();
        vertx.deployVerticle(new MainVerticle())
             .onFailure(err -> {
                 log.error("Could not start the server", err);
                 vertx.close(); // stop the program if the server could not start
             });
    }
}