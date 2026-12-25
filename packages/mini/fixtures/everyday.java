import java.util.*;
import java.util.stream.*;
interface Shape { double area(); default String name() { return "shape"; } }
abstract class Base implements Shape { protected String id; static int count = 0; Base(String id) { this.id = id; count++; show(); } void show() { System.out.println("Base " + id); } public String toString() { return id + ":" + area(); } }
class Circle extends Base { private double r; Circle(double r) { super("circle"); this.r = r; } public double area() { return Math.PI * r * r; } @Override void show() { System.out.println("Circle r=" + r); } }
class Sq extends Base { int s; Sq(int s) { super("sq"); this.s = s; } public double area() { return s * s; } public String name() { return "square"; } }
enum Color { RED(1), GREEN(2) { String hi() { return "g!"; } }; final int code; Color(int c) { code = c; } String hi() { return name().toLowerCase(); } }
record Point(int x, int y) { Point { if (x < 0) throw new IllegalArgumentException("neg"); } double dist() { return Math.sqrt(x * x + y * y); } }
class Node<T> { T val; Node<T> next; Node(T v) { val = v; } }
class MyList<T extends Comparable<T>> implements Iterable<T> { Node<T> head; int n; void add(T v) { Node<T> x = new Node<>(v); x.next = head; head = x; n++; } T max() { T m = head.val; for (Node<T> p = head; p != null; p = p.next) if (p.val.compareTo(m) > 0) m = p.val; return m; }
  public Iterator<T> iterator() { return new Iterator<T>() { Node<T> at = head; public boolean hasNext() { return at != null; } public T next() { T v = at.val; at = at.next; return v; } }; } }
class BadException extends Exception { int c; BadException(String m, int c) { super(m); this.c = c; } }
public class Main {
  static int fib(int n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }
  static int[] memo = new int[50];
  static void risky(int k) throws BadException { if (k > 2) throw new BadException("too big", k); System.out.println("ok " + k); }
  static int tryIt() { try { return 1; } finally { System.out.println("finally"); } }
  static int sum(int... xs) { int t = 0; for (int x : xs) t += x; return t; }
  public static void main(String[] args) {
    List<Shape> shapes = List.of(new Circle(1.5), new Sq(3));
    for (Shape s : shapes) System.out.println(s + " " + s.name());
    System.out.println(Base.count + " " + fib(15) + " " + 7 / 2 + " " + 7 / 2.0 + " " + (char) ('a' + 1) + " " + ('a' + 1) + " " + 1e10 + " " + 100.0f / 3);
    Map<String, Integer> m = new HashMap<>(); for (String w : "the cat and the dog and the bird".split(" ")) m.merge(w, 1, Integer::sum); System.out.println(m);
    for (Map.Entry<String, Integer> e : new TreeMap<>(m).entrySet()) System.out.print(e.getKey() + "=" + e.getValue() + " "); System.out.println();
    PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[1] - b[1]); pq.add(new int[]{1, 5}); pq.add(new int[]{2, 3}); System.out.println(pq.poll()[0]);
    try { risky(1); risky(5); } catch (BadException e) { System.out.println(e.getMessage() + e.c + " " + e); } finally { System.out.println("done"); }
    try { int[] z = new int[2]; z[2] = 1; } catch (ArrayIndexOutOfBoundsException e) { System.out.println(e.getMessage()); }
    try { Object o = null; o.toString(); } catch (NullPointerException e) { System.out.println("npe"); }
    try { System.out.println(10 / (args.length)); } catch (ArithmeticException e) { System.out.println(e); }
    System.out.println(tryIt() + sum(1, 2, 3) + sum());
    for (Color c : Color.values()) System.out.print(c + c.hi() + c.code + c.ordinal() + " "); System.out.println(Color.valueOf("RED") == Color.RED);
    Point p = new Point(3, 4); System.out.println(p + " " + p.dist() + " " + p.equals(new Point(3, 4)) + p.x());
    MyList<String> ml = new MyList<>(); ml.add("x"); ml.add("z"); ml.add("y"); for (String s : ml) System.out.print(s); System.out.println(ml.max());
    System.out.println(IntStream.rangeClosed(1, 5).map(x -> x * x).sum() + " " + Stream.of("a", "bb", "ccc").filter(s -> s.length() > 1).map(String::toUpperCase).collect(Collectors.joining(",")));
    System.out.println(Arrays.asList(3, 1, 2).stream().sorted(Comparator.reverseOrder()).collect(Collectors.toList()) + " " + Stream.of("aa", "b", "cc").collect(Collectors.groupingBy(String::length)));
    int day = 3; String name = switch (day) { case 1, 7 -> "off"; case 3 -> { String t = "mid"; yield t + "week"; } default -> "work"; }; System.out.println(name);
    StringBuilder sb = new StringBuilder("abc"); sb.append(1).append('x').reverse().insert(0, "_"); System.out.println(sb + " " + sb.length());
    outer: for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { if (j == 1) continue outer; if (i == 2) break outer; System.out.print(i + "" + j + " "); } System.out.println();
    long big = Integer.MAX_VALUE; big++; int wrap = Integer.MAX_VALUE; wrap++; System.out.println(big + " " + wrap + " " + (5 & 3 | 8) + " " + (-17 >> 2) + " " + (-17 >>> 28) + " " + (int) 3.99 + " " + Long.MAX_VALUE);
    System.out.printf("%5.2f|%-6s|%04d|%,d%n", 3.14159, "hi", 42, 1234567);
    int[][] g = {{1, 2}, {3, 4}}; System.out.println(Arrays.deepToString(g) + g[1][0] + Arrays.toString(new int[3]) + g.length);
    Runnable r = () -> System.out.println("run " + big2()); r.run();
    Object o = 5; if (o instanceof Integer i && i > 3) System.out.println("int " + i); System.out.println("hello".hashCode() + " " + new int[0].length + " " + Objects.hash(1, 2));
    Deque<Integer> dq = new ArrayDeque<>(); dq.push(1); dq.push(2); dq.offer(3); System.out.println(dq + " " + dq.pop() + dq.peekLast()); Random rnd = new Random(42); System.out.println(rnd.nextInt(100) + " " + rnd.nextInt(100));
    Thread t = new Thread(() -> System.out.println("in thread")); t.start(); try { t.join(); } catch (InterruptedException e) {} String s1 = "a,b,,c,,"; System.out.println(s1.split(",").length + s1.substring(2, 3) + "Banana".compareTo("Apple") + " Ab ".trim().toLowerCase());
  }
  static String big2() { return "b"; }
}
