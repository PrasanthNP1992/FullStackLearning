package com.enterprise.portal.common.error;

/**
 * Thrown when something asked for by id does not exist (e.g. employee 99).
 * GlobalExceptionHandler turns it into a 404 response.
 *
 * "extends RuntimeException" = an unchecked exception: methods don't have to declare "throws".
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String resource, Long id) {
        super(resource + " " + id + " not found");
    }
}
