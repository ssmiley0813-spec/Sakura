"""再襲来の問題の検算。node test/raid.test.js 60 /tmp/raid.json のあとに python3 test/raid_check.py /tmp/raid.json
問題文の文字だけから答えを計算し直して、作り方(raid-*.js)が出した答えとくらべる。まちがいの選択肢が正解になっていないかも見る。
計算のしかたは、作り方とは別にする(数え上げ、数値で解く、代入して確かめる)。"""
import json, sys, re, math, itertools, statistics, collections
from fractions import Fraction as Fr
from math import comb, factorial, gcd, sqrt, pi, log
P = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "/tmp/raid.json"))
SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹"
def conv(s):
    s = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", s.replace("\\rm", "").replace("−", "-"))
    s = re.sub(r"(sin|cos|tan)(\d*θ)", r"\1(\2)", re.sub(r"\|([^|]*)\|", r"abs(\1)", s))
    T = re.findall(r"\d+(?:\.\d+)?|abs|sin|cos|tan|√\d+|√|[a-zA-Zα-ω]|ⁿ⁻¹|ⁿ|[" + SUP + r"]+|\^\{[^}]*\}|≦|≧|<|>|[-+×÷/=()]", s); out = []; prev = None
    for t in T:
        k = "v" if re.match(r"\d|√\d|[a-zA-Zα-ω]$", t) else "f" if t in ("abs", "sin", "cos", "tan", "√") else "p" if t[0] in "^ⁿ" + SUP else t
        if prev in ("v", "p", ")") and k in ("v", "f", "("): out.append("*")
        if t[0] == "√" and len(t) > 1: t = f"sqrt({t[1:]})"
        elif t == "√": t = "sqrt"
        elif t == "ⁿ⁻¹": t = "**(n-1)"
        elif t == "ⁿ": t = "**n"
        elif t[0] == "^": t = "**(" + conv(t[2:-1]) + ")"
        elif k == "p": t = "**" + "".join(str(SUP.index(c)) for c in t)
        elif t[0].isdigit(): t = f"N({t!r})"
        else: t = {"×": "*", "÷": "/", "≦": "<=", "≧": ">=", "=": "==", "π": "pi", "θ": "th"}.get(t, t)
        out.append(t); prev = k
    return "".join(out)
CACHE = {}
def E(s, **v):
    c = CACHE.get(s) or CACHE.setdefault(s, compile(conv(s), s, "eval"))
    return eval(c, {"N": Fr, "sqrt": lambda x: math.sqrt(x), "pi": pi, "sin": math.sin, "cos": math.cos, "tan": math.tan, "abs": abs, **v})
near = lambda a, b: abs(complex(a) - complex(b)) < 1e-7 * max(1, abs(complex(b)))
X = [Fr(-37, 10), Fr(-3, 2), Fr(-1, 3), Fr(2, 7), Fr(6, 5), Fr(33, 10), Fr(71, 9)]
ints = lambda s: [int(x) for x in re.findall(r"-?\d+", s)]
nums = lambda s: [Fr(x) for x in re.findall(r"-?\d+(?:\.\d+)?", s)]
pts = lambda s: [tuple(Fr(v) for v in m.split(",")) for m in re.findall(r"\((-?\d+(?:,-?\d+)+)\)", s)]
fracs = lambda s: [Fr(x) for x in re.findall(r"-?\d+/\d+", s)]
def m(rx, s): r = re.search(rx, s); assert r, f"読めない {rx} | {s}"; return r.groups()
def same_poly(a, b, v="x"): return all(near(E(a, **{v: x}), E(b, **{v: x})) for x in X)
def setof(s): return sorted(ints(s))
def holds(sys_, **v): return all(E(p, **v) if "=" in p or re.search("[<>≦≧]", p) else False for p in sys_.split("、"))
def region(s, x, any_=False): f = any if any_ else all; return f(chain(p, x) for p in s.split("、"))
def chain(p, x, v="x"):
    a = re.split("([<>≦≧=])", p); val = [E(t, **{v: x}) for t in a[::2]]
    return all({"<": l < r, ">": l > r, "≦": l <= r, "≧": l >= r, "=": near(l, r)}[o] for l, o, r in zip(val, a[1::2], val[1:]))
GRID = [Fr(k, 12) for k in range(-1500, 1501)]
def same_region(ans, test, grid=GRID, any_=False): return all(region(ans, x, any_) == bool(test(x)) for x in grid)
def bounds(s): # 範囲の答えの、端の数も試す点に入れる
    return GRID + [Fr(x) for x in re.findall(r"-?\d+(?:/\d+)?", s)]
simp_root = lambda s: all(int(n) % (k * k) for n in re.findall(r"√(\d+)", s) for k in range(2, 40)) # √の中が、これ以上小さくならない
def lowest(s): r = re.fullmatch(r"-?(\d+)/(\d+)", s); return not r or (gcd(int(r[1]), int(r[2])) == 1 and int(r[2]) > 1)
def f_of(p, name=r"[fP]"): return m(name + r"\(x\)=([^$]*)", p["q"] + "$" + "$".join(p.get("board") or []))[0]
def quad(s): s = re.sub(r"^y=|=0$|[<>≦≧]0$", "", s); c = E(s, x=Fr(0)); a = (E(s, x=Fr(1)) + E(s, x=Fr(-1))) / 2 - c; return a, E(s, x=Fr(1)) - a - c, c
def integ(f, a, b, n=20000): h = (b - a) / n; return h / 3 * sum((1 if i in (0, n) else 4 if i % 2 else 2) * f(a + i * h) for i in range(n + 1))
def circ(n): return {tuple(p) for p in itertools.permutations(range(n)) if p[0] == 0}
Phi = lambda z: (1 + math.erf(z / sqrt(2))) / 2
def seqf(s): return lambda n: E(s, n=n)
C = {}
def of(key):
    def d(f): C[key] = f; return f
    return d
