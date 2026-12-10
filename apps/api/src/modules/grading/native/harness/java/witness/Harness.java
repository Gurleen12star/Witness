package witness;

import java.io.*;
import java.lang.annotation.Annotation;
import java.lang.reflect.*;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;
import java.util.stream.Stream;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.*;
import org.springframework.http.*;
import org.springframework.stereotype.*;
import org.springframework.validation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

/**
 * Runs a student's Spring Boot controllers without the framework: the same annotations, found by
 * reflection, answering the same kinds of request. It reads one JSON request per line on standard
 * input and writes one JSON answer per line. It is a teaching runtime: what it does not know, it
 * says so, rather than guessing.
 */
public final class Harness {
    record Route(String method, Pattern pattern, List<String> names, Object bean, Method handler, String template) {}

    static final Map<Class<?>, Object> beans = new LinkedHashMap<>();
    static final List<Class<?>> classes = new ArrayList<>();
    static final List<Route> routes = new ArrayList<>();
    static final List<Object> advices = new ArrayList<>();

    public static void main(String[] args) throws Exception {
        PrintStream out = new PrintStream(new FileOutputStream(FileDescriptor.out), true, StandardCharsets.UTF_8);
        try {
            scan(Paths.get(args[0]));
            build();
        } catch (Throwable failure) {
            Throwable cause = failure instanceof InvocationTargetException && failure.getCause() != null ? failure.getCause() : failure;
            System.err.println("Your application did not start: " + cause);
            for (StackTraceElement frame : cause.getStackTrace()) {
                System.err.println("    at " + frame);
                if (frame.getClassName().startsWith("witness.")) break;
            }
            System.exit(3);
        }
        out.println("READY");
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        String line;
        while ((line = in.readLine()) != null) {
            if (line.isBlank()) continue;
            Map<String, Object> answer = new LinkedHashMap<>();
            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> request = (Map<String, Object>) Json.parse(line);
                answer.put("ok", true);
                answer.put("value", serve(request));
            } catch (Throwable failure) {
                answer.clear();
                answer.put("ok", false);
                answer.put("error", failure.getClass().getSimpleName() + ": " + failure.getMessage());
            }
            out.println(Json.write(answer));
        }
    }

    /* ------------------------------------------------------------------ Finding the classes */

    static void scan(Path root) throws Exception {
        List<Path> files;
        try (Stream<Path> walk = Files.walk(root)) {
            files = walk.filter(p -> p.toString().endsWith(".class")).sorted().toList();
        }
        java.net.URLClassLoader loader = new java.net.URLClassLoader(new java.net.URL[] {root.toUri().toURL()}, Harness.class.getClassLoader());
        for (Path file : files) {
            String name = root.relativize(file).toString();
            name = name.substring(0, name.length() - 6).replace('/', '.');
            if (name.startsWith("org.springframework") || name.startsWith("jakarta") || name.startsWith("witness.")) continue;
            if (name.contains("$") && !isMember(name)) continue;
            classes.add(Class.forName(name, true, loader));
        }
    }

    static boolean isMember(String name) { return true; }

    static boolean has(Class<?> type, Class<? extends Annotation> annotation) {
        return type.isAnnotationPresent(annotation);
    }

    static boolean isComponent(Class<?> type) {
        if (type.isInterface() || Modifier.isAbstract(type.getModifiers())) return false;
        return has(type, Service.class) || has(type, Component.class) || has(type, Repository.class)
            || has(type, RestController.class) || has(type, Controller.class) || has(type, Configuration.class)
            || has(type, RestControllerAdvice.class) || has(type, ControllerAdvice.class);
    }

    /* ------------------------------------------------------------------ The container */

    static void build() throws Exception {
        // @Bean methods first, so components that need them can find them.
        for (Class<?> type : classes) {
            if (!has(type, Configuration.class)) continue;
            Object config = instance(type, new ArrayDeque<>());
            for (Method method : type.getDeclaredMethods()) {
                if (!method.isAnnotationPresent(Bean.class)) continue;
                method.setAccessible(true);
                Object[] arguments = new Object[method.getParameterCount()];
                for (int i = 0; i < arguments.length; i++) arguments[i] = lookup(method.getParameterTypes()[i], new ArrayDeque<>());
                beans.put(method.getReturnType(), method.invoke(config, arguments));
            }
        }
        for (Class<?> type : classes) if (isComponent(type)) instance(type, new ArrayDeque<>());
        for (Object bean : new ArrayList<>(beans.values())) {
            Class<?> type = bean.getClass();
            if (has(type, RestControllerAdvice.class) || has(type, ControllerAdvice.class)) advices.add(bean);
            if (has(type, RestController.class) || has(type, Controller.class)) register(bean);
        }
    }

    static Object instance(Class<?> type, Deque<Class<?>> path) throws Exception {
        Object existing = beans.get(type);
        if (existing != null) return existing;
        if (path.contains(type)) throw new IllegalStateException("The beans depend on each other in a circle: " + type.getSimpleName());
        path.push(type);
        Constructor<?>[] constructors = type.getDeclaredConstructors();
        Constructor<?> chosen = constructors[0];
        for (Constructor<?> candidate : constructors) {
            if (candidate.isAnnotationPresent(Autowired.class) || candidate.getParameterCount() > chosen.getParameterCount()) chosen = candidate;
        }
        chosen.setAccessible(true);
        Object[] arguments = new Object[chosen.getParameterCount()];
        for (int i = 0; i < arguments.length; i++) arguments[i] = lookup(chosen.getParameterTypes()[i], path);
        Object bean = chosen.newInstance(arguments);
        for (Field field : type.getDeclaredFields()) {
            if (!field.isAnnotationPresent(Autowired.class)) continue;
            field.setAccessible(true);
            field.set(bean, lookup(field.getType(), path));
        }
        path.pop();
        beans.put(type, bean);
        return bean;
    }

    static Object lookup(Class<?> wanted, Deque<Class<?>> path) throws Exception {
        for (Map.Entry<Class<?>, Object> entry : beans.entrySet()) if (wanted.isAssignableFrom(entry.getKey())) return entry.getValue();
        for (Class<?> type : classes) {
            if (wanted.isAssignableFrom(type) && isComponent(type)) return instance(type, path);
        }
        throw new IllegalStateException("No bean of type " + wanted.getSimpleName() + ". Is it marked @Service, @Component or @Repository?");
    }

    /* ------------------------------------------------------------------ Routes */

    static void register(Object bean) {
        Class<?> type = bean.getClass();
        String base = "";
        RequestMapping top = type.getAnnotation(RequestMapping.class);
        if (top != null) base = first(top.value(), top.path());
        for (Method method : type.getDeclaredMethods()) {
            method.setAccessible(true);
            String verb = null;
            String path = "";
            if (method.isAnnotationPresent(GetMapping.class)) { verb = "GET"; GetMapping m = method.getAnnotation(GetMapping.class); path = first(m.value(), m.path()); }
            else if (method.isAnnotationPresent(PostMapping.class)) { verb = "POST"; PostMapping m = method.getAnnotation(PostMapping.class); path = first(m.value(), m.path()); }
            else if (method.isAnnotationPresent(PutMapping.class)) { verb = "PUT"; PutMapping m = method.getAnnotation(PutMapping.class); path = first(m.value(), m.path()); }
            else if (method.isAnnotationPresent(DeleteMapping.class)) { verb = "DELETE"; DeleteMapping m = method.getAnnotation(DeleteMapping.class); path = first(m.value(), m.path()); }
            else if (method.isAnnotationPresent(PatchMapping.class)) { verb = "PATCH"; PatchMapping m = method.getAnnotation(PatchMapping.class); path = first(m.value(), m.path()); }
            else if (method.isAnnotationPresent(RequestMapping.class)) {
                RequestMapping m = method.getAnnotation(RequestMapping.class);
                verb = m.method().length > 0 ? m.method()[0].name() : "GET";
                path = first(m.value(), m.path());
            }
            if (verb == null) continue;
            String template = ("/" + base + "/" + path).replaceAll("/+", "/");
            if (template.length() > 1 && template.endsWith("/")) template = template.substring(0, template.length() - 1);
            List<String> names = new ArrayList<>();
            Matcher variables = Pattern.compile("\\{([^}/]+)}").matcher(template);
            StringBuilder regex = new StringBuilder();
            int last = 0;
            while (variables.find()) {
                regex.append(Pattern.quote(template.substring(last, variables.start()))).append("([^/]+)");
                names.add(variables.group(1));
                last = variables.end();
            }
            regex.append(Pattern.quote(template.substring(last)));
            routes.add(new Route(verb, Pattern.compile(regex.toString()), names, bean, method, template));
        }
    }

    static String first(String[] a, String[] b) {
        if (a.length > 0) return a[0];
        if (b.length > 0) return b[0];
        return "";
    }

    /* ------------------------------------------------------------------ Serving a request */

    record Reply(int status, Object body, Map<String, String> headers) {}

    @SuppressWarnings("unchecked")
    static Map<String, Object> serve(Map<String, Object> request) throws Exception {
        String method = String.valueOf(request.getOrDefault("method", "GET")).toUpperCase();
        String target = (String) request.get("path");
        String path = target;
        Map<String, String> query = new LinkedHashMap<>();
        int mark = target.indexOf('?');
        if (mark >= 0) {
            path = target.substring(0, mark);
            for (String pair : target.substring(mark + 1).split("&")) {
                if (pair.isEmpty()) continue;
                int eq = pair.indexOf('=');
                String key = URLDecoder.decode(eq < 0 ? pair : pair.substring(0, eq), StandardCharsets.UTF_8);
                String value = eq < 0 ? "" : URLDecoder.decode(pair.substring(eq + 1), StandardCharsets.UTF_8);
                query.putIfAbsent(key, value);
            }
        }
        if (path.length() > 1 && path.endsWith("/")) path = path.substring(0, path.length() - 1);
        Map<String, String> headers = new LinkedHashMap<>();
        Object given = request.get("headers");
        if (given instanceof Map<?, ?> map) for (Map.Entry<?, ?> e : map.entrySet()) headers.put(String.valueOf(e.getKey()).toLowerCase(), String.valueOf(e.getValue()));
        String body = null;
        if (request.containsKey("json")) body = Json.write(request.get("json"));
        else if (request.containsKey("text")) body = (String) request.get("text");

        Reply reply = dispatch(method, path, query, headers, body);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("status", reply.status());
        Object payload = reply.body();
        String type = reply.headers().getOrDefault("content-type", "");
        if (payload instanceof String text && type.contains("json")) payload = Json.parse(text);
        out.put("body", payload == null ? "" : payload);
        Object wanted = request.get("headers_out");
        if (wanted instanceof List<?> names) {
            Map<String, Object> got = new LinkedHashMap<>();
            for (Object name : names) got.put(String.valueOf(name).toLowerCase(), reply.headers().get(String.valueOf(name).toLowerCase()));
            out.put("headers", got);
        }
        return out;
    }

    /** Runs the request through every filter bean, then the matching route. */
    static Reply dispatch(String verb, String path, Map<String, String> query, Map<String, String> headers, String body) {
        List<org.springframework.web.filter.OncePerRequestFilter> filters = new ArrayList<>();
        for (Object bean : beans.values()) if (bean instanceof org.springframework.web.filter.OncePerRequestFilter filter) filters.add(filter);
        if (filters.isEmpty()) return route(verb, path, query, headers, body);
        jakarta.servlet.http.HttpServletRequest request = new jakarta.servlet.http.HttpServletRequest(verb, path, query, headers);
        jakarta.servlet.http.HttpServletResponse response = new jakarta.servlet.http.HttpServletResponse();
        Reply[] inner = new Reply[1];
        jakarta.servlet.FilterChain chain = new jakarta.servlet.FilterChain() {
            int next = 0;
            public void doFilter(jakarta.servlet.http.HttpServletRequest r, jakarta.servlet.http.HttpServletResponse s)
                throws java.io.IOException, jakarta.servlet.ServletException {
                if (next < filters.size()) filters.get(next++).doFilter(r, s, this);
                else inner[0] = route(verb, path, query, headers, body);
            }
        };
        try {
            chain.doFilter(request, response);
        } catch (Throwable failure) {
            return handle(failure, path);
        }
        if (inner[0] == null) {
            Map<String, String> own = new LinkedHashMap<>(response.headerMap());
            return new Reply(response.getStatus(), response.bodyText(), own);
        }
        Map<String, String> merged = new LinkedHashMap<>(inner[0].headers());
        merged.putAll(response.headerMap());
        return new Reply(response.statusWasSet() ? response.getStatus() : inner[0].status(), inner[0].body(), merged);
    }

    static Reply route(String verb, String path, Map<String, String> query, Map<String, String> headers, String body) {
        List<Route> byPath = new ArrayList<>();
        Route chosen = null;
        Matcher found = null;
        for (Route route : routes) {
            Matcher matcher = route.pattern().matcher(path);
            if (!matcher.matches()) continue;
            byPath.add(route);
            if (route.method().equals(verb) && chosen == null) { chosen = route; found = matcher; }
        }
        if (chosen == null) {
            if (!byPath.isEmpty()) return problem(405, "Method Not Allowed", "Request method '" + verb + "' is not supported", path);
            return problem(404, "Not Found", "No static resource " + path.substring(Math.min(1, path.length())) + ".", path);
        }
        try {
            Object[] arguments = arguments(chosen, found, query, headers, body);
            Object result = chosen.handler().invoke(chosen.bean(), arguments);
            return reply(result, chosen.handler());
        } catch (InvocationTargetException wrapped) {
            return handle(wrapped.getCause(), path);
        } catch (BadRequest bad) {
            return handle(bad, path);
        } catch (Throwable failure) {
            return handle(failure, path);
        }
    }

    static final class BadRequest extends RuntimeException {
        final List<FieldError> fields;
        BadRequest(String message) { this(message, List.of()); }
        BadRequest(String message, List<FieldError> fields) { super(message); this.fields = fields; }
    }

    static Object[] arguments(Route route, Matcher matcher, Map<String, String> query, Map<String, String> headers, String body) throws Exception {
        Parameter[] parameters = route.handler().getParameters();
        Object[] out = new Object[parameters.length];
        for (int i = 0; i < parameters.length; i++) {
            Parameter parameter = parameters[i];
            Type type = parameter.getParameterizedType();
            if (parameter.isAnnotationPresent(PathVariable.class)) {
                PathVariable a = parameter.getAnnotation(PathVariable.class);
                String name = !a.value().isEmpty() ? a.value() : !a.name().isEmpty() ? a.name() : parameter.getName();
                int at = route.names().indexOf(name);
                if (at < 0) throw new IllegalStateException("There is no {" + name + "} in the path " + route.template() + ". Name it with @PathVariable(\"...\") or compile with -parameters.");
                out[i] = scalar(matcher.group(at + 1), type, name);
            } else if (parameter.isAnnotationPresent(RequestParam.class)) {
                RequestParam a = parameter.getAnnotation(RequestParam.class);
                String name = !a.value().isEmpty() ? a.value() : !a.name().isEmpty() ? a.name() : parameter.getName();
                String raw = query.get(name);
                boolean noDefault = a.defaultValue().startsWith("\n\t\t\n");
                if (raw == null && !noDefault) raw = a.defaultValue();
                if (raw == null) {
                    if (a.required() && !(parameter.getType() == java.util.Optional.class)) throw new BadRequest("Required request parameter '" + name + "' is not present");
                    out[i] = null;
                } else out[i] = scalar(raw, type, name);
            } else if (parameter.isAnnotationPresent(RequestHeader.class)) {
                RequestHeader a = parameter.getAnnotation(RequestHeader.class);
                String name = !a.value().isEmpty() ? a.value() : !a.name().isEmpty() ? a.name() : parameter.getName();
                String raw = headers.get(name.toLowerCase());
                if (raw == null && !a.defaultValue().startsWith("\n\t\t\n")) raw = a.defaultValue();
                if (raw == null && a.required()) throw new BadRequest("Required request header '" + name + "' is not present");
                out[i] = raw == null ? null : scalar(raw, type, name);
            } else if (parameter.isAnnotationPresent(RequestBody.class)) {
                if (body == null || body.isBlank()) throw new BadRequest("Required request body is missing");
                Object value;
                try {
                    value = Json.convert(Json.parse(body), type);
                } catch (RuntimeException | ReflectiveOperationException broken) {
                    Throwable why = broken instanceof InvocationTargetException ite && ite.getCause() != null ? ite.getCause() : broken;
                    throw new BadRequest("JSON parse error: " + why.getMessage());
                }
                if (parameter.isAnnotationPresent(Valid.class) && value != null) {
                    List<FieldError> problems = validate(value);
                    if (!problems.isEmpty()) throw new BadRequest("Validation failed", problems);
                }
                out[i] = value;
            } else {
                throw new IllegalStateException("The parameter '" + parameter.getName() + "' of " + route.handler().getName() + " needs @PathVariable, @RequestParam, @RequestHeader or @RequestBody.");
            }
        }
        return out;
    }

    static Object scalar(String raw, Type type, String name) {
        try {
            return Json.convert(type == String.class ? raw : typedScalar(raw, type), type);
        } catch (Exception failure) {
            throw new BadRequest("Failed to convert '" + name + "' with value: '" + raw + "'");
        }
    }

    static Object typedScalar(String raw, Type type) {
        if (type == int.class || type == Integer.class) return Integer.valueOf(raw.trim());
        if (type == long.class || type == Long.class) return Long.valueOf(raw.trim());
        if (type == double.class || type == Double.class) return Double.valueOf(raw.trim());
        if (type == boolean.class || type == Boolean.class) return Boolean.valueOf(raw.trim());
        return raw;
    }

    /* ------------------------------------------------------------------ Validation */

    static List<FieldError> validate(Object value) {
        List<FieldError> problems = new ArrayList<>();
        for (Json.AnnotatedElementOf element : Json.constraintsOf(value.getClass())) {
            Object got;
            try {
                got = Json.fieldValue(value, element.name());
            } catch (ReflectiveOperationException none) {
                continue;
            }
            AnnotatedElement a = element.element();
            String name = element.name();
            if (a.isAnnotationPresent(NotNull.class) && got == null) problems.add(new FieldError(name, a.getAnnotation(NotNull.class).message()));
            if (a.isAnnotationPresent(NotBlank.class) && (got == null || got.toString().isBlank())) problems.add(new FieldError(name, a.getAnnotation(NotBlank.class).message()));
            if (a.isAnnotationPresent(NotEmpty.class) && (got == null || (got instanceof Collection<?> c ? c.isEmpty() : got.toString().isEmpty()))) problems.add(new FieldError(name, a.getAnnotation(NotEmpty.class).message()));
            if (got == null) continue;
            if (a.isAnnotationPresent(Email.class) && !got.toString().matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) problems.add(new FieldError(name, a.getAnnotation(Email.class).message()));
            if (a.isAnnotationPresent(Size.class)) {
                Size size = a.getAnnotation(Size.class);
                int length = got instanceof Collection<?> c ? c.size() : got.toString().length();
                if (length < size.min() || length > size.max()) problems.add(new FieldError(name, size.message().isEmpty() ? "size must be between " + size.min() + " and " + size.max() : size.message()));
            }
            if (got instanceof Number number) {
                double n = number.doubleValue();
                if (a.isAnnotationPresent(Min.class) && n < a.getAnnotation(Min.class).value()) problems.add(new FieldError(name, a.getAnnotation(Min.class).message().isEmpty() ? "must be greater than or equal to " + a.getAnnotation(Min.class).value() : a.getAnnotation(Min.class).message()));
                if (a.isAnnotationPresent(Max.class) && n > a.getAnnotation(Max.class).value()) problems.add(new FieldError(name, a.getAnnotation(Max.class).message().isEmpty() ? "must be less than or equal to " + a.getAnnotation(Max.class).value() : a.getAnnotation(Max.class).message()));
                if (a.isAnnotationPresent(Positive.class) && n <= 0) problems.add(new FieldError(name, a.getAnnotation(Positive.class).message()));
                if (a.isAnnotationPresent(PositiveOrZero.class) && n < 0) problems.add(new FieldError(name, a.getAnnotation(PositiveOrZero.class).message()));
            }
        }
        return problems;
    }

    /* ------------------------------------------------------------------ Answers and errors */

    static Reply reply(Object result, Method handler) {
        Map<String, String> headers = new LinkedHashMap<>();
        int status = 200;
        ResponseStatus fixed = handler.getAnnotation(ResponseStatus.class);
        if (fixed != null) status = (fixed.code() != HttpStatus.INTERNAL_SERVER_ERROR ? fixed.code() : fixed.value()).value();
        Object body = result;
        if (result instanceof ResponseEntity<?> entity) {
            status = entity.getStatusCode().value();
            body = entity.getBody();
            headers.putAll(entity.getHeaders().asMap());
        }
        if (body == null) {
            if (status == 200 && handler.getReturnType() == void.class && fixed == null) return new Reply(200, null, headers);
            return new Reply(status, null, headers);
        }
        if (body instanceof CharSequence text) {
            headers.putIfAbsent("content-type", "text/plain;charset=UTF-8");
            return new Reply(status, text.toString(), headers);
        }
        headers.putIfAbsent("content-type", "application/json");
        return new Reply(status, Json.write(body), headers);
    }

    static Reply problem(int status, String reason, String message, String path) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status);
        body.put("error", reason);
        body.put("message", message);
        body.put("path", path);
        return new Reply(status, Json.write(body), Map.of("content-type", "application/json"));
    }

    static Reply handle(Throwable failure, String path) {
        Throwable cause = failure instanceof InvocationTargetException && failure.getCause() != null ? failure.getCause() : failure;
        Throwable asException = cause;
        if (cause instanceof BadRequest bad && !bad.fields.isEmpty()) asException = new MethodArgumentNotValidException(new BindingResult(bad.fields));
        for (Object advice : advices) {
            Reply handled = tryHandlers(advice, asException);
            if (handled != null) return handled;
        }
        if (cause instanceof ResponseStatusException rse) {
            return problem(rse.getStatusCode().value(), rse.getStatusCode().getReasonPhrase(), rse.getReason() == null ? "" : rse.getReason(), path);
        }
        if (cause instanceof BadRequest bad) {
            if (bad.fields.isEmpty()) return problem(400, "Bad Request", bad.getMessage(), path);
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("status", 400);
            body.put("error", "Bad Request");
            body.put("message", "Validation failed");
            List<Map<String, Object>> errors = new ArrayList<>();
            for (FieldError error : bad.fields) {
                Map<String, Object> entry = new LinkedHashMap<>();
                entry.put("field", error.getField());
                entry.put("message", error.getDefaultMessage());
                errors.add(entry);
            }
            body.put("errors", errors);
            body.put("path", path);
            return new Reply(400, Json.write(body), Map.of("content-type", "application/json"));
        }
        ResponseStatus annotated = cause.getClass().getAnnotation(ResponseStatus.class);
        if (annotated != null) {
            HttpStatus status = annotated.code() != HttpStatus.INTERNAL_SERVER_ERROR ? annotated.code() : annotated.value();
            return problem(status.value(), status.getReasonPhrase(), cause.getMessage() == null ? "" : cause.getMessage(), path);
        }
        System.err.println("Unhandled " + cause);
        return problem(500, "Internal Server Error", "", path);
    }

    static Reply tryHandlers(Object owner, Throwable failure) {
        Method best = null;
        for (Method method : owner.getClass().getDeclaredMethods()) {
            ExceptionHandler handler = method.getAnnotation(ExceptionHandler.class);
            if (handler == null) continue;
            Class<?>[] handled = handler.value().length > 0 ? handler.value() : method.getParameterTypes().length > 0 && Throwable.class.isAssignableFrom(method.getParameterTypes()[0]) ? new Class<?>[] {method.getParameterTypes()[0]} : new Class<?>[0];
            for (Class<?> type : handled) if (type.isInstance(failure) && (best == null || true)) best = method;
        }
        if (best == null) return null;
        try {
            best.setAccessible(true);
            Object[] arguments = new Object[best.getParameterCount()];
            for (int i = 0; i < arguments.length; i++) if (best.getParameterTypes()[i].isInstance(failure)) arguments[i] = failure;
            return reply(best.invoke(owner, arguments), best);
        } catch (InvocationTargetException wrapped) {
            return problem(500, "Internal Server Error", "", "");
        } catch (ReflectiveOperationException broken) {
            return problem(500, "Internal Server Error", "", "");
        }
    }
}
