package witness;

import java.lang.reflect.*;
import java.math.BigDecimal;
import java.util.*;

/** A small JSON reader and writer, with the object mapping Jackson does by default. */
public final class Json {
    private Json() {}

    /* ------------------------------------------------------------------ Reading */

    public static Object parse(String text) {
        Reader reader = new Reader(text);
        reader.space();
        Object value = reader.value();
        reader.space();
        if (reader.at < text.length()) throw new IllegalArgumentException("Unexpected text after the JSON");
        return value;
    }

    private static final class Reader {
        final String s;
        int at;

        Reader(String s) { this.s = s; }

        void space() { while (at < s.length() && Character.isWhitespace(s.charAt(at))) at++; }

        Object value() {
            if (at >= s.length()) throw new IllegalArgumentException("Unexpected end of JSON");
            char c = s.charAt(at);
            if (c == '{') return object();
            if (c == '[') return array();
            if (c == '"') return string();
            if (s.startsWith("true", at)) { at += 4; return Boolean.TRUE; }
            if (s.startsWith("false", at)) { at += 5; return Boolean.FALSE; }
            if (s.startsWith("null", at)) { at += 4; return null; }
            return number();
        }

        Map<String, Object> object() {
            Map<String, Object> out = new LinkedHashMap<>();
            at++;
            space();
            if (s.charAt(at) == '}') { at++; return out; }
            while (true) {
                space();
                String key = string();
                space();
                if (s.charAt(at++) != ':') throw new IllegalArgumentException("Expected ':'");
                space();
                out.put(key, value());
                space();
                char c = s.charAt(at++);
                if (c == '}') return out;
                if (c != ',') throw new IllegalArgumentException("Expected ',' or '}'");
            }
        }

        List<Object> array() {
            List<Object> out = new ArrayList<>();
            at++;
            space();
            if (s.charAt(at) == ']') { at++; return out; }
            while (true) {
                space();
                out.add(value());
                space();
                char c = s.charAt(at++);
                if (c == ']') return out;
                if (c != ',') throw new IllegalArgumentException("Expected ',' or ']'");
            }
        }

        String string() {
            if (s.charAt(at) != '"') throw new IllegalArgumentException("Expected a string");
            at++;
            StringBuilder out = new StringBuilder();
            while (true) {
                char c = s.charAt(at++);
                if (c == '"') return out.toString();
                if (c != '\\') { out.append(c); continue; }
                char e = s.charAt(at++);
                switch (e) {
                    case 'n' -> out.append('\n');
                    case 't' -> out.append('\t');
                    case 'r' -> out.append('\r');
                    case 'b' -> out.append('\b');
                    case 'f' -> out.append('\f');
                    case 'u' -> { out.append((char) Integer.parseInt(s.substring(at, at + 4), 16)); at += 4; }
                    default -> out.append(e);
                }
            }
        }

        Object number() {
            int start = at;
            while (at < s.length() && "+-0123456789.eE".indexOf(s.charAt(at)) >= 0) at++;
            String text = s.substring(start, at);
            if (text.isEmpty()) throw new IllegalArgumentException("Unexpected character '" + s.charAt(start) + "'");
            if (text.contains(".") || text.contains("e") || text.contains("E")) return Double.valueOf(text);
            long value = Long.parseLong(text);
            return value >= Integer.MIN_VALUE && value <= Integer.MAX_VALUE ? (Object) (int) value : (Object) value;
        }
    }

    /* ------------------------------------------------------------------ Writing */

    public static String write(Object value) {
        StringBuilder out = new StringBuilder();
        write(value, out);
        return out.toString();
    }

