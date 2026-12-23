"""数学A(5-0〜7-3)の3段階の問題を、画面や judge.js とは別の計算で検算する。
答えは、図形は座標、場合の数と確率は全部の場合の数え上げ、数の問題は総当たりで、問題文の条件から求め直す。
実行: node test/drill.test.js /tmp/drills.json && python3 test/check-a.py /tmp/drills.json   (pip install sympy が必要)"""
import json, math, re, sys
from fractions import Fraction as Fr
from itertools import combinations, permutations, product
import sympy as sp

D = {k: v for k, v in json.load(open(sys.argv[1])).items() if k[:2] in ("5-", "6-", "7-")}
n = 0; bad = []
def test(c, m):
    global n; n += 1
    if not c: bad.append(m)

# ===== 式を読む =====
SUP = dict(zip("⁰¹²³⁴⁵⁶⁷⁸⁹", "0123456789"))
def S(t):
    """ふつうの書き方の式を sympy にする。7C3、5P3、4!、2³、√ も読む"""
    t = re.sub(r"÷(\d+/\d+)", r"÷(\1)", t) # 分数の形で割る
    t = t.replace("−", "-").replace("×", "*").replace("÷", "/").replace("°", "").replace(" ", "")
    t = re.sub(r"[⁰¹²³⁴⁵⁶⁷⁸⁹]+", lambda m: "**" + "".join(SUP[c] for c in m[0]), t)
    t = re.sub(r"(\d+)C(\d+)", lambda m: f"({math.comb(int(m[1]), int(m[2]))})", t); t = re.sub(r"(\d+)P(\d+)", lambda m: f"({math.perm(int(m[1]), int(m[2]))})", t)
    t = re.sub(r"\((\d+)-(\d+)\)!", lambda m: f"({math.factorial(int(m[1]) - int(m[2]))})", t); t = re.sub(r"(\d+)!", lambda m: f"({math.factorial(int(m[1]))})", t)
    t = re.sub(r"√(\d+)", r"sqrt(\1)", t); t = t.replace("√(", "sqrt("); t = re.sub(r"(\d|\)|[a-z])(?=\(|sqrt|[a-z])(?<!sqrt)(?<!sqr)(?<!sq)(?<!s)", r"\1*", t) if re.search(r"[xyk√(]|sqrt", t) else t
    if not re.fullmatch(r"[0-9a-z*/+\-(). ]+", t): raise ValueError(t)
    return sp.nsimplify(sp.sympify(t, rational=True))
def same(a, b): return sp.simplify(S(a) - S(b)) == 0
fills = lambda s: re.findall(r"\[([^\]]*)\]", s["fill"])

