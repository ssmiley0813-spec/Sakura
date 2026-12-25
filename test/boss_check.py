"""ボス戦の作戦の問題の検算。node test/boss.test.js 300 /tmp/boss.json のあとに python3 test/boss_check.py /tmp/boss.json
画面に出る文字(場面の説明と式)だけから、いちばん効く手を計算し直して、boss-1.js と boss-2.js の best とくらべる。計算のしかたは、作り方とは別にする(総当たり、数値で解く)。
とちゅうの式と解説は、= でつないだ左右が等しいかを、数を代入して確かめる。"""
import json, sys, re, math, itertools, statistics
from fractions import Fraction as Fr
from math import comb, gcd, sqrt, log10
P = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "/tmp/boss.json"))
SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹"
def conv(s):
    s = s.replace("−", "-").replace("\\{", "{").replace("\\}", "}")
    s = re.sub(r"\\log_\{(\d+)\}\\frac\{(\d+)\}\{(\d+)\}", r"(LG(\2/\3)/LG(\1))", s); s = re.sub(r"\\log_\{(\d+)\}\(([^()]*)\)", r"(LG(\2)/LG(\1))", s); s = re.sub(r"\\log_\{(\d+)\}(\d+)\^\{(\w+)\}", r"(LG(\2**\3)/LG(\1))", s); s = re.sub(r"\\log_\{(\d+)\}(\d+)", r"(LG(\2)/LG(\1))", s)
    s = re.sub(r"_\{(\d+)\}C_\{(\d+)\}", r"CB(\1,\2)", s)
    for _ in range(4):
        s = re.sub(r"\\sqrt\{([^{}]*)\}", r"SQ(\1)", s); s = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", s); s = re.sub(r"\^\{([^{}]*)\}", r"**(\1)", s)
    s = re.sub("[" + SUP + "]+", lambda m: "**" + "".join(str(SUP.index(c)) for c in m[0]), s)
    s = re.sub(r"\\(sin|cos|tan)\(([^()]*)°\)", r"\1D(\2)", s); s = re.sub(r"\\(sin|cos|tan)(\d+|θ)°?", r"\1D(\2)", s); s = re.sub(r"\\(sin|cos|tan)(\(.*?\)\)?|π)", lambda m: f"{m[1]}R({m[2]})", s); s = re.sub(r"\|([^|]*)\|", r"AB(\1)", s)
    s = s.replace("°", "").replace("×", "*").replace("÷", "/").replace("π", "PI").replace("θ", "th")
    T = re.findall(r"\d+(?:\.\d+)?|LG|SQ|AB|CB|PI|(?:sin|cos|tan)[DR]|th|[a-zA-Z]|\*\*|[-+*/(),]|.", s); out = []; prev = ""
    for t in T:
        if t == " ": continue
        val = re.match(r"[\w]", t); 
        if prev and (re.match(r"[\w)]$|\d|th$|PI$", prev) and not re.match(r"(LG|SQ|AB|CB|sinD|cosD|tanD|sinR|cosR|tanR)$", prev)) and (val or t == "("): out.append("*")
        out.append(f"Fr('{t}')" if t[0].isdigit() else t); prev = t
    return "".join(out)
D = math.pi / 180
G = dict(Fr=Fr, LG=lambda x: math.log(x), SQ=lambda x: math.sqrt(x), AB=abs, CB=lambda n, r: comb(int(n), int(r)), PI=math.pi, sinD=lambda x: math.sin(x * D), cosD=lambda x: math.cos(x * D), tanD=lambda x: math.tan(x * D), sinR=math.sin, cosR=math.cos, tanR=math.tan)
CC = {}
def E(s, **v):
    if s not in CC: CC[s] = compile(conv(s), s, "eval")
    return eval(CC[s], {**G, **v})
def m(rx, s): r = re.search(rx, s); assert r, f"読めない {rx} | {s}"; return r.groups()
I = lambda s: [int(x) for x in re.findall(r"-?\d+", s.replace("−", "-"))]
def rng(q): c = q["ctl"]; return range(c["min"], c["max"] + 1, c["step"])
def arg(q, f): l = list(rng(q)); v = [f(x) for x in l]; t = max(v); return [x for x, y in zip(l, v) if y > t - 1e-9]
def least(q, ok): return [next(x for x in rng(q) if ok(x))]
def pick(q, f): o = q["ctl"]["opts"]; v = [f(x) for x in o]; t = max(v); return [i for i, y in enumerate(v) if y == t]
C = {}
def of(k):
    def d(f): C[k] = f; return f
    return d
