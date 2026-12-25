"""Draws the pictures on the Visualization cards: every one is a real plot, worked out from the
algorithm it stands for (scikit-learn, numpy and matplotlib), in the light and the dark theme.

    node shelves.mjs > /tmp/shelves.json && python3 make.py /tmp/shelves.json

writes src/assets/covers/<shelf>-<theme>.webp and src/features/desk/covers.generated.ts.

Each shelf is one sheet of tiles, so a page of ninety cards loads a handful of files."""
import io, json, re, sys
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap, to_rgba
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch, Rectangle
from PIL import Image
from scipy import stats
from sklearn import datasets, ensemble, linear_model, neighbors, svm, tree, cluster, decomposition

ROOT = Path(__file__).resolve().parents[2]
W, H, COLS = 480, 270, 4
HEAT = LinearSegmentedColormap.from_list("heat", ["#26348c", "#2078cd", "#1cacb0", "#54c062", "#ced63c", "#f7a82a", "#e45630", "#9e1c2c"])
SPLIT = LinearSegmentedColormap.from_list("split", ["#2563eb", "#78a5f5", "#e2e2e0", "#faaa78", "#ea580c"])
THEMES = {
    "light": dict(bg="#ffffff", ink="#0a0a0a", soft="#8a8a88", grid="#e7e7e5", fill="#f1f1ef"),
    "dark": dict(bg="#0a0a0a", ink="#f5f5f5", soft="#8f8f8f", grid="#242424", fill="#1a1a1a"),
}
O, B, G, P, C, R, Y = "#ea580c", "#2563eb", "#16a34a", "#9333ea", "#0891b2", "#dc2626", "#eab308"
T = THEMES["light"]
COVERS = {}


def cover(*names):
    def wrap(f):
        for name in names:
            COVERS[name] = f
        return f
    return wrap


def rng(seed=0):
    return np.random.default_rng(seed)


def blob(n=60, seed=1, spread=0.9):
    r = rng(seed)
    a = r.normal([-1.5, -1], spread, (n, 2)); b = r.normal([1.5, 1], spread, (n, 2))
    return np.vstack([a, b]), np.r_[np.zeros(n), np.ones(n)]


def field(ax, f, x=(-4, 4), y=(-3, 3), cmap=SPLIT, levels=18, n=160, **k):
    X, Y_ = np.meshgrid(np.linspace(*x, n), np.linspace(*y, n))
    Z = f(np.c_[X.ravel(), Y_.ravel()]).reshape(X.shape)
    ax.contourf(X, Y_, Z, levels=levels, cmap=cmap, **k)
    ax.set_xlim(*x); ax.set_ylim(*y)
    return X, Y_, Z


def dots(ax, X, y=None, colours=(B, O), s=26):
    c = [colours[int(v) % len(colours)] for v in y] if y is not None else colours[0]
    ax.scatter(X[:, 0], X[:, 1], c=c, s=s, edgecolors="white", linewidths=0.9, zorder=5)


def paper(ax, grid=True):
    ax.set_facecolor(T["bg"])
    if grid:
        ax.grid(True, color=T["grid"], lw=0.9); ax.set_axisbelow(True)


def surface(fig, f, span=2.6, elev=42, azim=-58, cmap=HEAT, zoom=1.24):
    fig.clf()
    ax = fig.add_axes([-0.15, -0.36, 1.3, 1.6], projection="3d")
    ax.patch.set_alpha(0)
    v = np.linspace(-span, span, 110); X, Y_ = np.meshgrid(v, v); Z = f(X, Y_)
    ax.plot_surface(X, Y_, Z, cmap=cmap, rcount=70, ccount=70, linewidth=0.15, edgecolor=(1, 1, 1, 0.18), antialiased=True)
    ax.view_init(elev, azim); ax.set_axis_off(); ax.set_box_aspect((1, 1, 0.55), zoom=zoom)
    return ax


hills = lambda x, y: 3 + .12 * (x**2 + y**2) - 3 * np.exp(-((x - 1.4)**2 + (y - 1.1)**2)) - 1.9 * np.exp(-((x + 1.5)**2 + (y + 1.2)**2) / .8) + 1.7 * np.exp(-((x + .9)**2 + (y - 1.5)**2) / .7)
valley = lambda x, y: .12 * x**2 + 1.6 * y**2


def grad(f, p, h=1e-4):
    x, y = p
    return np.array([(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)])


def walk(f, p, lr, steps, way="sgd"):
    p = np.array(p, float); v = np.zeros(2); s = np.zeros(2); out = [p.copy()]
    for t in range(1, steps + 1):
        g = grad(f, p)
        if way == "sgd": p = p - lr * g
        elif way == "momentum": v = .88 * v + g; p = p - lr * .5 * v
        else:
            v = .9 * v + .1 * g; s = .999 * s + .001 * g * g
            p = p - lr * (v / (1 - .9**t)) / (np.sqrt(s / (1 - .999**t)) + 1e-8)
        out.append(p.copy())
    return np.array(out)


def graph(ax, sizes, w=None, colour=None, off=(), seed=2, r=0.17, cm=SPLIT):
    rand = rng(seed); ax.set_xlim(-.6, len(sizes) - .4); ax.set_ylim(-2.4, 2.4)
    pos = [[(i, (j - (n - 1) / 2) * min(.95, 4.1 / n)) for j in range(n)] for i, n in enumerate(sizes)]
    for i in range(len(sizes) - 1):
        for a, (x1, y1) in enumerate(pos[i]):
            for b, (x2, y2) in enumerate(pos[i + 1]):
                if (i, a) in off or (i + 1, b) in off: continue
                v = rand.uniform(-1, 1) if w is None else w(i, a, b, rand)
                ax.plot([x1, x2], [y1, y2], color=cm(v / 2 + .5) if colour is None else colour(i, v), lw=.5 + 3 * abs(v), alpha=.35 + .6 * abs(v), zorder=1, solid_capstyle="round")
    asp = (W / H) * (4.8 / (len(sizes) + .2))
    for i, layer in enumerate(pos):
        for j, (x, y) in enumerate(layer):
            gone = (i, j) in off
            v = rand.uniform(.1, .95)
            ax.scatter([x], [y], s=230, c=[T["bg"] if gone else HEAT(v)], edgecolors=T["soft"] if gone else "white", linewidths=1.4, zorder=3, linestyle="--" if gone else "-", alpha=.55 if gone else 1)
    return pos


def tiles(ax, M, cmap=HEAT, gap=.08, vmin=None, vmax=None, text=None):
    lo = np.nanmin(M) if vmin is None else vmin; hi = np.nanmax(M) if vmax is None else vmax
    n, m = M.shape
    for i in range(n):
        for j in range(m):
            v = M[i, j]
            c = T["fill"] if np.isnan(v) else cmap((v - lo) / (hi - lo + 1e-9))
            ax.add_patch(FancyBboxPatch((j + gap / 2, n - 1 - i + gap / 2), 1 - gap, 1 - gap, boxstyle="round,pad=0,rounding_size=.12", fc=c, ec="none"))
    ax.set_xlim(-.2, m + .2); ax.set_ylim(-.2, n + .2)


def bars(ax, values, colours, width=.74, base=0):
    x = np.arange(len(values))
    ax.bar(x, values, width=width, color=colours, bottom=base, zorder=3)
    ax.set_xlim(-.7, len(values) - .3)


def shade(ax, x, y, colour, lw=3, alpha=.18, base=0):
    ax.fill_between(x, y, base, color=colour, alpha=alpha, lw=0); ax.plot(x, y, color=colour, lw=lw, solid_capstyle="round")