num = lambda g: lambda p: near(E(p["ans"]), g(p)) and lowest(p["ans"])
root = lambda g: lambda p: near(E(p["ans"]), g(p)) and simp_root(p["ans"])

# ===== 数学Ⅰ =====
C["0-0#0"] = C["0-1#0"] = C["0-1#1"] = C["0-1#2"] = C["8-0#0"] = lambda p: same_poly(p["ex"], p["ans"]) and "(" not in p["ans"]
C["0-0#1"] = num(lambda p: sum(SUP.index(c) for c in p["ex"] if c in SUP))
C["0-2#0"] = C["0-2#1"] = C["0-2#2"] = C["8-0#1"] = lambda p: same_poly(p["ex"], p["ans"]) and p["ans"].count("(") >= 1
C["0-3#0"] = C["0-3#1"] = C["0-3#2"] = root(lambda p: E(p["ex"]))
C["0-4#0"] = C["0-4#1"] = lambda p: same_region(p["ans"], lambda x: chain(p["ex"], x), bounds(p["ans"]))
@of("0-4#2")
def _(p): a, b, c = ints(p["q"].replace("1箱", ""))[:3]; k = int(p["ans"]); return a + b * k <= c < a + b * (k + 1)
@of("1-0#0")
def _(p): n = ints(p["q"])[0]; return setof(p["ans"]) == [k for k in range(1, n + 1) if n % k == 0]
@of("1-0#1")
def _(p): n, k = ints(p["q"])[:2]; return setof(p["ans"]) == [v for v in range(1, n + 1) if v % k == 0]
@of("1-1#0")
def _(p): a, b = [set(ints(t)) for t in re.findall(r"\\\{([^}]*)\\\}", p["q"])]; return set(ints(p["ans"])) == (a | b if "A∪B$ を" in p["q"] else a & b)
@of("1-1#1")
def _(p):
    d = dict(re.findall(r"n\((A∩B|A∪B|A|B)\)=(\d+)", p["q"])); d = {k: int(v) for k, v in d.items()}
    return int(p["ans"]) == (d["A"] + d["B"] - d["A∩B"] if "A∪B" not in d else d["A"] + d["B"] - d["A∪B"])
@of("1-1#2")
def _(p): n = ints(p["q"])[1]; a = set(ints(m(r"\\\{([^}]*)\\\}", p["q"])[0])); return setof(p["ans"]) == [k for k in range(1, n + 1) if k not in a]
@of("1-2#0")
def _(p): a, b = m(r"「\$(.*?)\$ ならば \$(.*?)\$」", p["q"]); x = Fr(p["ans"]); return chain(a, x) and not chain(b, x)
def nec(a, b): s = [x for x in GRID if chain(a, x)]; t = [x for x in GRID if chain(b, x)]; S, T = set(s), set(t); return ("必要十分条件である" if S == T else "十分条件だが、必要条件ではない" if S < T else "必要条件だが、十分条件ではない" if S > T else "どちらでもない")
C["1-2#1"] = lambda p: p["ans"] == nec(*m(r"「\$(.*?)\$」は、「\$(.*?)\$」", p["q"]))
@of("1-3#0")
def _(p):
    a, b = m(r"「\$(.*?)\$ ならば \$(.*?)\$」", p["q"]); ok = lambda s: (lambda c, d: all(chain(c, x) != chain(b, x) and chain(d, x) != chain(a, x) for x in GRID))(*m(r"\$(.*?)\$ ならば \$(.*?)\$", s))
    return ok(p["ans"]) and not any(ok(n[0]) for n in p["ng"])
@of("1-3#1")
def _(p):
    rd = lambda s: m(r"\$(x[^$]*)\$ (かつ|または) \$(y[^$]*)\$", s); g = [Fr(k, 2) for k in range(-24, 25)]
    val = lambda s: (lambda a, o, b: [[(chain(a, x) and chain(b, y, "y")) if o == "かつ" else (chain(a, x) or chain(b, y, "y")) for y in g] for x in g])(*rd(s)); q = val(p["q"]); no = [[not v for v in r] for r in q]
    return val(p["ans"]) == no and not any(val(n[0]) == no for n in p["ng"])
