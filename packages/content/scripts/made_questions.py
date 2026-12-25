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
import sys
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


# ------------------------------------------------------------------------------ Writing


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
                if entry != right and entry not in others and not entry.startswith("-"):
                    others.append(entry)
            line = [question, right, *others[:3], why]
            assert len(line) == 6, (question, right, wrong)
            assert not any(" | " in part or "\n" in part for part in line), question
            assert question not in seen, question
            seen.add(question)
            modules.setdefault(module, []).append(" | ".join(line))
        text = "".join(f"# {m}\n" + "\n".join(modules[m]) + "\n" for m in sorted(modules))
        (root / f"{name}.txt").write_text(text)
        print(name, sum(map(len, modules.values())))


main(sys.argv[1:])