# ---------------------------------------------------------------- maths
@cover("loop-trace")
def _(fig, ax):
    n = 10; tri = np.cumsum(np.arange(1, n + 1)); bars(ax, tri, [HEAT(v / tri[-1]) for v in tri]); ax.step(np.arange(n), tri, where="mid", color=T["ink"], lw=2)
@cover("vectors")
def _(fig, ax):
    paper(ax); ax.set_xlim(-1, 7); ax.set_ylim(-.8, 4.2)
    for a, b, c in [((0, 0), (4, 1), B), ((4, 1), (5.6, 3.6), O), ((0, 0), (5.6, 3.6), G)]:
        ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=26, lw=4, color=c, shrinkA=0, shrinkB=0))
    ax.plot([0, 1.6, 5.6], [0, 2.6, 3.6], color=T["soft"], lw=1.6, ls="--")
@cover("dot-product")
def _(fig, ax):
    v = np.linspace(-2.4, 2.4, 300); X, Y_ = np.meshgrid(v * 1.75, v); a = np.array([.85, .53])
    ax.contourf(X, Y_, a[0] * X + a[1] * Y_, levels=22, cmap=HEAT); t = np.linspace(0, 2 * np.pi, 13)
    ax.quiver(0 * t, 0 * t, np.cos(t), np.sin(t), color="white", scale=5.4, width=.006, alpha=.7); ax.quiver(0, 0, *a, color="#111111", scale=3.6, width=.016)
@cover("matrix-transform")
def _(fig, ax):
    A = np.array([[1.15, .55], [.15, .95]]); g = np.linspace(-3, 3, 13); s = np.linspace(-3, 3, 60)
    for v in g:
        for L, c in [(np.c_[np.full(60, v), s], v), (np.c_[s, np.full(60, v)], v)]:
            ax.plot(L[:, 0], L[:, 1], color=T["grid"], lw=1.2); Q = L @ A.T; ax.plot(Q[:, 0], Q[:, 1], color=HEAT(c / 6 + .5), lw=1.8)
    ax.set_xlim(-3.4, 3.4); ax.set_ylim(-1.95, 1.95)
@cover("derivative")
def _(fig, ax):
    paper(ax); x = np.linspace(-.2, 4.2, 200); f = lambda x: .5 * x**2 - .15 * x**3 + 1; x0 = 1.1
    for i, h in enumerate([2.6, 1.9, 1.3, .8, .4, .05]):
        m = (f(x0 + h) - f(x0)) / h; ax.plot(x, f(x0) + m * (x - x0), color=HEAT(.9 - i * .15), lw=2)
    ax.plot(x, f(x), color=T["ink"], lw=4); ax.scatter([x0], [f(x0)], s=110, c=O, ec="white", lw=2, zorder=6); ax.set_ylim(.3, 3.3); ax.set_xlim(-.2, 4.2)
@cover("distribution")
def _(fig, ax):
    x = np.linspace(-4, 4, 500); y = stats.norm.pdf(x)
    for lo, hi, c in [(-4, -3, .02), (-3, -2, .16), (-2, -1, .36), (-1, 1, .58), (1, 2, .74), (2, 3, .88), (3, 4, 1)]:
        m = (x >= lo) & (x <= hi); ax.fill_between(x[m], y[m], color=HEAT(c), lw=0)
    ax.plot(x, y, color=T["ink"], lw=3); ax.set_ylim(0, .45); ax.set_xlim(-4, 4)
@cover("central-limit")
def _(fig, ax):
    m = rng(1).exponential(1, (30000, 30)).mean(1); n, e, p = ax.hist(m, 46, density=True)
    for b in p: b.set_facecolor(HEAT((b.get_x() - .35) / 1.4)); b.set_edgecolor(T["bg"])
    x = np.linspace(.3, 1.9, 200); ax.plot(x, stats.norm.pdf(x, 1, 1 / np.sqrt(30)), color=T["ink"], lw=3.4); ax.set_xlim(.35, 1.75)
@cover("bayes")
def _(fig, ax):
    r = rng(4); n = 40 * 22; kind = np.zeros(n, int); kind[:9] = 2; kind[9:80] = 1; r.shuffle(kind)
    x, y = np.arange(n) % 40, np.arange(n) // 40
    ax.scatter(x, y, s=[34 if k else 15 for k in kind], c=[[T["soft"], Y, R][k] for k in kind], alpha=.95); ax.set_xlim(-1, 40); ax.set_ylim(-1, 22)
@cover("growth")
def _(fig, ax):
    paper(ax); x = np.linspace(0, 30, 200)
    for i, r in enumerate([.02, .04, .06, .08, .1, .12]): ax.plot(x, (1 + r)**x, color=HEAT(i / 5), lw=3.2)
    ax.set_ylim(0, 24); ax.set_xlim(0, 30)
@cover("log-scale")
def _(fig, ax):
    paper(ax); x = np.linspace(.02, 10, 500)
    for i, b in enumerate([1.6, 2, np.e, 4, 10]): ax.plot(x, np.log(x) / np.log(b), color=HEAT(1 - i / 4), lw=3.2)
    ax.set_ylim(-3, 5); ax.set_xlim(0, 10)
@cover("expected-value")
def _(fig, ax):
    paper(ax); r = rng(3); s = np.cumsum(r.choice([-1, 2.4], p=[.72, .28], size=(70, 160)), 1); e = s[:, -1]
    for row, v in zip(s, (e - e.min()) / np.ptp(e)): ax.plot(row, color=HEAT(v), lw=1, alpha=.65)
    ax.plot(s.mean(0), color=T["ink"], lw=4); ax.set_xlim(0, 159)
@cover("poisson")
def _(fig, ax):
    k = np.arange(16); y = stats.poisson.pmf(k, 5); bars(ax, y, [HEAT(v / y.max()) for v in y])
@cover("correlation")
def _(fig, ax):
    p = rng(2).multivariate_normal([0, 0], [[1, .82], [.82, 1]], 900); d = stats.gaussian_kde(p.T)(p.T); ax.scatter(p[:, 0], p[:, 1], c=d, cmap=HEAT, s=16); ax.set_xlim(-3.3, 3.3); ax.set_ylim(-3, 3)
@cover("confidence-interval")
def _(fig, ax):
    r = rng(8); m = r.normal(0, 1, (34, 20)); c = m.mean(1); h = 1.96 * m.std(1, ddof=1) / np.sqrt(20)
    for i, (a, b) in enumerate(zip(c, h)):
        out = abs(a) > b; ax.plot([i, i], [a - b, a + b], color=R if out else B, lw=4 if out else 3, solid_capstyle="round", alpha=1 if out else .75); ax.scatter([i], [a], s=22, c=T["bg"], ec=R if out else B, zorder=4, lw=1.6)
    ax.axhline(0, color=T["ink"], lw=2, ls="--"); ax.set_xlim(-1, 34)
@cover("p-value")
def _(fig, ax):
    x = np.linspace(-4, 4, 500); y = stats.norm.pdf(x); shade(ax, x, y, B, 3.4, .22); m = x > 1.75; ax.fill_between(x[m], y[m], color=O); ax.axvline(1.75, color=T["ink"], lw=2.4, ymax=.85); ax.set_ylim(0, .45); ax.set_xlim(-4, 4)
@cover("entropy")
def _(fig, ax):
    p = np.linspace(1e-4, 1 - 1e-4, 400); h = -p * np.log2(p) - (1 - p) * np.log2(1 - p)
    for a, b, c in zip(p[:-1], p[1:], h): ax.fill_between([a, b], [c, c], color=HEAT(c), lw=0)
    ax.plot(p, h, color=T["ink"], lw=3.4); ax.set_ylim(0, 1.12); ax.set_xlim(0, 1)