C["1-4#0"] = lambda p: p["ans"] == m(r"「(\$.*?\$) は無理数", p["q"])[0] + " は有理数である"
@of("1-4#1")
def _(p): a, b, c = ints(m(r"\$(\d+a[^$]*)\$", p["q"])[0]); g = gcd(a, b); return g == int(p["ans"]) and c % g != 0
C["2-0#0"] = num(lambda p: E(f_of(p), x=ints(p["ex"])[0]))
@of("2-0#1")
def _(p): f, r = m(r"y=(.*)（(.*)）", p["ex"]); ys = [E(f, x=x) for x in bounds(r) if chain(r, x)]; g = bounds(p["ans"]) + ys; return same_region(p["ans"].replace("y", "x"), lambda y: min(ys) <= y <= max(ys), g)
@of("2-1#0")
def _(p): a, b, c = quad(p["ex"]); x, y = pts(p["ans"])[0]; return x == -b / 2 / a and y == E(p["ex"][2:], x=x)
C["2-1#1"] = lambda p: same_poly(p["ex"][2:], p["ans"]) and "(" in p["ans"]
@of("2-1#2")
def _(p): f = m(r"y=([^$]*)", p["q"])[0]; a, b = m(r"軸方向に \$(-?\d+)\$、.*?軸方向に \$(-?\d+)\$", p["q"]); return all(E(p["ans"], x=x) == E(f, x=x - int(a)) + int(b) for x in X)
@of("2-2#0")
def _(p): a, b, c = quad(p["ex"]); v = E(p["ex"][2:], x=-b / 2 / a); return Fr(p["ans"]) == v and (("最大" in p["q"]) == (a < 0))
@of("2-2#1")
def _(p): r = m(r"\$([^$]*)\$ のとき", p["q"])[0]; v = [E(p["ex"][2:], x=x) for x in GRID if chain(r, x)]; return Fr(p["ans"]) == (max(v) if "最大" in p["q"] else min(v))
@of("2-3#0")
def _(p): a, b, c = quad(p["ex"]); r = [E(t) for t in p["ans"].split("、")]; return near(sum(r), -b / a) and near(r[0] * r[1], c / a) and len(r) == 2
C["2-3#1"] = lambda p: C["2-3#0"](p) and simp_root(p["ans"])
@of("2-3#2")
def _(p): a, b, c = quad(p["ex"]); d = b * b - 4 * a * c; return int(p["ans"]) == (d > 0) + (d >= 0)
C["2-4#0"] = lambda p: same_region(p["ans"], lambda x: chain(p["ex"], x), bounds(p["ans"]))
C["2-4#1"] = lambda p: same_region(p["ans"], lambda x: chain(p["ex"], x), bounds(p["ans"]), True)
C["3-0#0"] = root(lambda p: (lambda a, t: a * math.tan(math.radians(t)))(*[float(x) for x in re.findall(r"(\d+)(?: m|°)", p["q"])]))
@of("3-0#1")
def _(p): o, a, h = ints(p["q"]); assert o * o + a * a == h * h; return Fr(p["ans"]) == {"sin": Fr(o, h), "cos": Fr(a, h), "tan": Fr(o, a)}[m(r"\$(sin|cos|tan)θ\$ の値", p["q"])[0]]
@of("3-1#0")
def _(p): g, n, d, w = m(r"(sin|cos)θ=(\d+)/(\d+)\$ のとき、\$(sin|cos|tan)θ", p["q"]); t = (math.asin if g == "sin" else math.acos)(int(n) / int(d)); return near(E(p["ans"]), getattr(math, w)(t)) and lowest(p["ans"])
@of("3-1#1")
def _(p): s, c = fracs(p["q"]); assert s * s + c * c == 1; return Fr(p["ans"]) == s / c
def deg(s): f, a = m(r"(sin|cos|tan)(\d+)°", s); return getattr(math, f)(math.radians(int(a)))
C["3-2#0"] = root(lambda p: deg(p["q"]))
@of("3-2#1")
def _(p): v = lambda s: deg(s) * (-1 if "-" in s else 1); return near(v(p["ans"]), deg(p["q"])) and int(m(r"(\d+)°", p["ans"])[0]) < 90 and not any(near(v(n[0]), deg(p["q"])) for n in p["ng"])
tri = lambda p: {k: float(v) for k, v in re.findall(r"([abcABC])=(\d+)", p["q"])}
@of("3-3#0")
def _(p): t = tri(p); return near(E(p["ans"]) ** 2, t["b"] ** 2 + t["c"] ** 2 - 2 * t["b"] * t["c"] * math.cos(math.radians(t["A"]))) and simp_root(p["ans"])
C["3-3#1"] = root(lambda p: tri(p)["a"] / 2 / math.sin(math.radians(tri(p)["A"])))
C["3-4#0"] = root(lambda p: tri(p)["b"] * tri(p)["c"] * math.sin(math.radians(tri(p)["A"])) / 2)
C["4-0#0"] = num(lambda p: (lambda a, b: b / a)(*nums(p["q"])[:2]))
C["4-0#1"] = num(lambda p: (lambda v: v[0] * v[3])(nums(p["q"])))
C["4-1#0"] = num(lambda p: Fr(sum(ints(p["ex"])), len(ints(p["ex"]))))
C["4-1#1"] = num(lambda p: statistics.median([Fr(x) for x in ints(p["ex"])]))
@of("4-1#2")
def _(p): v = ints(p["ex"]); n = len(v); assert v == sorted(v) and n == ints(p["q"])[0]; h = n // 2; md = statistics.median; return Fr(p["ans"]) == md([Fr(x) for x in v[n - h:]]) - md([Fr(x) for x in v[:h]])
C["4-2#0"] = num(lambda p: statistics.pvariance([Fr(x) for x in ints(p["ex"])]))
@of("4-2#1")
def _(p): s = Fr(m(r"標準偏差[はが] (\d+)", p["q"])[0]); r = re.search(r"(\d+) 倍", p["q"]); return Fr(p["ans"]) == (s * int(r[1]) if r else s)
C["4-3#0"] = num(lambda p: (lambda v: v[3] / v[1] / v[2])(nums(p["q"])))
@of("4-3#1")
def _(p): r = float(m(r"r=(-?[\d.]+)", p["q"])[0]); a = abs(r); return p["ans"] == ("ほとんど相関がない" if a < .2 else ("強い" if a >= .7 else "弱い") + ("正" if r > 0 else "負") + "の相関がある")
@of("4-4#0")
def _(p): n, k = m(r"実験を (\d+) 回.*?のは (\d+) 回", p["q"]); return Fr(p["ans"]) == Fr(int(k), int(n))
@of("4-4#1")
def _(p): a, b = m(r"確率は ([\d.]+)%.*?基準を ([\d.]+)%", p["q"]); return ("できない" not in p["ans"] and "正しくなかった" in p["ans"]) if float(a) < float(b) else "判断できない" in p["ans"]

