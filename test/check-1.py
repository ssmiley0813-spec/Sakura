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
    t = plain(t).replace("×", "*").replace("\\", "").replace(" ", "").replace("²", "**2").replace("³", "**3").replace(" ", "")
    t = re.sub(r"÷(\(?-?\d*(?:√\d+)?\)?)/(\d+)", r"/((\1)/(\2))", t).replace("÷", "/")  # 「÷1/2」は、分数で割る意味; t = re.sub(r"bc|ac", lambda m: "*".join(m[0]), t) if "sin" in t else t
    t = re.sub(r"(sin|cos|tan)(\d+)°", lambda m: f"({m[1]}({m[2]}*PI/180))", t); t = re.sub(r"(sin|cos|tan)\*\*2(\d+)°", lambda m: f"({m[1]}({m[2]}*PI/180)**2)", t)
    t = re.sub(r"√(\d+)", r"sqrt(\1)", t).replace("√(", "sqrt("); t = re.sub(r"(\d)°", r"\1", t)
    if re.search(r"[^\w+\-*/().]|[ぁ-んァ-ヶ一-龠]", t): raise ValueError(t)
    t = re.sub(r"(?<=[\d)])(?=sqrt|\()|(?<=[\d)])(?=[a-z])|(?<=\))(?=\d)", "*", t); t = re.sub(r"(?<![a-z])([a-z])(?=\(|[a-z](?![a-z]))", r"\1*", t)
    return sp.sympify(eval(re.sub(r"(?<![\w.])(\d+(?:\.\d+)?)", r"sp.Rational('\1')", t), {"sp": sp, "sin": sp.sin, "cos": sp.cos, "tan": sp.tan, "PI": sp.pi, **NS}))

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

ENV = {}; ENV_NAMES = re.compile(r"θ|cos[A-Z]|sin[A-Z]|[a-z]²"); skipped = set(); ID = re.compile(r"^(x|y|[a-z]²|f\([^)]*\)|[a-zD]|√|p|q|[A-Z]{1,2}|S|sin[A-Zθ]|cos[A-Zθ]|tan[A-Zθ])$")
def chains(t, at, given=()):
    """文の中の「A=B=C」のうち、数や x の式どうしのところを、すべて確かめる"""
    t = put(t); t = re.sub(r"\$\$|\$(?=[=+\-×÷/)²])|(?<=[=+\-×÷/(])\$", "", t) if "[" not in t else t
    for m in re.findall(r"\$([^$]*)\$", t):
        for part in re.split(r"[、：]| より ", m):
            v = [q for q in part.split("=") if q.strip()]
            if "=" not in part or len(v) < 2: continue
            if v[0].replace("\\", "") in ENV:
                want = ENV[v[0].replace("\\", "")]
                for q in v[1:]:
                    if ENV_NAMES.search(q.replace("\\", "")): continue
                    try: test(sp.simplify(S(q) - want) == 0, f"{at}: {part}")
                    except Exception: skipped.add(f"{at}: {part}")
                continue
            if ID.match(v[0]) or part.startswith("="): v = v[1:] if not part.startswith("=") else v
            if len(v) < 2: continue
            if v[0] == "b²-4ac" or v[0].startswith("\\frac{b}"): v = v[1:]
            try:
                if S(v[-1]).is_number and not S(v[0]).is_number: v = v[:-1]  # 「x²-6x+9=(x-3)²=0」のような方程式。解は下で確かめる
                if at[0] == "1" and len({frozenset(S(q).free_symbols) for q in v}) > 1: continue  # 「√2=r-3」のような、仮定の式。惑星1のところで確かめる
                test(all(same(v[0], q) for q in v[1:]), f"{at}: {part}")
            except Exception: skipped.add(f"{at}: {part}")

