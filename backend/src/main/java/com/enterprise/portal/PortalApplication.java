package com.enterprise.portal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * The starting point of the backend.
 * Running main() starts a web server on port 8080 and scans this package
 * (and sub-packages) for @RestController, @Service, @Configuration classes.
 */
@SpringBootApplication
public class PortalApplication {

    public static void main(String[] args) {
        SpringApplication.run(PortalApplication.class, args);
    }
}
