"""数学B(13〜15)の3段階の問題を、judge.js とは別の計算(sympy と総当たり)で検算する。
実行: node test/drill.test.js /tmp/drills.json && python3 test/check-b.py /tmp/drills.json   (pip install sympy が必要。-v で、自動で確かめられない式も出す)
1. 問題の数字から、数え上げや公式を使わない計算で答えを出し、書いてある答え(どの段階の最後も)とくらべる
2. 解説、途中の式、空らんに出てくる「A=B=C」を、すべて計算し直す"""
import itertools, json, math, re, sys
from fractions import Fraction as Fr
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, implicit_multiplication

D = {k: v for k, v in json.load(open(sys.argv[1])).items() if int(k.split("-")[0]) >= 13}
SY = {c: sp.Symbol(c, positive=True) for c in "nkrcapmxyb"}
NS = {**SY, "sqrt": sp.sqrt, "Integer": sp.Integer, "Float": sp.Float, "Rational": sp.Rational, "Symbol": sp.Symbol, "Sum": sp.Sum}
SUP = dict(zip("⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏ⁺⁻", "0123456789nk+-"))
count = 0; bad = []; skipped = []
def test(c, m):
    global count; count += 1
    if not c: bad.append(m)

def S(t):
    t = re.sub(r"_\{(\d+)\}C_\{(\d+)\}", lambda m: str(math.comb(int(m[1]), int(m[2]))), t)
    t = re.sub(r"÷(\d+/\d+)", r"÷(\1)", t)  # 画面では分数の形で出る
    t = t.replace("−", "-").replace("×", "*").replace("÷", "/").replace(" ", "")
    t = re.sub(r"[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏ⁺⁻]+", lambda m: "^{" + "".join(SUP[c] for c in m[0]) + "}", t)
    t = re.sub(r"\^\{([^{}]*)\}", r"**(\1)", t)
    t = re.sub(r"√(\d+)", r"sqrt(\1)", t).replace("√(", "sqrt(")
    m = re.search(r"Σ_\{k:1\}\*\*\(([^()]*)\)(\((?:[^()]|\([^()]*\))*\)|1/\(k\(k\+1\)\)|\d?k(?:\*\*\(\d\))?)", t)
    if m: t = t[:m.start()] + ("*" if m.start() and re.match(r"[\d)]", t[m.start() - 1]) else "") + f"(SUM{len(SUMS)})" + t[m.end():]; SUMS.append((m[2], m[1])); return S(t)
    t = re.sub(r"(\d+)\.(\d+)", lambda m: f"({int(m[1] + m[2])}/{10 ** len(m[2])})", t)
    t = re.sub(r"(?<=[\d)nkrcapmxyb])(?=[nkrcapmxyb(])", "*", t).replace("sq*r*t", "sqrt"); t = re.sub(r"\)(?=[\d])", ")*", t); t = t.replace("sqrt*(", "sqrt(").replace("*sqrt", "*sqrt")
    if re.search(r"[^\d+\-*/().nkrcapmxybsqtSUM]", t): raise ValueError(t)
    loc = {f"SUM{i}": sp.Sum(S(e), (SY["k"], 1, S(u))).doit() for i, (e, u) in enumerate(SUMS) if f"SUM{i}" in t}
    return sp.nsimplify(parse_expr(re.sub(r"(?<![A-Z\d])(\d+)", r"Integer(\1)", t), local_dict={**NS, **loc}))
SUMS = []
def same(a, b):
    d = sp.simplify(sp.expand(a - b)); return d == 0 or sp.simplify(sp.powsimp(d)) == 0 or (d.free_symbols and all(abs(complex(d.subs({s: v for s in d.free_symbols}).evalf())) < 1e-9 for v in (1, 2, 3, 5)))

def equalities(t, at):
    if "[" in t and "]" in t: t = "$" + re.sub(r"\[([^\]]*)\]", lambda m: f"({m[1]})" if re.search(r"[-/]", m[1]) else m[1], t.replace("$", "")) + "$"
    for m in re.findall(r"\$([^$]*)\$", t.replace("{k=1}", "{k:1}")):
        for part in re.split(r"P\(X=\d\)=?|[、。：？]|[ぁ-んァ-ヶ一-龠ー]+", m):
            if "=" not in part or re.search(r"[≦≧<>…]", part) or part.count("=") == 1 and part.strip().endswith("=") : continue
            v = [q for q in part.split("=") if q.strip()]
            if re.fullmatch(r"\s*([abS]_\{[^{}]*\}|[EVPσ]\([^=]*\)|Z|p)\s*", v[0]): v = v[1:]  # 「a_{n}=」の見出しは、そのあとの式どうしをくらべる
            if len(v) < 2: continue
            try: e = [S(q) for q in v]
            except Exception as err: skipped.append(f"{at}: {part} ({err})"); continue
            nums = all(not q.free_symbols for q in e)
            if nums: test(all(same(e[0], q) for q in e[1:]), f"{at}: {part}")
            elif not all(same(e[0], q) for q in e[1:]): skipped.append(f"{at}: {part}")