def lines(q): return " ".join(q["show"])
@of("0-1")
def _(q): e = m(r"\$(.*)\$", lines(q))[0]; return pick(q, lambda o: all(E(m(r"\$(.*)\$", o)[0], x=Fr(x)) == E(e, x=Fr(x)) for x in (-3, 2, 7)))
@of("0-2")
def _(q): e = m(r"D=([^$]*)", lines(q))[0]; return [x for x in rng(q) if E(e, x=x) == 0]
@of("0-4")
def _(q): e, L = m(r"合計 \$([^$]*)\$.*限界は \$(\d+)", lines(q)); return [max(x for x in rng(q) if E(e, x=x) <= int(L))]
@of("1-0")
def _(q): N, k = map(int, m(r"は (\d+) の正の約数.*は (\d+) の倍数", lines(q))); return pick(q, lambda o: I(o)[0] in {d for d in range(1, N + 1) if N % d == 0} & set(range(k, 999, k)))
@of("1-1")
def _(q): T, a, b, c = I(lines(q)); s = [(i < a, a - c <= i < a - c + b) for i in range(T)]; assert sum(x and y for x, y in s) == c; return [sum(not x and not y for x, y in s)]
@of("1-3")
def _(q):
    then = m(r"モヤリーがいるならば、(.*)」", lines(q))[0]; pair = {"灯りが消える": "灯りが消えている", "鳥がだまる": "鳥がだまっている", "水がこおる": "水がこおっている", "ラジオがザーザー鳴る": "ラジオがザーザー鳴っている"}; return pick(q, lambda o: o.split("：")[1] == pair[then])
@of("2-2")
def _(q): e = m(r"A=([^$]*)", lines(q))[0]; assert max(E(e, x=Fr(i, 20)) for i in range(0, 201)) == E(e, x=q["best"]) == q["top"]; return arg(q, lambda x: E(e, x=x))
@of("2-3")
def _(q): e = m(r"y=([^$]*)", lines(q))[0]; return [x for x in rng(q) if E(e, x=x) == 0]
@of("2-4")
def _(q):
    e = m(r"B=([^$]*)", lines(q))[0]; X = [Fr(i, 4) for i in range(-40, 100)]; good = {x for x in X if E(e, x=x) <= 0}
    def inside(o, x):
        for t in re.findall(r"\$([^$]*)\$", o):
            p = t.split("≦"); v = [x if y == "x" else int(y) for y in p]
            if all(a <= b for a, b in zip(v, v[1:])): return True
        return False
    return pick(q, lambda o: {x for x in X if inside(o, x)} == good)
@of("3-0")
def _(q): d, n, w = map(int, m(r"\$(\d+)\$ m.*frac\{(\d+)\}\{(\d+)\}", lines(q))); return [round(d * math.tan(math.atan2(n, w)), 6)]
@of("3-3")
def _(q): a, b, t = map(int, m(r"AB=(\d+)\$.*AC=(\d+)\$.*A=(\d+)°", lines(q))); return [round(abs(a - b * complex(math.cos(t * D), math.sin(t * D))), 6)]
@of("3-4")
def _(q): a, b = map(int, m(r"\$(\d+)\$ m と \$(\d+)\$", lines(q))); return pick(q, lambda o: round(abs((a * complex(1, 0) * (b * complex(math.cos(I(o)[0] * D), -math.sin(I(o)[0] * D)))).imag) / 2, 6))
@of("4-1")
def _(q): return [statistics.median(I(lines(q)))]
@of("4-2")
def _(q): return pick(q, lambda o: -statistics.pstdev(I(next(s for s in q["show"] if s.startswith(o)))))
@of("4-3")
def _(q): return pick(q, lambda o: abs(float(m(r"\$(-?[\d.]+)\$", next(s for s in q["show"] if s.startswith(o)))[0])))
@of("5-0")
def _(q):
    if "AM=" in lines(q): M = int(m(r"AM=(\d+)", lines(q))[0]); A, B, Cc = (0, M), (-5, 0), (5, 0); g = Fr(A[1] + B[1] + Cc[1], 3); return [M - g]
    c, b, a = map(int, m(r"AB=(\d+)\$.*AC=(\d+)\$.*BC=(\d+)", lines(q))); assert a < b + c and b < a + c and c < a + b; x = (a * a + c * c - b * b) / (2 * a); y = sqrt(c * c - x * x); ux, uy = -x / c, -y / c; vx, vy = (a - x) / b, -y / b; return [round(x + (ux + vx) * y / -(uy + vy), 6)]
