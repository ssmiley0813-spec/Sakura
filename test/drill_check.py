"""3段階の問題を、judge.js とは別の計算(sympy)で検算する。見るのは惑星フォルミナ(0-)だけ。ほかは、科目ごとに test/check-*.py を作る。
実行: node test/drill.test.js /tmp/drills.json && python3 test/drill_check.py /tmp/drills.json   (pip install sympy が必要)"""
import json, random, re, subprocess, sys, pathlib
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application as imp

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = {k: v for k, v in json.load(open(sys.argv[1])).items() if k.startswith("0-")}; x, y, a, b = sp.symbols("x y a b", real=True); NS = dict(x=x, y=y, a=a, b=b, sqrt=sp.sqrt, Abs=sp.Abs, Integer=sp.Integer, Symbol=sp.Symbol, Float=sp.Float)
REL = re.compile(r"(≦|≧|<|>|=)")
n = 0; bad = []

def S(t):
    t = t.replace("−", "-").replace("×", "*").replace("÷", "/").replace("²", "**2").replace("³", "**3").replace("⁴", "**4")
    t = re.sub(r"√(\d+)", r"sqrt(\1)", t); t = re.sub(r"√\(", "sqrt(", t); t = re.sub(r"\|([^|]*)\|", r"Abs(\1)", t); t = re.sub(r"(\d|\))(sqrt|Abs)", r"\1*\2", t)
    t = re.sub(r"(\*\*\d)([a-z(])", r"\1*\2", t); t = re.sub(r"([xyab])(?=[xyab(])", r"\1*", t); t = re.sub(r"(\d)(?=[xyab(])", r"\1*", t); t = re.sub(r"\)(?=[\w(])", ")*", t)
    return parse_expr(t, local_dict=NS, transformations=standard_transformations, evaluate=True)

def test(c, m):
    global n; n += 1
    if not c: bad.append(m)

def sol(t):
    p = REL.split(t); s = sp.S.Reals
    for i in range(1, len(p), 2):
        l, r = S(p[i - 1]), S(p[i + 1]); f = {"≦": sp.Le, "≧": sp.Ge, "<": sp.Lt, ">": sp.Gt, "=": sp.Eq}[p[i]](l, r)
        s = s.intersect(sp.solveset(f, x, sp.S.Reals))
    return s

def same(u, v): return sp.simplify(sp.expand(S(u) - S(v))) == 0
FORMULA = re.compile(r"^\(a[+-]b\)²$|^\(a\+b\)\(a-b\)$|^\(x\+a\)\(x\+b\)$|^a²")

def equalities(t, at):
    """文の中の「A=B=C」を、すべて確かめる。空らんには答えを入れる"""
    if "[" in t: t = "$" + re.sub(r"\[([^\]]*)\]", lambda m: f"({m[1]})" if m[1].startswith("-") else m[1], t.replace("$", "")) + "$"
    for m in (re.findall(r"\$([^$]*)\$", t) if "$" in t else [t]):
        for part in re.split(r"[、：]| より ", m):
            if "=" not in part or re.search(r"[≦≧<>ァ-ヶぁ-ん一-龠（]", part): continue
            v = [q for q in part.split("=") if q.strip()]
            if len(v) < 2 or v[0] == "x" or re.fullmatch(r"x²?", v[0]) or v[0] == "x²+4x": continue
            try: ok = all(same(v[0], q) for q in v[1:])
            except Exception as e: ok = False; part += f" ({e})"
            test(ok, f"{at}: {part}")

def fills(s): return re.findall(r"\[([^\]]*)\]", s["fill"])