for key, M in D.items():
    for t in M["demo"]["talk"]: equalities(t[-1] if "$" in str(t[-1]) else " ".join(map(str, t)), key + " 例題")
    for k, P in enumerate(M["set"] + [M["real"]]):
        at = f"{key} {k + 1}問目"; equalities(P["why"], at + " 解説")
        for lv in ("steps", "build", "write"):
            for s in P.get(lv) or []:
                equalities(s.get("line", ""), f"{at} {lv}")
                equalities(s.get("fill", ""), f"{at} {lv}")
                equalities(s.get("ask", ""), f"{at} {lv}"); equalities(s.get("tip", ""), f"{at} {lv}")
                if "pick" in s: equalities(s["pick"][0], f"{at} {lv}")

def last(P, lv):  # その段階の、最後に答えるもの(数や式の手順だけ)
    out = []
    for s in P.get(lv) or []:
        if "fill" in s: out += re.findall(r"\[([^\]]*)\]", s["fill"])
        elif "pick" in s and "$" not in s["pick"][0]: out += re.findall(r"\d+", s["pick"][0])
        elif "pick" in s: out += [p for p in re.findall(r"\$([^$]*)\$", s["pick"][0])]
        else: out.append(s["ans"])
        out += [q for m in re.findall(r"\$([^$]*)\$", s.get("line", "")) for q in m.split("=")[1:]]
    return out
def expect(key, k, *want):
    """want のそれぞれが、どの段階の答えの中にも出てくるか。最後の want は P.ans とも合うか"""
    P = (D[key]["set"] + [D[key]["real"]])[k]; at = f"{key} {k + 1}問目"
    if P.get("ans") and "≦" not in P["ans"] and ">" not in P["ans"]: test(same(S(P["ans"]), S(str(want[-1]))), f"{at}: 答え {P['ans']} は、計算すると {want[-1]}")
    for lv in ("steps", "build", "write"):
        if lv == "write" and "write" not in P: continue
        got = []
        for g in last(P, lv):
            try: got.append(S(g))
            except Exception: pass
        for w in want: test(any(same(g, S(str(w))) for g in got), f"{at} {lv}: {w} が答えに出てこない {got}")

E = lambda *a: expect(*a)
fit = lambda f, xs: all(f(i + 1) == v for i, v in enumerate(xs))
def rec(a, f, n):
    for _ in range(n - 1): a = f(a)
    return a

