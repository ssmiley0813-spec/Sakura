"""数学Ⅰの惑星1〜4の3段階の問題を、judge.js とは別の計算(sympy など)で検算する。
実行: node test/drill.test.js /tmp/drills.json && python3 test/check-1.py /tmp/drills.json   (pip install sympy が必要)"""
import json, re, sys
import sympy as sp

D = {k: v for k, v in json.load(open(sys.argv[1])).items() if re.match(r"[1-4]-", k)}
x, y = sp.symbols("x y", real=True); NS = {c: sp.Symbol(c, real=True) for c in "abcrpqkmn"}; NS.update(x=x, y=y, sqrt=sp.sqrt)
n = 0; bad = []; REL = re.compile("([≦≧<>])")

def test(c, m):
    global n; n += 1
    if not c: bad.append(m)

def plain(t):
    t = t.replace("$", "").replace("\\{", "(").replace("\\}", ")").replace("{", "{").replace("−", "-")
    for _ in range(3): t = re.sub(r"\\sqrt\{([^{}]*)\}", r"√(\1)", t); t = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", t)
    return re.sub(r"\^\{([^{}]*)\}", r"**(\1)", t).replace("\\times", "×")

def S(t):
    """教科書の書き方の式を sympy の式にする。読めなければ例外"""
    t = plain(t).replace("×", "*").replace("÷", "/").replace("²", "**2").replace("³", "**3").replace(" ", "")
    t = re.sub(r"(sin|cos|tan)(\d+)°", lambda m: f"({m[1]}({m[2]}*pi/180))", t); t = re.sub(r"(sin|cos|tan)\*\*2(\d+)°", lambda m: f"({m[1]}({m[2]}*pi/180)**2)", t)
    t = re.sub(r"√(\d+)", r"sqrt(\1)", t).replace("√(", "sqrt(")
    if re.search(r"[^\w+\-*/().]|[ぁ-んァ-ヶ一-龠]", t): raise ValueError(t)
    t = re.sub(r"(?<=[\d)])(?=sqrt|\()|(?<=[\d)])(?=[a-z])|(?<=\))(?=\d)", "*", t); t = re.sub(r"(?<![a-z])([a-z])(?=\(|[a-z](?![a-z]))", r"\1*", t)
    return sp.sympify(eval(re.sub(r"(?<![\w.])(\d+)", r"sp.Integer(\1)", t), {"sp": sp, "sin": sp.sin, "cos": sp.cos, "tan": sp.tan, "pi": sp.pi, **NS}))

def same(u, v):
    if "±" in u or "±" in v: return all(same(u.replace("±", c), v.replace("±", c)) for c in "+-")
    return sp.simplify(S(u) - S(v)) == 0

def sol(t):
    """不等式の解の範囲。「、」は「または」"""
    if "、" in t: return sp.Union(*[sol(p) for p in t.split("、")])
    v = "y" if "y" in t else "x"; p = REL.split(plain(t).replace("y", "x")); s = sp.S.Reals
    for i in range(1, len(p), 2): s = s.intersect(sp.solveset({"≦": sp.Le, "≧": sp.Ge, "<": sp.Lt, ">": sp.Gt}[p[i]](S(p[i - 1]), S(p[i + 1])), x, sp.S.Reals))
    return s

def nums(s, key="fill"): return [plain(v) for v in re.findall(r"\[([^\[\]]*)\]", s[key])]
def put(t): return re.sub(r"\$?\[([^\[\]]*)\]\$?", lambda m: ("$" if m[0][0] == "$" else "") + (f"({m[1]})" if m[1][0] == "-" else m[1]) + ("$" if m[0][-1] == "$" else ""), t)

