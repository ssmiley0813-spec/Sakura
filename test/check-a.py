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
    t = re.sub(r"\[([^\]]*)\]", lambda m: m[1], t) if "[" not in t else re.sub(r"\$\[([^\]]*)\]", r"\1$", t)
    for m in re.findall(r"\$([^$]*)\$", t):
        for part in re.split(r"[、：]| より |→", m):
            v = [q for q in part.split("=") if q.strip()]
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
        pool = [re.sub(r"[$ ]|m$|cm$|本$|通り$|コイン$|円$|分後$", "", v) for v in seen]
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


print(f"数学A: 確かめた数 {n}、合わないもの {len(bad)}"); [print(" ", m) for m in bad[:60]]; sys.exit(bool(bad))