    @SuppressWarnings("unchecked")
    private static void write(Object value, StringBuilder out) {
        if (value == null) { out.append("null"); return; }
        if (value instanceof String || value instanceof Character || value instanceof Enum<?>) { quote(value.toString(), out); return; }
        if (value instanceof Boolean) { out.append(value); return; }
        if (value instanceof Number) {
            if (value instanceof Double d && (d.isNaN() || d.isInfinite())) out.append("null");
            else if (value instanceof BigDecimal b) out.append(b.toPlainString());
            else out.append(value);
            return;
        }
        if (value instanceof Optional<?> optional) { write(optional.orElse(null), out); return; }
        if (value instanceof Map<?, ?> map) {
            out.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                if (!first) out.append(',');
                first = false;
                quote(String.valueOf(entry.getKey()), out);
                out.append(':');
                write(entry.getValue(), out);
            }
            out.append('}');
            return;
        }
        if (value instanceof Iterable<?> items) {
            out.append('[');
            boolean first = true;
            for (Object item : items) {
                if (!first) out.append(',');
                first = false;
                write(item, out);
            }
            out.append(']');
            return;
        }
        if (value.getClass().isArray()) {
            out.append('[');
            for (int i = 0; i < Array.getLength(value); i++) {
                if (i > 0) out.append(',');
                write(Array.get(value, i), out);
            }
            out.append(']');
            return;
        }
        if (value instanceof java.time.temporal.Temporal) { quote(value.toString(), out); return; }
        // An object: the fields of a record, or the getters of a class.
        Map<String, Object> fields = new LinkedHashMap<>();
        Class<?> type = value.getClass();
        try {
            if (type.isRecord()) {
                for (RecordComponent component : type.getRecordComponents()) {
                    Method accessor = component.getAccessor();
                    accessor.setAccessible(true);
                    fields.put(component.getName(), accessor.invoke(value));
                }
            } else {
                for (Field field : allFields(type)) {
                    if (Modifier.isStatic(field.getModifiers()) || Modifier.isTransient(field.getModifiers())) continue;
                    String name = field.getName();
                    String capital = Character.toUpperCase(name.charAt(0)) + name.substring(1);
                    Method getter = find(type, "get" + capital);
                    if (getter == null) getter = find(type, "is" + capital);
                    if (getter != null) fields.put(name, getter.invoke(value));
                    else if (Modifier.isPublic(field.getModifiers())) fields.put(name, field.get(value));
                }
            }
        } catch (ReflectiveOperationException failure) {
            throw new IllegalStateException(failure);
        }
        write(fields, out);
    }

    private static Method find(Class<?> type, String name) {
        try {
            Method method = type.getMethod(name);
            return method.getParameterCount() == 0 ? method : null;
        } catch (NoSuchMethodException none) {
            return null;
        }
    }

    private static List<Field> allFields(Class<?> type) {
        List<Field> fields = new ArrayList<>();
        for (Class<?> c = type; c != null && c != Object.class; c = c.getSuperclass())
            fields.addAll(0, Arrays.asList(c.getDeclaredFields()));
        return fields;
    }

    private static void quote(String text, StringBuilder out) {
        out.append('"');
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> {
                    if (c < 0x20) out.append(String.format("\\u%04x", (int) c));
                    else out.append(c);
                }
            }
        }
        out.append('"');
    }

    /* ------------------------------------------------------------------ Mapping to objects */

    @SuppressWarnings({"unchecked", "rawtypes"})
    public static Object convert(Object raw, Type type) throws ReflectiveOperationException {
        if (raw == null) return defaultFor(type);
        Class<?> cls = type instanceof Class<?> c ? c : type instanceof ParameterizedType p ? (Class<?>) p.getRawType() : Object.class;
        if (cls == String.class) {
            if (!(raw instanceof String)) throw new IllegalArgumentException("Expected a string");
            return raw;
        }
        if (cls == int.class || cls == Integer.class) return number(raw).intValue();
        if (cls == long.class || cls == Long.class) return number(raw).longValue();
        if (cls == double.class || cls == Double.class) return number(raw).doubleValue();
        if (cls == float.class || cls == Float.class) return number(raw).floatValue();
        if (cls == short.class || cls == Short.class) return number(raw).shortValue();
        if (cls == BigDecimal.class) return new BigDecimal(raw.toString());
        if (cls == boolean.class || cls == Boolean.class) {
            if (raw instanceof Boolean) return raw;
            if (raw instanceof String text) return Boolean.parseBoolean(text);
            throw new IllegalArgumentException("Expected true or false");
        }
        if (cls == java.time.LocalDate.class) return java.time.LocalDate.parse(raw.toString());
        if (cls == java.time.LocalDateTime.class) return java.time.LocalDateTime.parse(raw.toString());
        if (cls.isEnum()) {
            for (Object constant : cls.getEnumConstants()) if (constant.toString().equals(raw.toString())) return constant;
            throw new IllegalArgumentException("Unknown value " + raw);
        }
        if (cls == Object.class) return raw;
        if (List.class.isAssignableFrom(cls) || Collection.class == cls || Iterable.class == cls || Set.class == cls) {
            if (!(raw instanceof List<?> items)) throw new IllegalArgumentException("Expected a list");
            Type element = type instanceof ParameterizedType p ? p.getActualTypeArguments()[0] : Object.class;
            Collection<Object> out = Set.class.isAssignableFrom(cls) ? new LinkedHashSet<>() : new ArrayList<>();
            for (Object item : items) out.add(convert(item, element));
            return out;
        }
        if (Map.class.isAssignableFrom(cls)) {
            if (!(raw instanceof Map<?, ?> map)) throw new IllegalArgumentException("Expected an object");
            Type element = type instanceof ParameterizedType p && p.getActualTypeArguments().length == 2 ? p.getActualTypeArguments()[1] : Object.class;
            Map<String, Object> out = new LinkedHashMap<>();
            for (Map.Entry<?, ?> entry : map.entrySet()) out.put(String.valueOf(entry.getKey()), convert(entry.getValue(), element));
            return out;
        }
        if (cls.isArray()) {
            List<?> items = (List<?>) raw;
            Object array = Array.newInstance(cls.getComponentType(), items.size());
            for (int i = 0; i < items.size(); i++) Array.set(array, i, convert(items.get(i), cls.getComponentType()));
            return array;
        }
        if (!(raw instanceof Map<?, ?> map)) throw new IllegalArgumentException("Expected an object");
        if (cls.isRecord()) {
            RecordComponent[] components = cls.getRecordComponents();
            Class<?>[] types = new Class<?>[components.length];
            Object[] values = new Object[components.length];
            for (int i = 0; i < components.length; i++) {
                types[i] = components[i].getType();
                values[i] = convert(map.get(components[i].getName()), components[i].getGenericType());
            }
            Constructor<?> constructor = cls.getDeclaredConstructor(types);
            constructor.setAccessible(true);
            return constructor.newInstance(values);
        }
        Constructor<?> constructor = cls.getDeclaredConstructor();
        constructor.setAccessible(true);
        Object object = constructor.newInstance();
        for (Field field : allFields(cls)) {
            if (Modifier.isStatic(field.getModifiers()) || !map.containsKey(field.getName())) continue;
            field.setAccessible(true);
            field.set(object, convert(map.get(field.getName()), field.getGenericType()));
        }
        return object;
    }

    private static Object defaultFor(Type type) {
        if (type == int.class) return 0;
        if (type == long.class) return 0L;
        if (type == double.class) return 0.0;
        if (type == boolean.class) return false;
        if (type == float.class) return 0f;
        if (type == short.class) return (short) 0;
        return null;
    }

    private static Number number(Object raw) {
        if (raw instanceof Number n) return n;
        if (raw instanceof String text) return new BigDecimal(text.trim());
        throw new IllegalArgumentException("Expected a number");
    }

    /** The value of a record's or class's field, by name (for validation). */
    static Object fieldValue(Object object, String name) throws ReflectiveOperationException {
        Class<?> type = object.getClass();
        if (type.isRecord()) {
            Method accessor = type.getDeclaredMethod(name);
            accessor.setAccessible(true);
            return accessor.invoke(object);
        }
        for (Field field : allFields(type)) if (field.getName().equals(name)) { field.setAccessible(true); return field.get(object); }
        return null;
    }

    static List<AnnotatedElementOf> constraintsOf(Class<?> type) {
        List<AnnotatedElementOf> out = new ArrayList<>();
        if (type.isRecord()) {
            for (RecordComponent component : type.getRecordComponents()) {
                // Annotations on a record component land on its field.
                try {
                    out.add(new AnnotatedElementOf(component.getName(), type.getDeclaredField(component.getName())));
                } catch (NoSuchFieldException none) {
                    // No field: nothing to check.
                }
            }
        } else {
            for (Field field : allFields(type)) out.add(new AnnotatedElementOf(field.getName(), field));
        }
        return out;
    }

    record AnnotatedElementOf(String name, AnnotatedElement element) {}
}