skipped = set(); ID = re.compile(r"^(x|y|f\([^)]*\)|[a-zD]|√|p|q|[A-Z]{1,2}|S|sin[A-Zθ]|cos[A-Zθ]|tan[A-Zθ])$")
def chains(t, at, given=()):
    """文の中の「A=B=C」のうち、数や x の式どうしのところを、すべて確かめる"""
    t = put(t); t = re.sub(r"\$\$|\$(?=[=+\-×÷/)²])|(?<=[=+\-×÷/(])\$", "", t) if "[" not in t else t
    for m in re.findall(r"\$([^$]*)\$", t):
        for part in re.split(r"[、：]| より ", m):
            v = [q for q in part.split("=") if q.strip()]
            if "=" not in part or len(v) < 2: continue
            if ID.match(v[0]) or part.startswith("="): v = v[1:] if not part.startswith("=") else v
            if len(v) < 2: continue
            if v[0] == "b²-4ac": v = v[1:]
            try:
                if S(v[-1]).is_number and not S(v[0]).is_number: v = v[:-1]  # 「x²-6x+9=(x-3)²=0」のような方程式。解は下で確かめる
                test(all(same(v[0], q) for q in v[1:]), f"{at}: {part}")
            except Exception: skipped.add(f"{at}: {part}")

ALL = [(key, k, P) for key, M in D.items() for k, P in enumerate(M["set"] + [M["real"]])]
for key, M in D.items(): [chains(t[-1], f"{key} 例題") if len(t) < 4 else chains(t[2], f"{key} 例題") for t in M["demo"]["talk"]]
def steps(P): return [s for lv in ("steps", "build", "write") for s in P.get(lv) or []]
for key, k, P in ALL:
    at = f"{key} {k + 1}問目"; chains(P["why"], at + " 解説")
    for s in steps(P):
        for t in ("line", "fill", "ask", "tip"):
            if t in s: chains(s[t] if t != "fill" else "$" + re.sub(r"\$", "", put(s[t])).replace("、", "$、$").replace(" ", "") + "$", f"{at} {t}")
    # 同じ問題の3段階で、答えが食いちがっていないか。空らんの最後の答えは、段階がちがっても同じはず
    ends = [nums(P[lv][-1])[-1] for lv in ("steps", "build", "write") if P.get(lv) and "fill" in P[lv][-1]]
    test(len(set(ends)) <= 1, f"{at}: 段階で答えがちがう {ends}")
    if P.get("ans"): [test(e == P["ans"] or not re.fullmatch(r"-?\d+", P["ans"]) or not P["kind"] == "num" or e in P["ans"], f"{at}: {e} と {P['ans']}") for e in ends]
    for lv in ("build", "write"):
        if P.get("ans") and P.get(lv) and "ans" in P[lv][-1] and P[lv][-1]["kind"] == P.get("kind"): test(P[lv][-1]["ans"] == P["ans"], f"{at}: {lv} の答えがちがう")

    # 解説の最後に出る答え
    if P.get("kind") in ("num", "tuple", "ineq", "union", "square", "set"):
        w = re.findall(r"\([-\d]+,[-\d]+\)", P["why"]) if P["kind"] == "tuple" else None
        test(w[-1] == P["ans"] if w else re.search(r"(?<![\d/√])" + re.escape(P["ans"]) + r"(?![\d/])", P["why"].replace(" ", "")), f"{at}: 解説に答え {P['ans']} がない")
    # 同じ文のあとの空らんは、どの段階でも同じ答え
    seen = {}
    for s in steps(P):
        if "fill" in s:
            head = ""
            for m in re.finditer(r"([^\[\]]*)\[([^\[\]]*)\]", s["fill"].replace("$", "")):
                head = (head + m[1]).split("、")[-1]; test(seen.setdefault(head, m[2]) == m[2] or s.get("any") or head == "x=", f"{at}: 空らん {head} {m[2]}"); head += m[2]

# 図。曲線の式、点の位置、ふだの座標が合っているか
def parts(F): return [p for g in [F.get("base", [])] + F.get("add", []) for p in g]
def curve(c): return sum(sp.nsimplify(v) * x ** (len(c) - 1 - i) for i, v in enumerate(c))

