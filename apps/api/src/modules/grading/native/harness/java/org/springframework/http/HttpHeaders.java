package org.springframework.http;

import java.util.LinkedHashMap;
import java.util.Map;

public class HttpHeaders {
    private final Map<String, String> values = new LinkedHashMap<>();

    public void add(String name, String value) { values.put(name.toLowerCase(), value); }
    public void set(String name, String value) { values.put(name.toLowerCase(), value); }
    public String getFirst(String name) { return values.get(name.toLowerCase()); }
    public void setLocation(java.net.URI location) { set("location", location.toString()); }
    public Map<String, String> asMap() { return values; }
}
