package com.enterprise.portal.common.error;

/**
 * A field passed the @Valid annotation checks, but a check that needs the DATABASE failed.
 * Example: departmentId = 99, but there is no department 99.
 *
 * GlobalExceptionHandler turns it into the same 400 + fieldErrors reply as @Valid,
 * so Angular shows the message under that field without any special code.
 */
public class FieldValidationException extends RuntimeException {

    private final String field;

    public FieldValidationException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