for key, M in D.items():
    for k, P in enumerate(M["set"] + [M["real"]]):
        at = f"{key} {k + 1}問目"; ex, kind = P.get("ex"), P.get("kind")
        # 1. 答えが、もとの式から求めたものと合うか
        if ex and kind and "、" not in ex and kind not in ("ineq",):
            test(same(ex, P["ans"]), f"{at}: {ex} → {P['ans']}")
            if kind == "factor":
                c, fs = sp.factor_list(S(ex)); got = sp.factor_list(S(P["ans"])); test((c, sorted(map(str, fs))) == (got[0], sorted(map(str, got[1]))) and sp.factor(S(ex)) == S(P["ans"]) or sp.expand(sp.factor(S(ex)) - S(P["ans"])) == 0, at)
            if kind == "root": test(str(sp.radsimp(sp.simplify(S(ex)))) == str(S(P["ans"])) or sp.nsimplify(S(ex) - S(P["ans"])) == 0, at)
        if kind == "ineq":
            s = sp.S.Reals
            if "|" in ex: s = sp.solveset(sp.Abs(x - 3) < 5, x, sp.S.Reals); test(ex == "|x-3|<5", at)
            else:
                for e in ex.split("、"): s = s.intersect(sol(e))
            test(s == sol(P["ans"]), f"{at}: {s} と {P['ans']}")
        for level in ("steps", "build", "write"):
            for s in P.get(level) or []:
                # 2. 途中の式が、もとの式と同じ値か(または同じ範囲か)
                line = s.get("line", "").strip("$")
                if line.startswith("="): test(same(ex or "(x+2)(x+3)-x²", line[1:]), f"{at}: 途中の式 {line}")
                elif REL.search(line) and kind == "ineq" and "、" not in ex:
                    try: test(sol(line.replace("÷(-4)", "/(-4)")) == sol(P["ans"]), f"{at}: 途中の範囲 {line}")
                    except Exception as e: test(False, f"{at}: {line} {e}")
                elif line and not re.search(r"（|[≦≧<>]", line) and not line.startswith("x=") and line != "x²=50": equalities(f"${line}$", at)
                # 3. 空らん。式として正しくなるか
                if "fill" in s: equalities("$" + re.sub(r"\$", "", s["fill"]) + "$" if "より" not in s["fill"] else "$0=0$", at)
                if "ans" in s and kind != "ineq" and s["kind"] in ("open", "value") and ex and "、" not in ex: test(same(ex, s["ans"]), f"{at}: {s['ans']}")
        equalities(P["why"], at + " 解説")
        for s in P["steps"]:  # 4. 式を選ぶ問題で、正解とまちがいの見分けがつくか
            if "pick" in s and kind == "ineq" and "、" not in ex:  # 不等式を選ぶ手順。正解だけが、もとの範囲と同じか
                rs = [REL.search(p) and "、" not in p and sol(p.strip("$")) == sol(P["ans"]) for p in s["pick"]]
                if REL.search(s["pick"][0]): test(rs[0] and not any(rs[1:]), f"{at}: {s['pick']} {rs}")
            if "pick" in s and ex and kind in ("expand", "desc", "factor", "root") and "、" not in ex and s is P["steps"][-1]:
                r = [same(ex, p.strip("$")) for p in s["pick"]]; test(r[0], f"{at}: {s['pick']}")
                for p, good, why in zip(s["pick"][1:], r[1:], s["say"]): test(not good or "合って" in why, f"{at}: {p} は値が同じなのに、説明がない")

# 5. 空らんの答えを、別に計算した値とくらべる(式の形になっていないもの)
W = lambda key, k, level, i: fills(D[key]["set"][k][level][i]) if k >= 0 else fills(D[key]["real"][level][i])
def degs(t, only=None):
    p = sp.Poly(S(t), *(sorted(S(t).free_symbols, key=str) if not only else [only])); return p.LC(), p.total_degree()
for k, t, o in ((0, "5x³", None), (1, "-7x²y³", None), (2, "6ax²", x)):
    c, d = degs(t, o); got = W("0-0", k, "write", 0); test(S(got[0]) == c and int(got[1]) == d, f"0-0 {t}")
for k, t in ((1, "x²+8x+15"), (2, "x²-x-12")):
    p, q = map(int, W("0-2", k, "steps", 1)); test(sp.expand((x + p) * (x + q)) == S(t), t)
test(sol("-3x≧15") == sol("2(x-3)≧5x+9") and W("0-4", 3, "steps", 1) == ["-3", "15"], "0-4 4問目"); test(sol("3x>15") == sol("5x-7>2x+8") and W("0-4", 2, "steps", 1) == ["3", "15"], "0-4 3問目")
test(sol("3x-2<10") == sol("3x<12") == sol("x<4") and W("0-4", 4, "steps", 0) == ["12", "4"], "連立1"); test(sol("2x+5≧1") == sol("2x≧-4") == sol("x≧-2") and W("0-4", 4, "steps", 1) == ["-4", "-2"], "連立2")
test(max(v for v in range(50) if 28 + 9 * v <= 100) == 8 and W("0-4", -1, "steps", 1) == ["72", "8"], "クレーン"); test(sp.sqrt(50) == S("5√2"), "ハッチ")
test(sp.cancel(S("x²+7x+10") / (x + 2)) == S("x+5"), "カッター"); test(same("(x+2)(x+3)-x²", "5x+6"), "床板"); test(sum(S(t) for t in D["0-0"]["real"]["ex"].split("、") if sp.Poly(S(t), x, y).total_degree() == 3) == S("4x²y"), "荷札")
test(D["0-0"]["real"]["ans"] == "4x²y", "荷札の答え")

