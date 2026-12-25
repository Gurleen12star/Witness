"""Questions whose answers are computed, never typed: written to questions/made/<course>.txt.

    python3 scripts/made_questions.py [course …]

Each maker yields (module, question, right answer, wrong answers, why). The numbers come from a
seed, so a second run writes the same files. Code questions are run: the answer is what was printed.
"""

import contextlib
import io
import ipaddress
import itertools
import math
import random
import re
import subprocess
import sys
import tempfile
from collections import deque
from fractions import Fraction
from pathlib import Path

COURSES = {}
rng = random.Random(7)


def course(name):
    def keep(make):
        COURSES.setdefault(name, []).append(make)
        return make

    return keep


def near(value, *more, step=None):
    """Wrong numbers that a real mistake or a slip gives."""
    step = step or max(1, round(abs(value) * 0.1)) if isinstance(value, int) else step or 0.1
    return [*more, value + step, value - step, value + 2 * step, value * 2, value + 3 * step]


def number(value):
    return f"{value:,}" if isinstance(value, int) else str(value)


def printed(code):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(code, {"__name__": "question"})
    return " / ".join(out.getvalue().strip().split("\n"))


def code(ask, text):
    return ask + " ⏎ " + " ⏎ ".join(text.strip("\n").split("\n"))


# ----------------------------------------------------------------------------- Networks


