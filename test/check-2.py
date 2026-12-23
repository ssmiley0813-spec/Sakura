"""数学Ⅱ(惑星8〜12)の3段階の問題を、judge.js とは別の計算(sympy)で検算する。
実行: node test/drill.test.js /tmp/drills.json && python3 test/check-2.py /tmp/drills.json [惑星-任務の先頭] [-v]   (pip install sympy が必要)
  1. TRUTH に、問題ごとの答えの求め方を、問題文から直接書いてある。それを、答え(ans)や、最後の空らんとくらべる
  2. 解説、途中の式、空らんの中の「A=B=C」を、全部計算して確かめる。いつでも成り立つ式ではないもの(x=3 など)は、TRUTH の env を入れて確かめる。-v で、確かめられなかった式の一覧を出す
  3. 式を選ぶ手順で、正解とまちがいの値がちがうこと、まちがいどうしが同じでないことを確かめる
  4. 公式カードの例と、同じ式の問題がないことを確かめる"""
import json, re, sys, pathlib, random
import sympy as sp
from sympy import sqrt, pi, sin, cos, tan, log, I, Rational as R, S as SS, Matrix, integrate, diff, solve, solveset, simplify

ROOT = pathlib.Path(__file__).resolve().parent.parent
args = [a for a in sys.argv[2:] if a != "-v"]; ONLY = args[0] if args else ""; VERBOSE = "-v" in sys.argv
D = {k: v for k, v in json.load(open(sys.argv[1])).items() if 8 <= int(k.split("-")[0]) <= 12 and k.startswith(ONLY)}
SYM = {c: sp.Symbol(c, real=True) for c in "abcdhkmnpqrstuvxyzABCDSTVMN" "αβθωl"}
x, y, a, b, k, t, th, A_, n_, h, C_, m_ = (SYM[c] for c in "xyabktθAnhCm")
om = R(-1, 2) + sqrt(3) / 2 * I
SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹"; JP = re.compile(r"[ぁ-んァ-ヶ一-龠（]")