# ===== 13 数列。1つずつ数え上げて確かめる =====
if "13-0" in D:
    up = lambda a, d, n: [a + d * i for i in range(n)]
    E("13-0", 0, 5, up(4, 5, 8)[-1]); E("13-0", 1, "23-3n"); test(fit(lambda n: 23 - 3 * n, up(20, -3, 30)), "13-0 2")
    s = [(a, d) for a in range(-50, 50) for d in range(-20, 20) if a + 2 * d == 11 and a + 6 * d == 27]; test(s == [(3, 4)], "13-0 3"); E("13-0", 2, 4, 3)
    test(up(3, 4, 8)[-1] == 31, "13-0 4"); E("13-0", 3, sum(up(3, 4, 8))); E("13-0", 4, up(5, 2, 10)[-1], sum(up(5, 2, 10)))
    r = list(range(8, 81, 6)); test(r[:3] == [8, 14, 20] and r[-1] == 80, "13-0 6"); E("13-0", 5, len(r), sum(r)); E("13-0", 6, up(4, 3, 20)[-1], sum(up(4, 3, 20)))
    ge = lambda a, r, n: [a * Fr(r) ** i for i in range(n)]
    test(ge(4, 3, 4) == [4, 12, 36, 108], "13-1 1"); E("13-1", 0, 3, ge(4, 3, 5)[-1]); E("13-1", 1, "5×(-2)^{n-1}"); test(ge(5, -2, 4) == [5, -10, 20, -40], "13-1 2")
    test(ge(5, 2, 5)[1] == 10 and ge(5, 2, 5)[4] == 80, "13-1 3"); E("13-1", 2, 2, 5); E("13-1", 3, sum(ge(2, 3, 5))); E("13-1", 4, sum(ge(8, Fr(1, 2), 4)))
    g = ge(3, 2, 7); test(g[-1] == 192, "13-1 6"); E("13-1", 5, 7, sum(g)); E("13-1", 6, sum(ge(3, 3, 5)))
    E("13-2", 0, sum(2 * k for k in range(1, 6))); E("13-2", 1, sum(range(21))); E("13-2", 2, sum(4 * k - 3 for k in range(1, 9))); E("13-2", 3, sum(k * k for k in range(1, 7)))
    test(fit(lambda n: n * n + 1, [2, 5, 10, 17, 26]), "13-2 5"); E("13-2", 4, "n²+1"); E("13-2", 5, sum(Fr(1, k * (k + 1)) for k in range(1, 6))); E("13-2", 6, sum(k * k for k in range(1, 11)))
    E("13-3", 0, rec(1, lambda a: 3 * a + 2, 3)); test(all(rec(7, lambda a: a + 4, n) == 4 * n + 3 for n in range(1, 20)), "13-3 2"); E("13-3", 1, "4n+3")
    test(all(rec(6, lambda a: 5 * a, n) == 6 * 5 ** (n - 1) for n in range(1, 9)), "13-3 3"); E("13-3", 2, "6×5^{n-1}")
    a = 1
    for n in range(1, 20): test(a == n * n - n + 1, "13-3 4"); a += 2 * n
    E("13-3", 3, "n²-n+1"); test([c for c in range(-50, 50) if c == 4 * c - 9] == [3], "13-3 5"); E("13-3", 4, 3)
    test(all(rec(8, lambda a: 2 * a - 3, n) == 5 * 2 ** (n - 1) + 3 for n in range(1, 12)), "13-3 6"); E("13-3", 5, "5×2^{n-1}+3")
    test(all(rec(Fr(28), lambda a: a / 2 + 6, n) == 16 * Fr(1, 2) ** (n - 1) + 12 for n in range(1, 12)), "13-3 本番"); E("13-3", 6, 12, "16×(1/2)^{n-1}+12")
    L = lambda n: sum(2 * i + 1 for i in range(1, n + 1)); test(all(L(n) == n * (n + 2) for n in range(1, 30)), "13-4 1"); E("13-4", 0, 3)
    test(all(L(k + 1) - L(k) == 2 * k + 3 and L(k + 1) == (k + 1) * (k + 3) for k in range(1, 30)), "13-4 2"); E("13-4", 1, "2k+3"); E("13-4", 2, "(k+1)(k+3)")
    test(all(sum(2 ** i for i in range(n)) == 2 ** n - 1 for n in range(1, 20)), "13-4 4"); test(all((k + 1) ** 2 + 3 * (k + 1) - k * k - 3 * k == 2 * (k + 2) for k in range(30)), "13-4 5"); E("13-4", 4, "k+2")
    test(min(m for m in range(1, 20) if all(3 ** n > 5 * n for n in range(m, 40))) == 3, "13-4 6"); E("13-4", 5, 3)

# ===== 14 統計。全部の場合を数える。正規分布の値は、数値積分で表の値も確かめる =====
def dist(ps):  # [(値, 確率)] → 平均、分散
    assert sum(p for _, p in ps) == 1; m = sum(x * p for x, p in ps); return m, sum((x - m) ** 2 * p for x, p in ps)
def runs(n, p):  # n 回くり返すすべての並びを数えて、回数の分布を作る
    out = {}
    for t in itertools.product((0, 1), repeat=n): out[sum(t)] = out.get(sum(t), 0) + p ** sum(t) * (1 - p) ** (n - sum(t))
    return list(out.items())
def binom(n, p): return dist([(k, math.comb(n, k) * p ** k * (1 - p) ** (n - k)) for k in range(n + 1)])
def phi(a, b, N=4000):
    h = (b - a) / N; f = lambda z: math.exp(-z * z / 2) / math.sqrt(2 * math.pi); return h / 3 * (f(a) + f(b) + sum((4 if i % 2 else 2) * f(a + i * h) for i in range(1, N)))
def iv(key, k, mean, sd, n):
    P = (D[key]["set"] + [D[key]["real"]])[k]; lo, hi = map(Fr, re.split("≦m≦", P["ans"])); h = Fr(196, 100) * Fr(sd) / math.isqrt(n); test(math.isqrt(n) ** 2 == n and lo == mean - h and hi == mean + h, f"{key} {k + 1}問目 信頼区間"); test(P["steps"][-1]["pick"][0] == f"${P['ans']}$", f"{key} {k + 1}問目 選択肢")
