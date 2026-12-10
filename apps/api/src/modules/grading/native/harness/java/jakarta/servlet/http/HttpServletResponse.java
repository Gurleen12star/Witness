package jakarta.servlet.http;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.LinkedHashMap;
import java.util.Map;

/** The part of a servlet response a filter usually changes: status, headers and a short body. */
public class HttpServletResponse {
    public static final int SC_OK = 200;
    public static final int SC_NOT_MODIFIED = 304;
    public static final int SC_BAD_REQUEST = 400;
    public static final int SC_UNAUTHORIZED = 401;
    public static final int SC_FORBIDDEN = 403;
    public static final int SC_NOT_FOUND = 404;
    public static final int SC_TOO_MANY_REQUESTS = 429;
    public static final int SC_SERVICE_UNAVAILABLE = 503;

    private int status = 0;
    private final Map<String, String> headers = new LinkedHashMap<>();
    private final StringWriter text = new StringWriter();
    private final PrintWriter writer = new PrintWriter(text);

    public void setStatus(int status) { this.status = status; }
    public int getStatus() { return status == 0 ? 200 : status; }
    public void setHeader(String name, String value) { headers.put(name.toLowerCase(), value); }
    public void addHeader(String name, String value) { headers.put(name.toLowerCase(), value); }
    public String getHeader(String name) { return headers.get(name.toLowerCase()); }
    public void setContentType(String type) { headers.put("content-type", type); }
    public PrintWriter getWriter() { return writer; }

    // The runner's side of the response.
    public boolean statusWasSet() { return status != 0; }
    public Map<String, String> headerMap() { return headers; }
    public String bodyText() { writer.flush(); return text.toString(); }
}