# ---------------------------------------------------------------- learning
@cover("linear-fit", "studio-regression")
def _(fig, ax):
    paper(ax); r = rng(6); x = np.linspace(.6, 9.4, 20); y = 1.4 + .62 * x + r.normal(0, .95, 20); m, b = np.polyfit(x, y, 1)
    for a, c in zip(x, y): ax.plot([a, a], [c, m * a + b], color=O, lw=2.6, zorder=2)
    ax.plot([0, 10], [b, m * 10 + b], color=G, lw=4.5, zorder=3); ax.scatter(x, y, s=80, c=B, ec="white", lw=1.8, zorder=5); ax.set_xlim(0, 10); ax.set_ylim(-.2, 9)
@cover("gradient-descent")
def _(fig, ax):
    v = np.linspace(-2.6, 2.6, 260); X, Y_ = np.meshgrid(v * 1.4, v * .8); ax.contourf(X, Y_, hills(X, Y_), levels=24, cmap=HEAT); ax.contour(X, Y_, hills(X, Y_), levels=24, colors="white", linewidths=.4, alpha=.5)
    for s in [(-3.2, 1.6), (3.2, -1.7), (-.5, 1.9)]:
        p = walk(hills, s, .12, 60); ax.plot(p[:, 0], p[:, 1], "-o", color="white", ms=4.5, lw=2.6, mec="#111111", mew=.8)
@cover("descent-3d", "studio-descent")
def _(fig, ax):
    a = surface(fig, hills); p = walk(hills, (.2, 2.3), .07, 60); a.plot(p[:, 0], p[:, 1], hills(p[:, 0], p[:, 1]) + .1, "-o", color="#111111", ms=4, lw=2.6, mfc="white", zorder=20)
@cover("momentum-race")
def _(fig, ax):
    v = np.linspace(-2.6, 2.6, 240); X, Y_ = np.meshgrid(v * 1.25, v * .62); ax.contourf(X, Y_, valley(X, Y_), levels=26, cmap=HEAT)
    for way, lr, c, n in [("sgd", .5, "white", 34), ("momentum", .3, "#111111", 60), ("adam", .16, "#ff2fb3", 60)]:
        p = walk(valley, (-2.9, 1.3), lr, n, way); ax.plot(p[:, 0], p[:, 1], "-o", color=c, lw=2.6, ms=3.6)
    ax.set_xlim(-3.2, 3.2); ax.set_ylim(-1.6, 1.6)
@cover("bias-variance")
def _(fig, ax):
    paper(ax); r = rng(5); x = np.sort(r.uniform(-1, 1, 16)); y = np.sin(2.7 * x) + r.normal(0, .22, 16); t = np.linspace(-1, 1, 300)
    for d, c in [(1, B), (4, G), (12, R)]: ax.plot(t, np.clip(np.polyval(np.polyfit(x, y, d), t), -3, 3), color=c, lw=3.6)
    ax.scatter(x, y, s=62, c=T["ink"], ec=T["bg"], lw=1.6, zorder=5); ax.set_ylim(-2, 2); ax.set_xlim(-1.02, 1.02)
@cover("regularization")
def _(fig, ax):
    paper(ax); X, y = datasets.load_diabetes(return_X_y=True); a = np.logspace(-4, 1.6, 90); w = np.array([linear_model.Ridge(alpha=k).fit(X, y).coef_ for k in a])
    for i in range(10): ax.plot(np.log10(a), w[:, i], color=HEAT(i / 9), lw=3)
    ax.axhline(0, color=T["soft"], lw=1.4); ax.set_xlim(-4, 1.6)
@cover("cross-entropy")
def _(fig, ax):
    p = np.linspace(.004, 1, 400); y = -np.log(p)
    for a, b, c in zip(p[:-1], p[1:], y): ax.fill_between([a, b], [c, c], color=HEAT(min(1, c / 3.6)), lw=0)
    ax.plot(p, y, color=T["ink"], lw=3.4); ax.set_ylim(0, 4.6); ax.set_xlim(0, 1)
@cover("kl-divergence")
def _(fig, ax):
    x = np.linspace(-5, 6, 400); a, b = stats.norm.pdf(x, -.6, 1), stats.norm.pdf(x, 1.4, 1.5); ax.fill_between(x, a, b, where=a > b, color=O, alpha=.55, lw=0); ax.fill_between(x, a, b, where=a <= b, color=B, alpha=.4, lw=0); ax.plot(x, a, color=O, lw=3.6); ax.plot(x, b, color=B, lw=3.6); ax.set_xlim(-5, 6); ax.set_ylim(0, .46)
@cover("learning-curve")
def _(fig, ax):
    paper(ax); n = np.linspace(20, 1000, 200); tr = .09 - .9 / n * 1.2; va = .1 + 5.2 / n; ax.fill_between(n, tr, va, color=Y, alpha=.22, lw=0); ax.plot(n, va, color=O, lw=4); ax.plot(n, tr, color=B, lw=4); ax.set_ylim(0, .36); ax.set_xlim(20, 1000)
@cover("lr-schedule")
def _(fig, ax):
    paper(ax); t = np.linspace(0, 1, 500); y = np.where(t < .1, t / .1, .5 * (1 + np.cos(np.pi * (t - .1) / .9)))
    for a, b, c in zip(t[:-1], t[1:], y): ax.fill_between([a, b], [c, c], color=HEAT(c), lw=0, alpha=.9)
    ax.plot(t, y, color=T["ink"], lw=3.6); ax.set_xlim(0, 1); ax.set_ylim(0, 1.1)

# ---------------------------------------------------------------- classic
def model_field(model, X, y, **k):
    model.fit(X, y); return lambda q: model.predict_proba(q)[:, 1]
moons = datasets.make_moons(180, noise=.22, random_state=3)
moons = (moons[0] * 1.6 - [.8, .4], moons[1])
def draw_model(ax, model, X=moons[0], y=moons[1]):
    field(ax, model_field(model, X, y), x=(-3.6, 3.6), y=(-2.3, 2.3)); dots(ax, X, y)
@cover("logistic")
def _(fig, ax): draw_model(ax, linear_model.LogisticRegression(), *blob(70, 3, .85))
@cover("knn", "studio-classify")
def _(fig, ax): draw_model(ax, neighbors.KNeighborsClassifier(7))
@cover("tree-split")
def _(fig, ax): draw_model(ax, tree.DecisionTreeClassifier(max_depth=4, random_state=0))
@cover("random-forest")
def _(fig, ax): draw_model(ax, ensemble.RandomForestClassifier(140, max_depth=6, random_state=0))
@cover("boosting")
def _(fig, ax): draw_model(ax, ensemble.GradientBoostingClassifier(n_estimators=60, max_depth=2, random_state=0))
@cover("svm-margin")
def _(fig, ax):
    X, y = moons; m = svm.SVC(C=2, gamma=.7).fit(X, y); g = np.linspace(-3.6, 3.6, 220), np.linspace(-2.3, 2.3, 220); A, D = np.meshgrid(*g); Z = m.decision_function(np.c_[A.ravel(), D.ravel()]).reshape(A.shape)
    ax.contourf(A, D, Z, levels=np.linspace(-2.4, 2.4, 21), cmap=SPLIT, extend="both"); ax.contour(A, D, Z, levels=[-1, 0, 1], colors="#111111", linestyles=["--", "-", "--"], linewidths=[1.8, 3, 1.8]); dots(ax, X, y); ax.scatter(*m.support_vectors_.T, s=88, fc="none", ec="#111111", lw=1.4, zorder=6)