@of("5-2")
def _(q):
    a = I(m(r"\$([^$]*°)\$", lines(q))[0].split("=")[-1])[0]; ang = lambda p, r, s: abs(math.degrees(math.acos(max(-1, min(1, ((p[0]-r[0])*(s[0]-r[0])+(p[1]-r[1])*(s[1]-r[1]))/math.dist(p, r)/math.dist(s, r))))))
    c = lambda t: (math.cos(t * D), math.sin(t * D)); central = 2 * a if "∠A" in lines(q) else a; B, Dd = c(0), c(central); far = c(central + (360 - central) / 3) if "∠A" not in lines(q) else c(central / 3); return [round(ang(B, far, Dd), 6)]
@of("5-3")
def _(q): a, b, c = map(int, re.findall(r"P[ABC]=(\d+)", lines(q))); return [d for d in rng(q) if a * b == c * d]
@of("6-1")
def _(q): n, r = map(int, m(r"(\d+)[人個]から (\d+)", lines(q))); return [sum(1 for _ in itertools.combinations(range(n), r))]
@of("6-2")
def _(q):
    def cnt(o):
        n = I(o); f = (lambda a, b: a == b) if "同じ" in o else (lambda a, b: abs(a - b) == n[0]) if "差" in o else (lambda a, b: a + b >= n[0]) if "以上" in o else (lambda a, b: a + b <= n[0]) if "以下" in o else (lambda a, b: a + b == n[0])
        c = sum(f(a, b) for a in range(1, 7) for b in range(1, 7)); assert f"「{o}」は {c}通り" in q["plan"]["why"], (o, c); return c
    return pick(q, cnt)
@of("6-4")
def _(q):
    def ex(o): n, d, x, y = map(int, m(r"frac\{(\d+)\}\{(\d+)\}\$ で強さ (\d+)、はずれると (\d+)", next(s for s in q["show"] if s.startswith(o)))); e = Fr(n, d) * x + (1 - Fr(n, d)) * y; assert f"{o}が {e}" in q["plan"]["why"]; return e
    return pick(q, ex)
@of("7-0")
def _(q): a, b = map(int, m(r"(\d+)分ごと、2枚目は (\d+)分", lines(q))); return [t for t in rng(q) if t % a == 0 and t % b == 0]
@of("7-1")
def _(q): a, b = I(lines(q)); return [max(t for t in rng(q) if a % t == 0 and b % t == 0)]
@of("7-2")
def _(q): n = I(m(r"送る数は (\d+)", lines(q))[0])[0]; assert int(q["plan"]["ans"], 2) == n; return [n]
@of("8-2")
def _(q): e = m(r"D=([^$]*)", lines(q))[0]; k = int(m(r"\$(\d+)-D", lines(q))[0]); assert min(float(E(e, x=Fr(i, 50))) for i in range(5, 700)) >= float(E(e, x=q["best"])) and k - E(e, x=q["best"]) == q["top"]; return arg(q, lambda x: -E(e, x=x))
@of("8-3")
def _(q): e = m(r"方程式 \$([^=]*)=0", lines(q))[0]; return least(q, lambda k: min(E(e, x=Fr(i, 2), k=k) for i in range(-40, 41)) > 0)
@of("8-4")
def _(q): e = m(r"P=([^$]*)", lines(q))[0]; r = [x for x in range(-60, 61) if E(e, x=x) == 0]; assert len(r) == 1; return r
@of("9-0")
def _(q):
    s = lines(q); ax, ay = map(int, m(r"A\((-?\d+),(-?\d+)\)", s)); bx, by = map(int, m(r"B\((-?\d+),(-?\d+)\)", s)); a, b = map(int, m(r"\$(\d+):(\d+)\$", s)); t = Fr(a, a + b); return pick(q, lambda o: I(o) == [ax + t * (bx - ax), ay + t * (by - ay)])
