package jakarta.servlet.http;

import java.util.Map;

/** The part of a servlet request a filter usually reads. */
public class HttpServletRequest {
    private final String method;
    private final String path;
    private final Map<String, String> query;
    private final Map<String, String> headers;

    public HttpServletRequest(String method, String path, Map<String, String> query, Map<String, String> headers) {
        this.method = method;
        this.path = path;
        this.query = query;
        this.headers = headers;
    }

    public String getMethod() { return method; }
    public String getRequestURI() { return path; }
    public String getServletPath() { return path; }
    public String getHeader(String name) { return headers.get(name.toLowerCase()); }
    public String getParameter(String name) { return query.get(name); }
}