@cover("threshold")
def _(fig, ax):
    x = np.linspace(-4, 6, 400); a, b = stats.norm.pdf(x, 0, 1), stats.norm.pdf(x, 2.3, 1.1); shade(ax, x, a, B, 3.4, .35); shade(ax, x, b, O, 3.4, .35); ax.axvline(1.2, color=T["ink"], lw=3.4); ax.set_xlim(-3.4, 5.6); ax.set_ylim(0, .46)
@cover("kmeans", "studio-clusters")
def _(fig, ax):
    X, _ = datasets.make_blobs(320, centers=5, cluster_std=.85, random_state=9); k = cluster.KMeans(5, n_init=5, random_state=1).fit(X); cs = [B, O, G, P, C]
    lo, hi = X.min(0) - 1, X.max(0) + 1; A, D = np.meshgrid(np.linspace(lo[0], hi[0], 300), np.linspace(lo[1], hi[1], 300)); Z = k.predict(np.c_[A.ravel(), D.ravel()]).reshape(A.shape)
    img = np.array([to_rgba(c, .2) for c in cs])[Z]; ax.imshow(img, extent=(lo[0], hi[0], lo[1], hi[1]), origin="lower", aspect="auto"); dots(ax, X, k.labels_, cs, 24); ax.scatter(*k.cluster_centers_.T, s=260, c=cs, ec="white", lw=3, zorder=7); ax.scatter(*k.cluster_centers_.T, s=70, marker="+", c="white", lw=2.6, zorder=8); ax.set_xlim(lo[0], hi[0]); ax.set_ylim(lo[1], hi[1])
@cover("pca", "studio-pca")
def _(fig, ax):
    fig.clf(); a = fig.add_axes([-.12, -.25, 1.24, 1.5], projection="3d"); a.patch.set_alpha(0); r = rng(2); s = r.normal(0, 1, 420); X = np.c_[s + r.normal(0, .3, 420), .8 * s + r.normal(0, .42, 420), .5 * s + r.normal(0, .32, 420)]
    p = decomposition.PCA(3).fit(X); a.scatter(*X.T, c=p.transform(X)[:, 0], cmap=HEAT, s=18, depthshade=False, edgecolors="none")
    u, v = p.components_[:2]; q = np.array([a_ * u * 3 + b_ * v * 1.3 for a_, b_ in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]); from mpl_toolkits.mplot3d.art3d import Poly3DCollection
    a.add_collection3d(Poly3DCollection([q], fc=(.92, .35, .05, .16), ec=O, lw=1.6)); a.plot(*np.c_[-3 * u, 3 * u], color=O, lw=4); a.view_init(20, -62); a.set_axis_off(); a.set_box_aspect((1.3, 1, .8), zoom=1.55)
@cover("backtest")
def _(fig, ax):
    t = np.arange(150); y = np.sin(t / 9) * 1.4 + t * .025 + rng(1).normal(0, .28, 150)
    for i in range(5): ax.axvspan(50 + i * 20, 70 + i * 20, color=HEAT(i / 4), alpha=.34, lw=0)
    ax.plot(t, y, color=T["ink"], lw=2.6); ax.set_xlim(0, 149)
@cover("matrix-factorization")
def _(fig, ax):
    r = rng(6); M = r.normal(0, 1, (7, 2)) @ r.normal(0, 1, (2, 13)); M[r.random(M.shape) < .38] = np.nan; tiles(ax, M)
@cover("class-imbalance")
def _(fig, ax):
    r = rng(3); a = r.normal(0, 1.1, (700, 2)) * [1.5, 1]; ax.scatter(*a.T, s=13, c=B, alpha=.55, lw=0); b = r.normal([2.3, 1.2], .42, (14, 2)); ax.scatter(*b.T, s=120, c=O, ec="white", lw=1.8, zorder=5); ax.set_xlim(-4.6, 4.6); ax.set_ylim(-2.9, 2.9)
@cover("calibration")
def _(fig, ax):
    paper(ax); p = np.linspace(.05, .95, 10); a = 1 / (1 + np.exp(-1.9 * np.log(p / (1 - p)) * .52)); ax.bar(p, a, width=.085, color=[HEAT(v) for v in a], zorder=2); ax.plot([0, 1], [0, 1], color=T["ink"], lw=3, ls="--", zorder=4); ax.plot(p, a, "-o", color=O, lw=3.4, ms=8, mec="white", zorder=5); ax.set_xlim(0, 1); ax.set_ylim(0, 1)
@cover("expected-cost")
def _(fig, ax):
    t = np.linspace(-3, 5, 400); c = 200 * stats.norm.cdf(t, 2, 1.1) * 9 + 800 * (1 - stats.norm.cdf(t, 0, 1)) * 1.4; c /= c.max()
    for a, b, v in zip(t[:-1], t[1:], c): ax.fill_between([a, b], [v, v], color=HEAT((v - c.min()) / np.ptp(c)), lw=0, alpha=.85)
    ax.plot(t, c, color=T["ink"], lw=3.4); i = c.argmin(); ax.scatter([t[i]], [c[i]], s=150, c="white", ec="#111111", lw=3, zorder=6); ax.set_xlim(-3, 5); ax.set_ylim(0, 1.1)

# ---------------------------------------------------------------- networks
@cover("neuron")
def _(fig, ax): surface(fig, lambda x, y: np.tanh(1.5 * x + .8 * y), elev=30, azim=-120, zoom=1.24)
@cover("forward-pass", "studio-network")
def _(fig, ax): graph(ax, [4, 6, 6, 5, 3])
@cover("backprop")
def _(fig, ax): graph(ax, [4, 6, 6, 5, 2], colour=lambda i, v: HEAT(.45 + .55 * (i + 1) / 4), seed=5)
@cover("dropout")
def _(fig, ax): graph(ax, [4, 6, 6, 5, 3], off={(1, 1), (1, 4), (2, 0), (2, 3), (2, 5), (3, 2)}, seed=3)
@cover("vanishing-gradient")
def _(fig, ax):
    y = .72**np.arange(16)[::-1]; bars(ax, y, [HEAT(v**.45) for v in y], .84); ax.set_ylim(0, 1.05)
def ridges(ax, mus, sds, order=None):
    x = np.linspace(-6, 6, 400)
    for i, (m, s) in enumerate(zip(mus, sds)):
        base = (len(mus) - i) * .32; y = stats.norm.pdf(x, m, s); y = y / .8; c = HEAT(i / max(1, len(mus) - 1)); ax.fill_between(x, base, base + y, color=c, zorder=i, lw=0, alpha=.92); ax.plot(x, base + y, color=T["bg"], lw=1.8, zorder=i)
    ax.set_xlim(-5.4, 5.4); ax.set_ylim(.25, len(mus) * .32 + 1)
@cover("batch-norm")
def _(fig, ax): ridges(ax, [2.6, 2.2, 1.7, 1.2, .7, .3, 0], [1.9, 1.7, 1.5, 1.35, 1.2, 1.1, 1])
@cover("drift")
def _(fig, ax): ridges(ax, np.linspace(-2, 2.6, 8), np.linspace(.9, 1.4, 8))
@cover("activations")
def _(fig, ax):
    paper(ax); x = np.linspace(-4, 4, 400)
    for f, c in [(lambda v: np.maximum(0, v), O), (np.tanh, B), (lambda v: 1 / (1 + np.exp(-v)), G), (lambda v: v * stats.norm.cdf(v), P), (lambda v: np.where(v > 0, v, .12 * v), Y)]: ax.plot(x, f(x), color=c, lw=3.6)
    ax.axhline(0, color=T["soft"], lw=1.2); ax.set_ylim(-1.3, 2.7); ax.set_xlim(-4, 4)