class No(Exception): pass
class Reader:
    """数式を sympy の式にする。fn = { 'f': (文字, 式) } で、f(3) や f'(x) も読む"""
    def __init__(s, text, fn=None):
        t = text.replace("−", "-").replace(" ", "").replace("\\left", "").replace("\\right", "").replace("\\,", "").replace("\\", "")
        s.t = t; s.i = 0; s.fn = fn or {}; s.bar = 0
    def at(s, w): return s.t.startswith(w, s.i)
    def eat(s, w):
        if s.at(w): s.i += len(w); return True
        return False
    def need(s, w):
        if not s.eat(w): raise No(f"{w} がない: {s.t} @{s.i}")
    def all(s):
        v = s.sum()
        if s.i < len(s.t): raise No(f"読めない: {s.t} @{s.i}")
        return v
    def sum(s):
        v, first = 0, True
        while True:
            g = 1; got = True
            if s.eat("-"): g = -1
            elif not s.eat("+"): got = False
            if not first and not got: return v
            v = v + g * s.prod(); first = False
    def starts(s):
        if s.i >= len(s.t): return False
        c = s.t[s.i]
        return c.isdigit() or c in SYM or c in "(√{∫[πωi_" or (c == "|" and not s.bar) or s.t[s.i:s.i + 4] in ("frac", "sqrt") or s.t[s.i:s.i + 3] in ("sin", "cos", "tan", "log", "int", "lim") or c in s.fn
    def signed(s): return -s.pow() if s.eat("-") else s.pow()
    def prod(s):
        v = s.pow()
        while True:
            if s.eat("×"): v = v * s.signed()
            elif s.eat("/") or s.eat("÷"): v = v / s.signed()
            elif s.starts(): v = v * s.pow()
            else: return v
    def brace(s):
        if s.eat("{"): v = s.sum(); s.need("}"); return v
        c = s.t[s.i]; s.i += 1; return SS(int(c)) if c.isdigit() else SYM[c]
    def up(s):
        if s.eat("^"): return s.brace()
        m = re.match(f"[{SUP}]+", s.t[s.i:])
        if m: s.i += len(m[0]); return SS(int("".join(str(SUP.index(c)) for c in m[0])))
    def pow(s):
        v = s.atom()
        while (e := s.up()) is not None: v = v ** e
        if s.eat("°"): v = v * pi / 180
        if s.eat("!"): v = sp.factorial(v)
        return v
    def arg(s):
        if s.at("("): return s.pow()
        v = s.pow()
        while s.starts() and not re.match(r"sin|cos|tan|log|\(", s.t[s.i:]): v = v * s.pow()
        return v
    def atom(s):
        m = re.match(r"\d+(\.\d+)?", s.t[s.i:])
        if m: s.i += len(m[0]); return SS(m[0]) if "." not in m[0] else R(m[0])
        for f, F in (("sin", sin), ("cos", cos), ("tan", tan)):
            if s.eat(f): e = s.up(); v = F(s.arg()); return v if e is None else v ** e
        if s.eat("log"):
            base = SS(10)
            if s.eat("_"): base = s.brace()
            return log(s.arg()) / log(base)
        if s.eat("frac"): p = s.brace(); return p / s.brace()
        if s.eat("sqrt"):
            d = SS(2)
            if s.eat("["): d = s.sum(); s.need("]")
            return s.brace() ** (1 / d)
        if s.at("_{"):
            s.eat("_"); n = s.brace(); s.need("rm{C}_"); return sp.binomial(n, s.brace())
        if s.eat("∫") or s.eat("int"):
            lo = hi = None
            if s.eat("_"): lo = s.brace(); s.need("^"); hi = s.brace()
            if lo is None: raise No("不定積分")
            m = re.search(r"d([xt])", s.t[s.i:]); v0 = SYM[m[1]]; body = Reader(s.t[s.i:s.i + m.start()], s.fn).all(); s.i += m.end()
            return integrate(sp.expand(body), (v0, lo, hi))
        if s.eat("["):
            v = s.sum(); s.need("]"); s.need("_"); lo = s.brace(); s.need("^"); hi = s.brace(); w = [q for q in v.free_symbols if q in (x, t)][0]; return v.subs(w, hi) - v.subs(w, lo)
        if s.eat("("): v = s.sum(); s.need(")"); return v
        if s.eat("{"): v = s.sum(); s.need("}"); return v
        if s.eat("|"): s.bar += 1; v = s.sum(); s.need("|"); s.bar -= 1; return sp.Abs(v)
        if s.eat("√"): return sqrt(s.atom())
        if "dy" in s.fn and (s.eat("y'") or s.eat("V'")): return s.fn["dy"]
        if s.eat("π"): return pi
        if s.eat("i"): return I
        if s.eat("ω"): return om
        c = s.t[s.i:s.i + 1]
        if c in s.fn and c:
            s.i += 1; v0, e = s.fn[c]
            if s.eat("'"): e = diff(e, v0)
            s.need("("); q = s.sum(); s.need(")"); return e.subs(v0, q)
        if c in SYM and c: s.i += 1; return SYM[c]
        raise No(f"読めない: {s.t} @{s.i}")
def read(t, fn=None): return SS(Reader(t, fn).all())

def zero(e):
    e = SS(e)
    if e == 0: return True
    v = sorted(e.free_symbols, key=str)
    for p in ((.37, .71, 1.13), (1.31, 2.17, .53), (.83, .29, 1.91)):
        q = complex(e.subs({s: p[j % 3] + .1 * j for j, s in enumerate(v)}).evalf(30))
        if abs(q) > 1e-9: return False
    return True
def same(p, q): return zero(SS(p) - SS(q))
def near(p, q, e=.006): return abs(complex((SS(p) - SS(q)).evalf())) < e

n = 0; bad = []; loose = []
def test(c, m):
    global n; n += 1
    if not c: bad.append(m)
def pieces(t):
    out, d = [""], 0
    for c in t:
        d += (c in "({[") - (c in ")}]")
        if c in "、," and not d: out.append("")
        else: out[-1] += c
    return [p.strip() for p in out if p.strip()]
def plain(fill): return re.sub(r"(?<!sqrt)\[([^\[\]]*)\]", lambda m: f"({m[1]})" if m[1].startswith("-") or "/" in m[1] else m[1], fill)
def spread(p):
    if "±" not in p: return [p]
    return [p.replace("±", "+").lstrip("+") if not p.startswith("±") else p[1:], p.replace("±", "-")]