@of("9-1")
def _(q):
    s = lines(q); e = m(r"通り道 \$([^=]*)=0", s)[0]; x0, y0 = map(int, m(r"点 \$\((\d+),(\d+)\)", s)); c = E(e, x=0, y=0); a, b = E(e, x=1, y=0) - c, E(e, x=0, y=1) - c
    f = lambda x: math.hypot(x - x0, float((-c - a * x) / b) - y0); lo, hi = -200., 200.
    for _ in range(200): u, v = lo + (hi - lo) / 3, hi - (hi - lo) / 3; lo, hi = (lo, v) if f(u) < f(v) else (u, hi)
    return [round(f(lo), 6)]
@of("9-4")
def _(q): a, b, k = map(int, m(r"≦(\d+)\$.*≦(\d+)\$.*A=(\d+)", lines(q))); p = [(x, y) for x in range(11) for y in range(11) if x + 2 * y <= a and 2 * x + y <= b]; t = max(x + y for x, y in p); assert k * t == q["top"]; return [list(z) for z in p if sum(z) == t]
@of("10-1")
def _(q): a = int(m(r"frac\{1\}\{(\d+)\^", lines(q))[0]); M = int(m(r"frac\{1\}\{(\d+)\}", lines(q))[0]); return least(q, lambda n: Fr(1, a ** n) <= Fr(1, M))
@of("10-2")
def _(q): return [round(float(E(m(r"\$(.*)\$", lines(q))[0])), 6)]
@of("10-3")
def _(q): a = int(m(r"\$(\d)\^", lines(q))[0]); k = int(m(r"10\^\{(\d+)\}", q["tell"])[0]); return least(q, lambda n: a ** n > 10 ** k)
@of("11-1")
def _(q): e = m(r"A=([^$]*)", lines(q))[0]; assert max(E(e, t=i / 20) for i in range(241)) < q["top"] + 1e-6; return arg(q, lambda t: E(e, t=t))
@of("11-2")
def _(q): e = m(r"A=([^$]*)", lines(q))[0]; assert max(E(e, th=i) for i in range(181)) < q["top"] + 1e-6; return arg(q, lambda t: E(e, th=t))
@of("11-3")
def _(q): e = m(r"D=([^$]*)", lines(q))[0]; k = int(m(r"\$(\d+)-D", lines(q))[0]); assert max(k - E(e, th=i) for i in range(360)) < q["top"] + 1e-6; return arg(q, lambda t: -E(e, th=t))
@of("12-0")
def _(q): e = m(r"長さ \$([^$]*)\$", lines(q))[0]; v = int(m(r"速さが \$(\d+)\$", lines(q))[0]); return [t for t in rng(q) if (E(e, t=t + Fr(1, 1000)) - E(e, t=t - Fr(1, 1000))) * 500 == v]
@of("12-2")
def _(q): e = m(r"A=([^$]*)", lines(q))[0]; assert max(E(e, x=Fr(i, 20)) for i in range(q["ctl"]["max"] * 20 + 1)) == q["top"]; return arg(q, lambda x: E(e, x=x))
@of("12-3")
def _(q): e = m(r"1時間に \$([^$]*)\$", lines(q))[0]; T = int(m(r"はじめの \$(\d+)\$", lines(q))[0]); f = lambda t: E(e, t=Fr(t)); return [Fr(T, 6) * (f(0) + 4 * f(Fr(T, 2)) + f(T))]
@of("13-0")
def _(q): a = I(m(r"：\$([^$]*)\$", lines(q))[0]); d = a[1] - a[0]; assert a[2] - a[1] == d; return arg(q, lambda n: sum(a[0] + d * i for i in range(n)))
@of("13-1")
def _(q): a = I(m(r"人数 \$([^$]*)\$", lines(q))[0]); r = a[1] // a[0]; T = int(m(r"を (\d+) 人以上", lines(q))[0]); return least(q, lambda n: sum(a[0] * r ** i for i in range(n)) >= T)
@of("13-3")
def _(q):
    a = float(m(r"a_\{1\}=(\d+)", lines(q))[0]); u, v, c = map(int, m(r"frac\{(\d+)\}\{(\d+)\}a_\{n\}\+(\d+)", lines(q)))
    for _ in range(400): a = a * u / v + c
    return [round(a, 6)]