@cover("weight-init")
def _(fig, ax):
    r = rng(1); rows = []
    for g in [.7, .85, 1, 1.2, 1.5]:
        v = r.normal(0, 1, 200); row = []
        for _ in range(26): v = np.tanh(r.normal(0, g / np.sqrt(200), (200, 200)) @ v); row.append(v.std())
        rows.append(row)
    tiles(ax, np.array(rows), gap=.1); ax.set_aspect("auto")
@cover("gradient-clipping")
def _(fig, ax):
    r = rng(7); a = r.uniform(0, 2 * np.pi, 46); m = r.gamma(2, .8, 46); c = np.minimum(m, 1.5)
    for t, l, k in zip(a, m, c):
        ax.plot([0, l * np.cos(t)], [0, l * np.sin(t)], color=T["soft"], lw=1.4, ls=":"); ax.plot([0, k * np.cos(t)], [0, k * np.sin(t)], color=HEAT(l / 4), lw=3, solid_capstyle="round")
    ax.add_patch(Circle((0, 0), 1.5, fc="none", ec=T["ink"], lw=2.6)); ax.set_xlim(-3.7, 3.7); ax.set_ylim(-2.08, 2.08)

# ---------------------------------------------------------------- language
@cover("tokenizer")
def _(fig, ax):
    r = rng(2)
    for row in range(6):
        x = 0; i = row
        while x < 11.2:
            w = [.8, 1.7, 1.1, 2.3, .6, 1.4][r.integers(6)]; ax.add_patch(FancyBboxPatch((x, 5 - row + .12), w - .12, .7, boxstyle="round,pad=0,rounding_size=.14", fc=HEAT((i * .37) % 1), ec="none")); x += w; i += 1
    ax.set_xlim(-.1, 11); ax.set_ylim(-.05, 6)
@cover("embeddings")
def _(fig, ax):
    X, y = datasets.load_digits(return_X_y=True); from sklearn.manifold import TSNE
    e = TSNE(2, random_state=3, perplexity=30, init="pca").fit_transform(X[:900]); ax.scatter(*e.T, c=[HEAT(v / 9) for v in y[:900]], s=17, lw=0); ax.margins(.04)
@cover("vector-search")
def _(fig, ax):
    r = rng(11); p = r.normal(0, 1, (420, 2)) * [2, 1.15]; q = np.array([.8, .35]); d = np.hypot(*(p - q).T); ax.scatter(*p.T, c=d, cmap=HEAT.reversed(), s=24, lw=0)
    for i in d.argsort()[:9]: ax.plot(*np.c_[q, p[i]], color=T["ink"], lw=1.6)
    ax.scatter(*q, s=240, marker="*", c=O, ec="white", lw=1.6, zorder=6); ax.set_xlim(-4, 4); ax.set_ylim(-2.25, 2.25)
@cover("attention")
def _(fig, ax):
    r = rng(4); n = 9; t = np.linspace(0, np.pi, 60)
    for i in range(n):
        for j in range(i):
            v = r.random()**3; m, h = (i + j) / 2, (i - j) / 2; ax.plot(m + h * np.cos(t), h * np.sin(t) * .95, color=HEAT(v), lw=.6 + 6 * v, alpha=.3 + .7 * v, solid_capstyle="round")
    ax.scatter(range(n), [0] * n, s=150, c=T["ink"], ec=T["bg"], lw=2, zorder=5); ax.set_xlim(-.6, n - .4); ax.set_ylim(-.45, 4.2)
@cover("attention-matrix")
def _(fig, ax):
    r = rng(5); n = 11; s = r.normal(0, 1.1, (n, n)) - .35 * abs(np.subtract.outer(np.arange(n), np.arange(n))); e = np.exp(s); tiles(ax, e / e.sum(1, keepdims=True)); ax.set_aspect("auto")
@cover("transformer-block")
def _(fig, ax):
    r = rng(8)
    for b in range(7):
        M = np.convolve(r.normal(0, 1, 40), np.ones(4) / 4, "same")
        for j, v in enumerate(M): ax.add_patch(Rectangle((j * .25 + b * .28, b * .52), .235, .42, fc=HEAT(np.clip(v * .8 + .5, 0, 1)), ec="none", zorder=20 - b))
    ax.set_xlim(-.15, 12); ax.set_ylim(-.1, 3.7)
@cover("softmax")
def _(fig, ax):
    z = np.array([2.6, 1.9, 1.2, .7, .1, -.6]); 
    for k, t in enumerate([.4, 1, 2.2]):
        e = np.exp(z / t); e /= e.sum(); ax.bar(np.arange(6) + k * 7, e, color=[HEAT(1 - i / 5) for i in range(6)], width=.82)
    ax.set_xlim(-.8, 20)
@cover("sampling")
def _(fig, ax):
    r = rng(2)
    def grow(x, y, spread, p, d):
        if d == 5: return
        w = np.sort(r.dirichlet(np.ones(3) * .8))[::-1]
        for i, v in enumerate(w):
            ny = y + (i - 1) * spread; t = np.linspace(0, 1, 30); s = 3 * t**2 - 2 * t**3; ax.plot(x + t, y + (ny - y) * s, color=HEAT(p * v)**np.ones(4) if False else HEAT((p * v)**.4), lw=.7 + 7 * (p * v)**.6, alpha=.9, solid_capstyle="round"); 
            if p * v > .012: grow(x + 1, ny, spread * .36, p * v, d + 1)
    grow(0, 0, 1.5, 1, 0); ax.set_xlim(-.05, 5.05); ax.set_ylim(-2.4, 2.4)
@cover("kv-cache")
def _(fig, ax):
    n = 12; M = np.full((n, n), np.nan)
    for i in range(n):
        for j in range(i + 1): M[i, j] = 1 if j == i else .12 + .5 * j / n
    tiles(ax, M); ax.set_aspect("auto")
