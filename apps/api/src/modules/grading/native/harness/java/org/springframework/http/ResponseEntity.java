package org.springframework.http;

import java.net.URI;

public class ResponseEntity<T> {
    private final HttpStatus status;
    private final T body;
    private final HttpHeaders headers;

    public ResponseEntity(HttpStatus status) { this(null, null, status); }
    public ResponseEntity(T body, HttpStatus status) { this(body, null, status); }
    public ResponseEntity(T body, HttpHeaders headers, HttpStatus status) {
        this.status = status;
        this.body = body;
        this.headers = headers == null ? new HttpHeaders() : headers;
    }

    public HttpStatus getStatusCode() { return status; }
    public int getStatusCodeValue() { return status.value(); }
    public T getBody() { return body; }
    public HttpHeaders getHeaders() { return headers; }

    public static <T> ResponseEntity<T> ok(T body) { return new ResponseEntity<>(body, HttpStatus.OK); }
    public static BodyBuilder ok() { return new BodyBuilder(HttpStatus.OK); }
    public static BodyBuilder status(HttpStatus status) { return new BodyBuilder(status); }
    public static BodyBuilder status(int code) { return new BodyBuilder(HttpStatus.valueOf(code)); }
    public static BodyBuilder badRequest() { return new BodyBuilder(HttpStatus.BAD_REQUEST); }
    public static BodyBuilder notFound() { return new BodyBuilder(HttpStatus.NOT_FOUND); }
    public static BodyBuilder noContent() { return new BodyBuilder(HttpStatus.NO_CONTENT); }
    public static BodyBuilder created(URI location) {
        BodyBuilder builder = new BodyBuilder(HttpStatus.CREATED);
        return builder.location(location);
    }

    public static class BodyBuilder {
        private final HttpStatus status;
        private final HttpHeaders headers = new HttpHeaders();

        BodyBuilder(HttpStatus status) { this.status = status; }

        public BodyBuilder header(String name, String value) { headers.add(name, value); return this; }
        public BodyBuilder location(URI location) { headers.setLocation(location); return this; }
        public <T> ResponseEntity<T> body(T body) { return new ResponseEntity<>(body, headers, status); }
        public <T> ResponseEntity<T> build() { return new ResponseEntity<>(null, headers, status); }
    }
}