# 文の中の等式と不等式。env = その問題の文字の値(いくつかあるときは、どれかで成り立てばよい)
def claims(text, at, fn, env, fill=False, every=False):
    if fill:
        parts = re.split(r"(\$[^$]*\$)", text); text = "".join(p[1:-1] if p.startswith("$") else p for p in parts)
        
        for c, v in re.findall(r"([アイ]) \[([^\]]*)\]", text): text = text.replace("\\box{%s}" % c, v)
        text = plain(text).replace("\\box{ア}", "").replace("\\box{イ}", ""); groups = [text]
    else: groups = re.findall(r"\$([^$]*)\$", text)
    for g in groups:
        for part in re.split(r"より|のとき|から|なので|→|：|は |、(?![^(]*\))", g):
            part = part.strip(" 、。,")
            part = re.sub(r"\s*[ぁ-んァ-ヶ一-龠A-Za-zぁ-ん]*$", "", part) if JP.search(part) else part
            if not re.search(r"[=≦≧<>≒]", part) or JP.search(part) or re.search(r"[_\\]box|…|'\)|lim", part): continue
            bits = re.split(r"([=≦≧<>≒])", part)
            if any(not q.strip() for q in bits): continue
            try: vals = [[read(q, fn) for q in spread(p)] for p in bits[::2]]
            except Exception as e: loose.append(f"{at}: {part} ({str(e)[:40]})"); continue
            good = True; always = True
            for j, r in enumerate(bits[1::2]):
                L, Q = vals[j], vals[j + 1]
                if r == "=" and all(any(same(l, q) for l in L) for q in Q): continue
                if r == "=" and re.search(r"0\.3010|0\.6990|15\.05", part) and not (L[0].free_symbols | Q[0].free_symbols) and near(L[0], Q[0], .002): continue  # log の近い値
                if r == "≒" and near(L[0], Q[0], abs(float(Q[0].evalf())) * .01 + .006): continue
                num = [v for v in (L[0], Q[0])]
                if r in "<>≦≧" and not any(v.free_symbols for v in num) and all(v.is_real for v in num):
                    d = float((num[0] - num[1]).evalf()); hit = {"<": d < 0, ">": d > 0, "≦": d <= 1e-12, "≧": d >= -1e-12}[r]
                    if hit: continue
                    good = False; break
                always = False
                def holds(e):
                    for l in L:
                        for q in Q:
                            d = SS(l - q).subs(e)
                            if d.free_symbols: raise No("文字が残る")
                            d = complex(d.evalf())
                            if r in "=≒" and abs(d) < (.006 if r == "≒" else 1e-9): return True
                            if r in "<≦" and d.real <= (1e-9 if r == "≦" else -1e-12): return True
                            if r in ">≧" and d.real >= (-1e-9 if r == "≧" else 1e-12): return True
                    return False
                try:
                    if not (L[0].free_symbols | Q[0].free_symbols): good = False
                    elif env is None: raise No("env なし")
                    else: good = (all if every and r == "=" else any)(holds(e) for e in env)
                except No as e: loose.append(f"{at}: {part} ({e})"); good = None
                if not good: break
            if good is not None: test(good, f"{at}: {part}")

TRUTH = {}
def truth(key, *rows): TRUTH[key] = rows
def pt(*v): return tuple(SS(q) for q in v)
exec(open(ROOT / "test" / "truth-2.py", encoding="utf8").read())

def answer(P):
    """答えを、sympy の値の並びにする"""
    if "ans" in P:
        s = P["ans"]
        if P["kind"] == "tuple": s = s[1:-1]
        return [read(q) for p in pieces(s) for q in spread(p)]
    last = [s for s in P["write"] if "fill" in s or "ans" in s][-1]
    if "ans" in last: return answer({**last})
    return [read(q) for q in re.findall(r"\[([^\]]*)\]", last["fill"])]