# ===== 惑星3: 図形と計量。問題文の数だけから、sympy で全部の値を出しておく =====
VALUES = {}; q = sp.sqrt; F = sp.Rational; deg = lambda d: sp.pi * d / 180
def ratio(sn, cs, what, extra=None): return {"sinθ": sn, "cosθ": cs, "tanθ": sn / cs, "sin²θ": sn ** 2, "cos²θ": cs ** 2, "1+tan²θ": 1 + (sn / cs) ** 2, "答え": {"s": sn, "c": cs, "t": sn / cs}.get(what, what), **(extra or {})}
def triangle(b, c, A, what):
    a = sp.sqrt(sp.nsimplify(sp.simplify(b * b + c * c - 2 * b * c * sp.cos(A)))); sA = sp.sqrt(1 - sp.cos(A) ** 2); v = {"b": b, "c": c, "a": a, "a²": a ** 2, "A": A * 180 / sp.pi, "S": b * c * sA / 2, "cosA": sp.cos(A), "sinA": sA, "sin²A": sA ** 2, "2R": a / sA, "R": a / sA / 2}
    return {**v, "答え": sp.simplify(v[what])}
for k, v in enumerate([ratio(F(7, 25), F(24, 25), "s"), ratio(F(12, 15), F(9, 15), "c"), ratio(F(2, 3), q(5) / 3, "c", {"x²": 5, "x": q(5)}), {"答え": sp.cos(deg(30)) * sp.tan(deg(60))}, {"答え": 18 * sp.tan(deg(30)), "tan30°": sp.tan(deg(30))}, {"答え": F(78, 5), "tan35°": F(7, 10), "20×tan35°": 14}, {"答え": F(24) * F(3, 2) / 2, "tanθ": F(3, 4)}]): VALUES["3-0", k] = v
for k, v in enumerate([ratio(q(1 - F(16, 25)), F(4, 5), "s"), ratio(F(7, 25), q(1 - F(49, 625)), "c"), ratio(F(20, 29), F(21, 29), "t"), ratio(q(1 - F(4, 9)), F(2, 3), "s"), ratio(2 / q(5), 1 / q(5), "c"), ratio(F(1, 3), q(F(8, 9)), "t"), ratio(F(8, 17), q(1 - F(64, 289)), 34 * q(1 - F(64, 289)))]): VALUES["3-1", k] = v
for k, v in enumerate([ratio(F(6, 10), F(-8, 10), "c"), {"答え": sp.tan(deg(120)), "tan120°": -q(3)}, {"答え": 50}, {"答え": sp.acos(-q(3) / 2) * 180 / sp.pi, "θ": 150}, {}, ratio(F(2, 3), -q(1 - F(4, 9)), "c"), {"答え": 10 * sp.cos(deg(120)), "cos120°": F(-1, 2)}]): VALUES["3-2", k] = v
b1 = 4 * sp.sin(deg(45)) / sp.sin(deg(30)); R9 = F(9) / sp.sin(deg(60)) / 2; ac = 30 * sp.sin(deg(45)) / sp.sin(deg(60)); acos = lambda a, b, c: sp.acos(F(b * b + c * c - a, 2 * b * c))
for k, v in enumerate([{"b": b1, "a": 4, "A": 30, "B": 45, "答え": b1}, {"a": 9, "A": 60, "R": R9, "2R": 2 * R9, "答え": R9}, triangle(2, 3, deg(60), "a"), triangle(3, 5, deg(120), "a"), triangle(3, 4, acos(13, 3, 4), "A"), {"A": 60, "∠B": 45, "∠C": 75, "答え": ac, "AC": ac}, {**triangle(50, 80, deg(60), "a"), "BC": 70}]): VALUES["3-3", k] = v
for k, v in enumerate([triangle(8, 7, deg(30), "S"), triangle(6, 10, deg(45), "S"), {"a": 4, "c": 9, "B": 60, "S": 18 * sp.sin(deg(60)), "答え": 18 * sp.sin(deg(60))}, triangle(8, 5, deg(120), "S"), {"A": 60, "S": 24 * sp.sin(deg(60)), "答え": 24 * sp.sin(deg(60))}, triangle(5, 6, acos(49, 5, 6), "S"), {"答え": 60 * sp.sin(deg(150))}]): VALUES["3-4", k] = v

