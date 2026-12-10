package org.springframework.validation;

public class FieldError {
    private final String field;
    private final String message;

    public FieldError(String field, String message) { this.field = field; this.message = message; }
    public String getField() { return field; }
    public String getDefaultMessage() { return message; }
}