# ===== 惑星2: 2次関数 =====
def drill(key): return D[key]["set"] + [D[key]["real"]]
def ansof(P): return P["ans"]
if "2-0" in D:
    for key in ("2-0", "2-1", "2-2", "2-3", "2-4"):
        for k, P in enumerate([D[key]["demo"]] + drill(key)):
            F = P["fig"]; at = f"{key} 図{k}"
            if F["k"] != "pic": continue
            fs = [p for p in parts(F) if p[0] == "f"]; main = curve(fs[-1][1]); src = re.search(r"\$(?:y=)?([^$]*x²[^$]*|[^$]*x[^$]*)", P["q"]) if not P.get("ex") else None
            e = (P.get("ex") or src[1]); e = re.sub(r"（.*", "", e); e = REL.split(e)[0] if REL.search(e) else e; e = re.sub(r"^y=|=0$", "", e)
            if "平行移動" in P["q"]: e = P["ans"]
            test(sp.expand(S(e) - main) == 0, f"{at}: 曲線 {fs[-1][1]} と {e}")
            for p in parts(F):
                if p[0] == "pt":
                    t = p[3]; test(sp.nsimplify(main.subs(x, sp.nsimplify(p[1]))) == p[2] or (p[1], p[2]) == (0, 0), f"{at}: 点 {p}")
                    if t: test(tuple(S(v) for v in t.strip("()").split(",")) == ((sp.nsimplify(p[1]), sp.nsimplify(p[2])) if "," in t else (sp.nsimplify(p[1]),)), f"{at}: ふだ {p}")
                if p[0] == "v": test(p[2] == f"x={p[1]}" and sp.diff(main, x).subs(x, p[1]) == 0, f"{at}: 軸 {p}")
                if p[0] == "span":
                    for v, inc in ((p[1], p[3]), (p[2], p[4])):
                        if v is not None: test(main.subs(x, v) == 0, f"{at}: 範囲 {p}")
            spans = [p for p in parts(F) if p[0] == "span"]
            if spans and P.get("ex") or key == "2-4" and k == 0:
                t = P.get("ex") or "x²-4x+3<0"; u = sp.Union(*[sp.Interval(-sp.oo if p[1] is None else p[1], sp.oo if p[2] is None else p[2], not p[3], not p[4]) for p in spans]); test(u == sol(t), f"{at}: 範囲の図 {u}")
    for k, P in enumerate(drill("2-0")):
        if (P.get("ex") or "").startswith("f(") or k == 6:
            f = S(re.search(r"f\(x\)=([^$]*)\$", P["q"])[1]); a = S(re.search(r"f\((.*)\)", P["ex"])[1]) if k < 6 else 2; test(f.subs(x, a) == S(P["ans"]), f"2-0 {k + 1}")
            for s in steps(P):
                if s.get("kind") == "value": test(S(s["ans"]) == f.subs(x, a), f"2-0 {k + 1} {s['ans']}")
        elif P["kind"] == "ineq":
            f = S(re.search(r"y=([^（]*)", P["ex"])[1]); lo, hi = [int(v) for v in re.search(r"（(.*)≦x≦(.*)）", P["ex"]).groups()]; v = sorted((f.subs(x, lo), f.subs(x, hi)))
            test(P["ans"] == f"{v[0]}≦y≦{v[1]}", f"2-0 {k + 1}"); [test(nums(s) == [str(f.subs(x, lo)), str(f.subs(x, hi))], f"2-0 {k + 1} 両はし") for s in steps(P) if "fill" in s]
        else: test([1000 - 80 * i for i in (1, 2, 3)] == [S(P["ans"]).subs(x, i) for i in (1, 2, 3)] == [int(c[2]) for c in P["fig"]["add"][0]["put"]], "おつり")
    for k, P in enumerate([D["2-0"]["demo"]] + drill("2-0")):
        F = P["fig"]; puts = {} if F["k"] != "table" else {(a, b): t for g in F.get("add", []) for a, b, t in g.get("put", [])}
        if F["k"] == "table" and k != 4:
            q = P.get("ex") or "f(4)"; a = S(re.search(r"f\((.*)\)", q)[1]); f = S(re.search(r"f\(x\)=([^$]*)\$", P["q"])[1])
            test(S(F["rows"][0][1]) == a and sp.expand(S(F["rows"][1][0]) - f) == 0 and F["rows"][2][0] == q and S(puts[1, 1]) == S(puts[2, 1]) == f.subs(x, a), f"2-0 図{k}")
        for t in [s.get("line", "") for s in (steps(P) if k else [])] + [P.get("why", "")]:
            for m in re.finditer(r"f\(([-\d]+)\)=([^$=]+)", t): f = S(re.search(r"f\(x\)=([^$]*)\$", P["q"])[1]); test(f.subs(x, S(m[1])) == S(m[2]) and (S(m[1]) == a or k == 7), f"2-0 {k} {m[0]}")
    for k in (3, 4):
        for s in drill("2-3")[k]["fig"]["add"][:1]: test([S(c[2]) for c in s["put"]] == [S(drill("2-3")[k]["ex"][:-2]).coeff(x, i) for i in (2, 1, 0)], "a, b, c の表")
    def vertex(e): e = sp.expand(e); a, b = e.coeff(x, 2), e.coeff(x, 1); p = -b / (2 * a); return a, p, e.subs(x, p)
    for k, P in enumerate(drill("2-1")):
        e = S((P.get("ex") or "y=" + ("(x-3)²-2" if k == 5 else "-(x-4)²+10"))[2:]); a, p, q = vertex(e)
        if P["kind"] == "tuple": test(P["ans"] == f"({p},{q})", f"2-1 {k + 1}")
        else: test(S(P["ans"]) == a * (x - p) ** 2 + q and re.fullmatch(r"-?\d*\(x[+-]\d+\)²[+-]\d+", P["ans"]), f"2-1 {k + 1}")
    test(sp.expand(S("(x-3)²-2") - ((x - 3) ** 2 + (-2))) == 0, "平行移動")
    for k, P in enumerate(drill("2-2")):
        ex = P.get("ex") or "y=-x²+6x+2"; e = S(re.sub("（.*", "", ex)[2:]); a, p, q = vertex(e); dom = re.search(r"（(.*)≦x≦(.*)）", ex)
        for s in steps(P):
            if s.get("kind") == "square": test(S(s["ans"]) == a * (x - p) ** 2 + q, f"2-2 {k + 1} 平方完成")
        for t in [s.get("line", "") for s in steps(P)] + [P["why"]] + [s["ask"] for s in P["steps"]]:
            for m in re.finditer(r"\$y=([^$=]*x[^$=]*)", t): test(sp.expand(S(m[1]) - e) == 0, f"2-2 {k + 1} {t}")
        for w, v in re.findall(r"最(大|小)値は? ?\$?([-\d]+)", P["why"]):
            pts = ([int(t) for t in dom.groups()] + ([p] if int(dom[1]) <= p <= int(dom[2]) else [])) if dom else [p]
            test(S(v) == (max if w == "大" else min)(e.subs(x, t) for t in pts), f"2-2 {k + 1} 解説 {w} {v}")
        if dom:
            lo, hi = map(int, dom.groups()); pts = [lo, hi] + ([p] if lo <= p <= hi else []); mx, mn = max(pts, key=lambda v: e.subs(x, v)), min(pts, key=lambda v: e.subs(x, v))
            want = [str(v) for v in (mx, e.subs(x, mx), mn, e.subs(x, mn))]; test(nums(P["write"][-1]) == nums(P["build"][-1]) == want, f"2-2 {k + 1} {want}")
            test(P["steps"][-1]["pick"][0] == f"最大値 ${want[1]}$、最小値 ${want[3]}$", f"2-2 {k + 1} 選択肢"); test(nums(P["steps"][1]) == [str(e.subs(x, lo)), str(e.subs(x, hi))], f"2-2 {k + 1} 両はし")
        else:
            test(P["ans"] == str(q) and (("最小" in P["q"]) == (a > 0)), f"2-2 {k + 1}")
            if k < 6: test(nums(P["write"][-1]) == nums(P["build"][-1]) == [str(p), str(q)], f"2-2 {k + 1} 空らん")
    for k, P in enumerate(drill("2-3")):
        e = S(re.sub("=0$", "", P.get("ex") or "-x²+6x+7")); r = sp.solve(e, x)
        if k == 5: test(r == [] and P["ans"] == "0" and sp.discriminant(sp.Poly(e.subs(x, sp.Symbol("t")))) == int(nums(P["build"][0])[0]), "判別式"); [test(s["line"] == "$D=-7<0$", s["line"]) for s in steps(P) if "line" in s]; continue
        for t in re.split("、| より ", P["why"].replace("$", "")):
            if t.endswith("=0") and "解" not in t: test(set(sp.solve(S(t[:-2].split("=")[0]), x)) <= set(r), f"2-3 {k + 1} 解説 {t}")
        for s in steps(P):
            if "fill" in s and s["fill"].startswith("$x=$"): test({S(v) for v in nums(s)} == {v for v in r if k < 6 or v > 0}, f"2-3 {k + 1} {s['fill']}")
            if "fill" in s and s["fill"].startswith("$a=$"): test([S(v) for v in nums(s)] == [e.coeff(x, i) for i in (2, 1, 0)], s["fill"])
            if "fill" in s and "4ac=$" in s["fill"]: test(S(nums(s)[0]) == e.coeff(x, 1) ** 2 - 4 * e.coeff(x, 2) * e.subs(x, 0) or "9-" in s["fill"] or "4+" in s["fill"], s["fill"])
            if s.get("kind") == "rel": test(s["ans"] == "-x²+6x+7=0", s["ans"])
        want = {v for v in r if k < 6 or v > 0}; test({sp.radsimp(S(v)) for v in P["ans"].split("、")} == {sp.radsimp(v) for v in want}, f"2-3 {k + 1} {want}")
        for s in steps(P):
            if s.get("kind") == "factor": test(sp.expand(S(s["ans"])) in (sp.expand(e), sp.expand(-e)), f"2-3 {k + 1} 因数分解")
            if s.get("line", "").endswith("=0$"): test(set(sp.solve(S(s["line"][1:-3]), x)) == set(r), f"2-3 {k + 1} {s['line']}")
            if s.get("line", "").startswith("$x="): test({sp.radsimp(S(s["line"][3:-1].replace("±", c))) for c in "+-"} == {sp.radsimp(v) for v in r}, f"2-3 {k + 1} {s['line']}")
        for s in P["steps"]:
            if "pick" in s and "(x" in s["pick"][0]: test([sp.expand(S(o)) == sp.expand(e) for o in s["pick"]] == [True] + [False] * (len(s["pick"]) - 1), f"2-3 {k + 1} 選択肢")
    for k, P in enumerate(drill("2-4")):
        if k == 5: test(sol(P["ex"]) == sp.S.Reals, "すべての実数"); [test(sp.expand(S(re.split("[>$]", s["line"])[1]) - S("x²-6x+10")) == 0, s["line"]) for s in steps(P) if "line" in s]; continue
        s0 = sol(P.get("ex") or "x²-10x+30≦9"); ends = {str(v) for v in s0.boundary}
        for m in re.findall(r"\$([^$]*)\$", P["why"]):
            for t in ([m] if "x<" in m else m.split("、")):
                if REL.search(t) and "x" in t: test(sol(t) == s0, f"2-4 {k + 1} 解説 {t}")
        for m in re.finditer(r"x=([-\d、]+)", P["why"]): test(set(m[1].split("、")) == ends, f"2-4 {k + 1} {m[0]}")
        [test(set(nums(s)) == ends, f"2-4 {k + 1} 交点") for s in steps(P) if s.get("fill", "").startswith("$x=$")]
        test(sol(P["ans"]) == s0, f"2-4 {k + 1} {s0}")
        for s in steps(P):
            if REL.search(s.get("line", "")): test(sol(s["line"]) == s0, f"2-4 {k + 1} {s['line']}")
            if s.get("kind") == "rel": test(sol(s["ans"]) == s0, f"2-4 {k + 1} {s['ans']}")
            if "pick" in s and REL.search(s["pick"][0]): test([sol(plain(o)) == s0 for o in s["pick"]] == [True] + [False] * (len(s["pick"]) - 1), f"2-4 {k + 1} {s['pick']}")
#--NEXT--

if "-v" in sys.argv: print("\n".join(sorted(skipped)))
print(f"確かめた数 {n}、読めなかった式 {len(skipped)}、合わないもの {len(bad)}"); [print(" ", m) for m in bad[:40]]; sys.exit(bool(bad))