if "14-0" in D:
    c = list(itertools.combinations("rrwww", 2)); E("14-0", 0, Fr(sum(t.count("r") == 1 for t in c), len(c))); E("14-0", 1, 1 - Fr(1, 10) - Fr(3, 10) - Fr(1, 5))
    E("14-0", 2, dist([(10, Fr(1, 2)), (20, Fr(3, 10)), (50, Fr(1, 5))])[0]); m, v = dist([(1, Fr(2, 9)), (4, Fr(5, 9)), (7, Fr(2, 9))]); test(m == 4, "14-0 4"); E("14-0", 3, v, sp.sqrt(v))
    q = [(1, Fr(1, 6)), (6, Fr(4, 6)), (11, Fr(1, 6))]; m, v = dist(q); r = dist([(2 * x - 3, p) for x, p in q]); test(m == 6 and r[0] == 2 * m - 3 and r[1] == 4 * v, "14-0 5の公式"); E("14-0", 4, 2 * 6 - 3, 4 * 5); E("14-0", 5, 13 - 9, 2)
    m, v = dist([(5, Fr(1, 8)), (15, Fr(3, 4)), (25, Fr(1, 8))]); test(m == 15, "14-0 本番"); E("14-0", 6, sp.sqrt(v)); test(dist([(1, Fr(1, 4)), (2, Fr(1, 2)), (3, Fr(1, 4))]) == (2, Fr(1, 2)), "14-0 例題")
    E("14-1", 0, 4, "1/6"); E("14-1", 1, dict(runs(5, Fr(1, 2)))[2]); E("14-1", 2, dict(runs(3, Fr(1, 3)))[2]); test(dict(runs(3, Fr(1, 2)))[1] == Fr(3, 8), "14-1 例題")
    E("14-1", 3, binom(50, Fr(2, 5))[0]); m, v = binom(72, Fr(1, 3)); E("14-1", 4, v, sp.sqrt(v)); m, v = binom(450, Fr(1, 3)); E("14-1", 5, m, sp.sqrt(v)); m, v = binom(100, Fr(4, 5)); E("14-1", 6, m, sp.sqrt(v))
    for a, w in ((1, .3413), (1.2, .3849), (1.5, .4332), (2, .4772), (1.96, .475), (2.58, .4951)): test(abs(phi(0, a) - w) < 6e-5, f"正規分布表 {a}: {phi(0, a)}")
    E("14-2", 0, Fr(72 - 60, 8)); E("14-2", 1, Fr(22 - 30, 4)); near = lambda k, a, b: test(abs(phi(a, b) - float((D["14-2"]["set"])[k]["ans"])) < 1.2e-4, f"14-2 {k + 1}")
    near(2, 1.2, 9); near(3, -1.5, 1.5); near(4, -1, 2); near(5, -1, 1.5); E("14-2", 2, "0.1151"); E("14-2", 3, "0.8664"); E("14-2", 4, "0.8185"); E("14-2", 5, -1, 1.5, "0.7745"); E("14-2", 6, -2, 2, "0.9544"); test(round(phi(-2, 2) * 100) == 95, "14-2 本番")
    E("14-3", 1, 50, Fr(20, 8)); E("14-3", 2, 2, "0.0228"); test(abs(phi(2, 9) - .0228) < 1e-4, "14-3 3"); E("14-3", 3, Fr(196, 100) * 14 / 7); iv("14-3", 4, 120, 25, 100); test([n for n in range(1, 500) if abs(2 * 1.96 * 10 / math.sqrt(n) - 3.92) < 1e-9] == [100], "14-3 6"); E("14-3", 5, 100); iv("14-3", 6, 50, 10, 400)
    test(last(D["14-4"]["set"][0], "write") == ["1/5"], "14-4 1"); m, v = binom(900, Fr(1, 2)); E("14-4", 1, m, sp.sqrt(v)); E("14-4", 2, (480 - m) / 15); test(.02 < .05 and 2.3 < 2.58, "14-4 4、5")
    m, v = binom(720, Fr(1, 6)); test(v == 100, "14-4 6"); E("14-4", 5, m, 10, (138 - m) / 10); test(abs(138 - 120) / 10 < 1.96 < (480 - 450) / 15, "14-4 判断"); E("14-4", 6, Fr(60 - 50, 5)); m, v = binom(64, Fr(1, 2)); test((40 - m) / sp.sqrt(v) == 2, "14-4 例題")

