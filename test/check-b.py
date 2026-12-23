"""数学B(13〜15)の3段階の問題を、judge.js とは別の計算(sympy と総当たり)で検算する。
実行: node test/drill.test.js /tmp/drills.json && python3 test/check-b.py /tmp/drills.json   (pip install sympy が必要。-v で、自動で確かめられない式も出す)
1. 問題の数字から、数え上げや公式を使わない計算で答えを出し、書いてある答え(どの段階の最後も)とくらべる
2. 解説、途中の式、空らんに出てくる「A=B=C」を、すべて計算し直す"""
import json, math, re, sys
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
    t = re.sub(r"÷(\d+/\d+)", r"÷(\1)", t)  # 画面では分数の形で出る
    t = t.replace("−", "-").replace("×", "*").replace("÷", "/").replace(" ", "")
    t = re.sub(r"[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵏ⁺⁻]+", lambda m: "^{" + "".join(SUP[c] for c in m[0]) + "}", t)
    t = re.sub(r"\^\{([^{}]*)\}", r"**(\1)", t)
    t = re.sub(r"√(\d+)", r"sqrt(\1)", t).replace("√(", "sqrt(")
    m = re.search(r"Σ_\{k:1\}\*\*\(([^()]*)\)(\((?:[^()]|\([^()]*\))*\)|1/\(k\(k\+1\)\)|\d?k(?:\*\*\(\d\))?)", t)
    if m: t = t[:m.start()] + ("*" if m.start() and re.match(r"[\d)]", t[m.start() - 1]) else "") + f"(SUM{len(SUMS)})" + t[m.end():]; SUMS.append((m[2], m[1])); return S(t)
    t = re.sub(r"(\d+)\.(\d+)", lambda m: f"({m[1]}{m[2]}/{10 ** len(m[2])})", t)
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
        for part in re.split(r"[、。：？]|[ぁ-んァ-ヶ一-龠ー]+", m):
            if "=" not in part or re.search(r"[≦≧<>…]", part) or part.count("=") == 1 and part.strip().endswith("=") : continue
            v = [q for q in part.split("=") if q.strip()]
            if re.fullmatch(r"\s*[abS]_\{[^{}]*\}\s*", v[0]): v = v[1:]  # 「a_{n}=」の見出しは、そのあとの式どうしをくらべる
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

#NEXT
print(f"確かめた数 {count}、合わないもの {len(bad)}、目で確かめる式 {len(skipped)}"); [print(" ", m) for m in bad[:40]]
if "-v" in sys.argv: [print("   ?", m) for m in skipped]
sys.exit(bool(bad))