ALL = [(key, k, P) for key, M in D.items() for k, P in enumerate(M["set"] + [M["real"]])]
for key, M in D.items(): [chains(t[-1], f"{key} 例題") if len(t) < 4 else chains(t[2], f"{key} 例題") for t in M["demo"]["talk"]]
def steps(P): return [s for lv in ("steps", "build", "write") for s in P.get(lv) or []]
for key, k, P in ALL:
    at = f"{key} {k + 1}問目"; ENV = VALUES.get((key, k), {}); chains(P["why"], at + " 解説")
    if ENV and P.get("ans"): test(any(sp.simplify(S(P["ans"]) - v) == 0 for v in [ENV["答え"]]), f"{at}: 答え {P['ans']} と {ENV['答え']}")
    if key[0] == "3":
        have = lambda t: any(sp.simplify(S(t) - v) == 0 for v in ENV.values())  # 途中の式の値が、その問題の量(辺、角、三角比、答え)のどれかと同じか
        for t in [s["ans"] for s in steps(P) if s.get("kind") == "value"] + [s["line"].strip("$") for s in steps(P) if "line" in s and "=" not in s["line"]] + [m.split("=")[0] for w in [P["why"]] + [s.get("line", "") for s in steps(P)] for m in re.findall(r"\$=([^$]*)\$", w)]: test(have(t), f"{at}: 途中の式 {t}")
        if k == 4 and key == "3-2": [test(nums(s) == ["45", "135"], f"{at} {s['fill']}") for s in steps(P) if "fill" in s]
    for s in steps(P):  # 数や式を選ぶところ。まちがいの選択肢が、正解と同じ値になっていないか
        if "pick" in s and s["pick"][0].startswith("$"):
            m = re.findall(r"(?:^|\$|、)([^$、]*)=\$ ？$", s["ask"]); o = [re.sub(r" ?m²?$", "", q) for q in s["pick"]]
            try: v = [S(q) for q in o]
            except Exception: continue
            test(all(sp.simplify(q - v[0]) != 0 for q in v[1:]), f"{at}: 選択肢 {s['pick']}")
            name = m[0].replace("\\", "") if m else ""
            if name in ENV: test(sp.simplify(v[0] - ENV[name]) == 0, f"{at}: {name} の選択肢 {s['pick'][0]}")
    for s in steps(P):
        for t in ("line", "fill", "ask", "tip"):
            if t in s: chains(s[t] if t != "fill" else "$" + re.sub(r"\$", "", put(s[t])).replace("、", "$、$").replace(" ", "") + "$", f"{at} {t}")
    # 同じ問題の3段階で、答えが食いちがっていないか。空らんの最後の答えは、段階がちがっても同じはず
    ends = [nums(P[lv][-1])[-1] for lv in ("steps", "build", "write") if P.get(lv) and "fill" in P[lv][-1] and "]$√" not in P[lv][-1]["fill"]]
    test(len(set(ends)) <= 1, f"{at}: 段階で答えがちがう {ends}")
    if P.get("ans"): [test(e == P["ans"] or not re.fullmatch(r"-?\d+", P["ans"]) or not P["kind"] == "num" or e in P["ans"], f"{at}: {e} と {P['ans']}") for e in ends]
    for lv in ("build", "write"):
        if P.get("ans") and P.get(lv) and "ans" in P[lv][-1] and P[lv][-1]["kind"] == P.get("kind"): test(P[lv][-1]["ans"] == P["ans"], f"{at}: {lv} の答えがちがう")

    # 解説の最後に出る答え
    if P.get("kind") in ("num", "tuple", "ineq", "union", "square"):
        w = re.findall(r"\([-\d]+,[-\d]+\)", P["why"]) if P["kind"] == "tuple" else None
        test(w[-1] == P["ans"] if w else re.search(r"(?<![\d/√])" + re.escape(P["ans"]) + r"(?![\d/])", P["why"].replace(" ", "")), f"{at}: 解説に答え {P['ans']} がない")
    # 同じ文のあとの空らんは、どの段階でも同じ答え
    seen = {}
    for s in steps(P):
        if "fill" in s:
            head = ""
            for m in re.finditer(r"([^\[\]]*)\[([^\[\]]*)\]", s["fill"].replace("$", "")):
                head = (head + m[1]).split("、")[-1]; test(seen.setdefault(head, m[2]) == m[2] or re.search(r"\]\$?[√/]", s["fill"]) or any(re.search(r"\]\$?[√/]", t.get("fill", "")) for t in steps(P)) or s.get("any") or head in ("x=", ""), f"{at}: 空らん {head} {m[2]}"); head += m[2]