@cover("positional-encoding")
def _(fig, ax):
    pos, d = np.arange(120)[:, None], np.arange(64)[None]; a = pos / 10000**(2 * (d // 2) / 64); M = np.where(d % 2 == 0, np.sin(a), np.cos(a)); ax.imshow(M.T, cmap=HEAT, aspect="auto", interpolation="bicubic")
@cover("perplexity")
def _(fig, ax):
    r = rng(5); y = np.exp(r.normal(1.4, .8, 26)); bars(ax, y, [HEAT(min(1, v / 14)) for v in y], .8); ax.axhline(np.exp(np.log(y).mean()), color=T["ink"], lw=2.8, ls="--")

# ---------------------------------------------------------------- training
@cover("lora")
def _(fig, ax):
    r = rng(1); A, D = r.normal(0, 1, (9, 2)), r.normal(0, 1, (2, 9)); M = A @ D
    def put(Z, x, y, s=1):
        lo, hi = -abs(M).max(), abs(M).max()
        for i in range(Z.shape[0]):
            for j in range(Z.shape[1]): ax.add_patch(Rectangle((x + j * .44, y - i * .44), .4, .4, fc=HEAT((Z[i, j] * s - lo) / (hi - lo)), ec="none"))
    put(A, .2, 3.7, 1.6); put(D, 1.9, 2.2, 1.6); put(M, 7, 3.7); ax.set_xlim(-.1, 11.4); ax.set_ylim(-.2, 4.4)
    ax.text(6.3, 1.9, "=", fontsize=30, color=T["ink"], ha="center", va="center", fontweight="bold"); ax.text(1.5, 2.02, "×", fontsize=22, color=T["ink"], ha="center", va="center", fontweight="bold")
@cover("preferences")
def _(fig, ax): surface(fig, lambda x, y: 1 / (1 + np.exp(-1.6 * (x - y))), elev=32, azim=-105)
@cover("quantization")
def _(fig, ax):
    paper(ax); x = np.linspace(0, 4 * np.pi, 700); y = np.sin(x) * np.exp(-x * .05); q = np.round(y * 4) / 4; ax.fill_between(x, y, q, color=O, alpha=.45, lw=0); ax.plot(x, y, color=B, lw=3.4); ax.plot(x, q, color=O, lw=2.8); ax.set_xlim(0, 4 * np.pi)
@cover("mixture-of-experts")
def _(fig, ax):
    def lit(i, a, b, r): return 1 if (i == 0 and b in (1, 4)) or (i == 1 and a in (1, 4)) else .08
    graph(ax, [1, 8, 1], w=lit, colour=lambda i, v: O if v == 1 else T["soft"], seed=6)
@cover("gpu-memory")
def _(fig, ax):
    parts = np.array([[14, 28, 3.5, 7, 28], [2, 4, 1, 2, 14], [3, 6, 2, 3, 28]]).T; base = np.zeros(5)
    for k, c in enumerate([B, C, O]): ax.bar(range(5), parts[:, k], bottom=base, color=c, width=.7); base += parts[:, k]
    ax.axhline(24, color=T["ink"], lw=3, ls="--"); ax.set_xlim(-.6, 4.6)
def gantt(ax, rows, r, lo=1, hi=5, end=30):
    for i in range(rows):
        x = r.random() * 1.5; k = i
        while x < end:
            w = r.uniform(lo, hi); ax.add_patch(FancyBboxPatch((x, rows - 1 - i + .14), w - .25, .7, boxstyle="round,pad=0,rounding_size=.16", fc=HEAT((k * .29) % 1), ec="none")); x += w; k += 1
    ax.set_xlim(0, end); ax.set_ylim(-.1, rows + .1)
@cover("speculative-decoding")
def _(fig, ax):
    r = rng(9)
    for i in range(6):
        x = 0
        for j in range(16):
            ok = r.random() > .2; ax.add_patch(FancyBboxPatch((x, 5 - i + .14), .84, .7, boxstyle="round,pad=0,rounding_size=.16", fc=G if ok else R, ec="none", alpha=.95 if ok else .9)); x += 1
            if not ok: x += 1
    ax.set_xlim(-.1, 15.9); ax.set_ylim(-.05, 6.05)
@cover("scaling-law")
def _(fig, ax):
    paper(ax); x = np.logspace(0, 4, 60)
    for i, a in enumerate([.9, .72, .55, .4]): ax.plot(np.log10(x), np.log10(a * x**-.12 + .12), color=HEAT(i / 3), lw=3.6); s = x[::9]; ax.scatter(np.log10(s), np.log10(a * s**-.12 + .12), s=46, color=HEAT(i / 3), ec="white", zorder=5)
    ax.set_xlim(0, 4)

# ---------------------------------------------------------------- images
digits = datasets.load_digits().images / 16
def big(i, k=6): return np.array(Image.fromarray((digits[i][:, 1:7] * 255).astype("uint8")).resize((6 * k, 8 * k), Image.BICUBIC)) / 255
def row_of(ax, pictures, cmaps):
    for i, (p, c) in enumerate(zip(pictures, cmaps)): ax.imshow(p, cmap=c, extent=(i * 1.06, i * 1.06 + 1, 0, 1), aspect="auto", interpolation="nearest")
    ax.set_xlim(-.04, len(pictures) * 1.06 - .02); ax.set_ylim(-.04, 1.04)
@cover("convolution", "studio-filters")
def _(fig, ax):
    from scipy.signal import convolve2d
    a = big(4, 7); k = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]); row_of(ax, [a, convolve2d(a, k, "valid"), convolve2d(a, k.T, "valid")], ["gray", HEAT, HEAT])
@cover("vit-patches")
def _(fig, ax):
    y, x = np.mgrid[0:1:270j, 0:1:480j]; f = np.sin(6 * x + 2 * np.sin(5 * y)) + np.cos(7 * y - 3 * x); f = (f - f.min()) / np.ptp(f); img = HEAT(f)[..., :3]
    for i in range(5):
        for j in range(8): ax.imshow(img[i * 54:(i + 1) * 54, j * 60:(j + 1) * 60], extent=(j * 1.08, j * 1.08 + 1, (4 - i) * 1.08, (4 - i) * 1.08 + 1), aspect="auto")
    ax.set_xlim(-.08, 8.64); ax.set_ylim(-.08, 5.4)
@cover("autoencoder")
def _(fig, ax):
    X = digits.reshape(len(digits), -1); r = []
    for k in [3, 10, 40]: p = decomposition.PCA(k).fit(X); r.append(p.inverse_transform(p.transform(X[13:14])).reshape(8, 8)[:, 1:7].repeat(1, 0))
    row_of(ax, [np.array(Image.fromarray(v.astype('float32')).resize((36, 48), Image.BICUBIC)) for v in r], [HEAT] * 3)
@cover("diffusion")
def _(fig, ax):
    r = rng(3); a = big(8, 5); row_of(ax, [a * np.sqrt(1 - t) + r.normal(.5, .6, a.shape) * np.sqrt(t) for t in [.9, .5, .16, 0]], [HEAT] * 4)
@cover("conv-size")
def _(fig, ax):
    M = np.full((7, 13), np.nan); M[1:6, 1:12] = np.add.outer(np.arange(5), np.arange(11)) / 14; tiles(ax, M); ax.add_patch(Rectangle((0, 4), 3, 3, fc="none", ec=O, lw=4.5, zorder=9)); ax.add_patch(Rectangle((2, 4), 3, 3, fc="none", ec=T["ink"], lw=2.2, ls="--", zorder=8))

# ---------------------------------------------------------------- rewards
@cover("bandit")
def _(fig, ax):
    paper(ax); r = rng(2); p = [.3, .45, .6, .52]; 
    for i, e in enumerate([0, .01, .1, .4]):
        reg = np.zeros(900)
        for _ in range(60):
            n, w, t = np.ones(4), r.random(4) < p, 0
            w = w.astype(float); path = []
            for s in range(900):
                a = r.integers(4) if r.random() < e else int((w / n).argmax()); n[a] += 1; w[a] += r.random() < p[a]; t += .6 - p[a]; path.append(t)
            reg += np.array(path) / 60
        ax.plot(reg, color=HEAT(i / 3), lw=3.6)
    ax.set_xlim(0, 899)
@cover("q-learning")
def _(fig, ax):
    walls = {(1, 1), (1, 2), (1, 3), (2, 6), (3, 6), (4, 6), (4, 2), (4, 3), (5, 9), (3, 9), (1, 9), (2, 9)}; goal = (0, 11); V = np.full((6, 12), -1.); V[goal] = 1; q = [goal]; 
    while q:
        i, j = q.pop(0)
        for a, b in [(i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)]:
            if 0 <= a < 6 and 0 <= b < 12 and (a, b) not in walls and V[a, b] < 0: V[a, b] = V[i, j] * .9; q.append((a, b))
    for w in walls: V[w] = np.nan
    tiles(ax, V); at = (5, 0); path = [at]
    while at != goal: at = max([(at[0] + d, at[1] + e) for d, e in [(1, 0), (-1, 0), (0, 1), (0, -1)] if 0 <= at[0] + d < 6 and 0 <= at[1] + e < 12 and (at[0] + d, at[1] + e) not in walls], key=lambda s: V[s]); path.append(at)
    ax.plot([p[1] + .5 for p in path], [5.5 - p[0] for p in path], color="white", lw=4, marker="o", ms=5, mec="#111111"); ax.set_aspect("auto")