def equalities(t, at):
    """$…$ の中の「数の式 = 数の式」を、全部確かめる。空らんには答えを入れる"""
    t = re.sub(r"\$\[([^\]]*)\]\$", r"\1", t); t = re.sub(r"\$\[([^\]]*)\]", r"\1$", t)
    for m in re.findall(r"\$([^$]*)\$", t):
        for part in re.split(r"[、：]| より |→", m):
            v = [q for q in part.split("=") if q.strip()]
            if part == "1+1=10" and at.startswith("7-2"): test(bin(1 + 1) == "0b10", at); continue  # 二進法
            if at.startswith("7-") and re.search(r"[×+]$", part): continue  # 「437=323×（商）」のような形の説明
            d = re.fullmatch(r"(\d+)÷(\d+)=(\d+)", part)
            if d and at.startswith("7-2"): test(int(d[1]) // int(d[2]) == int(d[3]), f"{at}: {part}"); continue  # 商と余り
            if len(v) < 2: continue
            v = [q for q in v if re.search(r"\d", q) and not re.search(r"[A-BD-OQ-Za-zα-ω∩_\\ぁ-んァ-ヶ一-龠≦<>~]|(?<!\d)[CP]|[CP](?!\d)", q)]
            for q in v[1:]:
                try: test(same(v[0], q), f"{at}: {part}")
                except Exception as e: test(False, f"{at}: {part} ({e})")

# ===== 書き方と、段階どうしの答えがそろっているか =====
for key, M in D.items():
    equalities(M["demo"]["q"], key + " 例題"); [equalities(str(t), key + " 例題") for r in M["demo"]["talk"] for t in r]
    for k, P in enumerate(M["set"] + [M["real"]]):
        at = f"{key} {k + 1}問目"; equalities(P["why"], at + " 解説"); last = {}
        for level in ("steps", "build", "write"):
            for s in P.get(level) or [{"ask": "", "kind": P["kind"], "ans": P["ans"]}]:
                for f in ("ask", "line", "tip", "fill"):
                    if s.get(f): equalities(s[f], f"{at} {level} {f}")
            final = (P.get(level) or [{"kind": P.get("kind"), "ans": P.get("ans")}])
            got = [fills(s) for s in final if "fill" in s] + [[s["ans"]] for s in final if s.get("ans") and s.get("kind") not in ("rel", "calc", "factor")]
            last[level] = got[-1] if got else None
        if key[0] == "7": continue  # 惑星7は書き方(素因数の形、1けたずつの空らん、座標)が段階でちがうので、下で1問ずつ確かめる
        if last["steps"] and last["write"] and "pick" not in P["steps"][-1]: test(set(last["steps"]) & set(last["write"]) or any(set(last["write"]) >= set(x) for x in [last["steps"]]), f"{at}: 段階で答えがちがう {last}")
        if last["build"] and last["write"]: test(set(last["build"]) <= set(last["write"]) or set(last["write"]) <= set(last["build"]), f"{at}: 段階で答えがちがう {last}")

# ===== 図形の図。長さと角の文字が、座標から計算した値と合うか =====
CIRC = {c: i + 1 for i, c in enumerate("①②③④⑤⑥⑦⑧⑨⑩")}
def figure(g, at):
    p, items = g["p"], g["base"] + [t for s in g["more"] for t in s]
    if g["skew"]: return
    dist = lambda a, b: math.dist(p[a], p[b]); scale = {}
    for t in items:
        w = t.split(" ")
        if w[0][0] == "=" and len(w) > 1:
            a, b = w[0][1:]
            if w[1] in CIRC: scale.setdefault("tri" + str(line(p, a, b)), []).append((dist(a, b) / CIRC[w[1]], t))
            elif re.fullmatch(r"\d+", w[1]): scale.setdefault("len", []).append((dist(a, b) / int(w[1]), t))
        if w[0][0] == "∠" and len(w) > 1 and "°" in w[1]:
            a, b, c = w[0][1:]; u, v = [(p[q][0] - p[b][0], p[q][1] - p[b][1]) for q in (a, c)]
            deg = math.degrees(math.acos((u[0] * v[0] + u[1] * v[1]) / math.hypot(*u) / math.hypot(*v))); test(abs(deg - float(w[1][:-1])) < .6, f"{at}: {t} は本当は {deg:.1f}°")
    for v in scale.values():
        for r, t in v: test(abs(r / v[0][0] - 1) < .01, f"{at}: {t} の長さの比がちがう")
def line(p, a, b):
    (x1, y1), (x2, y2) = p[a], p[b]; t = math.atan2(y2 - y1, x2 - x1) % math.pi; return round(t % 3.1415, 2), round(abs(x1 * y2 - x2 * y1) / math.dist(p[a], p[b]), 1)
for key, M in D.items():
    for k, P in enumerate([M["demo"]] + M["set"]):
        if "geo" in P["fig"]: figure(P["fig"]["geo"], f"{key} {k}番の図")

# ===== 問題文から、答えを求め直す =====
def answer(key, k, want):
    """want = いちばん最後に出る答え。きほん、ひょうじゅん、チャレンジの、どれにも出ているか"""
    P = D[key]["real"] if k == "real" else D[key]["set"][k - 1]; want = [str(w) for w in (want if isinstance(want, (list, tuple)) else [want])]
    for level in ("steps", "build", "write"):
        L = P.get(level) or [{"ans": P["ans"], "kind": P["kind"]}]; seen = [v for s in L for v in (fills(s) if "fill" in s else [s["ans"]] if "ans" in s else [s["pick"][0]])]
        joined = re.sub(r"[$ ]", "", "|".join(seen))
        pool = [re.sub(r"[$ ]|m$|cm$|本$|枚$|通り$|コイン$|円$|分後$", "", v) for v in seen]
        def hit(w):
            for v in pool:
                if v == w: return True
                try:
                    if same(v, w): return True
                except Exception: pass
            return False
        test(all(hit(w) for w in want), f"{key} {k}: {level} に {want} がない({joined})")

def ceva(**r): # 3つの比の積が 1
    a = [Fr(*r[k]) for k in ("af", "bd", "ce") if k in r]; v = 1 / (a[0] * a[1]); return [v.numerator, v.denominator]
def center(A, B, C): # 外心
    x, y = sp.symbols("x y"); q = sp.solve([(x - A[0]) ** 2 + (y - A[1]) ** 2 - (x - B[0]) ** 2 - (y - B[1]) ** 2, (x - A[0]) ** 2 + (y - A[1]) ** 2 - (x - C[0]) ** 2 - (y - C[1]) ** 2], [x, y]); return q[x], q[y]
def tri(a, b, c): x = Fr(a * a + c * c - b * b, 2 * a); return (float(x), math.sqrt(c * c - x * x)), (0, 0), (a, 0)
def bis(a, b, c): # 角 A の二等分線と BC の交点までの BD。座標で
    A, B, C = tri(a, b, c); u, v = [(q[0] - A[0], q[1] - A[1]) for q in (B, C)]; w = [u[i] / c + v[i] / b for i in (0, 1)]; t = -A[1] / w[1]; return A[0] + w[0] * t
answer("5-0", 1, 10); answer("5-0", 2, 180 // 2 - 30 - 25); answer("5-0", 3, 180 - 2 * 24 - 2 * 31)
test(abs(bis(10, 6, 9) - 6) < 1e-9, "5-0 例題"); test(abs(15 - bis(15, 8, 12) - 6) < 1e-9, "5-0 4"); answer("5-0", 4, 6)
bd = bis(7, 6, 8); test(abs(bd - 4) < 1e-9, "5-0 5"); answer("5-0", 5, [4, 2, 1]); test(8 / bd == 2, "5-0 5 比")
for k, r in ((1, dict(af=(1, 1), bd=(3, 2))), (2, dict(af=(2, 5), bd=(3, 4))), (3, dict(af=(4, 3), ce=(1, 2))), (4, dict(af=(3, 2), bd=(5, 3))), (5, dict(af=(2, 3), bd=(3 + 2, 2)))): answer("5-1", k, ceva(**r))
test(ceva(af=(3, 2), bd=(1, 2)) == [4, 3], "5-1 例題"); test(Fr(14) * Fr(*[(v[0], sum(v)) for v in [ceva(af=(2, 3), bd=(2, 1))]][0]) == 6, "5-1 本番"); answer("5-1", "real", 6)
for k, v in ((1, 136 // 2), (2, 180 - 106), (3, 78), (4, next(v for v in range(1, 8) if (9 - v) + (7 - v) == 8)), (5, 180 - 70 - 64), ("real", 180 - 85)): answer("5-2", k, v)
solve = lambda f: next(v for v in range(1, 200) if f(v))
answer("5-3", 1, solve(lambda d: 5 * 8 == 4 * d)); answer("5-3", 2, solve(lambda d: 4 * 10 == 5 * d)); answer("5-3", 3, solve(lambda d: 5 * (5 + 7) == 4 * d)); answer("5-3", 4, solve(lambda t: t * t == 3 * 12)); answer("5-3", 5, solve(lambda c: c < 10 - c and c * (10 - c) == 24)); answer("5-3", "real", solve(lambda b: 8 * b == 144) - 8)
test(4 * 6 == 3 * 8, "5-3 例題")
# 立方体は座標で確かめる
V = dict(zip("EFGHABCD", [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)])); vec = lambda s: sp.Matrix(V[s[1]]) - sp.Matrix(V[s[0]])
E = [a + b for a, b in combinations(V, 2) if vec(a + b).norm() == 1]; par = [e for e in E if vec(e).cross(vec("AB")).norm() == 0 and set(e) != set("AB")]; skew = [e for e in E if e not in par and not set(e) & set("AB")]
test(len(E) == 12 and sorted(map(sorted, par)) == sorted(map(sorted, ("DC", "EF", "HG"))) and sorted(map(sorted, skew)) == sorted(map(sorted, ("CG", "DH", "EH", "FG"))), "5-4 例題")
test(sp.acos(vec("AB").dot(vec("EG")) / vec("EG").norm()) == sp.pi / 4 and vec("EG") == vec("AC"), "5-4 1"); answer("5-4", 1, 45); test(vec("AE").dot(vec("EF")) == 0 == vec("AE").dot(vec("EH")), "5-4 2")
answer("5-4", 3, solve(lambda e: 10 - e + 7 == 2)); answer("5-4", 4, [30, 20]); test(20 - 30 + 12 == 2, "5-4 4"); answer("5-4", "real", 90); test(60 - 90 + 32 == 2 and 90 * 2 == 180, "5-4 本番")
u = [sp.Matrix(v) for v in ((3, 3, 6), (3, 0, 3), (6, 3, 3), (3, 6, 3), (0, 3, 3))]; vol = 8 * abs(sp.Matrix.hstack(u[0] - sp.Matrix([3, 3, 3]), u[1] - sp.Matrix([3, 3, 3]), u[2] - sp.Matrix([3, 3, 3])).det()) / 6; answer("5-4", 5, vol)

# 場合の数と確率。式ではなく、全部の場合を書き出して数える
C, P, dice = lambda n, r: list(combinations(range(n), r)), lambda n, r: list(permutations(range(n), r)), list(product(range(1, 7), repeat=2))
prob = lambda all_, f: Fr(sum(1 for v in all_ if f(v)), len(all_)); mean = lambda all_, f: sum(Fr(f(v)) for v in all_) / len(all_)
test(len(P(6, 3)) == 120, "6-0 例題"); answer("6-0", 1, sum(a + b >= 9 for a, b in dice)); answer("6-0", 2, len(list(product(range(3), range(5))))); answer("6-0", 3, len(P(7, 3))); answer("6-0", 4, len(P(8, 3)))
answer("6-0", 5, sum(max(q.index(g) for g in (2, 3, 4)) - min(q.index(g) for g in (2, 3, 4)) == 2 for q in P(5, 5))); answer("6-0", "real", len(P(5, 3)))
test(len(C(9, 2)) == 36, "6-1 例題"); answer("6-1", 1, len(C(7, 5))); answer("6-1", 2, len(C(10, 3))); answer("6-1", 3, sum(sum(v < 5 for v in q) == 2 for q in C(9, 4)))
answer("6-1", 4, len({min(q[i:] + q[:i] for i in range(5)) for q in P(5, 5)})); answer("6-1", 5, len(set(permutations("aaabbc")))); answer("6-1", 6, sum((b - a) % 8 not in (1, 7) for a, b in C(8, 2))); answer("6-1", "real", len(set(permutations("EEEENNN"))))
test(prob(dice, lambda v: sum(v) == 8) == Fr(5, 36), "6-2 例題"); answer("6-2", 1, prob(range(1, 31), lambda v: v % 5 == 0)); answer("6-2", 2, prob(C(7, 2), lambda v: max(v) < 4)); answer("6-2", 3, prob(dice, lambda v: any(x % 2 == 0 for x in v)))
answer("6-2", 4, prob(list(product("RRWWW", "RRRW")), lambda v: v == ("R", "R"))); answer("6-2", 5, prob(list(product("HT", repeat=5)), lambda v: v.count("H") == 2)); answer("6-2", 6, prob(list(product(range(1, 7), repeat=4)), lambda v: sum(x % 3 == 0 for x in v) == 2)); answer("6-2", "real", prob(list(product((1, 0, 0), repeat=3)), lambda v: sum(v) == 2)); test(270 * Fr(2, 9) == 60, "6-2 本番")
given = lambda all_, a, b: prob([v for v in all_ if a(v)], b)
test(given(range(1, 11), lambda v: v % 2 == 0, lambda v: v % 4 == 0) == Fr(2, 5), "6-3 例題"); R = D["6-3"]["set"][0]["fig"]["rows"]; T = [[int(v) for v in r[1:]] for r in R[1:]]
test(R == D["6-3"]["set"][1]["fig"]["rows"] and all(r[0] + r[1] == r[2] for r in T) and all(T[0][i] + T[1][i] == T[2][i] for i in range(3)) and T[2][2] == 40, "6-3 の表の合計")
answer("6-3", 1, Fr(T[1][0], T[1][2])); answer("6-3", 2, Fr(T[0][0], T[2][0])); answer("6-3", 3, Fr(1, 5) / Fr(1, 2)); lots = P(10, 2); answer("6-3", 4, prob(lots, lambda v: max(v) < 3)); answer("6-3", 5, prob(lots, lambda v: v[1] < 3))
lamp = ["A x"] * 12 + ["A o"] * 588 + ["B x"] * 28 + ["B o"] * 372; test(Fr(12, 600) == Fr(2, 100) and Fr(28, 400) == Fr(7, 100), "6-3 本番"); answer("6-3", "real", given(lamp, lambda v: v[2] == "x", lambda v: v[0] == "B"))
test(mean([100, 50, 50, 10, 10], lambda v: v) == 44, "6-4 例題"); answer("6-4", 1, mean([0, 0, 8, 20], lambda v: v)); answer("6-4", 2, mean(range(1, 7), lambda v: 60 if v == 6 else 30 if v % 2 == 0 else 0)); answer("6-4", 3, mean(list(product((0, 1), repeat=3)), sum))
answer("6-4", 4, mean(C(5, 2), lambda v: sum(x < 3 for x in v))); e = mean(range(1, 7), lambda v: 300 if v == 1 else 90 if v < 4 else 0); answer("6-4", 5, e); test(e < 100, "6-4 5"); answer("6-4", "real", mean([1000] + [200] * 3 + [0] * 6, lambda v: v))
# 期待値の表。上×確率=下 で、確率の和は 1
for k, F in enumerate([D["6-4"]["demo"]] + D["6-4"]["set"]):
    rows = [list(r) for r in F["fig"]["rows"]]
    for s in F["fig"]["add"]:
        for i, j, v in s.get("put", []): rows[i][j] = v
    cols = list(zip(*rows))[1:]; test(sum(Fr(c[1]) for c in cols) == 1 and all(Fr(c[0]) * Fr(c[1]) == Fr(c[2]) for c in cols), f"6-4 {k} の表")

# 数学と人間の活動。総当たりで求める
divs = lambda v: [d for d in range(1, v + 1) if v % d == 0]; gcd = lambda a, b: max(set(divs(a)) & set(divs(b))); lcm = lambda a, b: next(v for v in range(1, a * b + 1) if v % a == 0 and v % b == 0)
answer("7-0", 1, next(v for v in range(10) if (520 + v) % 9 == 0)); test(sum((520 + v) % 9 == 0 for v in range(10)) == 1, "7-0 1 の答えが1つ"); test(sp.factorint(126) == {2: 1, 3: 2, 7: 1}, "7-0 例題"); test(sp.factorint(84) == {2: 2, 3: 1, 7: 1}, "7-0 2"); answer("7-0", 2, "2²×3×7")
answer("7-0", 3, len(divs(48))); answer("7-0", 4, gcd(36, 60)); answer("7-0", 5, lcm(18, 24)); answer("7-0", 6, next(v for v in range(1, 99) if math.isqrt(150 * v) ** 2 == 150 * v)); answer("7-0", "real", lcm(12, 18))
answer("7-1", 1, list(divmod(100, 7))); test(gcd(119, 51) == 17, "7-1 例題"); answer("7-1", 2, gcd(135, 60)); answer("7-1", 3, gcd(253, 161)); answer("7-1", "real", gcd(323, 437)); test((323 // 19, 437 // 19) == (17, 23), "7-1 本番")
box = lambda f: {(a, b) for a in range(-60, 61) for b in range(-60, 61) if f(a, b)}; line_ = lambda f: {f(k) for k in range(-99, 99) if max(map(abs, f(k))) <= 60}
test(box(lambda x, y: 4 * x == 7 * y) == line_(lambda k: (7 * k, 4 * k)), "7-1 4"); answer("7-1", 4, [4]); test(box(lambda x, y: 5 * x - 3 * y == 1) == line_(lambda k: (3 * k + 2, 5 * k + 3)), "7-1 5"); answer("7-1", 5, [3, 5])
test(int("1110", 2) == 14, "7-2 例題"); answer("7-2", 1, int("10101", 2)); answer("7-2", 4, int("212", 3)); test(int("1011", 2) == 11 and int("110", 2) == 6, "7-2 5")
def bits(k, v): # 1けたずつの空らんは、つなげて読む
    P = D["7-2"]["real"] if k == "real" else D["7-2"]["set"][k - 1]
    for level in ("steps", "build", "write"): s = P[level][-1]; got = s["pick"][0].strip("$") if "pick" in s else "".join(fills(s)); test(int(got, 2) == v and got == bin(v)[2:], f"7-2 {k} {level}: {got}")
bits(2, 20); bits(3, 45); bits(5, 17); bits("real", 22)
rem = [v for v in fills(D["7-2"]["set"][2]["build"][0]) + fills(D["7-2"]["set"][2]["build"][1])]; test(rem == ["1", "0", "1", "1", "0", "1"], "7-2 3 の余り")
def pt(k, want):
    P = D["7-3"]["set"][k - 1]; test(P["write"][0]["ans"].strip("()").split(",") == [str(v) for v in want], f"7-3 {k}"); test(fills(P["build"][0]) == [str(v) for v in want], f"7-3 {k} build")
M = lambda v, i: [-q if j == i else q for j, q in enumerate(v)]
pt(1, M((4, 3), 1)); pt(3, (3, 5, 4)); pt(4, M((5, 2, 4), 1)); norm = lambda *v: sp.sqrt(sum(q * q for q in v)); test(norm(6, 8) == 10, "7-3 例題"); answer("7-3", 2, "2√5"); test(norm(2, 4) == 2 * sp.sqrt(5), "7-3 2"); answer("7-3", 5, norm(2, 4, 4)); answer("7-3", "real", norm(2, 3, 6))

# 惑星7の空らんを、段階ごとに全部。値は問題の数だけから計算する
def euclid(a, b): # 互除法の余りの列
    r = []
    while b: a, b = b, a % b; r.append(b)
    return r
def blanks(k, i, steps, build=(), write=()):
    P = (D[k]["set"] + [D[k]["real"]])[i - 1]
    for lv, want in (("steps", steps), ("build", build), ("write", write)):
        got = [v for s in P.get(lv) or [] if "fill" in s for v in fills(s)]; want = [str(v) for v in want]; test(got == want, f"{k} {i} {lv} の空らん: {got} ≠ {want}")
one = lambda v: ([v],) * 3; b2 = lambda v: bin(v)[2:]; halves = lambda v: [(v >> j) for j in range(v.bit_length())]
nine = next(v for v in range(10) if (520 + v) % 9 == 0); root_n = next(v for v in range(1, 200) if math.isqrt(150 * v) ** 2 == 150 * v)
blanks("7-0", 1, *one(nine)); blanks("7-0", 2, [84 // 2, 84 // 4, 84 // 12]); c = len(divs(48)); blanks("7-0", 3, [sum(16 % 2 ** j == 0 for j in range(9)), len(divs(3)), c], [c], [c])
blanks("7-0", 4, *one(gcd(36, 60))); blanks("7-0", 5, *one(lcm(18, 24))); blanks("7-0", 6, [root_n, math.isqrt(150 * root_n)], [root_n], [root_n]); blanks("7-0", 7, *one(lcm(12, 18)))
blanks("7-1", 1, *[divmod(100, 7)] * 3); g = gcd(135, 60); blanks("7-1", 2, [135 % 60, g], [g], [g]); r = euclid(253, 161); g = gcd(253, 161); blanks("7-1", 3, r[:-1] + [g], r + [g], [g])
blanks("7-1", 4, [4], [7, 4], [7, 4]); y = (5 * 2 - 1) // 3; blanks("7-1", 5, [y, 3, 5], [y, 3, 5], [y, 3, 2, 5, y]); r = euclid(437, 323); g = gcd(437, 323); blanks("7-1", 6, r[1:-1] + [g], r + [g], [g])
blanks("7-2", 1, *one(int("10101", 2))); blanks("7-2", 2, [20 - 16], b2(20), [b2(20)]); h = halves(45); blanks("7-2", 3, [h[2], h[1] % 2, h[3], h[2] % 2, h[4], h[3] % 2, h[4] % 2, h[5] % 2], [v % 2 for v in h] + [b2(45)], [b2(45)])
v = int("212", 3); blanks("7-2", 4, [2 * 9, 1 * 3, 2, v], [v], [v]); a, b = int("1011", 2), int("110", 2); blanks("7-2", 5, [a, b], [a, b, *b2(a + b)], [b2(a + b)]); blanks("7-2", 6, [22 - 16], b2(22), [b2(22)])
sq = lambda *v: sum(q * q for q in v); blanks("7-3", 1, [-3], [4, -3]); blanks("7-3", 2, [sq(2, 4)]); blanks("7-3", 3, [3, 5, 4], [3, 5, 4]); blanks("7-3", 4, [-2], [5, -2, 4])
L = math.isqrt(sq(2, 4, 4)); blanks("7-3", 5, [sq(2, 4, 4), L], [L], [L]); L = math.isqrt(sq(2, 3, 6)); blanks("7-3", 6, [sq(2, 3, 6), L], [L], [L])

# 惑星5と6の、途中の空らん。(任務, 問, 段階, 何手目) → 問題の数だけから計算した値
def mid(k, i, lv, j, *want):
    P = (D[k]["set"] + [D[k]["real"]])[i - 1]; got = fills(P[lv][j - 1]); test(got == [str(v) for v in want], f"{k} {i} {lv} {j}: {got} ≠ {want}")
two = lambda t: sum(a + b == t for a in range(1, 7) for b in range(1, 7)); coin = lambda t: sum(bin(v).count("1") == t for v in range(8)); ratio = lambda a, b: (sp.Rational(a, b).p, sp.Rational(a, b).q)
mid("6-0", 1, "steps", 1, two(9), two(10)); mid("6-0", 1, "steps", 2, two(11), two(12)); mid("6-0", 2, "steps", 1, 5); mid("6-0", 5, "steps", 1, 2 + 1)
T1, T2 = [[[int(v) for v in r if re.fullmatch(r"\d+", str(v))] for r in D["6-3"]["set"][q]["fig"]["rows"]] for q in (0, 1)]; girls = next(j for j, r in enumerate(D["6-3"]["set"][0]["fig"]["rows"]) if "女子" in r); boys = next(j for j, r in enumerate(D["6-3"]["set"][1]["fig"]["rows"]) if "男子" in r)
head = D["6-3"]["set"][0]["fig"]["rows"][0]; bike = next(j for j, v in enumerate(head) if "自転車" in v)
cell = lambda q, r, c: D["6-3"]["set"][q]["fig"]["rows"][r][c]
mid("6-3", 1, "steps", 1, cell(0, girls, -1)); mid("6-3", 1, "steps", 2, cell(0, girls, bike)); mid("6-3", 2, "steps", 2, cell(1, boys, bike)); test(all(sum(r[:-1]) == r[-1] for r in T1 + T2 if r), "6-3 の表の計")
for lv in ("steps", "build", "write"): mid("6-3", 6, lv, 1, 600 * 2 // 100, 400 * 7 // 100)
mid("6-4", 2, "steps", 1, 1, 2, 3); mid("6-4", 3, "steps", 1, coin(1), coin(2))
mid("5-0", 2, "steps", 1, 30, 25); mid("5-0", 3, "steps", 2, 24 * 2, 31 * 2); mid("5-0", 3, "build", 1, 24 * 2, 31 * 2); mid("5-0", 4, "steps", 2, *ratio(12, 8))
mid("5-1", 5, "steps", 1, 3 + 2, 2); mid("5-1", 5, "build", 1, 3 + 2, 2); mid("5-1", 5, "steps", 3, *ratio(3 * 2, 2 * 5)); mid("5-1", 6, "steps", 2, *ratio(3 * 1, 2 * 2))
mid("5-2", 3, "steps", 1, 180 - 78); mid("5-2", 5, "build", 1, 64); mid("5-3", 3, "steps", 1, 5 + 7); mid("5-3", 4, "steps", 2, 3 * 12); mid("5-4", 5, "build", 1, 6 * 6 // 2)

print(f"数学A: 確かめた数 {n}、合わないもの {len(bad)}"); [print(" ", m) for m in bad[:60]]; sys.exit(bool(bad))