# ===== 数学A =====
C["5-0#0"] = num(lambda p: Fr(ints(p["q"])[0]) * 2 / 3)
@of("5-0#1")
def _(p): c, b, a = ints(p["q"]); assert abs(b - c) < a < b + c; x = Fr(p["ans"]); return x / (a - x) == Fr(c, b)
C["5-0#2"] = num(lambda p: 180 - 2 * sum(ints(p["q"])[:2]))
C["5-1#0"] = num(lambda p: (lambda a, b, c, d: Fr(b * d, a * c))(*[int(x) for t in re.findall(r"(\d+):(\d+)", p["q"]) for x in t]))
@of("5-2#0")
def _(p): k, v = m(r"∠(AOB|APB)=(\d+)°", p["q"]); return Fr(p["ans"]) == (Fr(int(v), 2) if k == "AOB" else 2 * int(v)) and max(int(v), int(p["ans"])) < 180
C["5-2#1"] = num(lambda p: 180 - ints(p["q"])[0])
@of("5-2#2")
def _(p): d = {k: int(v) for k, v in re.findall(r"(AB|BC|CA)=(\d+)", p["q"])}; x = int(p["ans"]); return (d["AB"] - x) + (d["CA"] - x) == d["BC"] and x > 0
C["5-3#0"] = num(lambda p: (lambda a, b, c: Fr(a * b, c))(*ints(p["q"].replace("2つ", ""))))
C["5-3#1"] = num(lambda p: (lambda a, b: sqrt(a * b))(*ints(p["q"])))
@of("5-4#0")
def _(p):
    d = {k: int(v) for k, v in re.findall(r"(頂点|辺|面)の数は (\d+)", p["q"])}; d[m(r"。(頂点|辺|面)の数を", p["q"])[0]] = int(p["ans"]); V, L, F = d["頂点"], d["辺"], d["面"]; return V - L + F == 2 and 2 * L >= 3 * V and 2 * L >= 3 * F
@of("5-4#1")
def _(p): k, t, w = m(r"(.)角(柱|すい)の(辺|頂点|面)", p["q"]); n = "一二三四五六七八九十".index(k) + 1; return int(p["ans"]) == {"柱": {"辺": 3 * n, "頂点": 2 * n, "面": n + 2}, "すい": {"辺": 2 * n, "頂点": n + 1, "面": n + 1}}[t][w]
@of("6-0#0")
def _(p): n = ints(p["q"])[0]; k = 3 if "会計" in p["q"] else 2; return int(p["ans"]) == sum(1 for _ in itertools.permutations(range(n), k))
C["6-0#1"] = num(lambda p: sum(a + b == int(m(r"和が (\d+)", p["q"])[0]) for a in range(1, 7) for b in range(1, 7)))
@of("6-0#2")
def _(p):
    a, b = ints(p["q"])[:2]
    if a + b > 7: return int(p["ans"]) == factorial(a + 1) * factorial(b)
    return int(p["ans"]) == sum(max(i for i, v in enumerate(q) if v >= a) - min(i for i, v in enumerate(q) if v >= a) == b - 1 for q in itertools.permutations(range(a + b)))
