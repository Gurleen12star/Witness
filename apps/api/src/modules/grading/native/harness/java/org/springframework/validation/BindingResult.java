package org.springframework.validation;

import java.util.List;

public class BindingResult {
    private final List<FieldError> errors;

    public BindingResult(List<FieldError> errors) { this.errors = errors; }
    public List<FieldError> getFieldErrors() { return errors; }
    public boolean hasErrors() { return !errors.isEmpty(); }
}