CARD = {re.sub(r"[\s\\{}^]|frac|rm|left|right", "", re.sub(rf"[{SUP}]", lambda m: str(SUP.index(m[0])), e)) for f in ("1", "2") for l in open(ROOT / f"formulas-{f}.js", encoding="utf8") if l.startswith("例:") for e in re.findall(r"\$([^$]*)\$", l) for e in re.split(r"[=≧≦→⇔]", e)}
for key, M in D.items():
    test(key in TRUTH and len(TRUTH[key]) == len(M["set"]) + 1, f"{key}: TRUTH の数")
    for j, P in enumerate(M["set"] + [M["real"]]):
        at = f"{key} {j + 1}問目"; T = TRUTH.get(key, ())[j] if j < len(TRUTH.get(key, ())) else None
        if not T: bad.append(at + ": TRUTH がない"); continue
        want, env, fn = T["ans"], T.get("env"), T.get("fn", {})
        if env is not None and not isinstance(env, list): env = [env]
        kind = P.get("kind"); w = re.search(r"(?:^|\$)[yV]=([^=$]*x[^=$]*)(?:\$|$)", P.get("ex", "") + "$" + P["q"])
        if "dy" not in fn and w:  # y' を読めるように、問題の関数を微分しておく
            try: fn = {**fn, "dy": diff(read(w[1]), x)}
            except No: pass
        if want is not None:
            if kind in ("ineq", "rel", "eq2", "union"):  # 範囲や式は、いくつもの点を入れて、成り立ち方が同じか
                for trial in T["points"]:
                    vals = []
                    for part in pieces(P["ans"]):
                        b_ = re.split(r"([=≦≧<>])", part); ok = True
                        for q in range(1, len(b_), 2):
                            d = complex((read(b_[q - 1]) - read(b_[q + 1])).subs(trial[0]).evalf()).real
                            ok = ok and {"=": abs(d) < 1e-9, "<": d < -1e-9, ">": d > 1e-9, "≦": d < 1e-9, "≧": d > -1e-9}[b_[q]]
                        vals.append(ok)
                    test(any(vals) == trial[1], f"{at}: {P['ans']} に {trial[0]} を入れると {any(vals)}(正しくは {trial[1]})")
            else:
                got = answer(P); want = list(want) if isinstance(want, (list, tuple, set)) else [want]; rest = list(got)
                order = kind == "tuple" or "ans" not in P
                ok = len(got) == len(want) and (all(same(p, q) for p, q in zip(got, want)) if order else all(any(same(p, q) for q in got) for p in want) and all(any(same(p, q) for q in want) for p in got))
                test(ok, f"{at}: 答え {got}(正しくは {want})")
        for level in ("steps", "build", "write"):
            for s in P.get(level) or []:
                for f in ("ask", "line", "tip"):
                    if s.get(f): claims(s[f], at + " " + f, fn, env, every=f == "line" and T.get("every", True))
                w = re.fullmatch(r"\$([^$]*?)([<>≦≧])([^$<>≦≧]*)\$", s.get("line", ""))
                if w and T.get("points") and T.get("every", True):  # 途中の不等式は、答えと同じ範囲を表すか
                    for e, yes in T["points"]:
                        try: d = float((read(w[1], fn) - read(w[3], fn)).subs(e).evalf())
                        except (No, TypeError): break
                        test(((d < -1e-9) if w[2] == "<" else (d > 1e-9) if w[2] == ">" else (d < 1e-9) if w[2] == "≦" else (d > -1e-9)) == yes, f"{at}: 途中の範囲 {s['line']} に {e}")
                if s.get("line", "").startswith("$=") and P.get("ex") and T.get("chain", True):
                    try: test(same(read(P["ex"], fn), read(s["line"].strip("$")[1:], fn)), f"{at}: 途中の式 {s['line']}")
                    except No as e: loose.append(f"{at}: {s['line']} ({e})")
                if "fill" in s: claims(s["fill"], at + " 空らん", fn, env, True)
                if "pick" in s:
                    vals = []
                    for o in s["pick"]:
                        m = re.fullmatch(r"\$([^$]*)\$", o)
                        if not m or re.search(r"[=≦≧<>、]", m[1]): vals = None; break
                        try: vals.append([read(q, fn) for q in spread(m[1])])
                        except No: vals = None; break
                    if vals and len(vals) > 1:
                        for u in range(len(vals)):
                            for w in range(u):
                                eq = len(vals[u]) == len(vals[w]) and all(same(p, q) for p, q in zip(vals[u], vals[w]))
                                if eq and not (w == 0 and re.search("式は合っている|まだ", s["say"][u - 1])): test(False, f"{at}: 選択肢が同じ値 {s['pick'][w]} と {s['pick'][u]}")
        claims(P["why"], at + " 解説", fn, env); claims(P["q"], at + " 問い", fn, env)
        if P.get("ex") and j < len(M["set"]):
            e = re.sub(r"[\s{}^]", "", re.sub(rf"[{SUP}]", lambda m: str(SUP.index(m[0])), P["ex"])).split("=")[0]
            test(e in ("x2+y2", "y", "sinθ", "cosθ", "f(x)") or e not in CARD, f"{at}: 公式カードの例と同じ式 {P['ex']}")
print(f"検算 {n} 件、まちがい {len(bad)} 件、確かめられなかった式 {len(loose)} 件"); print("\n".join(bad))
if VERBOSE: print("--- 目で確かめる式"); print("\n".join(dict.fromkeys(loose)))
sys.exit(1 if bad else 0)