@course("cn")
def networks():
    for prefix, host in [(20, "172.16.45.200"), (26, "192.168.1.100"), (22, "10.4.7.33"), (27, "192.168.5.77"), (28, "10.0.0.45"), (19, "172.20.99.5"), (25, "192.168.8.200"), (23, "10.10.11.12")]:
        net = ipaddress.ip_network(f"{host}/{prefix}", strict=False)
        third = ".".join(host.split(".")[:3]) + ".0"
        wrong = [third, str(net.broadcast_address), str(net.network_address + 1), ".".join(host.split(".")[:2]) + ".0.0", str(net.network_address + net.num_addresses)]
        yield 3, f"Which network does {host}/{prefix} belong to?", str(net.network_address), wrong, f"A /{prefix} leaves {32 - prefix} bits for machines: networks begin every {net.num_addresses:,} addresses."
        yield 3, f"What's the broadcast address of the network of {host}/{prefix}?", str(net.broadcast_address), [str(net.network_address), str(net.broadcast_address - 1), str(net.network_address + net.num_addresses), third.rsplit(".", 1)[0] + ".255"], "It's the last address of the network: all machine bits are 1."
    for prefix in (21, 22, 23, 25, 26, 27, 28, 29):
        n = 2 ** (32 - prefix) - 2
        yield 3, f"How many machines can a /{prefix} network hold?", number(n), [number(x) for x in (n + 2, n + 1, n * 2 + 2, n // 2 - 1, prefix)], f"2^{32 - prefix} addresses, minus the network's own and the broadcast."
    for need in (12, 25, 60, 100, 300, 500, 1000):
        bits = math.ceil(math.log2(need + 2))
        yield 3, f"A department has {need:,} machines. What's the smallest network that fits?", f"/{32 - bits}", [f"/{33 - bits}", f"/{31 - bits}", f"/{34 - bits}", f"/{30 - bits}"], f"{bits} machine bits give {2 ** bits - 2:,} places; one bit less gives only {2 ** (bits - 1) - 2:,}."
    for size, speed in [(1500, 10), (1500, 100), (1000, 1), (500, 2), (1250, 50), (9000, 1000)]:
        us = size * 8 / speed
        text = lambda v: f"{v:g} µs" if v < 1000 else f"{v / 1000:g} ms"
        yield 1, f"How long does it take to put {size:,} bytes on a line of {speed:,} Mbit/s?", text(us), [text(us / 8), text(us * 10), text(us / 2), text(us * 8)], f"{size * 8:,} bits divided by {speed} bits per microsecond."
    for km in (600, 1000, 3000, 8000):
        ms = km / 200
        yield 1, f"Signals travel 200,000 km a second in glass. How long do {km:,} km take, there and back?", f"{2 * ms:g} ms", [f"{ms:g} ms", f"{20 * ms:g} ms", f"{ms / 5:g} ms", f"{4 * ms:g} ms"], "Distance / speed, twice. No amount of bandwidth makes it shorter."
    for window, rtt in [(64, 32), (100, 50), (500, 250), (64, 128), (1000, 100)]:
        rate = window * 1000 / rtt
        yield 5, f"A TCP window of {window} kB and a round trip of {rtt} ms. What's the most that gets through?", f"{rate:g} kB per second", [f"{rate / 8:g} kB per second", f"{window * rtt:g} kB per second", f"{rate * 2:g} kB per second", f"{window:g} kB per second"], "One window for each round trip, whatever the line could carry."
    for bits in ("1011001", "1110111", "0001000", "1010101", "1111111", "0110110"):
        ones = bits.count("1")
        for kind in ("even", "odd"):
            bit = ones % 2 if kind == "even" else 1 - ones % 2
            yield 2, f"The data {bits} is sent with {kind} parity. What goes out, with the parity bit at the end?", bits + str(bit), [bits + str(1 - bit), str(1 - bit) + bits, bits[1:] + str(bit), bits + str(bit) * 2], f"The data has {ones} {'one' if ones == 1 else 'ones'}; with the parity bit their number must be {kind}."
    for distance in (3, 4, 5, 7):
        fix = (distance - 1) // 2
        yield 2, f"A code has the smallest distance {distance}. How many flipped bits can it always repair?", str(fix), near(fix, distance - 1, distance, step=1), f"({distance} − 1) / 2, rounded down. It finds up to {distance - 1}."
    for ttl, arrives in [(64, 52), (128, 117), (255, 240)]:
        yield 4, f"A packet starts with TTL {ttl} and arrives with {arrives}. How many routers did it pass?", str(ttl - arrives), [str(arrives), str(ttl - arrives + 1), str(ttl - arrives - 1), str(ttl)], "Each router takes 1 away."
    for loss, limit in [(24, 12), (32, 16), (20, 10)]:
        yield 5, f"TCP Reno has a window of {loss} when three equal acknowledgements arrive. How does it go on?", f"The window falls to {limit} and grows by 1 each round trip", ["The window falls to 1 and doubles", f"The window stays at {loss}", f"The window falls to {limit} and doubles", "The connection ends"], "Three equal acknowledgements mean one lost packet, not a dead line. Only a timeout sends it back to 1."
    for table, target in [({"10.0.0.0/8": "A", "10.1.0.0/16": "B", "10.1.2.0/24": "C", "0.0.0.0/0": "D"}, t) for t in ("10.1.2.9", "10.1.3.9", "10.9.1.1", "11.1.2.3")]:
        ip = ipaddress.ip_address(target)
        best = max((ipaddress.ip_network(n) for n in table if ip in ipaddress.ip_network(n)), key=lambda n: n.prefixlen)
        lines = ", ".join(f"{n} → {to}" for n, to in table.items())
        yield 4, f"A router's table: {lines}. Where does a packet for {target} go?", table[str(best)], [x for x in "ABCD" if x != table[str(best)]], f"{best} is the longest prefix that fits."


# --------------------------------------------------------------------- Operating systems


def faults(pages, frames, rule):
    inside, count, used = [], 0, {}
    for i, p in enumerate(pages):
        if p not in inside:
            count += 1
            if len(inside) == frames:
                if rule == "FIFO":
                    out = inside[0]
                elif rule == "LRU":
                    out = min(inside, key=used.get)
                else:
                    later = pages[i + 1:]
                    out = max(inside, key=lambda q: later.index(q) if q in later else 999)
                inside.remove(out)
            inside.append(p)
        used[p] = i
    return count


@course("os")
def systems():
    for n in (2, 3, 4, 5):
        yield 1, f"A program calls `fork()` {n} times, one after the other, without looking at the results. How many processes are there at the end?", str(2 ** n), [str(n), str(n + 1), str(2 ** n - 1), str(2 * n + 1), str(2 ** (n + 1))], f"Every call doubles all that exist: 2^{n}."
    for jobs in ([6, 3, 9], [10, 1, 1], [5, 5, 2], [4, 8, 3], [12, 2, 4], [7, 1, 4]):
        starts = [sum(jobs[:i]) for i in range(len(jobs))]
        fair = Fraction(sum(starts), 3)
        text = lambda f: f"{float(f):.2f}".rstrip("0").rstrip(".")
        order = sorted(jobs)
        short = Fraction(sum(sum(order[:i]) for i in range(3)), 3)
        turn = Fraction(sum(sum(jobs[: i + 1]) for i in range(3)), 3)
        listed = ", ".join(map(str, jobs))
        yield 2, f"Three jobs of {listed} ms arrive together and run in this order. What's the average wait?", f"{text(fair)} ms", [f"{text(x)} ms" for x in (short, turn, Fraction(sum(jobs), 3), fair + 1, fair + 2)], f"They begin at {', '.join(map(str, starts))}: {sum(starts)} / 3."
        yield 2, f"Three jobs of {listed} ms arrive together, and the shortest runs first. What's the average wait?", f"{text(short)} ms", [f"{text(x)} ms" for x in (fair, turn, short + 1, Fraction(sum(jobs), 3), short + 2)], f"The order is {', '.join(map(str, order))}."
    for page, address in [(4096, 10000), (1024, 5000), (4096, 20500), (2048, 7000), (512, 3000), (4096, 8191)]:
        yield 4, f"Pages have {page:,} bytes. In which page (counted from 0) and at which offset is the address {address:,}?", f"Page {address // page}, offset {address % page:,}", [f"Page {address // page + 1}, offset {address % page:,}", f"Page {address // page}, offset {page - address % page:,}", f"Page {address % page:,}, offset {address // page}", f"Page {address // page - 1}, offset {address % page + 1:,}"], f"{address:,} = {address // page} × {page:,} + {address % page:,}."
    for kb, bits in [(4, 32), (8, 32), (1, 32), (16, 32), (4, 48), (2, 24)]:
        off = int(math.log2(kb * 1024))
        yield 4, f"Virtual addresses have {bits} bits and pages {kb} KB. How many bits are the page number?", str(bits - off), [str(off), str(bits - off + 2), str(bits - off - 2), str(bits), str(off + 3)], f"{kb} KB = 2^{off} bytes, so {off} bits are the offset."
    for hit, memory, tlb in [(90, 100, 10), (80, 100, 20), (98, 100, 2), (95, 200, 10), (75, 120, 20)]:
        t = tlb + memory + (100 - hit) * memory / 100
        yield 4, f"A TLB look-up takes {tlb} ns, a memory access {memory} ns, and {hit}% of the look-ups hit. The page table lies in memory. How long does an access take on average?", f"{t:g} ns", [f"{x:g} ns" for x in (tlb + memory, 2 * memory, t + tlb, t * hit / 100, t + memory)], f"{tlb} + {memory}, and in {100 - hit}% of the cases another {memory} for the page table."
    lists = [[1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], [7, 0, 1, 2, 0, 3, 0, 4, 2, 3], [1, 2, 3, 2, 4, 1, 5, 2, 4], [2, 3, 2, 1, 5, 2, 4, 5, 3, 2]]
    for pages in lists:
        for rule in ("FIFO", "LRU", "OPT"):
            n = faults(pages, 3, rule)
            others = [faults(pages, 3, r) for r in ("FIFO", "LRU", "OPT")]
            why = {"FIFO": "The oldest page goes, also if it has just been used.", "LRU": "The page that's unused for longest goes.", "OPT": "The page that's needed again latest goes: the best that's possible."}[rule]
            yield 4, f"3 empty frames and the pages {' '.join(map(str, pages))}. How many page faults does {rule} have?", str(n), [*map(str, others), str(n + 1), str(n - 1), str(n + 2)], why
    for n, need in [(3, 2), (4, 3), (5, 2), (6, 4), (10, 2), (3, 5)]:
        least = n * (need - 1) + 1
        yield 5, f"{n} processes each need up to {need} units of the same resource. What's the smallest number of units with which a deadlock is impossible?", str(least), [str(least - 1), str(n * need), str(least + 1), str(n + need), str(n)], f"At worst each holds {need - 1}: {n * (need - 1)}. One more lets somebody finish."
    for start, waits, signals in [(3, 5, 1), (2, 4, 3), (5, 3, 1), (1, 3, 1), (4, 6, 2), (2, 2, 1)]:
        value = start - waits + signals
        asleep = max(0, -value)
        yield 3, f"A semaphore starts at {start}. {waits} threads call wait, then {signals} {'call' if signals > 1 else 'calls'} signal. How many threads are asleep?", str(asleep), [str(x) for x in (asleep + 1, asleep + 2, waits - signals, waits, max(0, waits - start) + 3)], f"{start} − {waits} + {signals} = {value}: {'a value below 0 counts the sleepers' if value < 0 else 'nobody has to wait any more'}."
    words = lambda d: ", ".join(w for w, b in (("read", 4), ("write", 2), ("execute", 1)) if d & b) or "nothing"
    for mode in (754, 640, 711, 750, 664, 600, 775):
        g = mode // 10 % 10
        yield 6, f"`chmod {mode} plan.txt`: what may the group do?", words(g).capitalize(), [words(x).capitalize() for x in (mode // 100, mode % 10, 7, 3, 2, 1, 6, 5, 0)], f"The middle digit counts: {g}. Read is 4, write is 2, execute is 1."
    for head, asks in [(50, [48, 90, 10]), (53, [98, 183, 37, 122]), (100, [55, 58, 160, 90]), (20, [35, 5, 80])]:
        at, way = head, 0
        for a in asks:
            way += abs(a - at)
            at = a
        at, left, near_way, order = head, asks[:], 0, []
        while left:
            nxt = min(left, key=lambda a: (abs(a - at), a))
            near_way += abs(nxt - at)
            at = nxt
            left.remove(nxt)
            order.append(nxt)
        yield 6, f"The disk's arm is at {head}, and requests wait for {', '.join(map(str, asks))}. How far does it move with FCFS?", str(way), [str(x) for x in (near_way, way + 10, way - 10, max(asks) - min(asks), way + 20)], "One after the other, in the order in which they came."
        yield 6, f"The disk's arm is at {head}, and requests wait for {', '.join(map(str, asks))}. In which order does SSTF serve them?", ", ".join(map(str, order)), [", ".join(map(str, x)) for x in (asks, sorted(asks), sorted(asks, reverse=True), order[::-1], order[1:] + order[:1])], "Always the nearest one next."
    for burst, q in [([5, 3, 1], 2), ([4, 4, 2], 2), ([6, 2, 3], 3), ([3, 5, 2], 1)]:
        line, left, clock, done = deque(range(3)), burst[:], 0, {}
        while line:
            i = line.popleft()
            run = min(q, left[i])
            clock += run
            left[i] -= run
            if left[i]:
                line.append(i)
            else:
                done[i] = clock
        who = max(done, key=lambda i: -done[i])
        yield 2, f"A, B and C arrive together and need {burst[0]}, {burst[1]} and {burst[2]} ms. Round robin with a quantum of {q} ms. When is A finished?", f"After {done[0]} ms", [f"After {x} ms" for x in (burst[0], sum(burst), done[0] + 1, done[0] - 1, done[0] + 2, sum(burst[:2]))], f"They finish in the order {', '.join('ABC'[i] for i in sorted(done, key=done.get))}."


# ----------------------------------------------------------------------------- Databases


def closure(columns, rules):
    have = set(columns)
    while True:
        more = {c for left, right in rules if set(left) <= have for c in right} - have
        if not more:
            return "".join(sorted(have))
        have |= more


def keys(columns, rules):
    out = []
    for n in range(1, len(columns) + 1):
        for pick in itertools.combinations(columns, n):
            if not any(set(k) <= set(pick) for k in out) and closure(pick, rules) == columns:
                out.append("".join(pick))
    return out


@course("dbms")
def databases():
    sets = [
        ("ABCD", [("A", "B"), ("B", "C"), ("C", "D")]),
        ("ABCD", [("AB", "C"), ("C", "D"), ("D", "A")]),
        ("ABCDE", [("A", "BC"), ("CD", "E"), ("B", "D"), ("E", "A")]),
        ("ABCD", [("A", "B"), ("C", "D")]),
        ("ABCDE", [("AB", "C"), ("C", "D"), ("B", "E")]),
        ("ABC", [("AB", "C"), ("C", "B")]),
        ("ABCD", [("B", "A"), ("A", "D")]),
        ("ABCDE", [("A", "B"), ("BC", "D"), ("D", "E")]),
    ]
    show = lambda rules: ", ".join(f"{a} → {b}" for a, b in rules)
    for columns, rules in sets:
        found = keys(columns, rules)
        text = lambda ks: ", ".join(ks)
        pool = [columns[0], columns[:2], columns, columns[-1], columns[1:3], text([columns[0], columns[1]]), columns[:3]]
        yield 3, f"R({', '.join(columns)}) with {show(rules)}. What are the candidate keys?", text(found), [p for p in pool if p != text(found)], f"The closure of {found[0]} is the whole table, and nothing can be left out."
        of = rules[0][0]
        c = closure(of, rules)
        yield 3, f"R({', '.join(columns)}) with {show(rules)}. What does {of} fix, itself included?", c, [columns, of, "".join(sorted(set(of + rules[0][1]))), c[:-1] or columns, columns[:2], columns[1:], columns[0], columns[-1]], "Apply the rules again and again until nothing new comes."
        prime = set("".join(found))
        broken = [r for r in rules if closure(r[0], rules) != columns]
        if not broken:
            form = "BCNF"
        elif all(set(r[1]) - set(r[0]) <= prime for r in broken):
            form = "3NF, but not BCNF"
        elif any(set(r[0]) < set(k) and not set(r[1]) <= prime for r in broken for k in found):
            form = "1NF, but not 2NF"
        else:
            form = "2NF, but not 3NF"
        yield 4, f"R({', '.join(columns)}) with {show(rules)}; every cell holds one value. The highest normal form is:", form, [x for x in ("BCNF", "3NF, but not BCNF", "2NF, but not 3NF", "1NF, but not 2NF") if x != form], f"The candidate keys are {text(found)}." + (f" {broken[0][0]} → {broken[0][1]} has a left side that isn't a superkey." if broken else " Every left side is a superkey.")
    for columns, key in [(4, 1), (5, 1), (5, 2), (6, 2), (3, 1)]:
        n = 2 ** (columns - key)
        yield 3, f"A table has {columns} columns and a single candidate key of {key} column{'s' if key > 1 else ''}. How many superkeys are there?", str(n), [str(x) for x in (2 ** columns, n - 1, columns - key, n * 2 - 1, columns)], f"Each of the other {columns - key} columns may be added or not: 2^{columns - key}."
    for a, b in [([1, 1, 2, 3], [1, 2, 2, 4]), ([1, 2, 3], [3, 3, 3]), ([1, 1, 1], [1, 1]), ([5, 6, 7, 8], [5, 7, 9]), ([1, 2, 2], [2, 2, 3, 3])]:
        inner = sum(x == y for x in a for y in b)
        left = inner + sum(x not in b for x in a)
        full = left + sum(y not in a for y in b)
        cross = len(a) * len(b)
        for name, n in (("INNER JOIN", inner), ("LEFT JOIN", left), ("FULL JOIN", full)):
            yield 2, f"Table a has the keys {', '.join(map(str, a))}, table b has {', '.join(map(str, b))}. How many rows does {'an' if name[0] == 'I' else 'a'} {name} on the key give?", str(n), [str(x) for x in (inner, left, full, cross, len(a), n + 1, n + 2)], "Every pair of equal keys is a row; an outer join adds the ones without a partner."
    for values in ([90, 80, 80, 70], [50, 50, 50, 40], [9, 7, 7, 5, 5, 1], [30, 20, 20, 20, 10]):
        last = values[-1]
        rank = 1 + sum(v > last for v in values)
        dense = 1 + len({v for v in values if v > last})
        listed = ", ".join(map(str, values))
        yield 2, f"The values are {listed}, highest first. What does RANK() give for {last}?", str(rank), [str(x) for x in (dense, rank + 1, len(values) + 1, 1, rank - 1)], "RANK skips places after a tie."
        yield 2, f"The values are {listed}, highest first. What does DENSE_RANK() give for {last}?", str(dense), [str(x) for x in (rank, dense + 1, len(values) + 1, 1, dense - 1, dense + 2)], "DENSE_RANK counts the different values, so nothing is skipped."
    for rows, empty in [(10, 3), (7, 0), (20, 5), (6, 6)]:
        yield 1, f"A table has {rows} rows, and `phone` is NULL in {empty} of them. What do `COUNT(*)` and `COUNT(phone)` give?", f"{rows} and {rows - empty}", [f"{rows} and {rows + 1}", f"{rows - empty} and {rows + empty + 1}", f"{rows - empty + 1} and {rows - empty}", f"{rows} and an error", f"{rows + 1} and {empty}"], "COUNT(*) counts rows, COUNT(column) only the ones that have a value."
    schedules = ["r1(x) w2(x) w1(x)", "r1(x) w1(x) r2(x) w2(x)", "r1(x) r2(y) w1(y) w2(x)", "w1(x) r2(x) w2(y) r1(y)", "r1(x) r2(x) w2(y) w1(z)", "w1(x) w2(x) w2(y) w1(y)", "r2(x) w1(x) r1(y) w2(z)", "r1(x) w2(y) w1(z) r2(z)"]
    for s in schedules:
        steps = s.split()
        pairs = [(a, b) for i, a in enumerate(steps) for b in steps[i + 1:] if a[1] != b[1] and a[3] == b[3] and "w" in (a[0], b[0])]
        arrows = {(a[1], b[1]) for a, b in pairs}
        yield 5, f"How many pairs of steps conflict in {s}?", str(len(pairs)), [str(x) for x in (len(pairs) + 1, len(pairs) + 2, len(steps), max(0, len(pairs) - 1), len(pairs) + 3, 6)], "Two transactions, one item, and at least one of the two writes."
        both = ("1", "2") in arrows and ("2", "1") in arrows
        right = "No: the arrows form a circle" if both else "Yes, as T1, T2" if ("1", "2") in arrows else "Yes, as T2, T1" if arrows else "Yes, in either order"
        yield 5, f"Is {s} conflict-serializable?", right, [x for x in ("No: the arrows form a circle", "Yes, as T1, T2", "Yes, as T2, T1", "Yes, in either order") if x != right], "Draw an arrow from the earlier to the later step of each conflict."
    for fan, rows in [(100, 1_000_000), (200, 8_000_000), (300, 27_000_000), (100, 5_000), (50, 100_000), (500, 200_000)]:
        h = next(i for i in range(1, 9) if fan ** i >= rows)
        yield 6, f"Every node of a B+ tree holds {fan} entries. How many levels does it need for {rows:,} rows?", str(h), [str(x) for x in (h + 1, h - 1, h + 2, math.ceil(math.log2(rows)), h + 3)], f"{fan}^{h} = {fan ** h:,} is enough; {fan}^{h - 1} = {fan ** (h - 1):,} isn't."


# --------------------------------------------------------------------- Object orientation


def java_prints(text):
    """Types stand in front, the rest goes into main. Needs a JDK."""
    lines, types = text.split("\n"), []
    while re.match(r"(abstract |final )?(class|interface|enum|record) |  |}", lines[0]):
        types.append(lines.pop(0))
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder, "Main.java")
        source.write_text("import java.util.*;\n" + "\n".join(types) + "\nclass Main {\npublic static void main(String[] args) {\n" + "\n".join(lines) + "\n}\n}\n")
        subprocess.run(["javac", "-nowarn", source], check=True, capture_output=True, text=True)
        return subprocess.run(["java", "-cp", folder, "Main"], capture_output=True, text=True, check=True).stdout.strip()


JAVA = [
    (1, 'class A {\n  A() { System.out.print("a"); }\n  { System.out.print("i"); }\n  static { System.out.print("s"); }\n}\nnew A();\nnew A();', ["siasia", "aiai", "saiai"], "static once when the class is loaded; then for each object the block, then the constructor."),
    (1, 'class P {\n  int x = 1;\n  void set(int x) { x = x; }\n}\nP p = new P();\np.set(5);\nSystem.out.print(p.x);', ["5", "0", "It doesn't compile"], "Without `this.`, the parameter is set to itself."),
    (1, 'class P { int x; P(int x) { this.x = x; } }\nP a = new P(1), b = a;\nb.x = 9;\nSystem.out.print(a.x);', ["1", "0", "19"], "a and b are two names for one object."),
    (1, 'class T {\n  static void f(int[] v, int n) { v[0] = 7; n = 7; }\n}\nint[] v = {1};\nint n = 1;\nT.f(v, n);\nSystem.out.print(v[0] + " " + n);', ["1 1", "7 7", "1 7"], "Java hands over copies: of the number, and of the reference to the array."),
    (1, 'final List<Integer> v = new ArrayList<>();\nv.add(3);\nv.add(4);\nSystem.out.print(v.size());', ["0", "It doesn't compile", "It throws"], "final fixes the variable, not what's in the list."),
    (1, 'record Point(int x, int y) {}\nvar a = new Point(1, 2);\nvar b = new Point(1, 2);\nSystem.out.print((a == b) + " " + a.equals(b));', ["true true", "false false", "true false"], "A record gets an equals that compares its fields."),
    (1, 'class K {\n  int v;\n  K(int v) { this.v = v; }\n  public boolean equals(Object o) { return v == ((K) o).v; }\n}\nSet<K> s = new HashSet<>();\ns.add(new K(1));\nSystem.out.print(s.contains(new K(1)));', ["true", "It throws", "1"], "equals without hashCode: the second one is searched in another bucket."),
    (1, 'class C {\n  static int n;\n  C() { n++; }\n  C(int k) { this(); n += k; }\n}\nnew C(3);\nnew C();\nSystem.out.print(C.n);', ["4", "3", "2"], "C(3) first calls C(): 1 + 3, then + 1."),
    (2, 'class A { A() { System.out.print("A"); } }\nclass B extends A { B() { System.out.print("B"); } }\nclass C extends B { C() { System.out.print("C"); } }\nnew C();', ["CBA", "C", "BC"], "The parent's part is built first."),
    (2, 'class A {\n  A() { hi(); }\n  void hi() { System.out.print("A"); }\n}\nclass B extends A {\n  int x = 5;\n  void hi() { System.out.print(x); }\n}\nnew B();', ["5", "A", "A5"], "B's method runs before B's fields are set. Never call such methods in a constructor."),
    (2, 'class A { int n = 1; }\nclass B extends A { int n = 2; }\nA a = new B();\nSystem.out.print(a.n);', ["2", "12", "It doesn't compile"], "Fields aren't overridden: the type of the variable decides."),
    (2, 'interface Walks { default String go() { return "walk"; } }\ninterface Swims { default String go() { return "swim"; } }\nclass Duck implements Walks, Swims { public String go() { return Walks.super.go() + "+" + Swims.super.go(); } }\nSystem.out.print(new Duck().go());', ["walk", "swim", "swim+walk"], "Two defaults of the same name: the class must decide."),
    (2, 'class A { void f(Object o) { System.out.print("object"); }\n  void f(String s) { System.out.print("string"); } }\nnew A().f(null);', ["object", "It throws", "Nothing"], "null fits both, and the compiler takes the more special type."),
    (2, 'class A { void f(Object o) { System.out.print("object"); }\n  void f(String s) { System.out.print("string"); } }\nObject x = "hi";\nnew A().f(x);', ["string", "It throws", "objectstring"], "Overloads are chosen while compiling, by the type of the variable."),
    (2, 'abstract class Shape { abstract double area();\n  public String toString() { return getClass().getSimpleName() + area(); } }\nclass Sq extends Shape { double area() { return 4; } }\nSystem.out.print(new Sq());', ["Shape4.0", "Sq4", "Shape0.0"], "getClass gives the real class of the object, and area is a double."),
    (2, 'class A { private String f() { return "A"; }\n  String g() { return f(); } }\nclass B extends A { String f() { return "B"; } }\nSystem.out.print(new B().g());', ["B", "AB", "It doesn't compile"], "A private method isn't seen by the child, so nothing is overridden."),
    (3, 'enum Level {\n  LOW(1), HIGH(5);\n  final int n;\n  Level(int n) { this.n = n; }\n}\nSystem.out.print(Level.valueOf("HIGH").n + Level.LOW.ordinal());', ["6", "50", "15"], "ordinal is the place, from 0: 5 + 0."),
    (3, 'interface Price { int of(int x); }\nPrice plain = x -> x;\nPrice taxed = x -> plain.of(x) + x / 10;\nPrice sent = x -> taxed.of(x) + 5;\nSystem.out.print(sent.of(100));', ["105", "110", "100"], "Decorators made of lambdas: 100, + 10, + 5."),
    (3, 'StringBuilder b = new StringBuilder();\nb.append("a").append(1).insert(0, "x").reverse();\nSystem.out.print(b);', ["xa1", "a1x", "1xa"], "Each step gives the builder back: xa1, then turned round."),
    (4, 'Map<String, Runnable> steps = new TreeMap<>();\nsteps.put("b", () -> System.out.print(2));\nsteps.put("a", () -> System.out.print(1));\nsteps.values().forEach(Runnable::run);', ["21", "2", "ab"], "Commands in a sorted map run in the order of their keys."),
    (4, 'Deque<Integer> undo = new ArrayDeque<>();\nint x = 1;\nfor (int k : new int[]{2, 3, 4}) { undo.push(x); x *= k; }\nx = undo.pop();\nx = undo.pop();\nSystem.out.print(x);', ["6", "24", "1"], "The states 1, 2, 6 were kept; two steps back is 2."),
    (4, 'List<Runnable> watchers = new ArrayList<>();\nint[] seen = {0};\nfor (int i = 1; i <= 3; i++) { int k = i; watchers.add(() -> seen[0] += k); }\nwatchers.remove(1);\nwatchers.forEach(Runnable::run);\nSystem.out.print(seen[0]);', ["6", "5", "3"], "The second one was taken off the list: 1 + 3."),
    (5, 'class Money {\n  final long paise;\n  Money(long p) { paise = p; }\n  Money plus(Money o) { return new Money(paise + o.paise); }\n}\nMoney a = new Money(150);\na.plus(new Money(50));\nSystem.out.print(a.paise);', ["200", "50", "It doesn't compile"], "Money can't change: plus gives a new one, and it was thrown away."),
    (5, 'class Team {\n  private final List<String> names = new ArrayList<>(List.of("Asha"));\n  List<String> names() { return names; }\n}\nTeam t = new Team();\nt.names().add("Ravi");\nSystem.out.print(t.names().size());', ["1", "0", "It throws"], "The inner list got out: encapsulation is broken. Give a copy or `List.copyOf`."),
    (5, 'System.out.print(0.1 + 0.2 == 0.3);', ["true", "0.3", "It doesn't compile"], "That's why money is never a double."),
]


@course("oop")
def objects():
    ask = "What does this print?"
    names = [("Animal", "Dog", "voice", "...", "woof"), ("Shape", "Circle", "name", "shape", "circle"), ("Employee", "Boss", "role", "works", "leads"), ("Vehicle", "Bike", "wheels", "4", "2")]
    for up, down, m, a, b in names:
        text = f"class {up}:\n    def {m}(self): return \"{a}\"\n    def show(self): return self.{m}()\nclass {down}({up}):\n    def {m}(self): return \"{b}\"\nprint({down}().show())"
        yield 2, code(ask, text), printed(text), [a, f"{a}{b}", "An error", f"{b}{a}"], f"`self` is a {down}, so the inherited `show` calls the {down}'s own `{m}`."
        text = f"class {up}:\n    def {m}(self): return \"{a}\"\nclass {down}({up}):\n    def {m}(self): return super().{m}() + \"+{b}\"\nprint({down}().{m}())"
        yield 2, code(ask, text), printed(text), [b, a, f"{b}+{a}", "An error"], "super() runs the parent's version first, then the child adds its part."
    for first, second in [(1, 5), (3, 7), (2, 9)]:
        text = f"class Box:\n    size = {first}\na, b = Box(), Box()\na.size = {second}\nprint(a.size, b.size, Box.size)"
        yield 1, code(ask, text), printed(text), [f"{second} {second} {second}", f"{second} {second} {first}", f"{first} {first} {first}", f"{second} {first} {second}"], "Writing to `a.size` makes a field of its own for a. The class and b keep theirs."
        text = f"class Box:\n    size = {first}\na, b = Box(), Box()\nBox.size = {second}\nprint(a.size, b.size)"
        yield 1, code(ask, text), printed(text), [f"{first} {first}", f"{second} {first}", f"{first} {second}", "An error"], "Neither object has a field of its own, so both read the one of the class."
    for n in (2, 3, 4):
        text = f"class User:\n    count = 0\n    def __init__(self):\n        User.count += 1\nfor _ in range({n}):\n    u = User()\nprint(u.count)"
        yield 1, code(ask, text), printed(text), [str(n - 1), "0", str(n + 1), "1" if n != 2 else "4"], "The counter belongs to the class, so all objects share it."
    for a, b in [("x", "y"), ("tea", "milk"), ("os", "cn")]:
        text = f"class Bag:\n    items = []\n    def add(self, x): self.items.append(x)\np, q = Bag(), Bag()\np.add(\"{a}\")\nq.add(\"{b}\")\nprint(p.items)"
        yield 1, code(ask, text), printed(text), [f"['{a}']", f"['{b}']", "[]", "An error"], "The list belongs to the class: both bags put their things into the same one. Make it in `__init__`."
        text = f"class Bag:\n    def __init__(self): self.items = []\n    def add(self, x): self.items.append(x)\np = Bag()\nq = p\np.add(\"{a}\")\nq.add(\"{b}\")\nprint(p.items)"
        yield 1, code(ask, text), printed(text), [f"['{a}']", f"['{b}']", "[]", "An error"], "q is a second name for the same bag."
    for order in (("B", "C"), ("C", "B")):
        for start in ("D", "B"):
            text = f"class A:\n    def go(self): return \"A\"\nclass B(A):\n    def go(self): return \"B\" + super().go()\nclass C(A):\n    def go(self): return \"C\" + super().go()\nclass D({', '.join(order)}):\n    pass\nprint({start}().go())"
            yield 2, code(ask, text), printed(text), [x for x in ("BCA", "CBA", "BA", "CA", "BACA", "A")], "super() means the next class in the order D, " + ", ".join(order) + ", A." if start == "D" else "For an object of B, the order is just B, A."
    for a, b in [(2, 3), (4, 6), (1, 8)]:
        text = f"class P:\n    def __init__(self, x): self.x = x\n    def __eq__(self, o): return self.x == o.x\na, b, c = P({a}), P({a}), P({b})\nprint(a == b, a is b, a == c)"
        yield 1, code(ask, text), printed(text), ["True True False", "False False False", "True True True", "True False True"], "`==` asks __eq__, `is` asks whether it's the same object."
        text = f"def f():\n    try:\n        return {a}\n    finally:\n        print({b})\nprint(f())"
        yield 1, code(ask, text), printed(text), [str(a), f"{a} / {b}", str(b), f"{b} / None"], "`finally` always runs, also on the way out of a return. The slash stands for a new line."
    for n, m in [(3, 2), (5, 4)]:
        text = f"class Coffee:\n    def cost(self): return {10 * n}\nclass Milk:\n    def __init__(self, inside): self.inside = inside\n    def cost(self): return self.inside.cost() + {m}\nprint(Milk(Milk(Coffee())).cost())"
        yield 3, code(ask, text), printed(text), [str(10 * n + m), str(10 * n), str(20 * n + 2 * m), str(10 * n + 3 * m)], "Each wrapper asks the one inside and adds its own part: a decorator."
        text = f"class One:\n    it = None\n    def __new__(cls):\n        if cls.it is None:\n            cls.it = super().__new__(cls)\n        return cls.it\na, b = One(), One()\na.x = {n}\nb.x = {m}\nprint(a.x, a is b)"
        yield 3, code(ask, text), printed(text), [f"{n} True", f"{n} False", f"{m} False", "An error"], "There's only one object: a singleton. The second write changes it for everybody."
    java = [
        (2, 'class A { void run(int x) { System.out.print("int"); }\n          void run(double x) { System.out.print("double"); } }\nnew A().run({});', [("5", "int"), ("5.0", "double"), ("'a'", "int"), ("5L", "double")], ["int", "double", "intdouble", "It doesn't compile"], "The compiler takes the overload that needs the least widening: char → int, long → double."),
        (2, 'class A { static String who() { return "A"; } String me() { return "a"; } }\nclass B extends A { static String who() { return "B"; } String me() { return "b"; } }\nA x = new B();\nSystem.out.print({});', [("x.me()", "b"), ("x.who()", "A"), ("((B) x).who()", "B"), ("((A) x).me()", "b")], ["a", "b", "A", "B"], "Object methods are chosen by the object, static ones by the type of the variable."),
        (1, 'int x = {};\nInteger a = x, b = x;\nSystem.out.print(a == b);', [("100", "true"), ("1000", "false")], ["true", "false", "1", "It doesn't compile"], "== compares references here. Java keeps the small numbers from −128 to 127 ready and shares them. Use equals."),
        (1, 'String s = "tea";\ns.{};\nSystem.out.print(s);', [("toUpperCase()", "tea"), ('concat("pot")', "tea"), ('replace("t", "s")', "tea")], ["tea", "TEA", "teapot", "sea"], "A String never changes: the method gives a new one, and nobody keeps it."),
    ]
    for module, text, cases, answers, why in java:
        for fill, right in cases:
            yield module, code("What does this Java code print?", text.replace("{}", fill)), right, [a for a in answers if a != right], why
    for module, text, wrong, why in JAVA:
        yield module, code("What does this Java program print?", text), java_prints(text), wrong, why


# -------------------------------------------------------------------------- System design


@course("sys_design")
def design():
    for users, each in [(1, 10), (5, 20), (10, 50), (50, 10), (2, 100), (100, 5)]:
        rps = users * each * 1_000_000 // 86_400
        shown = lambda v: f"about {round(v, -max(0, len(str(int(v))) - 2)):,}"
        yield 1, f"{users} million users make {each} requests each a day. How many is that per second, on average?", shown(rps), [shown(x) for x in (rps * 10, rps // 10, rps * 3, rps // 3)], f"{users * each} million a day, divided by 86,400 seconds."
    for posts, kb, years in [(1, 10, 1), (10, 2, 5), (50, 100, 1), (5, 200, 2), (100, 1, 3)]:
        tb = posts * kb * 365 * years / 1000
        yield 1, f"{posts} million posts of {kb} KB a day, kept for {years} year{'s' if years > 1 else ''}. How much storage is that, one copy?", f"about {tb:,.3g} TB".replace("e+03", ",000"), [f"about {x:,.3g} TB".replace("e+03", ",000") for x in (tb / 10, tb * 10, tb / 365, tb * 3)], f"{posts * kb:,} GB a day × 365 × {years}."
    for hits, load in [(90, 1000), (95, 2000), (99, 10000), (80, 500), (98, 5000)]:
        miss = load * (100 - hits) // 100
        yield 2, f"{load:,} reads a second arrive, and the cache answers {hits}% of them. How many reach the database?", number(miss), [number(x) for x in (load * hits // 100, miss * 2, miss * 10, miss // 2, load)], f"The other {100 - hits}%."
    for hits, fast, slow in [(90, 2, 50), (80, 1, 40), (95, 1, 100), (50, 5, 20)]:
        t = fast + (100 - hits) / 100 * slow
        yield 2, f"A cache answers in {fast} ms, the database in {slow} ms more, and {hits}% of the reads hit. What's the average?", f"{t:g} ms", [f"{x:g} ms" for x in ((fast + slow) / 2, fast * hits / 100, t + fast, t * 2, slow)], f"{fast} ms always, and {slow} ms in {100 - hits}% of the cases."
    for parts, up in [(2, 99.9), (3, 99.0), (5, 99.9), (10, 99.9)]:
        whole = (up / 100) ** parts * 100
        yield 6, f"A request needs {parts} services, each up {up}% of the time. How often does the whole work?", f"about {whole:.1f}%", [f"about {x:.1f}%" for x in (up, 100 - (100 - up) / parts, whole - 1, whole - 3, whole - 9)], "All of them must work at once: the shares multiply."
    for n, w in [(3, 2), (5, 3), (5, 4), (3, 3), (7, 4)]:
        yield 6, f"Data has {n} copies, and a write waits for {w}. How many copies must a read ask to be sure of the newest write?", str(n - w + 1), [str(x) for x in (n - w, w, n, n - w + 2, w + 1, n + 1)], f"R + W must be larger than N: {n - w + 1} + {w} > {n}."
    for n in (3, 5, 7, 9):
        yield 6, f"A group of {n} servers decides by majority. How many of them may fail?", str((n - 1) // 2), [str(x) for x in (n // 2 + 1, n - 1, (n - 1) // 2 - 1, n)], f"{n // 2 + 1} are the majority of {n}."
    for old, new in [(4, 5), (9, 10), (3, 4), (10, 11)]:
        yield 3, f"A hash ring grows from {old} to {new} servers. About how many of the keys move?", f"1 in {new}", [f"1 in {x}" for x in (2, old - 1, new + new, new + 1)] + ["All of them"], "Only what the new server takes over."
    for tokens, rate, gap in [(10, 2, 3), (5, 1, 10), (20, 5, 2), (100, 10, 4)]:
        have = min(tokens, rate * gap)
        yield 4, f"A token bucket holds {tokens} and gets {rate} a second. It has just been emptied. How many requests can it let through at once after {gap} seconds?", str(have), [str(x) for x in (tokens, rate, rate * gap + tokens, have + 1, have - 1)], f"{rate} × {gap} = {rate * gap}, and never more than {tokens}."
    for arrive, workers, each in [(100, 4, 20), (300, 5, 50), (50, 2, 30), (1000, 9, 100)]:
        grow = arrive - workers * each
        right = f"It grows by {grow} a second" if grow > 0 else "It stays short"
        yield 4, f"{arrive} messages a second arrive, and {workers} workers handle {each} each a second. What does the queue do?", right, [x for x in (f"It grows by {abs(grow) or 5} a second", "It stays short", f"It grows by {arrive} a second", "It empties and then grows", f"It grows by {workers * each} a second") if x != right], f"{workers} × {each} = {workers * each} are handled."


# ------------------------------------------------------------------------------- Data


def trim(x, digits=2):
    return f"{float(x):,.{digits}f}".rstrip("0").rstrip(".") if digits else f"{x:,.0f}"


@course("descriptive")
def describing():
    lists = [[2, 4, 4, 6, 14], [10, 12, 15, 21, 40, 52], [3, 3, 5, 9], [1, 2, 3, 4, 100], [7, 8, 8, 9, 10, 18], [20, 30, 35, 45, 70]]
    for v in lists:
        listed, m = ", ".join(map(str, v)), sum(v) / len(v)
        mid = len(v) // 2
        med = v[mid] if len(v) % 2 else (v[mid - 1] + v[mid]) / 2
        yield 1, f"The values are {listed}. What's the median?", trim(med), [trim(m), trim(v[mid] + 1), trim(v[mid - 1] - 1), trim(max(v) / 2), trim(med + 2)], f"The middle of the sorted list. The mean is {trim(m)}."
        yield 1, f"The values are {listed}. What's the mean?", trim(m), [trim(med), trim(m + 1), trim(m - 1), trim((max(v) + min(v)) / 2), trim(m * 1.5)], f"{sum(v)} / {len(v)}."
        yield 1, f"The largest of {listed} is typed ten times too large. Which of these stays the same?", "The median", ["The mean", "The range", "The standard deviation"], "It only looks at the middle of the order."
    for before, after in [(200, 250), (80, 60), (40, 50), (500, 450), (120, 180), (64, 80)]:
        p = 100 * (after - before) / before
        yield 4, f"Sales go from {before} to {after}. By how many percent do they change?", f"{p:+.4g}%", [f"{x:+.4g}%" for x in (100 * (after - before) / after, after - before + 0.5, p / 2, -p, p * 2)], f"({after} − {before}) / {before}."
    for a, b in [(20, -20), (50, -50), (10, 10), (25, -20), (-10, 20), (100, -50)]:
        r = ((1 + a / 100) * (1 + b / 100) - 1) * 100
        yield 4, f"A price changes by {a:+}% and then by {b:+}%. How much is that altogether?", f"{r:+.4g}%" if round(r, 6) else "0%", [f"{x:+.4g}%" if x else "0%" for x in (a + b, r + 5, r - 5, a, b, r + 10)], f"{1 + a / 100:g} × {1 + b / 100:g} = {(1 + a / 100) * (1 + b / 100):g}."
    for (n1, r1), (n2, r2) in [((100, 10), (900, 2)), ((200, 50), (800, 25)), ((400, 5), (100, 20)), ((300, 30), (300, 10))]:
        whole = (n1 * r1 + n2 * r2) / (n1 + n2)
        yield 3, f"Group A has {n1} people and a rate of {r1}%, group B {n2} people and {r2}%. What's the rate of both together?", f"{trim(whole)}%", [f"{trim(x)}%" for x in ((r1 + r2) / 2, r1 + r2, abs(r1 - r2), whole + 1.5, whole / 2)], "Weigh each rate with the number of people, or add up the cases and divide."
    for share_before, share_after in [(20, 25), (40, 50), (10, 12), (50, 60)]:
        yield 3, f"A share rises from {share_before}% to {share_after}%. That's a rise of:", f"{share_after - share_before} percentage points, or {trim(100 * (share_after - share_before) / share_before)}%", [f"{share_after - share_before}%", f"{trim(100 * (share_after - share_before) / share_before)} percentage points", f"{share_after - share_before} percentage points, or {trim(100 * (share_after - share_before) / share_after)}%"], "Points are the difference, percent is the change in relation to the start."
    for x, y, z in [(10, -10, 5), (20, 0, -10), (-20, 30, 10)]:
        r = ((1 + x / 100) * (1 + y / 100) * (1 + z / 100) - 1) * 100
        yield 5, f"Visitors {x:+}%, conversion {y:+}%, order value {z:+}%. What happens to sales?", f"{r:+.1f}%", [f"{v:+.1f}%" for v in (x + y + z, r + 5, r - 5, x, -r)], "The three multiply."


@course("product_analytics")
def products():
    for steps in ([10000, 2500, 1000, 400], [8000, 4000, 600, 300], [5000, 1000, 800, 200], [20000, 9000, 3000, 2400]):
        names = ["visit", "cart", "address", "payment"]
        text = ", ".join(f"{n} {s:,}" for n, s in zip(names, steps))
        rates = [steps[i] / steps[i - 1] for i in range(1, 4)]
        worst = min(range(3), key=lambda i: rates[i])
        yield 2, f"A funnel: {text}. Which step has the worst conversion?", f"{names[worst]} → {names[worst + 1]} ({trim(100 * rates[worst])}%)", [f"{names[i]} → {names[i + 1]} ({trim(100 * rates[i])}%)" for i in range(3) if i != worst] + ["All are the same"], "Divide each step by the one before."
        yield 2, f"A funnel: {text}. What's the conversion from visit to payment?", f"{trim(100 * steps[3] / steps[0])}%", [f"{trim(100 * x)}%" for x in (*rates, steps[1] / steps[0] / 2, 2 * steps[3] / steps[0])], f"{steps[3]:,} / {steps[0]:,}. It's also the product of the three steps."
    for churn in (2, 4, 5, 8, 10, 20):
        yield 3, f"Each month {churn}% of the customers leave. How long does a customer stay on average?", f"{trim(100 / churn)} months", [f"{trim(x)} months" for x in (churn, 100 - churn, 50 / churn, 200 / churn, 12)], f"1 / {churn / 100:g}."
    for start, keep, months in [(1000, 90, 3), (500, 80, 2), (2000, 95, 2), (1000, 70, 3)]:
        left = start * (keep / 100) ** months
        yield 3, f"{start:,} customers, and {keep}% stay from each month to the next. How many are left after {months} months?", trim(left, 0), [trim(x, 0) for x in (start * (1 - months * (100 - keep) / 100), left * keep / 100, start * keep / 100, left * 1.1)], f"{start:,} × {keep / 100:g}^{months}."
    for spent, won, profit in [(60000, 200, 50), (30000, 100, 25), (90000, 150, 60), (20000, 80, 50)]:
        yield 4, f"An advertisement for {spent:,} brings {won} customers, each with {profit} profit a month. After how many months is it paid back?", trim(spent / won / profit), [trim(x) for x in (spent / won, won / profit, spent / won / profit * 2, spent / won / profit / 2, 12)], f"Each customer cost {spent // won}, and {spent // won} / {profit}."
    for n1, c1, n2, c2 in [(1000, 50, 1000, 60), (10000, 500, 10000, 600), (200, 10, 200, 20), (5000, 250, 5000, 255)]:
        p = (c1 + c2) / (n1 + n2)
        z = (c2 / n2 - c1 / n1) / math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2))
        right = "Yes: such a gap is rare by chance" if abs(z) > 1.96 else "No: it could well be chance"
        yield 5, f"A: {c1} of {n1:,} buy. B: {c2} of {n2:,}. Is the difference significant at 5%?", right, ["No: it could well be chance" if abs(z) > 1.96 else "Yes: such a gap is rare by chance", "It can't be tested", "Only if B is cheaper"], f"z = {z:.2f}; the border is 1.96."
    for base, lift in [(10, 2), (20, 4), (5, 1), (50, 5), (10, 1)]:
        n = 16 * base * (100 - base) / lift ** 2
        yield 5, f"The rate is {base}%, and you want to notice {lift} point{'s' if lift > 1 else ''} more. By the rule 16·p·(1−p)/d², how many people does each group need?", f"about {trim(n, 0)}", [f"about {trim(x, 0)}" for x in (n / 4, n * 4, n / 16, n * 2)], "Half the effect needs four times as many."
    for tests in (3, 5, 10, 20):
        yield 6, f"You look at {tests} metrics that didn't really change, each at 5%. How likely is at least one false alarm?", f"about {100 * (1 - 0.95 ** tests):.0f}%", [f"about {x:.0f}%" for x in (5, 5 * tests + 1, 100 * 0.95 ** tests, 100 / tests)], f"1 − 0.95^{tests}."


@course("predictive")
def predicting():
    for v in ([10, 12, 11, 15], [20, 18, 22, 24], [5, 9, 7, 8], [100, 110, 105, 121]):
        listed = ", ".join(map(str, v))
        naive, mean3, drift = v[-1], sum(v[-3:]) / 3, v[-1] + (v[-1] - v[0]) / 3
        options = {"naive": naive, "mean of the last three": mean3, "drift": drift}
        for name, right in options.items():
            yield 1, f"Sales were {listed}. What does the rule “{name}” forecast?", trim(right), [trim(x) for x in (*options.values(), sum(v) / 4, right + 1, right - 1) if trim(x) != trim(right)], {"naive": "As it was last time.", "mean of the last three": "Add the last three and divide by 3.", "drift": "The last value plus the mean step: (last − first) / 3."}[name]
    for truth, guess in [([10, 20, 30], [12, 17, 30]), ([5, 5, 10], [6, 4, 12]), ([100, 80, 60], [90, 85, 75])]:
        e = [abs(a - b) for a, b in zip(truth, guess)]
        mae = sum(e) / 3
        rmse = math.sqrt(sum(x * x for x in e) / 3)
        bias = sum(b - a for a, b in zip(truth, guess)) / 3
        t = f"True: {', '.join(map(str, truth))}; forecast: {', '.join(map(str, guess))}."
        yield 3, f"{t} What's the mean absolute error?", trim(mae), [trim(x) for x in (rmse, abs(bias) + 0.11, mae * 3, mae + 1, mae / 2)], f"({' + '.join(map(str, e))}) / 3."
        yield 3, f"{t} Is the forecast usually too high or too low?", "Too high" if bias > 0 else "Too low" if bias < 0 else "Neither", ["Too low" if bias > 0 else "Too high", "Neither" if bias else "Too low", "It can't be said"], f"The mean of forecast − truth is {trim(bias)}."
    for sales, season in [(150, 1.5), (90, 0.75), (240, 1.2), (70, 0.7)]:
        yield 2, f"A month with the seasonal factor {season} sells {sales} pieces. What is that without the season?", trim(sales / season), [trim(x) for x in (sales * season, sales - season * 10, sales, sales / season + 20)], f"{sales} / {season}."
    for level, value, a in [(100, 120, 0.5), (50, 80, 0.1), (200, 150, 0.4), (30, 40, 0.3)]:
        r = a * value + (1 - a) * level
        yield 2, f"Exponential smoothing with α = {a}: the level is {level}, the new value {value}. The new level is:", trim(r), [trim(x) for x in ((1 - a) * value + a * level, (level + value) / 2 + 0.5, value, level, r + 2)], f"{a} × {value} + {1 - a:g} × {level}."
    for short, over in [(3, 1), (1, 1), (9, 1), (1, 4), (4, 1)]:
        q = 100 * short / (short + over)
        yield 5, f"A missing piece costs {short}, one too many costs {over}. On how many percent of the days should the order be enough?", f"{trim(q)}%", [f"{trim(x)}%" for x in (100 - q, 50, 100, q / 2, 95, 33)], f"{short} / ({short} + {over})."
    for tp, fp, fn in [(30, 10, 20), (8, 2, 8), (45, 55, 5), (12, 4, 3)]:
        p, r = 100 * tp / (tp + fp), 100 * tp / (tp + fn)
        t = f"The model warns about {tp + fp} customers. {tp} of them leave, and {fn} others leave without a warning."
        yield 4, f"{t} What's the precision?", f"{trim(p)}%", [f"{trim(x)}%" for x in (r, 100 * tp / (tp + fp + fn), 100 - p, p / 2, 100 * fn / (tp + fn) + 1)], f"{tp} / {tp + fp}: of those warned about."
        yield 4, f"{t} What's the recall?", f"{trim(r)}%", [f"{trim(x)}%" for x in (p, 100 * tp / (tp + fp + fn), 100 - r, r / 2, 100 * fp / (tp + fp) + 1)], f"{tp} / {tp + fn}: of those who leave."
    for e, change in [(-2, 5), (-0.5, 10), (-1.5, -10), (-3, 2)]:
        yield 3, f"The price elasticity is {e}. The price changes by {change:+}%. The units sold change by about:", f"{e * change:+g}%", [f"{x:+g}%" for x in (-e * change, change, e, e * change / 2, e * change - 7)], f"{e} × {change:+}%."


# ----------------------------------------------------------------------------- Trading


@course("hft_mental")
def speed():
    def slips(v):
        return [v + 10, v - 10, v + 1, v - 1, v + 100]

    for a, b in [(47, 6), (38, 25), (63, 11), (96, 104), (45, 45), (17, 19), (28, 32), (84, 5), (125, 8), (57, 9), (36, 25), (73, 7), (14, 18), (99, 34), (65, 65), (23, 27), (48, 52), (16, 75), (88, 12), (19, 21), (35, 35), (29, 31), (72, 25), (11, 87)]:
        how = f"{a} × {b}"
        if a == b and a % 10 == 5:
            how = f"{a // 10} × {a // 10 + 1} = {a // 10 * (a // 10 + 1)}, then 25"
        elif (a + b) % 2 == 0 and abs(a - b) <= 20 and a > 12:
            m, d = (a + b) // 2, abs(a - b) // 2
            how = f"{m}² − {d}² = {m * m} − {d * d}"
        elif b == 25:
            how = f"{a} × 100 / 4"
        elif 11 in (a, b):
            how = "Times 10, plus once more"
        elif b in (5, 8, 9):
            how = {5: f"{a} × 10 / 2", 8: f"{a} × 1,000 / {a}: 125 × 8 = 1,000" if a == 125 else f"{a} doubled three times", 9: f"{a} × 10 − {a}"}[b]
        elif a == 99:
            how = f"{b} × 100 − {b}"
        yield 1, f"{a} × {b}", number(a * b), [number(x) for x in slips(a * b)], how + "."
    for a, b in [(1, 6), (3, 8), (5, 6), (2, 7), (5, 8), (4, 9), (7, 12), (3, 16), (1, 11), (7, 8)]:
        v = f"{a / b:.3f}".rstrip("0")
        yield 1, f"{a}/{b} as a decimal, three places", v, [f"{x:.3f}".rstrip("0") for x in (b / a / 10, a / (b + 1), (a + 0.5) / b, a / b + 0.01, a / b - 0.02)], f"1/{b} = {1 / b:.4f}, times {a}."
    for (a, b), (c, d), sign in [((1, 6), (1, 4), "+"), ((3, 4), (2, 5), "−"), ((2, 3), (1, 7), "+"), ((5, 6), (3, 8), "−"), ((1, 9), (1, 6), "+"), ((7, 8), (2, 3), "−")]:
        x, y = Fraction(a, b), Fraction(c, d)
        r = x + y if sign == "+" else x - y
        yield 1, f"{a}/{b} {sign} {c}/{d}", str(r), [str(q) for q in (Fraction(a + c, b + d), r + Fraction(1, b * d), Fraction(abs(a - c) + 1, b * d), r - Fraction(1, b * d))], f"Over {b * d // math.gcd(b, d)}."
    for p, n in [(15, 60), (35, 40), (12, 25), (8, 125), (45, 80), (2.5, 400), (17, 300), (64, 50)]:
        yield 1, f"{p}% of {n}", trim(p * n / 100), [trim(x) for x in (p * n / 1000, p * n / 100 + 1, p * n / 100 - 1, p * n / 50, n / p)], f"The same as {n}% of {p}."
    rules = [
        ("each step adds one more than the last", lambda a: [a + i * (i + 1) // 2 for i in range(7)]),
        ("times 2 plus 1", lambda a: [(a + 1) * 2 ** i - 1 for i in range(6)]),
        ("squares plus a constant", lambda a: [i * i + a for i in range(1, 7)]),
        ("times 3 minus 2", lambda a: [(a - 1) * 3 ** i + 1 for i in range(6)]),
        ("the sum of the two before", None),
        ("two sequences in one", lambda a: [v for i in range(4) for v in (a + 3 * i, 40 - a * i)]),
        ("the steps are 2, 4, 6, 8 …", lambda a: [a + i * (i + 1) for i in range(6)]),
    ]
    for name, make in rules:
        for a in (2, 3, 5, 7):
            if make is None:
                v = [a, a + 2]
                while len(v) < 7:
                    v.append(v[-1] + v[-2])
            else:
                v = make(a)
            v = v[:7]
            yield 2, f"{', '.join(map(str, v[:-1]))}, ?", str(v[-1]), [str(x) for x in (v[-1] + 1, 2 * v[-2] - v[-3], v[-1] - 2, v[-1] + 3, v[-2] + 1)], name[0].upper() + name[1:] + "."
    for n in (30, 50, 90, 150, 300, 500, 700, 2000):
        r = math.sqrt(n)
        yield 1, f"√{n:,}, one decimal", f"{r:.1f}", [f"{x:.1f}" for x in (r + 0.4, r - 0.5, r + 1, n / 10)], f"{int(r)}² = {int(r) ** 2}, plus {n - int(r) ** 2} / {2 * int(r)}."


@course("hft_prob")
def chance():
    text = lambda f: f"{f.numerator}/{f.denominator}" if f.denominator > 1 else str(f.numerator)
    for total in (4, 6, 8, 9, 11):
        n = sum(a + b == total for a in range(1, 7) for b in range(1, 7))
        f = Fraction(n, 36)
        yield 1, f"Two dice. The chance that the sum is {total}:", text(f), [text(x) for x in (Fraction(n + 1, 36), Fraction(1, 11), Fraction(max(1, n - 1), 36), Fraction(1, 12), Fraction(1, 5))], f"{n} of 36 pairs."
    for n, k in [(5, 2), (6, 3), (4, 1), (8, 4), (10, 5)]:
        f = Fraction(math.comb(n, k), 2 ** n)
        yield 1, f"{n} fair coins. The chance of exactly {k} head{'s' if k > 1 else ''}:", text(f), [text(x) for x in (Fraction(k, n), Fraction(1, 2 ** k), Fraction(math.comb(n, k) + 1, 2 ** n), Fraction(1, n + 1), Fraction(math.comb(n, k) - 1, 2 ** n))], f"C({n}, {k}) / 2^{n} = {math.comb(n, k)}/{2 ** n}."
    for red, blue in [(3, 5), (4, 6), (5, 5), (2, 7)]:
        n = red + blue
        f = Fraction(red * (red - 1), n * (n - 1))
        yield 1, f"A bag holds {red} red and {blue} blue balls. Two are drawn without putting back. The chance that both are red:", text(f), [text(x) for x in (Fraction(red * red, n * n), Fraction(red, n), Fraction(2, n), f + Fraction(1, 2 * n), Fraction(red - 1, n))], f"{red}/{n} × {red - 1}/{n - 1}."
    for p, win, lose in [(60, 10, 10), (25, 30, 8), (90, 2, 20), (40, 25, 15), (1, 5000, 60)]:
        e = Fraction(p * win - (100 - p) * lose, 100)
        yield 2, f"You win {win:,} with {p}% and lose {lose} otherwise. The expected value of a game:", trim(e), [trim(x) for x in (Fraction(p * win, 100), win - lose, e + 1, e - 2, -e)], f"{p}% × {win:,} − {100 - p}% × {lose}."
    for faces in (4, 8, 10, 12, 20):
        yield 2, f"A fair die with {faces} faces, 1 to {faces}. How many throws on average until a given face comes?", str(faces), [str(x) for x in (faces // 2, faces + 1, (faces + 1) / 2, faces - 1)], f"1 / (1/{faces})."
        yield 2, f"The mean of a fair die with {faces} faces, 1 to {faces}:", trim((faces + 1) / 2), [trim(x) for x in (faces / 2, faces / 2 + 1, faces - 1, faces)], f"({1} + {faces}) / 2."
    for ill, hit, false in [(1, 90, 9), (2, 99, 5), (10, 80, 10), (5, 95, 5)]:
        a, b = ill * hit, (100 - ill) * false
        yield 3, f"{ill}% are ill. The test finds {hit}% of them and wrongly alarms {false}% of the healthy. How sure is a positive result?", f"about {100 * a / (a + b):.0f}%", [f"about {x:.0f}%" for x in (hit, 100 - false, 100 * a / (a + b) / 2, 50, ill)], f"{a} : {b}."
    for mine, other in [(3, 7), (2, 8), (5, 15), (10, 90), (6, 4)]:
        yield 4, f"A fair game for 1 rupee a round. You have {mine}, the other has {other}. How likely do you win everything?", f"{100 * mine / (mine + other):g}%", [f"{x:g}%" for x in (50, 100 * mine / other if mine < other else 66, 100 * other / (mine + other), 100 * mine / (mine + other) / 2)], f"{mine} / {mine + other}."
        yield 4, f"A fair game for 1 rupee a round. You have {mine}, the other has {other}. How many rounds until somebody has everything, on average?", str(mine * other), [str(x) for x in (mine + other, mine * mine, max(mine, other), 2 * mine * other)], f"{mine} × {other}."
    for a, b in [(20, 50), (10, 30), (5, 45), (25, 25)]:
        s = 100 * b / (a + b)
        yield 5, f"Each day the state changes from A to B with {a}%, from B to A with {b}%. In the long run, how much of the time is it in A?", f"{trim(s, 1)}%", [f"{trim(x, 1)}%" for x in (100 - s if a != b else 75, 100 - a, 50 if a != b else 25, b, 33.3)], f"{b} / ({a} + {b}): as much flows out as in."
    for p, odds in [(60, 1), (55, 1), (40, 2), (30, 3), (52, 1), (25, 4)]:
        k = (p / 100 * odds - (1 - p / 100)) / odds
        yield 6, f"You win with {p}%, and a win pays {odds} : 1. How much of your money does Kelly's rule put in?", f"{trim(100 * k, 1)}%", [f"{trim(x, 1)}%" for x in (p, 50, 100 * k * 2 + 1, 100 * k / 2 + 0.3, 100 * k + 7)], f"(p × odds − (1 − p)) / odds."


@course("hft_options")
def payoffs():
    for kind, strike, paid, end in [("call", 100, 4, 109), ("call", 50, 3, 48), ("put", 200, 7, 185), ("put", 80, 2, 81), ("call", 1000, 25, 1010), ("put", 500, 12, 470)]:
        worth = max(0, end - strike if kind == "call" else strike - end)
        yield 1, f"You buy a {kind} with the strike {strike:,} for {paid}. The stock ends at {end:,}. Your profit:", str(worth - paid), [str(x) for x in (worth, worth + paid, -worth - paid - 1, abs(end - strike) + 1, paid + 0.5)], f"Worth {worth} at the end, minus {paid}."
        even = strike + paid if kind == "call" else strike - paid
        yield 1, f"You buy a {kind} with the strike {strike:,} for {paid}. At which price at the end do you break even?", number(even), [number(x) for x in (strike, 2 * strike - even, even + paid, even - paid)], "Strike + premium for a call, strike − premium for a put."
    for s, k, c in [(104, 100, 9), (95, 100, 3), (250, 240, 18), (50, 50, 4)]:
        yield 2, f"No interest, the stock is at {s}, a call with the strike {k} costs {c}. What must the put cost?", str(c - s + k), [str(x) for x in (c, c + abs(s - k) + 1, c + s - k if s != k else c + 2, c - s + k + 2)], f"put = call − stock + strike = {c} − {s} + {k}."
    for s, up, down in [(100, 110, 95), (50, 60, 45), (200, 240, 180), (100, 130, 90)]:
        p = Fraction(s - down, up - down)
        pay = p * (up - s)
        yield 3, f"A stock at {s} goes to {up} or {down}, no interest. What's a call with the strike {s} worth?", trim(pay), [trim(x) for x in (Fraction(up - s, 2), up - s, pay / 2, pay + 2)], f"Risk-neutral chance {p}, times {up - s}."
        yield 3, f"A stock at {s} goes to {up} or {down}. How many shares hedge one sold call with the strike {s}?", trim(Fraction(up - s, up - down)), [trim(x) for x in (Fraction(1, 2) if Fraction(up - s, up - down) != Fraction(1, 2) else Fraction(1, 4), 1, p if p != Fraction(up - s, up - down) else 0, Fraction(up - s, up - down) + Fraction(1, 5))], f"({up - s} − 0) / ({up} − {down})."
    for s, vol, days in [(100, 20, 91), (1000, 16, 23), (250, 40, 365), (500, 30, 41)]:
        v = 0.4 * s * vol / 100 * math.sqrt(days / 365)
        yield 3, f"Rule of thumb: an at-the-money call on {s:,}, volatility {vol}%, {days} days left, costs about:", trim(v, 0) if v >= 20 else trim(v, 1), [trim(x, 0) if v >= 20 else trim(x, 1) for x in (v * 2.5, v / 2, v * 2, v * 4)], "0.4 × price × volatility × √(share of a year)."
    for delta, n, move in [(0.6, 10, 2), (-0.3, 20, 5), (0.25, 100, -2), (0.5, 8, 3)]:
        yield 4, f"You own {n} options with a delta of {delta}. The stock moves by {move:+}. Your options change by about:", trim(delta * n * move), [trim(x) for x in (delta * move, -delta * n * move, n * move, delta * n * move * 2)], f"{n} × {delta} × {move}."
        yield 4, f"You own {n} options with a delta of {delta}. How do you become delta neutral?", f"{'Sell' if delta > 0 else 'Buy'} {trim(abs(delta * n))} shares", [f"{'Buy' if delta > 0 else 'Sell'} {trim(abs(delta * n))} shares", f"Sell {n} shares", "Sell the options only", f"Buy {n} shares"], f"The position has a delta of {trim(delta * n)}."


@course("hft_markets")
def books():
    for bid, bs, ask, asz in [(100, 300, 101, 100), (50, 100, 52, 300), (200, 500, 201, 500), (10, 900, 12, 100)]:
        micro = (bid * asz + ask * bs) / (bs + asz)
        yield 2, f"Best bid {bid} with {bs} shares, best ask {ask} with {asz}. The microprice is:", trim(micro), [trim(x) for x in ((bid * bs + ask * asz) / (bs + asz) if bs != asz else micro + 0.25, (bid + ask) / 2 if bs != asz else micro - 0.25, bid, ask)], f"({bid} × {asz} + {ask} × {bs}) / {bs + asz}."
    for levels, n in [([(100, 200), (101, 300)], 400), ([(50, 100), (51, 100), (53, 500)], 300), ([(20, 500), (21, 500)], 500)]:
        left, paid = n, 0
        for p, q in levels:
            k = min(left, q)
            paid += k * p
            left -= k
        shown = ", ".join(f"{q} at {p}" for p, q in levels)
        yield 2, f"On offer: {shown}. You buy {n} at once. Your average price:", trim(paid / n), [trim(x) for x in (levels[0][0] + 0.5 if paid / n != levels[0][0] + 0.5 else levels[0][0], sum(p for p, _ in levels) / len(levels) + 0.01, levels[-1][0], paid / n + 0.75)], f"{paid:,} / {n}."
    for trades in ([(100, 50), (102, 150)], [(20, 300), (21, 100)], [(500, 10), (510, 30), (490, 10)]):
        money, vol = sum(p * q for p, q in trades), sum(q for _, q in trades)
        yield 2, f"Trades: {', '.join(f'{q} at {p}' for p, q in trades)}. The VWAP is:", trim(money / vol), [trim(x) for x in (sum(p for p, _ in trades) / len(trades) + (0.3 if money / vol == sum(p for p, _ in trades) / len(trades) else 0), trades[-1][0], money / vol + 1, money / vol - 1)], f"{money:,} / {vol}."
    for half, informed, move in [(0.5, 10, 4), (1, 20, 5), (0.25, 5, 3), (1, 10, 5)]:
        r = (1 - informed / 100) * half - informed / 100 * (move - half)
        yield 3, f"You earn {half} per trade, but {informed}% of the customers know that the price will move by {move} against you. What's left per trade, on average?", trim(r), [trim(x) for x in (half, half - move * informed / 1000, -r if r else 0.4, r + 0.2, r - 0.3)], f"{100 - informed}% × {half} − {informed}% × ({move} − {half})."
    for spread, fee in [(5, 1), (3, 2), (10, 2.5), (4, 0.5)]:
        yield 4, f"The spread is {spread} paise, and each side of a trade costs {fee} paise. One round trip of buying at the bid and selling at the ask brings:", f"{spread - 2 * fee:g} paise", [f"{x:g} paise" for x in (spread - fee, spread, spread + 2 * fee, spread / 2 - fee + 0.25)], "Two trades, two fees."


@course("hft_stats")
def signals():
    for daily in (0.5, 1, 1.5, 2, 3):
        yield 1, f"A daily volatility of {daily}% is, over a year of 252 days, about:", f"{daily * math.sqrt(252):.0f}%", [f"{x:.0f}%" for x in (daily * 252, daily * 12, daily * math.sqrt(252) / 2, daily * math.sqrt(252) + 9)], "Times √252 ≈ 15.9."
    for fall in (10, 20, 25, 50, 60, 75):
        yield 2, f"After a fall of {fall}%, which gain brings you back?", f"{trim(100 * fall / (100 - fall), 1)}%", [f"{trim(x, 1)}%" for x in (fall, 100 - fall, fall + 5, 2 * fall + 1)], f"1 / {(100 - fall) / 100:g} − 1."
    for mean_, spread in [(0.05, 0.5), (0.1, 1), (0.02, 0.4), (0.2, 1)]:
        s = mean_ / spread * math.sqrt(252)
        yield 2, f"Mean {mean_}% and spread {spread}% a day. The yearly Sharpe ratio:", f"{s:.1f}", [f"{x:.1f}" for x in (mean_ / spread, mean_ / spread * 252, s / 2, s * 2, s + 1)], f"{mean_ / spread:g} × 15.9."
    for ic, n in [(0.02, 2500), (0.05, 400), (0.1, 100), (0.03, 10000)]:
        yield 3, f"A skill (information coefficient) of {ic} on {n:,} independent bets a year gives a Sharpe ratio of about:", trim(ic * math.sqrt(n), 1), [trim(x, 1) for x in (ic * n, ic * math.sqrt(n) / 2, ic * math.sqrt(n) * 2, ic * math.sqrt(n) + 0.7)], f"{ic} × √{n:,}."
    for n in (2, 4, 9, 16):
        yield 4, f"{n} independent strategies, each with a Sharpe of 1 and equal risk. Together:", trim(math.sqrt(n)), [trim(x) for x in (n, 1, math.sqrt(n) + 1, n / 2 + 0.2)], f"√{n}."
    for beta, size in [(1.2, 10), (0.8, 50), (1.5, 20), (0.5, 40)]:
        yield 3, f"A portfolio of {size} lakh has a beta of {beta}. To take the market out, you sell index futures for:", f"{beta * size:g} lakh", [f"{x:g} lakh" for x in (size, size / beta, beta * size / 2, size + beta * size)], f"{beta} × {size}."
    for tries in (10, 20, 50, 100):
        yield 2, f"{tries} strategies without any skill are tested at 5%. How many look good by chance?", f"about {tries * 0.05:g}", [f"about {x:g}" for x in (0, 1 if tries != 20 else 3, tries / 2, tries * 0.05 + 4)], f"{tries} × 5%."


CPP = [
    (1, "int a = 7, b = 2;\nstd::cout << a / b << ' ' << a % b << ' ' << a / 2.0;", ["3.5 1 3.5", "3 1 3", "4 1 3.5"], "Two ints give an int; one double makes it a double."),
    (1, "int x = 5;\nint& r = x;\nint y = r;\nr = 8;\nstd::cout << x << y << r;", ["558", "888", "585"], "r is x. y is a copy made before."),
    (1, "unsigned u = 0;\nu = u - 1;\nstd::cout << (u > 1000);", ["0", "-1", "It doesn't compile"], "Unsigned numbers wrap round to the largest value."),
    (1, "int a[5] = {1, 2};\nstd::cout << a[1] << a[4];", ["2 and garbage", "12", "22"], "The rest of the array is filled with zeros."),
    (1, "struct S { char a; int b; char c; };\nstd::cout << sizeof(S);", ["6", "8", "9"], "3 empty bytes before b, 3 at the end."),
    (1, "struct S { int b; char a; char c; };\nstd::cout << sizeof(S);", ["6", "12", "5"], "Only 2 empty bytes at the end."),
    (1, "int i = 3;\nstd::cout << i++ << ' ' << i;", ["4 4", "4 3", "3 3"], "i++ gives the old value; since C++17, << works from left to right."),
    (1, "char c = 'a';\nstd::cout << c + 1 << ' ' << char(c + 1);", ["b b", "a1 b", "98 98"], "char + int is an int."),
    (2, "struct A { A() { std::cout << 'a'; } ~A() { std::cout << 'x'; } };\n{ A one; std::cout << '-'; }\nstd::cout << '.';", ["a-.x", "ax-.", "a-x"], "The destructor runs at the closing brace."),
    (2, "struct A { int n; A(int k) : n(k) {} ~A() { std::cout << n; } };\n{ A a(1); A b(2); A c(3); }", ["123", "111", "Nothing"], "They're destroyed in the reverse order of their birth."),
    (2, "auto p = std::make_shared<int>(5);\nauto q = p;\n{ auto r = p; }\nstd::cout << p.use_count();", ["3", "1", "5"], "r has gone at the closing brace: p and q are left."),
    (2, "auto p = std::make_unique<int>(4);\nauto q = std::move(p);\nstd::cout << (p == nullptr) << *q;", ["04", "14 and a crash", "It doesn't compile"], "After the move, p is empty: that's promised for unique_ptr."),
    (2, "std::string a = \"hi\";\nstd::string b = std::move(a);\na = \"yo\";\nstd::cout << a << b;", ["hihi", "yoyo", "yo"], "A moved-from string may be given a new value."),
    (2, "struct T { T() {} T(const T&) { std::cout << 'c'; } T(T&&) noexcept { std::cout << 'm'; } };\nT a;\nT b = a;\nT c = std::move(a);", ["cc", "mm", "mc"], "A variable is copied, a moved one is moved."),
    (3, "std::vector<int> v{3, 1, 2};\nstd::sort(v.begin(), v.end(), std::greater<>());\nstd::cout << v[0] << v[2];", ["13", "33", "12"], "greater sorts from large to small."),
    (3, "std::vector<int> v(3, 7);\nstd::vector<int> w{3, 7};\nstd::cout << v.size() << w.size();", ["22", "33", "37"], "Round brackets: three sevens. Curly ones: the two numbers 3 and 7."),
    (3, "std::map<std::string, int> m;\nif (m[\"a\"] == 0) std::cout << m.size();", ["0", "Nothing", "It throws"], "m[key] inserts a missing key with the value 0."),
    (3, "std::vector<int> v{1, 2, 3, 4};\nauto it = std::remove(v.begin(), v.end(), 2);\nstd::cout << v.size() << (it - v.begin());", ["33", "34", "44"], "remove only moves what stays to the front; erase makes the vector shorter."),
    (3, "std::vector<int> v{1, 3, 5, 7};\nstd::cout << (std::lower_bound(v.begin(), v.end(), 4) - v.begin());", ["1", "4", "3"], "The first one that isn't below 4 is 5, at index 2."),
    (3, "std::priority_queue<int> q;\nfor (int x : {4, 9, 1}) q.push(x);\nq.pop();\nstd::cout << q.top();", ["9", "1", "It doesn't compile"], "The largest is on top and goes first."),
    (3, "std::set<int> s{3, 1, 3, 2};\nstd::cout << s.size() << *s.begin();", ["43", "31 or 33", "41"], "Each value once, in order."),
    (3, "std::string s = \"trading\";\nstd::cout << s.substr(2, 3) << s.find('x') / s.npos;", ["adi0", "rad1", "adi7"], "find gives npos when there's nothing: npos / npos = 1."),
    (4, "struct B { virtual ~B() = default; virtual int f() { return 1; } int g() { return 1; } };\nstruct D : B { int f() override { return 2; } int g() { return 2; } };\nD d;\nB& b = d;\nstd::cout << b.f() << b.g();", ["22", "11", "12"], "f is virtual: the object decides. g isn't: the type of the reference decides."),
    (4, "struct B { virtual int f() const { return 1; } };\nstruct D : B { int f() const override { return 2; } };\nint call(B b) { return b.f(); }\nstd::cout << call(D{});", ["2", "It doesn't compile", "0"], "By value, only the B part arrives: slicing."),
    (4, "template <int N> int fact() { if constexpr (N <= 1) return 1; else return N * fact<N - 1>(); }\nstd::cout << fact<5>();", ["24", "720", "It never ends"], "Worked out by the compiler's own copies: fact<5>, fact<4> …"),
    (4, "auto add = [n = 10](int x) mutable { n += x; return n; };\nadd(1);\nstd::cout << add(2);", ["12", "3", "11"], "The lambda owns its n, and mutable lets it change between calls."),
    (4, "int n = 1;\nauto by_value = [n] { return n; };\nauto by_ref = [&n] { return n; };\nn = 5;\nstd::cout << by_value() << by_ref();", ["55", "11", "51"], "[n] copies when the lambda is made, [&n] looks when it's called."),
    (4, "void f(int) { std::cout << 'i'; }\nvoid f(double) { std::cout << 'd'; }\nvoid f(char) { std::cout << 'c'; }\nf('a'); f(1.0f); f(2L > 1);", ["cdi and an error", "idi", "ccd"], "char fits exactly, float is promoted to double, bool to int."),
]


@course("hft_cpp")
def cpp():
    head = "#include <algorithm>\n#include <functional>\n#include <iostream>\n#include <map>\n#include <memory>\n#include <queue>\n#include <set>\n#include <string>\n#include <vector>\n"
    with tempfile.TemporaryDirectory() as folder:
        for i, (module, body, wrong, why) in enumerate(CPP):
            lines, outside = body.split("\n"), []
            while lines and re.match(r"(struct|template|void|int \w+\()", lines[0]):
                outside.append(lines.pop(0))
            source, program = Path(folder, f"{i}.cpp"), Path(folder, str(i))
            source.write_text(head + "\n".join(outside) + "\nint main() {\n" + "\n".join(lines) + "\n}\n")
            subprocess.run(["g++", "-std=c++20", "-w", "-o", program, source], check=True)
            out = subprocess.run([program], capture_output=True, text=True, check=True).stdout.strip()
            yield module, code("What does this print?", body), out, [w for w in wrong if w != out], why


@course("hft_lowlat")
def machine():
    for kb, line in [(32, 64), (48, 64), (1024, 64), (32, 128), (512, 64)]:
        yield 1, f"A cache of {kb:,} KB with lines of {line} bytes holds how many lines?", number(kb * 1024 // line), [number(x) for x in (kb * 1024, kb * 1024 // line // 2, kb * 1024 // line * 2, kb)], f"{kb * 1024:,} / {line}."
    for size, name in [(4, "ints of 4 bytes"), (8, "doubles of 8 bytes"), (16, "structs of 16 bytes"), (32, "structs of 32 bytes")]:
        n = 64 // size
        yield 1, f"You walk through an array of {name}. One cache miss brings how many of them (lines of 64 bytes)?", str(n), [str(x) for x in (size, n * 2, 1 if n != 1 else 3, 64)], f"64 / {size}."
        yield 1, f"One million {name}, read in order, need how many cache lines?", number(1_000_000 // n), [number(x) for x in (1_000_000, 1_000_000 * size, 1_000_000 // n // 2, 1_000_000 // 64 * 3)], f"1,000,000 / {n}."
    for ghz, ns in [(4, 100), (3, 80), (5, 10), (4, 15), (2.5, 100)]:
        yield 1, f"A core at {ghz} GHz waits {ns} ns. How many cycles is that?", trim(ghz * ns, 0), [trim(x, 0) for x in (ns / ghz, ghz * ns * 10, ns, ghz * ns / 2)], f"{ghz} cycles in each nanosecond."
    for a, op, b in [(0b1100, "&", 0b1010), (0b1100, "|", 0b1010), (0b1100, "^", 0b1010), (13, ">>", 2), (5, "<<", 3), (40, "&", 24), (7, "^", 7)]:
        r = eval(f"{a} {op} {b}")
        yield 2, f"`{a}{op}{b}` gives:", str(r), [str(x) for x in (a + b, a | b if op != "|" else a & b, a & b if op != "&" else a ^ b, r + 1, abs(a - b) + 3)], f"{a:b}{op}{b if op in ('>>', '<<') else format(b, 'b')} in binary."
    for n in (12, 40, 96, 56):
        yield 2, f"`{n} & -{n}` keeps the lowest set bit. It gives:", str(n & -n), [str(x) for x in (n // 2, 1, (n & -n) * 2, n - 1)], f"{n} is {n:b} in binary."
    for share, times in [(50, 10), (20, 100), (80, 4), (10, 2), (90, 9)]:
        s = 1 / (1 - share / 100 + share / 100 / times)
        yield 5, f"{share}% of the time is made {times} times faster. How much faster is the whole?", f"{s:.2f} times", [f"{x:.2f} times" for x in (times, times * share / 100, 1 + share / 100 + 0.07, s * 1.5)], f"1 / ({1 - share / 100:g} + {share / 100:g} / {times})."
    for km, use in [(1, "a kilometre"), (100, "100 km"), (1200, "Mumbai to Delhi, 1,200 km"), (30, "30 km")]:
        yield 4, f"Light in glass makes 200,000 km a second. One way over {use} takes:", (lambda us: f"{us / 1000:g} ms" if us >= 1000 else f"{us:g} µs")(km * 5), [(lambda us: f"{us / 1000:g} ms" if us >= 1000 else f"{us:g} µs")(x) for x in (km * 3.3, km * 50, km * 0.5, km * 10)], "5 microseconds for each kilometre."


@course("hft_systems")
def wires():
    for seen in ([1, 2, 5, 6], [10, 11, 13, 16], [3, 4, 5, 9], [100, 103, 104]):
        missing = [x for x in range(seen[0], seen[-1]) if x not in seen]
        yield 2, f"Messages with the numbers {', '.join(map(str, seen))} arrived. How many are missing in between?", str(len(missing)), [str(x) for x in (len(missing) + 1, len(missing) - 1, seen[-1] - seen[0], len(seen))], f"{', '.join(map(str, missing))}."
    for a, b in [(1, 1), (2, 5), (10, 10), (1, 20)]:
        both = a * b / 100
        yield 2, f"Line A loses {a}% of the packets, line B {b}%, independently. What share is lost on both?", f"{both:g}%", [f"{x:g}%" for x in (a + b, max(a, b), min(a, b) / 2 + 0.3, both * 10 if both * 10 != a else both * 5)], f"{a}% of {b}%."
    for rate, cost in [(1_000_000, 500), (2_000_000, 250), (500_000, 1500), (4_000_000, 400)]:
        load = rate * cost / 1e9
        yield 2, f"{rate:,} messages a second arrive, and handling one takes {cost} ns. How busy is one core?", f"{100 * load:g}%", [f"{100 * x:g}%" for x in (load / 2, load * 2, 1 - load if 0 < load < 1 and load != 0.5 else load * 1.5, load / 10)], f"{rate:,} × {cost} ns = {load:g} s of work each second." + (" It can't keep up." if load > 1 else "")
    for pos, live, limit in [(300, 200, 1000), (-400, 300, 1000), (900, 150, 1000), (0, 500, 600)]:
        room = limit - pos - live
        yield 3, f"Your position is {pos}, buy orders for {live} are still open, and the limit is {limit}. How much more may you send to buy?", str(max(0, room)), [str(x) for x in (limit - pos, limit - live, limit, max(0, room) + 100, max(0, room) + 50)], f"{limit} − ({pos}) − {live}" + (", but never below 0." if room < 0 else ".")
    for buys, price in [([(100, 10), (102, 10)], 105), ([(50, 100), (47, 100)], 48), ([(200, 5), (206, 15)], 201)]:
        cost, n = sum(p * q for p, q in buys), sum(q for _, q in buys)
        yield 4, f"You bought {' and '.join(f'{q} at {p}' for p, q in buys)}. The price is now {price}. Your profit so far:", str(price * n - cost), [str(x) for x in (price * n - cost + 10, (price - buys[-1][0]) * n + 3, cost - price * n, (price - buys[0][0]) * n)], f"{n} × {price} − {cost:,}."


# ------------------------------------------------------------------------------ Writing


def spare(right, others):
    """Fills up with numbers near the right one when too few wrong answers are left."""
    found = re.search(r"-?[\d,]*\.?\d+", right)
    others = list(others)
    if not found or "/" in right:
        return others
    raw = found[0].replace(",", "")
    places = len(raw.partition(".")[2])
    for step in (2, -1, 3, 5, 7):
        value = f"{float(raw) + step * 10 ** -places:,.{places}f}"
        entry = right[: found.start()] + value + right[found.end() :]
        if entry not in others and entry != right and not (value.startswith("-") and raw[0] != "-"):
            others.append(entry)
    return others


def main(only):
    root = Path(__file__).resolve().parent.parent / "questions" / "made"
    root.mkdir(parents=True, exist_ok=True)
    for name, makers in COURSES.items():
        if only and name not in only:
            continue
        rng.seed(name)
        modules, seen = {}, set()
        for module, question, right, wrong, why in itertools.chain(*(make() for make in makers)):
            others = []
            for entry in map(str, wrong):
                if entry != right and entry not in others and not (entry.startswith("-") and right[0].isdigit()):
                    others.append(entry)
            line = [question, right, *spare(right, others)[:3], why]
            assert len(line) == 6, (question, right, wrong)
            assert not any(" | " in part or "\n" in part for part in line), question
            assert question not in seen, question
            seen.add(question)
            modules.setdefault(module, []).append(" | ".join(line))
        text = "".join(f"# {m}\n" + "\n".join(modules[m]) + "\n" for m in sorted(modules))
        (root / f"{name}.txt").write_text(text)
        print(name, sum(map(len, modules.values())))


main(sys.argv[1:])