# 6. 判定(judge.js)を、sympy が作った正しい書き方とまちがいでためす
random.seed(7); R = lambda lo, hi: random.choice([v for v in range(lo, hi + 1) if v]); C = []
def poly(t): return "+".join(t).replace("+-", "-")
def lin(p, q): return poly([{1: "x", -1: "-x"}.get(p, f"{p}x"), str(q)])
for _ in range(700):
    p, q, r, s = R(1, 4), R(-9, 9), R(1, 4), R(-9, 9); f, e = f"({lin(p, q)})({lin(r, s)})", sp.expand((p * x + q) * (r * x + s)); c = [e.coeff(x, i) for i in (2, 1, 0)]
    T = [t for t in (f"{c[0]}x²" if c[0] != 1 else "x²", None if not c[1] else {1: "x", -1: "-x"}.get(c[1], f"{c[1]}x"), str(c[2])) if t]; want = poly(T); mixd = T[:]; random.shuffle(mixd)
    C += [("expand", want, poly(mixd), "ok"), ("expand", want, f, "form"), ("expand", want, f"{p * r}x²+{p * s}x+{q * r}x+{q * s}".replace("+-", "-"), "form"), ("expand", want, want + "+1", "no")]
    g1, g2 = sp.gcd(p, q), sp.gcd(r, s); C.append(("factor", f, f"({lin(r, s)})({lin(p, q)})", "ok" if g1 == g2 == 1 else "form")); C.append(("factor", f, want, "form"))
    u = R(-9, 9); wrong = f"({lin(p, u)})({lin(r, s)})"; C.append(("factor", f, wrong, None if u == q else "no"))
    m, k = R(2, 200), R(1, 6); v = sp.sqrt(m) * k; co, rest = v.as_coeff_Mul(); inside = rest ** 2; best = str(co) if rest == 1 else ("" if co == 1 else str(co)) + f"√{inside}"
    mine = (str(k) if k > 1 else "") + f"√{m}"; C.append(("root", best, mine, "ok" if mine == best else "form")); C.append(("root", best, (str(k + 1)) + f"√{m}", "no"))
    a1, b1, c1, d1 = R(-6, 6), R(-9, 9), R(-6, 6), R(-9, 9); o = random.choice("<>≦≧")
    if a1 != c1:
        t = f"{lin(a1, b1)}{o}{lin(c1, d1)}"; z = sp.Rational(d1 - b1, a1 - c1); o2 = o if a1 > c1 else {"<": ">", ">": "<", "≦": "≧", "≧": "≦"}[o]; flip = {"<": ">", ">": "<", "≦": "≧", "≧": "≦"}
        C += [("ineq", t, f"x{o2}{z}", "ok"), ("ineq", t, f"{z}{flip[o2]}x", "ok"), ("ineq", t, f"x{flip[o2]}{z}", "no"), ("ineq", t, f"x{ {'<': '≦', '>': '≧', '≦': '<', '≧': '>'}[o2] }{z}", "no"), ("ineq", t, f"{lin(a1, 0).replace('+0', '')}{o}{lin(c1, d1 - b1).replace('+0', '')}", "form")]
        assert sol(t) == sol(f"x{o2}{z}")
C = [c for c in C if c[3]]
js = "const J=require('./judge.js');let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.stringify(JSON.parse(s).map(c=>{const r=J.check(c[0],c[1],c[2]);return r.ok?'ok':r.form?'form':r.bad?'bad':'no'}))))"
out = json.loads(subprocess.run(["node", "-e", js], input=json.dumps(C), capture_output=True, text=True, cwd=ROOT, check=True).stdout)
for c, r in zip(C, out): test(c[3] == r, f"判定 {c} → {r}")
print(f"確かめた数 {n}、合わないもの {len(bad)}"); [print(" ", m) for m in bad[:40]]; sys.exit(bool(bad))
