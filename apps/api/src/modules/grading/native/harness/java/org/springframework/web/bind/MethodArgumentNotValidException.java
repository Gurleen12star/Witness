package org.springframework.web.bind;

import org.springframework.validation.BindingResult;

public class MethodArgumentNotValidException extends Exception {
    private final BindingResult result;

    public MethodArgumentNotValidException(BindingResult result) {
        super("Validation failed");
        this.result = result;
    }

    public BindingResult getBindingResult() { return result; }
}