C["6-1#0"] = num(lambda p: (lambda n, k: sum(1 for _ in itertools.combinations(range(n), k)))(*ints(p["q"])[:2]))
@of("6-1#1")
def _(p): n = ints(p["q"])[0]; A = circ(n); return int(p["ans"]) == (sum((q.index(1) - q.index(0)) % n in (1, n - 1) for q in A) if "となり" in p["q"] else len(A))
@of("6-1#2")
def _(p): a, b = ints(p["q"])[:2]; w = lambda x, y: 1 if x == 0 or y == 0 else w(x - 1, y) + w(x, y - 1); return int(p["ans"]) == w(a, b)
@of("6-2#0")
def _(p): r, w = ints(p["q"])[:2]; c = list(itertools.combinations([1] * r + [0] * w, 2)); return Fr(p["ans"]) == Fr(sum(sum(x) == 2 for x in c), len(c)) and lowest(p["ans"])
@of("6-2#1")
def _(p): _, n, k = ints(p["q"]); return Fr(p["ans"]) == Fr(sum(sum(x) == k for x in itertools.product((0, 1), repeat=n)), 2 ** n)
@of("6-2#2")
def _(p): _, n, _, _, k = ints(p["q"].replace("1つ", ""))[:5]; return Fr(p["ans"]) == Fr(sum(v % k == 0 for v in range(1, n + 1)), n)
@of("6-3#0")
def _(p): a, b, c, d = ints(p["q"])[:4]; return Fr(p["ans"]) == Fr(c, c + d)
@of("6-3#1")
def _(p): k, w, n = ints(p["q"])[:3]; assert k + w == n; L = list(itertools.permutations([1] * k + [0] * w, 2)); return Fr(p["ans"]) == Fr(sum(sum(x) == 2 for x in L), len(L))
@of("6-4#0")
def _(p): a, b = map(int, re.findall(r"(\d+) 点", p["q"])[:2]); return Fr(p["ans"]) == Fr(sum({6: a, 5: b, 4: b}.get(d, 0) for d in range(1, 7)), 6)
@of("6-4#1")
def _(p): n, k, x, j, y = ints(p["q"])[:5]; return Fr(p["ans"]) == Fr(sum([x] * k + [y] * j + [0] * (n - k - j)), n)
C["7-0#0"] = num(lambda p: sum(ints(p["q"])[0] % d == 0 for d in range(1, ints(p["q"])[0] + 1)))
C["7-0#1"] = num(lambda p: (lambda a, b: gcd(a, b) if "公約数" in p["q"] else a * b // gcd(a, b))(*ints(p["q"])[:2]))
C["7-1#0"] = num(lambda p: gcd(*ints(p["q"])[:2]))
@of("7-1#1")
def _(p): a, b = m(r"(\d+)x-(\d+)y=1", p["q"]); return int(p["ans"]) == next(x for x in range(1, 999) if (int(a) * x - 1) % int(b) == 0)
C["7-2#0"] = num(lambda p: int(p["ex"].split("_")[0], 2))
C["7-2#1"] = lambda p: int(p["ans"], 2) == ints(p["q"])[0]
C["7-3#0"] = num(lambda p: sqrt(sum(v * v for v in pts(p["q"])[0])))
@of("7-3#1")
def _(p): a = pts(p["q"])[0]; b = pts(p["ans"])[0]; pl = m(r"\$(xy|yz|zx)\$", p["q"])[0]; return all((u == v) if c in pl else (u == -v) for u, v, c in zip(a, b, "xyz"))

# ===== 数学Ⅱ =====
@of("8-0#2")
def _(p):
    a, n = m(r"\(x\+(\d+)\)\^\{(\d+)\}", p["q"]); r = re.search(r"\$x(?:\^\{(\d+)\})?\$ の係数", p["q"]); k = int(r[1] or 1); c = [1]
    for _ in range(int(n)): c = [(c[i - 1] if i else 0) + int(a) * (c[i] if i < len(c) else 0) for i in range(len(c) + 1)]
    return int(p["ans"]) == c[k]
@of("8-1#0")
def _(p): a, b = m(r"\((.*?)\)÷\((.*?)\)", p["ex"]); return Fr(p["ans"]) == E(a, x=-E(b, x=Fr(0)))
C["8-1#1"] = C["8-1#2"] = lambda p: all(near(E(p["ex"], x=x), E(p["ans"], x=x)) for x in X)
@of("8-2#0")
def _(p): l, r = p["ex"].split("="); a = E(l, x=Fr(1)) - E(l, x=Fr(0)); return all(E(l, x=x) == E(r, x=x, a=a, b=Fr(p["ans"])) for x in X)
@of("8-2#1")
def _(p): k, c = m(r"^(\d*)x\+(\d+)/x$", p["ex"]); v = [int(k or 1) * i / 400 + int(c) * 400 / i for i in range(1, 40000)]; return abs(min(v) - int(p["ans"])) < 1e-9
C["8-3#0"] = lambda p: near(E(p["ex"], i=1j), E(p["ans"], i=1j))
@of("8-3#1")
def _(p): a, b, c = quad(p["ex"]); return all(near(E(p["ex"][:-2], x=E(p["ans"].replace("±", s), i=1j)), 0) for s in "+-") and "√" not in p["ans"]
@of("8-3#2")
def _(p): a, b, c = quad(m(r"\$(x²[^$]*)\$", p["q"])[0]); import cmath; d = cmath.sqrt(b * b - 4 * c); return near(((-b + d) / 2) ** 2 + ((-b - d) / 2) ** 2, int(p["ans"]))
@of("8-4#0")
def _(p): d = m(r"\$(x[-+]\d+)\$ でわった", p["q"])[0]; return Fr(p["ans"]) == E(f_of(p), x=-E(d, x=Fr(0)))
@of("8-4#1")
def _(p): v = ints(p["ans"]); return len(set(v)) == 3 and all(E(p["ex"][:-2], x=Fr(x)) == 0 for x in v)
C["9-0#0"] = root(lambda p: math.dist(*[[float(v) for v in q] for q in pts(p["ex"])]))
@of("9-0#1")
def _(p): a, b = pts(p["q"]); s, t = map(int, m(r"(\d+):(\d+)", p["q"])); c = pts(p["ans"])[0]; return all((z - x) * t == (y - z) * s for x, y, z in zip(a, b, c))
@of("9-0#2")
def _(p): return pts(p["ans"])[0] == tuple(sum(t) / 3 for t in zip(*pts(p["q"])))
line = lambda s: (lambda b: (E(s[2:], x=Fr(1)) - b, b))(E(s[2:], x=Fr(0)))
C["9-1#0"] = lambda p: all(E(p["ans"][2:], x=x) == y for x, y in pts(p["ex"]))
@of("9-1#1")
def _(p): k, b = line("y=" + m(r"直線 \$y=([^$]*)\$", p["q"])[0]); n, c = line(p["ans"]); x, y = pts(p["q"])[0]; return E(p["ans"][2:], x=x) == y and (n == k if "平行" in p["q"] else n * k == -1)
@of("9-1#2")
def _(p): x, y = pts(p["q"])[0]; f = lambda u, v: E(p["ex"][:-2], x=u, y=v); c = f(0, 0); a, b = f(1, 0) - c, f(0, 1) - c; return near(abs(f(x, y)) / sqrt(a * a + b * b), int(p["ans"]))
CX = [(math.cos(t), math.sin(t)) for t in range(7)]
def on(rel, x, y): l, r = rel.split("="); return abs(E(l, x=x, y=y) - E(r, x=x, y=y)) < 1e-7
@of("9-2#0")
def _(p): (a, b), r = pts(p["ex"])[0], ints(p["ex"])[-1]; ok = lambda s: all(on(s, float(a) + r * c, float(b) + r * d) for c, d in CX); return ok(p["ans"]) and not any(ok(n[0]) for n in p["ng"])
@of("9-2#1")
def _(p): f = lambda x, y: E(p["ex"][:-2], x=Fr(x), y=Fr(y)); c = f(0, 0); a, b = -(f(1, 0) - 1 - c) / 2, -(f(0, 1) - 1 - c) / 2; return a * a + b * b - c == int(p["ans"]) ** 2
@of("9-2#2")
def _(p): a, b = pts(p["q"])[0]; r = int(m(r"y²=(\d+)", p["q"])[0]); assert a * a + b * b == r; ok = lambda s: on(s, a, b) and on(s, a - b, b + a); return ok(p["ans"]) and not any(ok(n[0]) for n in p["ng"])
@of("9-3#0")
def _(p): a, b = pts(p["q"]); v, k = p["ans"].split("="); k = Fr(k); Q = [(k, Fr(t)) if v == "x" else (Fr(t), k) for t in range(4)]; d = lambda q, w: sum((x - y) ** 2 for x, y in zip(q, w)); return all(d(q, a) == d(q, b) for q in Q)
@of("9-3#1")
def _(p): R = sqrt(int(m(r"y²=(\d+)", p["q"])[0])); a = float(pts(p["q"])[0][0]); M = [((a + R * c) / 2, R * d / 2) for c, d in CX]; return all(near(math.dist(q, (a / 2, 0)), int(p["ans"])) for q in M)
def cons(s, x, y): return all(chain2(t, x, y) for t in s.split("、"))
def chain2(t, x, y): l, o, r = re.split("([≦≧])", t); l, r = E(l, x=x, y=y), E(r, x=x, y=y); return l <= r if o == "≦" else l >= r
C["9-4#0"] = num(lambda p: sum(cons(p["ex"], x, y) for x in range(-3, 14) for y in range(-3, 14)))
@of("9-4#1")
def _(p): f = m(r"、\$([^$]*)\$ の最大値", p["q"])[0]; g = [Fr(k, 2) for k in range(0, 21)]; return int(p["ans"]) == max(E(f, x=x, y=y) for x in g for y in g if cons(p["ex"], x, y))
C["10-0#0"] = C["10-0#1"] = C["10-0#2"] = num(lambda p: float(1) * E(p["ex"]))
@of("10-1#0")
def _(p): l, r = p["ex"].split("="); return near(E(l, x=float(E(p["ans"]))), E(r))
C["10-1#1"] = lambda p: same_region(p["ans"], lambda x: chain(p["ex"], x), [Fr(k, 2) for k in range(-40, 41)])
def lg(s): b, x = m(r"^\\log_\{(\d+)\}(.*)$", s); return log(E(x)) / log(int(b))
C["10-2#0"] = num(lambda p: lg(p["ex"]))
@of("10-2#1")
def _(p): a, o, b = m(r"^(\\log_\{\d+\}\d+)([-+])(\\log.*)$", p["ex"]); return near(lg(a) + (1 if o == "+" else -1) * lg(b), E(p["ans"]))
@of("10-3#0")
def _(p): b, f, n = m(r"log_\{(\d+)\}\((.*)\)=(\d+)", p["ex"]); return E(f, x=Fr(p["ans"])) == int(b) ** int(n)
@of("10-3#1")
def _(p): b, o, n = m(r"log_\{(\d+)\}x([<≦])(\d+)", p["ex"]); return same_region(p["ans"], lambda x: x > 0 and (x < int(b) ** int(n) if o == "<" else x <= int(b) ** int(n)))
@of("10-3#2")
def _(p): b, n = m(r"\$(\d+)\^\{(\d+)\}\$", p["q"]); return int(p["ans"]) == len(str(int(b) ** int(n)))
C["11-0#0"] = num(lambda p: math.radians(ints(p["ex"])[0]))
C["11-0#1"] = lambda p: near(E(p["ans"]), E(p["ex"]))
@of("11-1#0")
def _(p): f = lambda t: E(p["ex"][2:], th=t); T = float(E(p["ans"])); per = lambda T: all(near(f(t), f(t + T)) or abs(f(t) - f(t + T)) < 1e-7 for t in (0.1, .7, 1.9, 3.3)); return per(T) and not any(per(T / k) for k in range(2, 9))
@of("11-1#1")
def _(p): v = [E(p["ex"][2:], th=k * pi / 180) for k in range(360)]; return near(max(v) if "最大" in p["q"] else min(v), int(p["ans"]))
@of("11-1#2")
def _(p): l, r = p["ex"].split("="); got = [float(E(t)) for t in p["ans"].split("、")]; all_ = [k * pi / 12 for k in range(24) if abs(E(l, th=k * pi / 12) - E(r)) < 1e-9]; return len(got) == 2 and all(near(a, b) for a, b in zip(sorted(got), all_)) and len(all_) == 2
@of("11-2#0")
def _(p): a, b = m(r"tanα=(-?\d+)\$、\$tanβ=(-?\d+)", p["q"]); return near(math.tan(math.atan(int(a)) + math.atan(int(b))), E(p["ans"])) and lowest(p["ans"])
@of("11-2#1")
def _(p): f, n, d = m(r"(sin|cos)α=(\d+)/(\d+)", p["q"]); return near(math.cos(2 * (math.asin if f == "sin" else math.acos)(int(n) / int(d))), E(p["ans"])) and lowest(p["ans"])
@of("11-3#0")
def _(p): v = max(E(p["ex"][2:], th=k * pi / 20000) for k in range(0, 40000, 7)); return abs(v - E(p["ans"])) < 1e-5 and simp_root(p["ans"])
def der(s, x, h=Fr(1, 10 ** 6)): return (E(s, x=x + h) - E(s, x=x - h)) / 2 / h
close = lambda a, b: abs(a - b) < Fr(1, 10 ** 4)
C["12-0#0"] = lambda p: all(close(der(p["ex"][2:], x), E(p["ans"], x=x)) for x in X)
C["12-0#1"] = lambda p: close(der(f_of(p), Fr(m(r"f'\((-?\d+)\)", p["q"])[0])), Fr(p["ans"]))
@of("12-0#2")
def _(p): a, b = map(Fr, m(r"\$x\$ が \$(-?\d+)\$ から \$(-?\d+)\$", p["q"])); f = f_of(p); return (E(f, x=b) - E(f, x=a)) / (b - a) == Fr(p["ans"])
@of("12-1#0")
def _(p): x, y = pts(p["q"])[0]; f = p["ex"][2:]; k, c = line(p["ans"]); return E(f, x=x) == y and close(der(f, x), k) and k * x + c == y
@of("12-1#1")
def _(p): f, x = m(r"\$y=([^$]*)\$ の、\$x=(-?\d+)\$", p["q"]); return close(der(f, Fr(x)), Fr(p["ans"]))
@of("12-2#0")
def _(p):
    f = p["ex"][2:]; v = [E(f, x=Fr(k)) for k in range(-9, 10)]; e = [v[i] for i in range(1, 18) if (v[i] > v[i - 1] and v[i] > v[i + 1] if "極大" in p["q"] else v[i] < v[i - 1] and v[i] < v[i + 1])]; return e == [Fr(p["ans"])]
@of("12-2#1")
def _(p): f = f_of(p); up = ">0" in p["q"]; return same_region(p["ans"], lambda x: der(f, x) > 0 if up else der(f, x) < 0, [Fr(k, 2) for k in range(-30, 31)])
@of("12-3#0")
def _(p): a, b, f = m(r"∫_\{(-?\d+)\}\^\{(-?\d+)\}\((.*)\)dx", p["ex"]); c = compile(conv(f), "", "eval"); return abs(integ(lambda x: eval(c, {"N": float, "x": x}), float(a), float(b), 200) - int(p["ans"])) < 1e-6
@of("12-3#1")
def _(p): f, x, y = m(r"F'\(x\)=([^$]*)\$、\$F\((-?\d+)\)=(-?\d+)", p["q"]); return E(p["ans"], x=Fr(x)) == int(y) and all(close(der(p["ans"], t), E(f, x=t)) for t in X)
def area(f):
    a, b, c = f(Fr(1)), f(Fr(-1)), f(Fr(0)); A = (a + b) / 2 - c; B = (a - b) / 2; d = float(B * B - 4 * A * c); r = sorted([(-float(B) - sqrt(d)) / 2 / float(A), (-float(B) + sqrt(d)) / 2 / float(A)]); g = lambda x: abs(float(A) * x * x + float(B) * x + float(c)); return integ(g, r[0], r[1], 200)
C["12-4#0"] = lambda p: abs(area(lambda x: E(p["ex"][2:], x=x)) - float(Fr(p["ans"]))) < 1e-6
C["12-4#1"] = lambda p: (lambda l: abs(area(lambda x: x * x - E(l, x=x)) - float(Fr(p["ans"]))) < 1e-6)(m(r"直線 \$y=([^$]*)\$", p["q"])[0])

# ===== 数学B =====
@of("13-0#0")
def _(p): a, d, n = ints(p["q"]); return int(p["ans"]) == [a + d * k for k in range(n)][-1]
C["13-0#1"] = lambda p: all(E(p["ans"], n=k + 1) == v for k, v in enumerate(ints(p["ex"])))
@of("13-0#2")
def _(p): a, d, n = ints(p["q"]); return int(p["ans"]) == sum(a + d * k for k in range(n))
@of("13-1#0")
def _(p): a, r, n = ints(p["q"]); v = a; [v := v * r for _ in range(n - 1)]; return int(p["ans"]) == v
C["13-1#1"] = lambda p: all(E(p["ans"], n=k + 1) == v for k, v in enumerate(ints(p["ex"])))
@of("13-1#2")
def _(p): a, r, n = ints(p["q"]); return int(p["ans"]) == sum(a * r ** k for k in range(n))
@of("13-2#0")
def _(p): n, f = m(r"Σ_\{k=1\}\^\{(\d+)\}(.*)$", p["ex"]); return Fr(p["ans"]) == sum(E(f, k=Fr(k)) for k in range(1, int(n) + 1))
C["13-2#1"] = C["13-2#2"] = C["13-2#0"]
def rec(p):
    a, f = m(r"a_\{1\}=(-?\d+)、a_\{n\+1\}=(.*)$", p["ex"]); f = f.replace("a_{n}", "a"); v = [Fr(a)]
    while len(v) < 7: v.append(E(f, a=v[-1]))
    return v
C["13-3#0"] = lambda p: int(p["ans"]) == rec(p)[3]
C["13-3#1"] = C["13-3#2"] = lambda p: all(E(p["ans"], n=k + 1) == v for k, v in enumerate(rec(p)))
@of("13-4#0")
def _(p): t = p["ex"].split("+…+")[0].split("+"); a, b, c = map(int, t); return all(E(p["ans"], k=k) == a + (b - a) * k for k in range(1, 6)) and b - a == c - b
@of("13-4#1")
def _(p): l, r = p["ex"].split(">"); ok = [E(l, n=n) > E(r, n=n) for n in range(1, 60)]; k = int(p["ans"]); return all(ok[k - 1:]) and not ok[k - 2]
@of("14-0#0")
def _(p): x = [int(t) for t in m(r"は (.*?) の値", p["q"])[0].split("、")]; q = fracs(p["q"]); assert sum(q) == 1; return Fr(p["ans"]) == sum(a * b for a, b in zip(x, q)) and lowest(p["ans"])
@of("14-0#1")
def _(p): # 平均と分散が合う2点の分布を作って、確かめる
    e, v, f = m(r"E\(X\)=(\d+)\$、\$V\(X\)=(\d+)\$ のとき、\$([^$]*)\$", p["q"]); x = [int(e) - sqrt(int(v)), int(e) + sqrt(int(v))]; y = [E(f, X=t) for t in x]; mu = sum(y) / 2; return near(mu if "平均" in p["q"] else sum((t - mu) ** 2 for t in y) / 2, int(p["ans"]))
@of("14-0#2")
def _(p): e, s = m(r"E\(X\)=(\d+)\$、\$E\(X²\)=(\d+)", p["q"]); return near(sqrt(int(s) - int(e) ** 2), int(p["ans"]))
@of("14-1#0")
def _(p):
    n, a, b = map(int, m(r"B\((\d+), (\d+)/(\d+)\)", p["q"])); L = [math.exp(math.lgamma(n + 1) - math.lgamma(k + 1) - math.lgamma(n - k + 1) + k * log(a / b) + (n - k) * log(1 - a / b)) for k in range(n + 1)]
    e = sum(k * q for k, q in enumerate(L)); v = sum((k - e) ** 2 * q for k, q in enumerate(L)); return abs((e if "平均" in p["q"] else sqrt(v) if "標準" in p["q"] else v) - float(p["ans"])) < 1e-5
@of("14-1#1")
def _(p): f = fracs(p["q"])[0]; n, k = map(int, m(r"がら(\d+)回.*?ちょうど(\d+)回", p["q"])); return Fr(p["ans"]) == sum(math.prod([f if t else 1 - f for t in x]) for x in itertools.product((0, 1), repeat=n) if sum(x) == k) and lowest(p["ans"])
@of("14-2#0")
def _(p): mu, s, x = map(int, m(r"N\((\d+), (\d+)²\).*?X=(-?\d+)", p["q"])); return mu + s * Fr(p["ans"]) == x
@of("14-2#1")
def _(p):
    e = p["ex"]; r = re.fullmatch(r"P\(Z≧([\d.]+)\)", e); v = 1 - Phi(float(r[1])) if r else (lambda a, b: Phi(float(b)) - Phi(float(a)))(*m(r"P\((-[\d.]+)≦Z≦([\d.]+)\)", e))
    for z, t in re.findall(r"P\(0≦Z≦([\d.]+)\)=([\d.]+)", p["q"]): assert abs(Phi(float(z)) - .5 - float(t)) < 6e-5
    return abs(v - float(p["ans"])) < 1.5e-4
@of("14-3#0")
def _(p): _, s, n = ints(p["q"])[:3]; return near(s / sqrt(n), float(p["ans"]))
@of("14-3#1")
def _(p): s, n, x = ints(p["q"])[:3]; a, b = map(float, m(r"([\d.]+)≦m≦([\d.]+)", p["ans"])); w = 1.96 * s / sqrt(n); return abs(x - w - a) < 1e-9 and abs(x + w - b) < 1e-9
@of("14-4#0")
def _(p): n, x = ints(p["q"])[:2]; return near((x - n / 2) / sqrt(n / 4), float(p["ans"]))
@of("14-4#1")
def _(p): z, a, c = m(r"Z=(-?[\d.]+)\$.*?水準(\d+)%.*?>([\d.]+)\$", p["q"]); assert abs(2 * (1 - Phi(float(c))) * 100 - int(a)) < .02; return p["ans"] == ("帰無仮説を棄却する" if abs(float(z)) > float(c) else "帰無仮説を棄却しない")
@of("15-0#0")
def _(p): f, _, a, _, b = ints(p["q"]); k = int(p["ans"]); return f + a * k == b * k
C["15-0#1"] = num(lambda p: (lambda v: v[2] * v[3] / 1000)(nums(p["q"])))
@of("15-0#2")
def _(p): v, d = nums(p["q"])[:2]; return v * Fr(p["ans"]) == d * 1000
C["15-1#0"] = num(lambda p: Fr(sum(ints(p["ex"])[1:4]), 3))
@of("15-1#1")
def _(p): _, mean, _, a, _, b = ints(p["q"])[:6]; return Fr(a + b + int(p["ans"]), 3) == mean and int(p["ans"]) > 0
C["15-2#0"] = lambda p: all(E(p["ans"], x=x) == y for x, y in pts(p["q"]))
@of("15-2#1")
def _(p): f, x, y = m(r"y=([^$]*)\$ である。\$x=(\d+)\$ のとき、実際の値は (\d+)", p["q"]); return int(p["ans"]) == int(y) - E(f, x=int(x))
@of("15-3#0")
def _(p): a, b, x, y = ints(p["q"])[:4]; return Fr(p["ans"]) == x - Fr(x * a, 100) + Fr(y * b, 100)
@of("15-3#1")
def _(p):
    t, a, b = ints(p["q"])[:3]; x = float(t)
    for _ in range(3000): x = x - x * a / 100 + (t - x) * b / 100
    return abs(x - float(p["ans"])) < 1e-6

bad = collections.OrderedDict(); n = 0
for p in P:
    k = f"{p['key']}#{p['no']}"; n += 1
    if k not in C: bad.setdefault(k, "検算の式がない"); continue
    try: ok = C[k](p)
    except Exception as e: ok = f"{type(e).__name__} {e}"
    if ok is not True and not (ok and not isinstance(ok, str)): bad.setdefault(k, f"{ok} | {p['q']} | {p.get('ex')} | {p['ans']}")
    # 数で答える問題は、まちがいの選択肢を正解と入れかえたら、検算に落ちるかも見る
    for s, _ in p["ng"]:
        if p.get("pick") or p["kind"] in ("rel",): continue
        try: hit = C[k]({**p, "ans": s})
        except Exception: hit = False
        if hit: bad.setdefault(k + " ng", f"まちがいの選択肢が正しい | {p['q']} | {p.get('ex')} | {s}")
for k, v in bad.items(): print("NG", k, v[:300])
print(f"{n} 問を検算、NG {len(bad)} 種類、式 {len(C)} 種類"); sys.exit(bool(bad))
