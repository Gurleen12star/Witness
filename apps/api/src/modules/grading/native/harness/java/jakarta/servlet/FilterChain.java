package jakarta.servlet;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

public interface FilterChain {
    void doFilter(HttpServletRequest request, HttpServletResponse response) throws IOException, ServletException;
}