@cover("policy-gradient")
def _(fig, ax):
    x = np.linspace(-4, 4, 400)
    for i in range(8): shade(ax, x, stats.norm.pdf(x, -2 + i * .5, 1.5 - i * .15), HEAT(i / 7), 2.8, .16)
    ax.axvline(1.5, color=T["ink"], lw=2.4, ls="--"); ax.set_xlim(-4, 4); ax.set_ylim(0, 1)

# ---------------------------------------------------------------- agents
@cover("chunking")
def _(fig, ax):
    r = rng(5); g = 0
    for i in range(12):
        if i in (3, 5, 8): g += 1
        w = r.uniform(6, 10); ax.add_patch(FancyBboxPatch((.3, 11 - i + .22), w, .5, boxstyle="round,pad=0,rounding_size=.2", fc=HEAT(.1 + g * .27), ec="none"))
    ax.set_xlim(-.1, 10.8); ax.set_ylim(0, 12)
@cover("rerank")
def _(fig, ax):
    r = rng(12); n = 11; p = r.permutation(n); t = np.linspace(0, 1, 50); s = 3 * t**2 - 2 * t**3
    for i, q in enumerate(p): ax.plot(t, n - i + (i - q) * s, color=HEAT(1 - q / (n - 1)), lw=2 + 5 * (1 - q / n), solid_capstyle="round", alpha=.95)
    ax.set_xlim(-.02, 1.02); ax.set_ylim(.3, n + .7)
def ring(ax, n, colours, hub=False, sizes=620):
    a = np.pi / 2 - np.arange(n) * 2 * np.pi / n; x, y = np.cos(a) * 1.75, np.sin(a) * 1.02
    for i in range(n):
        j = (i + 1) % n
        if hub: ax.add_patch(FancyArrowPatch((x[i], y[i]), (0, 0), arrowstyle="<|-|>", mutation_scale=15, lw=2.6, color=T["soft"], shrinkA=16, shrinkB=22))
        else: ax.add_patch(FancyArrowPatch((x[i], y[i]), (x[j], y[j]), connectionstyle="arc3,rad=-.22", arrowstyle="-|>", mutation_scale=20, lw=3.2, color=T["ink"], shrinkA=17, shrinkB=17))
    ax.scatter(x, y, s=sizes, c=colours, ec="white", lw=2.4, zorder=5)
    if hub: ax.scatter([0], [0], s=1200, c=O, ec="white", lw=3, zorder=6)
    ax.set_xlim(-2.6, 2.6); ax.set_ylim(-1.46, 1.46)
@cover("agent-loop")
def _(fig, ax): ring(ax, 5, [HEAT(i / 4) for i in range(5)])
@cover("mcp")
def _(fig, ax): ring(ax, 8, [HEAT(i / 7) for i in range(8)], hub=True, sizes=420)
@cover("multi-agent")
def _(fig, ax): ring(ax, 6, [HEAT(i / 5) for i in range(6)], hub=True)
@cover("agent-memory")
def _(fig, ax): gantt(ax, 5, rng(4), 2, 7)
@cover("context-cost")
def _(fig, ax):
    x = np.arange(1, 25); base = np.zeros(24)
    for k in range(7): y = np.maximum(0, x - k * 3) * (1 + k * .1); ax.fill_between(x, base, base + y, color=HEAT(k / 6), lw=0); base += y
    ax.set_xlim(1, 24)

# ---------------------------------------------------------------- production
@cover("data-leakage")
def _(fig, ax):
    M = np.full((6, 14), .18); M[:, 10:] = .5; r = rng(3)
    for i, j in zip(r.integers(0, 6, 7), r.integers(1, 9, 7)): M[i, j] = 1
    tiles(ax, M, vmin=0, vmax=1); ax.axvline(10, color=T["ink"], lw=3.4); ax.set_aspect("auto")
def flow(ax, cols, live=None):
    pos = [[(i * 2, (j - (n - 1) / 2) * 1.15) for j in range(n)] for i, n in enumerate(cols)]
    for i in range(len(cols) - 1):
        for p in pos[i]:
            for q in pos[i + 1]:
                t = np.linspace(0, 1, 40); s = 3 * t**2 - 2 * t**3; ax.plot(p[0] + .5 + (q[0] - p[0] - 1) * t, p[1] + (q[1] - p[1]) * s, color=T["soft"], lw=2.2, zorder=1)
    for i, c in enumerate(pos):
        for x, y in c: ax.add_patch(FancyBboxPatch((x - .5, y - .34), 1, .68, boxstyle="round,pad=0,rounding_size=.16", fc=HEAT(i / (len(cols) - 1)), ec="white", lw=1.8, zorder=3))
    ax.set_xlim(-.8, (len(cols) - 1) * 2 + .8); ax.set_ylim(-2.1, 2.1)
@cover("feature-store")
def _(fig, ax): flow(ax, [3, 1, 2, 3])
@cover("ci-pipeline")
def _(fig, ax): flow(ax, [1, 3, 1, 2, 1])
@cover("studio-flowcharts")
def _(fig, ax): flow(ax, [1, 2, 3, 2, 1])
@cover("canary")
def _(fig, ax):
    x = np.linspace(0, 10, 300); y = np.clip(np.floor(x / 2) * .2 + .01, 0, 1)**1.6; ax.fill_between(x, 0, y, color=O, lw=0); ax.fill_between(x, y, 1, color=B, lw=0, alpha=.8); ax.set_xlim(0, 10); ax.set_ylim(0, 1)
@cover("ab-test")
def _(fig, ax):
    x = np.linspace(.06, .17, 400)
    for a, b, c in [(100, 900, B), (124, 876, O)]: y = stats.beta.pdf(x, a, b); shade(ax, x, y, c, 3.6, .35)
    ax.set_xlim(.06, .17); ax.set_ylim(0, 46)
@cover("autoscaling")
def _(fig, ax):
    x = np.linspace(0, 24, 400); y = 4 + 3 * np.sin((x - 8) / 24 * 2 * np.pi) + 1.6 * np.exp(-(x - 19)**2 / 3) + rng(2).normal(0, .12, 400); c = np.ceil(np.maximum.accumulate(y[::-1])[::-1] * 0 + np.convolve(np.pad(y, 14, "edge"), np.ones(29) / 29, "valid") + .8)
    ax.fill_between(x, 0, c, step="mid", color=B, alpha=.28, lw=0); ax.step(x, c, where="mid", color=B, lw=2.6); ax.plot(x, y, color=O, lw=3); ax.set_xlim(0, 24); ax.set_ylim(0, 10)
@cover("batching")
def _(fig, ax): gantt(ax, 6, rng(8), 1.5, 9)
@cover("queue-wait")
def _(fig, ax):
    x = np.linspace(.02, .97, 400); y = x / (1 - x)
    for a, b, c in zip(x[:-1], x[1:], y): ax.fill_between([a, b], [c, c], color=HEAT(min(1, c / 18)), lw=0)
    ax.plot(x, y, color=T["ink"], lw=3.4); ax.set_xlim(0, .97); ax.set_ylim(0, 24)