@of("14-1")
def _(q): n, a, b = map(int, m(r"B\((\d+),\\frac\{(\d+)\}\{(\d+)\}", lines(q))); p = Fr(a, b); return [sum(k * comb(n, k) * p ** k * (1 - p) ** (n - k) for k in range(n + 1))]
@of("14-2")
def _(q):
    mu, s = map(int, m(r"平均 (\d+) g、標準偏差 (\d+)", lines(q))); Phi = lambda z: (1 + math.erf(z / sqrt(2))) / 2
    def f(o): a, b = I(o)[:2]; p = Phi((b - mu) / s) - Phi((a - mu) / s); return -(b - a) if p >= .95 else -999
    return pick(q, f)
@of("14-3")
def _(q): s = int(m(r"標準偏差は \$(\d+)", lines(q))[0]); e = int(m(r"\$(\d+)\$ 以下", lines(q))[0]); return least(q, lambda n: s / sqrt(n) <= e + 1e-12)
@of("15-0")
def _(q): a, b, c, d = I(lines(q)); return [t for t in rng(q) if a + b * t == c + d * t]
@of("15-2")
def _(q): a, b, c, d, e = I(lines(q)); return [b + Fr(d - b, c - a) * (e - a)]
@of("15-3")
def _(q):
    p, r = I(lines(q)); x = 50.
    for _ in range(3000): x = x - x * p / 100 + (100 - x) * r / 100
    return [round(x, 6)]
# とちゅうの式。= でつないだ所のうち、文字のそろっている所だけを、数を代入してくらべる
VARS = set("xyktncT") | {"th"}; seen = skipped = 0; ng = {}
def free(s): return {t for t in re.findall(r"th|[a-zA-Z]+", re.sub(r"\\[a-z]+|LG|SQ", "", s.replace("θ", "th"))) if t in VARS}
def chains(t):
    t = re.sub(r"(\d+):(\d+)", r"(\1/\2)", re.sub(r"\[([^\]]*)\]", r"\1", t).replace("$", "")).replace(":", "/"); return [c for c in re.split(r"[ぁ-んァ-ヶ一-龥、。，「」（）？：\s]+|≧|≦|<|>|より", t) if "=" in c]
def check(key, t):
    global seen, skipped
    for c in chains(t):
        p = [x for x in c.split("=")]
        for a, b in zip(p, p[1:]):
            if not a or not b or free(a) != free(b) or re.search(r"a_|S_|∠|[ABCDPSMGE]", a + b) or "'" in a or "np" in a or "\\tanθ" in a or (key == "15-0" and free(a)): skipped += 1; continue
            if free(a) and re.search(r"方程式|解|なので.*c=|c=", t) and "c" in free(a): skipped += 1; continue
            try:
                for v in (Fr(3, 7), Fr(5, 2), Fr(11, 3)):
                    A, B = (E(z, x=v, y=v + 1, k=v, t=v, n=2, c=v, th=float(v) * 20) for z in (a, b))
                    if abs(float(A) - float(B)) > 1e-6 * max(1, abs(float(B))): raise ValueError("ちがう")
                seen += 1
            except Exception as e: ng.setdefault((key, str(e)[:40]), []).append(c)
bad = 0; done = {}
for q in P:
    k = q["key"]
    try: got = C[k](q)
    except Exception as e: got = f"{type(e).__name__} {e}"
    best = q["best"] if isinstance(q["best"], list) and k != "9-4" else [q["best"]]
    if not isinstance(got, list) or len(got) != len(best) or any((x != y) if isinstance(x, list) else abs(float(x) - float(y)) > 1e-5 for x, y in zip(got, best)): bad += 1; print("NG", k, "best", best, "計算", got, q["show"]) if bad < 25 else 0
    a = q["plan"]["ans"]; done[k] = done.get(k, 0) + 1
    if q["plan"]["kind"] == "num" and k not in ("7-2",) and not (q["ctl"]["k"] == "pick") and [float(a)] != [float(b) for b in best]: bad += 1; print("NG 答え", k, a, best)
    if q["ctl"]["k"] == "pick" and q["plan"]["kind"] == "num" and a not in q["ctl"]["opts"][best[0]]: bad += 1; print("NG 札と答え", k, a)
    for s in [q["plan"]["why"]] + [y.get("fill") or (y.get("pick") or [""])[0] for z in ("steps", "build", "write") for y in q["plan"].get(z) or []]: check(k, s)
print(f"{len(done)}種類 {len(P)}場面 手のまちがい {bad}  途中の式 {seen}か所を確認、{skipped}か所は対象外")
for (k, e), l in ng.items(): print("式", k, e, len(l), l[:3])
sys.exit(bool(bad or ng))