# 図。曲線の式、点の位置、ふだの座標が合っているか
def parts(F): return [p for g in [F.get("base", [])] + F.get("add", []) for p in g]
def curve(c): return sum(sp.nsimplify(v) * x ** (len(c) - 1 - i) for i, v in enumerate(c))

# 三角形の図。辺の長さのふだが図の長さと、角のふだが図の角と合っているか
import math
for key in [k for k in D if k[0] == "3"]:
    for k, P in enumerate([D[key]["demo"]] + D[key]["set"] + [D[key]["real"]]):
        F = P["fig"]; at = f"{key} 図{k}"
        if F["k"] != "pic": continue
        tri = [p[1] for p in parts(F) if p[0] == "line" and p[2].get("close") and len(p[1]) == 3]; rate = []
        for p in parts(F):
            if p[0] == "txt" and tri and re.search(r"\d", p[3]):
                v = float(S(re.sub(r" m$|^a=", "", p[3]))); t = tri[0]; d, long = min((math.dist(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), p[1:3]), math.dist(a, b)) for a, b in zip(t, t[1:] + t[:1])); rate.append(long / v)
            if p[0] == "arc" and re.search(r"\d", str(p[6])): test(abs(p[5] - p[4] - float(p[6].rstrip("°"))) < 3.1, f"{at}: 角 {p}")
            if p[0] == "pt" and len(p) > 3 and p[3].endswith("°"): test(abs(math.degrees(math.atan2(126 - p[2], p[1] - 150)) - float(p[3][:-1])) < .5, f"{at}: 点 {p}")
            if p[0] == "pt" and len(p) > 3 and "," in p[3]: u, v = (float(S(q)) for q in p[3].strip("()").split(",")); test(abs(math.atan2(v, u) - math.atan2(126 - p[2], p[1] - 150)) < .01, f"{at}: 点 {p}")
        if rate: test(max(rate) / min(rate) < 1.03, f"{at}: 辺の比 {[round(q, 1) for q in rate]}")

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
# ===== 惑星1: 集合と論証。集合は、条件から数え上げる。命題の真偽は、小さい数を全部ためす =====
if "1-0" in D:
    div = lambda m: [v for v in range(1, m + 1) if m % v == 0]; N = range(1, 101); show = lambda v: "{" + ",".join(map(str, sorted(set(v)))) + "}"; group = lambda t: set(re.findall(r"-?\d+", t)); same_set = lambda t, v: sorted(re.findall(r"-?\d+", plain(t)), key=int) == [str(q) for q in sorted(set(v))]
    U9 = range(1, 10); m3, m4 = {v for v in N if v % 3 == 0}, {v for v in N if v % 4 == 0}
    SETS = {("1-0", 0): div(16), ("1-0", 1): [v for v in range(1, 21) if v % 6 == 0], ("1-0", 2): [v for v in (5, 8, 12, 16) if v in div(24)], ("1-0", 3): [3 * v + 1 for v in range(0, 4)], ("1-0", 4): [v * v for v in range(-2, 3)],
            ("1-1", 1): {1, 2, 4, 7} & {2, 3, 7, 8}, ("1-1", 2): {1, 3, 5, 9} | {3, 4, 5}, ("1-1", 3): set(U9) - {2, 3, 6, 9}, ("1-2", 2): [v for v in range(1, 11) if v % 3 == 0 and v % 6]}
    for (key, k), v in SETS.items():
        P = drill(key)[k]; at = f"{key} {k + 1}問目"
        for s in [P] + steps(P):
            if s.get("kind") == "set": test(same_set(s["ans"], v), f"{at}: {s['ans']} {show(v)}")
            if s.get("list"): test({int(q) for q in s["parts"]} >= set(v) and len(set(s["parts"])) == len(s["parts"]), f"{at}: 部品")
            if "pick" in s and s["pick"][0].startswith("$\\{"): test([same_set(o, v) for o in s["pick"]] == [True] + [False] * (len(s["pick"]) - 1), f"{at}: 選択肢")
        w = re.findall(r"\\\{([^}]*)\\\}", P["why"]);  test(not w or same_set(w[-1], v), f"{at}: 解説")
    def fill_is(key, k, want):
        got = [nums(s) for s in steps(drill(key)[k]) if "fill" in s]; test(got == [[str(q) for q in w] for w in want], f"{key} {k + 1}問目: 空らん {got}")
    fill_is("1-0", 0, [[16 // 2, 16 // 4]]); fill_is("1-0", 1, [[12, 18]]); fill_is("1-0", 2, [[24 // 8, 24 // 12]]); fill_is("1-0", 3, [[1, 4, 7, 10]]); fill_is("1-0", 4, [[4, 1, 0, 1, 4]])
    d30 = div(30); fill_is("1-0", 5, [[6, 15], [30 // 2, 30 // 3, 30 // 5], [15], [15]]); P = drill("1-0")[5]; test([v for v in (12, 20, 15, 25) if v in d30] == [15] and same_set(P["write"][0]["ans"], d30) and same_set(P["write"][0]["line"].split("=")[1], d30) and [int(v) for v in re.findall(r"\d+", P["steps"][0]["fill"])] == d30, "入港")
    A, B = {1, 3, 4, 6}, {3, 5, 6}; g = D["1-1"]["demo"]["fig"]["add"]; test(group(g[0]["put"]["ab"]) == {str(v) for v in A & B} and group(g[1]["put"]["a"]) == {str(v) for v in A - B} and group(g[1]["put"]["b"]) == {str(v) for v in B - A}, "例題 1-1")
    for k, A, B in ((1, {1, 2, 4, 7}, {2, 3, 7, 8}), (2, {1, 3, 5, 9}, {3, 4, 5})):
        p = {}; [p.update(g.get("put", {})) for g in drill("1-1")[k]["fig"]["add"]]; test(all(group(p[n]) == {str(v) for v in w} for n, w in (("ab", A & B), ("a", A - B), ("b", B - A))) and f"{{{','.join(map(str, sorted(A)))}}}" in drill("1-1")[k]["q"].replace("\\", "") and f"{{{','.join(map(str, sorted(B)))}}}" in drill("1-1")[k]["q"].replace("\\", ""), f"1-1 図{k}")
    for s in steps(drill("1-1")[0]): test([group(o) <= group("1 2 4 8") for o in s["pick"]] == [True, False, False, False], "部分集合")
    fill_is("1-1", 2, [[5]]); fill_is("1-1", 3, [[5]]); F = drill("1-1")[3]["fig"]; test(group(F["add"][0]["put"]["o"]) == {"1", "4", "5", "7", "8"} and group(F["base"]["a"]) == {"2", "3", "6", "9"}, "補集合の図")
    fill_is("1-1", 4, [[18 + 13 - 5]] * 3); p = drill("1-1")[4]["fig"]; test(p["add"][0]["put"] == {"a": str(18 - 5), "b": str(13 - 5)} and p["base"]["ab"] == "5", "個数の図")
    both = len(m3 & m4); fill_is("1-1", 5, [[len(m3), len(m4)], [both], [len(m3), len(m4), both], [len(m3 | m4)], [len(m3 | m4)]]); p = drill("1-1")[5]["fig"]["add"]; test(p[0]["put"]["ab"] == str(both) and p[1]["put"] == {"a": str(len(m3 - m4)), "b": str(len(m4 - m3))}, "倍数の図")
    fill_is("1-1", 6, [[35], [5], [5]]); test(40 - (25 + 22 - 12) == 5 == int(drill("1-1")[6]["ans"]), "避難所")
    for k in (4, 5, 6):
        P = drill("1-1")[k]; good = {4: (26,), 5: (50,), 6: (35, 5)}[k]
        for s in steps(P):
            if s.get("kind") == "value": test(S(s["ans"]) in good, f"1-1 {k + 1} {s['ans']}")
            if "pick" in s and re.search(r"\d", s["pick"][0]): test([S(re.sub(r"=.*|（個）|（人）", "", o)) in good for o in s["pick"]] == [True] + [False] * (len(s["pick"]) - 1), f"1-1 {k + 1} {s['pick']}")
    R = [sp.Rational(v, 2) for v in range(-60, 61)]; every = lambda p, q, xs=R: all(q(v) for v in xs if p(v)); two = [(u, v) for u in R[::3] for v in R[::3]]
    cond = lambda p, q, xs=R: {(1, 1): "必要十分", (1, 0): "十分", (0, 1): "必要", (0, 0): "×"}[every(p, q, xs), every(q, p, xs)]
    top = lambda key, k: [s["pick"][0] for lv in ("steps", "build", "write") for s in [drill(key)[k][lv][-1]]]
    test(not every(lambda v: v > 3, lambda v: v > 5) and 3 < 4 <= 5, "例題 1-2"); test(every(lambda v: v == -3, lambda v: v * v == 9) and top("1-2", 0) == ["真"] * 3, "1-2 1"); fill_is("1-2", 0, [[9]])
    c = [v for v in R if v * v == 25 and v != 5]; test(c == [-5] and drill("1-2")[1]["ans"] == "-5", "1-2 2"); fill_is("1-2", 1, [[-5]] * 3); fill_is("1-2", 2, [[9], [6]])
    test(top("1-2", 3) == ["十分"] * 3 and top("1-2", 4) == [cond(lambda v: v > 2, lambda v: v > 7)] * 3 and top("1-2", 5) == [cond(lambda t: t[0] == t[1], lambda t: t[0] + 3 == t[1] + 3, two)] * 3, "必要と十分")
    test(not every(lambda v: v % 4 == 0, lambda v: v % 8 == 0, N) and min(v for v in N if v % 4 == 0 and v % 8) == 4, "1-3 1"); fill_is("1-3", 0, [[4]]); test([v for v in R if v != 5 and v * v == 25] == [-5], "1-3 2"); fill_is("1-3", 1, [[-5]])
    P = drill("1-3")[2]; test(all((v > 1) != (v <= 1) and (v > 6) != (v <= 6) for v in R) and [s["ans"] for s in steps(P) if "ans" in s] == ["x≦1", "x≦6"] * 2 and every(lambda v: v <= 1, lambda v: v <= 6), "1-3 3")
    neg = lambda t: not (t[0] > 0 and t[1] > 0); test(all(neg(t) == (t[0] <= 0 or t[1] <= 0) for t in two) and any(neg(t) != (t[0] <= 0 and t[1] <= 0) for t in two) and any(neg(t) != (t[0] < 0 or t[1] < 0) for t in two) and set(top("1-3", 3)) == {"$x≦0$ または $y≦0$"}, "1-3 4")
    fill_is("1-3", 4, [[0], [0]]); test([v for v in R if 2 * v == 3 * v] == [0] and drill("1-3")[4]["ans"] == "0", "1-3 5"); k_ = NS["k"]
    for s in steps(drill("1-3")[5]):
        if "ans" in s: test(sp.expand(S(s["ans"]) - (2 * k_ + 1) ** 2) == 0, f"1-3 6 {s['ans']}")
        for t in [s["line"].strip("$").replace("n²", "").strip("=")] if "line" in s else []: test(sp.expand(S(t) - (2 * k_ + 1) ** 2) == 0, f"1-3 6 {t}")
        if "pick" in s and s["pick"][0].startswith("$") and "k" in s["pick"][0] and "と書ける" not in s["pick"][0]: test([sp.expand(S(o) - (2 * k_ + 1) ** 2) == 0 for o in s["pick"]] == [True, False, False], f"1-3 6 {s['pick']}")
    test(sp.expand(S("4k²+4k+1") - (2 * k_ + 1) ** 2) == 0 and drill("1-3")[5]["fig"]["add"][0]["put"][0][2] == "4k²+4k+1", "1-3 6 図")
    a_, b_ = NS["a"], NS["b"]
    for k, l, m in ((1, 4 * a_ + 10 * b_, 31), (5, 6 * a_ + 9 * b_, 100)):
        P = drill("1-4")[k]; test(m % sp.gcd(*[l.coeff(v) for v in (a_, b_)]) != 0, f"1-4 {k + 1} 矛盾"); [test(sp.expand(S(s["ans"]) - l) == 0, f"1-4 {k + 1} {s['ans']}") for s in steps(P) if s.get("kind") == "factor"]
    fill_is("1-4", 1, [[2, 5]]); fill_is("1-4", 5, [[2, 3], [100 - 99]]); fill_is("1-4", 3, [[10], [10, 10], [10, 10]]); fill_is("1-4", 4, [[5], [5, 2], [5, 2]])
    r_ = NS["r"]
    for k, l in ((2, r_ - 3), (4, (r_ ** 2 - 5) / 2)):
        for s in steps(drill("1-4")[k]):
            if "ans" in s: test(sp.expand(S(s["ans"]) - l) == 0, f"1-4 {k + 1} {s['ans']}")
            if "line" in s and re.match(r"\$√\d=", s["line"]): test(sp.expand(S(s["line"][1:-1].split("=")[1]) - l) == 0, f"1-4 {k + 1} {s['line']}")
            if "pick" in s and "r" in s["pick"][0]: test([sp.expand(S(o) - l) == 0 for o in s["pick"]] == [True, False, False], f"1-4 {k + 1} {s['pick']}")
    test(sp.expand((sp.sqrt(2) + sp.sqrt(3)) ** 2) == 5 + 2 * sp.sqrt(6), "1-4 5")
    for s in steps(drill("1-4")[4]):
        if s.get("line", "").endswith("=r²$"): test(S(s["line"][1:-4]) == 5 + 2 * sp.sqrt(6), s["line"])
    ok = lambda t: t[0] <= 5 and t[1] <= 5; test(all(ok(t) == (not (t[0] > 5 or t[1] > 5)) for t in two) and all(t[0] + t[1] <= 10 for t in two if ok(t)), "1-4 4")
# 図の文字、途中の式、解説に出る数が、その問題のほかの所にも出ているか(1か所だけの書きまちがいを見つける)
def words(F):
    for g in [F] + F.get("add", []):
        for r in g.get("rows", []): yield from r
        for c in g.get("put", []) if isinstance(g, dict) and isinstance(g.get("put", []), list) else g["put"].values(): yield c[2] if isinstance(c, list) else c
        yield from (g.get("base") or {}).values() if isinstance(g, dict) and isinstance(g.get("base"), dict) else []
def labels(F): return [p[3] for p in parts(F) if p[0] in ("txt", "pt") and len(p) > 3] if F["k"] == "pic" else [w for w in words(F) if isinstance(w, str)] if F["k"] in ("table", "venn") else []
NUM = lambda t: re.findall(r"\d+(?:\.\d+)?", t)
for key in [k for k in D if k[0] in "14"]:
    for k, P in enumerate(drill(key)):
        text = [P["q"], P.get("ex", ""), P["why"]] + [t for s in steps(P) for t in [s["ask"], s.get("line", ""), s.get("fill", ""), s.get("ans", ""), s.get("tip", "")] + s.get("pick", [])[:1] + s.get("say", [])]; every_num = [q for t in text for q in NUM(t)]
        for t in labels(P["fig"]) if (key, k) not in (("1-1", 4), ("1-1", 5)) else []: test(all(q in every_num for q in NUM(t)), f"{key} {k + 1}問目: 図の「{t}」の数が、問題に出てこない")
        for t in [P["why"]] + [s["line"] for s in steps(P) if "line" in s]: test(all(every_num.count(q) + sum(NUM(w).count(q) for w in labels(P["fig"])) > NUM(t).count(q) for q in NUM(t) if q != "1"), f"{key} {k + 1}問目: 「{t[:60]}」だけに出てくる数がある {[q for q in NUM(t) if every_num.count(q) <= NUM(t).count(q)]}")
#--NEXT--

if "-v" in sys.argv: print("\n".join(sorted(skipped)))
print(f"確かめた数 {n}、読めなかった式 {len(skipped)}、合わないもの {len(bad)}"); [print(" ", m) for m in bad[:40]]; sys.exit(bool(bad))