@cover("cache-hit")
def _(fig, ax):
    r = rng(1); d = np.r_[r.gamma(6, 2, 8000), r.normal(120, 16, 2600)]; n, e, p = ax.hist(d, 74)
    for b in p: b.set_facecolor(HEAT(min(1, b.get_x() / 160))); b.set_edgecolor(T["bg"])
    ax.axvline(d.mean(), color=T["ink"], lw=3, ls="--"); ax.set_xlim(0, 175)
@cover("error-budget")
def _(fig, ax):
    paper(ax); r = rng(6); s = 1 - np.cumsum(np.where(r.random(30) < .16, r.uniform(.08, .26, 30), .008)); s = np.maximum(s, 0); bars(ax, s, [HEAT(1 - v) for v in s], .86); ax.plot([0, 29], [1, 0], color=T["ink"], lw=2.8, ls="--"); ax.set_ylim(0, 1.05)
@cover("model-routing")
def _(fig, ax):
    paper(ax); r = rng(3); x = r.gamma(2, 1.2, 260); y = 1 - np.exp(-x * .8) + r.normal(0, .07, 260); ax.scatter(x, y, c=x, cmap=HEAT, s=38, ec="white", lw=.7, zorder=3); ax.axvline(3, color=T["ink"], lw=3, ls="--"); ax.set_xlim(0, 8.5); ax.set_ylim(0, 1.25)


# ---------------------------------------------------------------- labs for the fundamentals
@cover("lab-linux")
def _(fig, ax):
    r = rng(5); ax.set_xlim(0, 16); ax.set_ylim(0, 9); pal = [G, B, O, Y, P, C]
    ax.add_patch(FancyBboxPatch((.7, .7), 14.6, 7.6, boxstyle="round,pad=0,rounding_size=.45", fc="#11131a", ec=T["soft"], lw=1.6))
    for i, c in enumerate(["#ff5f57", "#febc2e", "#28c840"]): ax.scatter([1.5 + i * .62], [7.6], s=90, c=c, zorder=4)
    for row in range(7):
        x = 1.5; y = 6.55 - row * .86; prompt = row in (0, 3, 6)
        if prompt: ax.plot([x, x + .5], [y, y], color=G, lw=8, solid_capstyle="round"); x += 1.05
        for k in range(int(r.integers(2, 5)) if row < 6 else 1):
            w = r.uniform(.7, 2.5)
            if x + w > 14.4: break
            ax.plot([x, x + w], [y, y], color=pal[(row + k) % 6] if prompt else "#6b7280", lw=8, solid_capstyle="round", alpha=.95 if prompt else .8); x += w + .62
@cover("lab-os")
def _(fig, ax):
    order = [0, 1, 0, 2, 3, 1, 3, 0, 2, 3]; wide = [2, 2, 1, 2, 2, 2, 1, 2, 1, 2]; pal = [O, B, G, P]; x = 0
    for lane in range(4): ax.plot([0, 17], [3 - lane + .5] * 2, color=T["grid"], lw=2, zorder=0)
    for job, w in zip(order, wide):
        ax.add_patch(FancyBboxPatch((x + .06, 3 - job + .16), w - .12, .68, boxstyle="round,pad=0,rounding_size=.13", fc=pal[job], ec="none"))
        ax.plot([x + w] * 2, [0, 4], color=T["soft"], lw=1, ls=":", alpha=.6); x += w
    ax.set_xlim(-.5, 17.5); ax.set_ylim(-.25, 4.25)
@cover("lab-net")
def _(fig, ax):
    ax.set_xlim(0, 16); ax.set_ylim(0, 9); n = {"r1": (5.6, 6.6), "r2": (10.4, 6.6), "s1": (3.6, 4.1), "s2": (12.4, 4.1), "a": (1.5, 1.7), "b": (5.2, 1.7), "c": (10.8, 1.7), "d": (14.5, 1.7)}
    for u, v in [("a", "s1"), ("b", "s1"), ("s1", "r1"), ("r1", "r2"), ("r2", "s2"), ("s2", "c"), ("s2", "d")]:
        live = (u, v) in [("a", "s1"), ("s1", "r1"), ("r1", "r2")]
        ax.plot(*zip(n[u], n[v]), color=O if live else T["soft"], lw=6 if live else 3, zorder=1, solid_capstyle="round", alpha=1 if live else .7)
    for k, (x, y) in n.items():
        c = {"r": P, "s": G}.get(k[0], B)
        if k[0] == "r": ax.scatter([x], [y], s=1500, c=c, ec=T["bg"], lw=3, zorder=3)
        else: ax.add_patch(FancyBboxPatch((x - .82, y - .52), 1.64, 1.04, boxstyle="round,pad=0,rounding_size=.24", fc=c, ec=T["bg"], lw=3, zorder=3))
    ax.add_patch(Rectangle((7.4, 6.2), 1.2, .8, fc=Y, ec="#713f12", lw=2, zorder=5)); ax.plot([7.4, 8, 8.6], [7, 6.55, 7], color="#713f12", lw=2, zorder=6)
@cover("lab-design")
def _(fig, ax): flow(ax, [1, 1, 3, 2])


def draw(name):
    fig = plt.figure(figsize=(W / 100, H / 100), dpi=200); fig.patch.set_facecolor(T["bg"])
    ax = fig.add_axes([0, 0, 1, 1]); ax.set_facecolor(T["bg"]); ax.set_xticks([]); ax.set_yticks([])
    COVERS[name](fig, ax)
    for a in fig.axes:
        if a.name != "3d":
            grid = a.xaxis.get_gridlines() and a.xaxis._major_tick_kw.get("gridOn")
            for s in a.spines.values(): s.set_visible(False)
            a.tick_params(length=0, labelbottom=False, labelleft=False)
            if grid: a.xaxis.set_major_locator(plt.MaxNLocator(9)); a.yaxis.set_major_locator(plt.MaxNLocator(6))
    out = io.BytesIO(); fig.savefig(out, facecolor=T["bg"], dpi=200); plt.close(fig)
    return Image.open(out).convert("RGB").resize((W, H), Image.LANCZOS)


def main():
    global T
    shelves = json.loads(Path(sys.argv[1]).read_text())
    shelves["studio"] = [n for n in COVERS if n.startswith("studio-")]
    shelves["labs"] = [n for n in COVERS if n.startswith("lab-")]
    missing = [n for names in shelves.values() for n in names if n not in COVERS]
    if missing: sys.exit(f"No picture for: {', '.join(missing)}")
    out = ROOT / "src/assets/covers"; out.mkdir(parents=True, exist_ok=True)
    place = {}
    for theme, look in THEMES.items():
        T = look
        for shelf, names in shelves.items():
            cols = min(COLS, len(names)); rows = -(-len(names) // cols)
            sheet = Image.new("RGB", (cols * W, rows * H), look["bg"])
            for i, name in enumerate(names):
                sheet.paste(draw(name), ((i % cols) * W, (i // cols) * H)); place[name] = (shelf, i % cols, i // cols, cols, rows)
            sheet.save(out / f"{shelf}-{theme}.webp", quality=80, method=6)
    lines = ["// Written by scripts/covers/make.py: where each picture is on its sheet.", "export type Place = readonly [sheet: string, column: number, row: number, columns: number, rows: number];", "export const PLACES: Readonly<Record<string, Place>> = {"]
    lines += [f'  "{n}": ["{p[0]}", {p[1]}, {p[2]}, {p[3]}, {p[4]}],' for n, p in place.items()] + ["};", ""]
    (ROOT / "src/features/desk/covers.generated.ts").write_text("\n".join(lines))


if __name__ == "__main__":
    main()