# ===== 15 社会生活。条件に合う数を、順に試して見つける =====
if "15-0" in D:
    E("15-0", 0, Fr(240 * 500, 1000)); E("15-0", 1, Fr(1800, 75)); E("15-0", 2, "350x+800"); test([800 + sum([350] * n) for n in (1, 2, 3)] == [1150, 1500, 1850], "15-0 3")
    E("15-0", 3, *[n for n in range(1, 99) if 450 * n == 800 + 350 * n]); win = [n for n in range(1, 300) if 3500 + 35 * n < 2000 + 60 * n]; test(win == list(range(61, 300)) and 3500 + 35 * 60 == 2000 + 60 * 60, "15-0 5")
    E("15-0", 5, Fr(12000 * 3, 20 * 300)); test(min(n for n in range(99) if 3600 + 500 * n < 1200 + 900 * n) == 7 and 3600 + 500 * 6 == 1200 + 900 * 6 == 6600, "15-0 本番"); test(1000 + 5 * 200 == 400 + 8 * 200, "15-0 例題")
    mv = lambda v, k: [Fr(sum(v[i:i + k]), k) for i in range(len(v) - k + 1)]
    test(mv([4, 10, 7, 13], 3) == [7, 10], "15-1 例題"); E("15-1", 0, mv([8, 14, 11, 17], 3)[0]); E("15-1", 1, *mv([10, 16, 13, 22, 19], 3)); E("15-1", 2, len(mv(list(range(10)), 3))); E("15-1", 3, *mv([12, 9, 15, 18, 6, 17], 5)); E("15-1", 4, 32); test({b - a for a, b in zip([24, 26, 28, 30], [26, 28, 30, 32])} == {2}, "15-1 5")
    E("15-1", 5, *[n for n in range(99) if Fr(18 + 25 + n, 3) == 20]); w = mv([20, 35, 26, 29, 44, 35, 38, 53, 44], 3); test(w == [27, 30, 33, 36, 39, 42, 45], "15-1 本番"); E("15-1", 6, 27, 30, 3)
    ln = lambda p, q: [(a, b) for a in range(-20, 21) for b in range(-60, 61) if a * p[0] + b == p[1] and a * q[0] + b == q[1]]
    test(ln((2, 7), (6, 15)) == [(2, 3)] and ln((3, 10), (5, 16)) == [(3, 1)] and ln((20, 80), (30, 130)) == [(5, -20)] and ln((10, 30), (20, 50)) == [(2, 10)], "15-2 直線"); E("15-2", 0, "3x+1"); E("15-2", 1, 4 * 12 + 15); E("15-2", 2, 28 - (2 * 10 + 5))
    P, Q = (1, -2, 2, -1), (3, -1, 0, -2); test(sum(P) == sum(Q) == 0, "15-2 4"); E("15-2", 3, sum(v * v for v in P), sum(v * v for v in Q)); E("15-2", 5, *[t for t in range(99) if 5 * t - 20 == 155]); E("15-2", 6, 2 * 35 + 10)
    st = lambda a, b, ab, ba: (a - a * Fr(ab, 100) + b * Fr(ba, 100), b + a * Fr(ab, 100) - b * Fr(ba, 100))
    def go(a, b, ab, ba, n):
        a, b = float(a), float(b)
        for _ in range(n): a, b = a * (1 - ab) + b * ba, a * ab + b * (1 - ba)
        return a
    test(st(100, 100, 30, 10)[0] == 80, "15-3 例題"); E("15-3", 0, 200 - 200 * Fr(15, 100)); test(st(60, 40, 10, 20) == (62, 38), "15-3 2"); E("15-3", 1, 62); d1 = st(100, 0, 40, 20); d2 = st(*d1, 40, 20); test(d1 == (60, 40) and d2 == (44, 56), "15-3 3"); E("15-3", 2, 60, 40, 44)
    test(all(st(a, 100 - a, 10, 20)[0] == Fr(7, 10) * a + 20 for a in range(0, 101, 5)), "15-3 4"); E("15-3", 3, "0.7", 20)
    for k, tot, ab, ba, want in ((4, 120, .1, .2, 80), (6, 100, .2, .3, 60), (5, 1, .2, .4, 2 / 3)): test(all(abs(go(a * tot, (1 - a) * tot, ab, ba, 400) - want) < 1e-9 for a in (0, .3, 1)), f"15-3 {k + 1}")
    E("15-3", 4, 80); E("15-3", 5, "2/3"); E("15-3", 6, 60)
print(f"確かめた数 {count}、合わないもの {len(bad)}、目で確かめる式 {len(skipped)}"); [print(" ", m) for m in bad[:40]]
if "-v" in sys.argv: [print("   ?", m) for m in skipped]
sys.exit(bool(bad))
