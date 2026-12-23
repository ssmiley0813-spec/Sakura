# 数学Ⅱの問題の答えを、問題文から直接求める(check-2.py が読みこむ)。1行が1問、最後が本番。
# ans=答え  env=文字の値(いくつかあるときはリスト)  fn=f(x) や P(x) の中身  points=範囲や図形の式に入れて試す点 [(値, 成り立つか)…]
def E(v, **o): return {"ans": v, **o}
def P_(e): return {"P": (x, SS(e))}
q_, r_ = sp.div(x**2 + 5*x + 7, x + 3, x); q2, r2 = sp.div(2*x**2 - 3*x + 4, x - 2, x)
def least(e):  # x>0 での最小値と、そのときの x
    p = [s for s in solve(diff(e, x), x) if s > 0]; return p[0], e.subs(x, p[0])
truth("8-0", E(sp.expand((x + 2)**3)), E(sp.expand((x - 3)**3)), E(sp.factor(x**3 + 8)), E(sp.factor(27*x**3 - 1)), E(sp.Poly((x + 1)**5, x).coeff_monomial(x**2)), E(sp.Poly((x + 2)**5, x).coeff_monomial(x**3)), E(sp.expand((x + 1)**3 - x**3), env={x: 2}))
truth("8-1", E([q_, r_], chain=False), E([q2, r2], chain=False), E(sp.cancel((x**2 - 16)/(x**2 - 4*x))), E(sp.cancel((x + 2)/x*x**2/(x**2 + 5*x + 6))), E(sp.together(2/x + 1/(x + 1)), env={x: 1}), E(sp.together(3/(x - 1) - 2/(x + 1))), E(sp.cancel((x**3 + 6*x**2 + 11*x + 6)/(x + 1)), env={x: 2}))
ab = solve(sp.Poly(5*x - 1 - a*(x - 2) - b, x).coeffs(), [a, b]); ab2 = solve(sp.Poly(sp.expand(x**2 + 4*x + 9 - (x + 1)**2 - a*(x + 1) - b), x).coeffs(), [a, b])
m1, m2, m3 = least(x + 9/x), least(3*x + 12/x), least(x + 16/x)
truth("8-2", E([ab[a], ab[b]], env=[{**ab, x: 2}, {**ab, x: 3}]), E([ab2[a], ab2[b]], env={**ab2, x: 5}), E([sp.expand((a + b)**2 - (a - b)**2)/(a*b)], chain=False), E(solve(x**2 + 16 - 8*x, x), env=[{x: 4}]), E(m1[1], env={x: m1[0]}), E(m2[1], env={x: m2[0]}), E(m3[1], env={x: m3[0]}))
al, be = solve(x**2 - 6*x + 4, x); AB = {SYM["α"]: al, SYM["β"]: be}; Dk = sp.discriminant(x**2 + 2*x + k, x)
truth("8-3", E(sp.expand((4 + 3*I) - (1 - 2*I))), E(sp.expand((2 + 3*I)*(4 - I))), E(list(sp.roots(x**2 + 49, x)), env=[{x: 7*I}, {x: -7*I}]), E(list(sp.roots(x**2 - 6*x + 13, x)), env=[{x: 3 + 2*I}, {x: 3 - 2*I}]), E([sp.discriminant(x**2 + 3*x + 5, x)], env={SYM["D"]: -11}), E(simplify(al**2 + be**2), env=AB),
      E("範囲", env=[{k: 2, SYM["D"]: -4}, {k: 1}], points=[({k: v}, bool(Dk.subs(k, v) < 0)) for v in (-3, 0, R(1, 2), 1, R(3, 2), 5)]))
truth("8-4", E(sp.rem(x**3 - 2*x**2 + 4, x - 3, x), fn=P_(x**3 - 2*x**2 + 4)), E(sp.rem(x**3 + 2*x - 5, x + 1, x), env={x: -1}, fn=P_(x**3 + 2*x - 5)), E(sp.factor(x**3 + 2*x**2 - 5*x - 6), env={x: -1}, fn=P_(x**3 + 2*x**2 - 5*x - 6)), E(solve(x**3 - 3*x**2 - 4*x + 12, x), env=[{x: 2}, {x: 3}, {x: -2}]), E(solve(x**4 - 5*x**2 + 4, x), env=[{x: 1, A_: 1}, {x: 2, A_: 4}, {x: -1, A_: 1}, {x: -2, A_: 4}]), E(sp.expand(om**5 + om**4)), E([s for s in solve(x*(x + 1)*(x + 2) - 60, x) if s.is_real], env=[{x: 3}, {x: -3 + sqrt(11)*I}]))
def Y(f, **o): v = [(u, SS(f).subs(x, u)) for u in range(-3, 4)] + [(u, w) for u in range(-2, 3) for w in range(-3, 4)]; return on(y - f, v, **o)  # 直線 y=f
def dist(p, q): return sqrt((p[0] - q[0])**2 + (p[1] - q[1])**2)
def cut(p, q, m, n): return [(SS(p[0])*n + q[0]*m)/(m + n), (SS(p[1])*n + q[1]*m)/(m + n)]  # n<0 なら外分
def on(eq, pts, env=None, **o): return E("式", env=env, points=[({x: p[0], y: p[1]}, bool(abs(complex(SS(eq).subs({x: p[0], y: p[1]}).evalf())) < 1e-9)) for p in pts], **o)
def far(p, q): return abs(q[0]*p[0] + q[1]*p[1] + q[2])/sqrt(q[0]**2 + q[1]**2)
px = solve((x - 1)**2 + 9 - (x - 5)**2 - 1, x)[0]
truth("9-0", E(dist((-1, 1), (3, 4))), E(dist((1, 2), (3, 6))), E(cut((1, 2), (7, 5), 2, 1), env={x: 5, y: 4}), E(cut((1, 2), (4, 4), 2, -1), env={x: 7, y: 6}), E([R(1 + 8 + 6, 3), R(2 + 1 + 6, 3)], env={x: 5, y: 3}), E([px, 0], env={x: px}), E(cut((0, 1), (8, 5), 3, 1), env={x: 6, y: 4}))
def ln(p, m): return sp.expand(m*(x - p[0]) + p[1])
L1, L2, L3, L4 = ln((2, 3), 2), ln((1, 4), R(0 - 4, 3 - 1)), ln((2, 1), 3), ln((4, 1), R(-1, 2))
truth("9-1", Y(L1, env=[{x: 7, y: L1.subs(x, 7)}, {x: 2, y: 3}], every=False), Y(L2, env=[{x: 7, y: L2.subs(x, 7)}, {x: 3, y: 0}], every=False), Y(L3, env=[{x: 7, y: L3.subs(x, 7)}, {x: 2, y: 1}, {x: 1, y: 4}], every=False), Y(L4, env=[{x: 7, y: L4.subs(x, 7), m_: R(-1, 2)}, {x: 0, y: 3}], every=False), E(far((0, 0), (3, 4, -10)), env=[{x: 2, y: 1}, {x: 0, y: 0}], every=False), E(far((1, 2), (2, -1, 5)), env={x: 0, y: 5}), E(far((4, 1), (4, -3, 2)), env={x: 1, y: 2}))
grid_ = [(u, v) for u in range(-4, 13) for v in range(-6, 8)]
def ring(c, r): return [(c[0] + r*R(3, 5), c[1] + r*R(4, 5)), (c[0] - r, SS(c[1])), (SS(c[0]), c[1] + r), (c[0] + r*R(4, 5), c[1] - r*R(3, 5))] + [p for p in grid_ if (p[0] * 3 + p[1]) % 7 == 0]
def circ(c, r, **o):
    e = (x - c[0])**2 + (y - c[1])**2 - r**2; v = ring(c, r)
    return on(e, v, env=o.pop("env", [{x: p[0], y: p[1], **o.pop("more", {})} for p in v[:2]]), **o)
c2 = solve([diff(x**2 + y**2 - 6*x + 4*y + 4, x), diff(x**2 + y**2 - 6*x + 4*y + 4, y)], [x, y]); r2_ = sqrt(-(x**2 + y**2 - 6*x + 4*y + 4).subs(c2))
e5 = solve([x**2 + y**2 - 10, y - x - 2], [x, y]); e5 = sorted(e5, key=lambda p: -p[0]); e7 = [p for p in solve([x**2 + y**2 - 25, y - x - 1], [x, y]) if p[0] > 0][0]
kk = solve(sp.discriminant(sp.expand(x**2 + (x + k)**2 - 8), x), k)
truth("9-2", circ((2, -1), 4), circ((1, 2), 5, env=[{x: 4, y: 6, SYM["r"]: 5}, {x: -4, y: 2, SYM["r"]: 5}]), E([c2[x], c2[y], r2_], env=[{x: 0, y: -2, SYM["r"]: 3}, {x: 3, y: 1, SYM["r"]: 3}]), on(diff(x**2 + y**2, x).subs(x, 1)*(x - 1) + diff(x**2 + y**2, y).subs(y, 3)*(y - 3), [(1, 3), (10, 0), (4, 2), (-2, 4), (3, 1), (0, 0), (0, 10), (1, 2)], env=[{x: 1, y: 3}, {x: 4, y: 2}], every=False), E([e5[0][1], e5[1][1]], env=[{x: 1, y: 3}, {x: -3, y: -1}], every=False), E(kk, env=[{k: 4, x: -2, y: 2}, {k: -4, x: 2, y: -2}], every=False), E(list(e7), env=[{x: 3, y: 4}, {x: -4, y: -3}]))
def ratio(p, q, u, w, c, r):  # w*AP = u*BP となる点の式が、中心 c 半径 r の円か
    e = w**2*((x - p[0])**2 + (y - p[1])**2) - u**2*((x - q[0])**2 + (y - q[1])**2); return on(e, ring(c, r), env=[{x: v[0], y: v[1]} for v in ring(c, r)[:2]])
eqd = solve((x**2 + y**2) - (x - 4)**2 - (y - 2)**2, y)[0]
truth("9-3", circ((1, 0), 2), on((x - 1)**2 - (x - 5)**2, grid_, env={x: 3, y: 2}), Y(eqd, env=[{x: 1, y: 3}, {x: 5, y: -5}], every=False), ratio((-3, 0), (3, 0), 2, 1, (5, 0), 4),
      on(((2*x - 6)**2 + (2*y)**2 - 4), ring((3, 0), 1), env=[{x: 3, y: 1, SYM["s"]: 0, t: 2}, {x: 4, y: 0, SYM["s"]: 2, t: 0}, {x: 0, y: 2, SYM["s"]: 0, t: 2}], every=False), E([8, 0, 4], env=[{x: 4, y: 0}, {x: 8, y: 4}]))
assert all(same((x**2 + y**2 - 4*((x - 6)**2 + y**2)).subs({x: p[0], y: p[1]}), 0) for p in ring((8, 0), 4)[:4])
pts4 = [(u, v) for u in range(0, 9) for v in range(0, 9)]
best = lambda ok, f: max(((f(u, v), u, v) for u in range(0, 9) for v in range(0, 9) if ok(u, v)))
b5 = best(lambda u, v: u + v <= 5 and 3*u + v <= 9, lambda u, v: 2*u + v); b6 = best(lambda u, v: u + 2*v <= 8 and 2*u + v <= 10, lambda u, v: u + v)
truth("9-4", E(None), E(None, env={SYM["r"]: 3}), E("式", env=[{x: 0, y: 2}, {x: 0, y: 0}], every=False, points=[({x: u, y: v}, u + v < 2) for u, v in grid_]), E(sum(1 for u, v in pts4 if u >= 1 and v >= 1 and u + v <= 4), env=[{x: u, y: v} for u, v in pts4 if u >= 1 and v >= 1 and u + v <= 4]), E(b5[0], env={x: b5[1], y: b5[2]}), E(b6[0], env={x: b6[1], y: b6[2]}))
ev = lambda **o: {"every": False, **o}
truth("10-0", E(R(1, 4)**2, chain=False), E(sp.real_root(64, 3)), E(sp.real_root(16, 4)**3), E(sp.powsimp(SS(3)**R(1, 4) * SS(3)**R(7, 4))), E(SS(2)**(R(3, 2)*4 - 4)), E(simplify(SS(9)**R(1, 3) * SS(9)**R(1, 6))), E(sp.sqrt(4)**3, env={x: R(3, 2)}))
truth("10-1", E([8, 1, R(1, 4)], env=[{x: 3, y: 8}, {x: 0, y: 1}, {x: -2, y: R(1, 4)}], **ev()), E(None, env=[{x: 1, a: 2}]), E(solve(sp.log(9)*x - sp.log(27), x)[0], env={x: R(3, 2)}), E(solve(SS(2)**(x - 1) - R(1, 8), x)[0], env={x: -2}),
      E("式", env={x: 2}, points=[({x: v}, 5.0**float(v) <= 25 + 1e-9) for v in (-3, 0, 1, 2, R(5, 2), 4, 5)]), E("式", env={x: 4}, points=[({x: v}, .5**float(v) < .125 - 1e-12) for v in (-2, 0, 2, 3, R(7, 2), 5, 9)]), E([min(k_ for k_ in range(20) if R(1, 2)**k_ <= R(1, 32))], env={n_: 5}))
lg = lambda b, v: sp.simplify(log(SS(v))/log(SS(b)))
truth("10-2", E(3 if 4**3 == 64 else None), E(-2 if R(5)**-2 == R(1, 25) else None), E(sp.nsimplify((log(3)/log(6) + log(12)/log(6)).evalf(30))), E(sp.nsimplify((2*log(6)/log(2) - log(9)/log(2)).evalf(30))), E(R(5, 2) if SS(4)**R(5, 2) == 32 else None), E(sp.nsimplify((log(3)/log(2)*log(8)/log(3)).evalf(30))), E([1, (R(5, 3) - 1)*60] if SS(8)**R(5, 3) == 32 else None, env={t: R(5, 3)}))
truth("10-3", E("式", env=[{x: 0}, {x: -4}], **ev(), points=[({x: v}, v + 4 > 0) for v in (-9, -5, -4, R(-7, 2), 0, 4, 9)]), E(3**2 + 1, env={x: 10}), E("式", env={x: 8}, points=[({x: v}, bool(v > 0 and v < 2**5)) for v in (-3, 0, R(1, 2), 9, 16, 31, 32, 33)], **ev()), E([10000 - 3010], env={x: 1}), E(len(str(2**50))), E(min(v for v in range(1, 40) if 5**v > 10**5), env={n_: 8}), E(min(v for v in range(1, 40) if 2**v > 10**6), env={n_: 20}))
aa, bb = SYM["α"], SYM["β"]
truth("11-0", E(pi*120/180), E([225] if same(R(5, 4)*180, 225) else None), E([4*pi, 12*pi] if same(6*R(2, 3)*pi, 4*pi) and same(pi*36*R(1, 3), 12*pi) else None, env={SYM["l"]: 4*pi, SYM["S"]: 12*pi, SYM["r"]: 6, th: 2*pi/3}), E(sin(4*pi/3)), E(sin(3*pi/4)/cos(3*pi/4)), E(cos(13*pi/6)), E(12 + 10*sin(17*pi/6)))
def spot(f, hi=2, close=False, lo=0):  # 12分のπ きざみで 0 になる角
    return [pi*j/12 for j in range(lo, 12*hi + (1 if close else 0)) if abs(complex(SS(f).subs(th, pi*j/12).evalf())) < 1e-12]
th2 = [{th: v} for v in spot(sin(th) - R(1, 2))]
truth("11-1", E([-4, 4, 2*pi], env={y: 4, th: 0}), E(2*pi/3, env={th: 2*pi/3}), E(-pi/6, env={th: -pi/6}), E(spot(sin(th) - R(1, 2)), env=th2), E(spot(cos(th) + sqrt(2)/2), env=[{th: v} for v in spot(cos(th) + sqrt(2)/2)]), E([v for v in spot(sin(th) - sqrt(2)/2)], env=[{th: pi/2}, {th: pi/4}, {th: 3*pi/4}, {th: 0}]),
      E("式", env=[{t: 1}, {t: 3}, {t: 5}], points=[({t: v}, bool(5 + 2*sin(pi*v/6) >= 6)) for v in (0, R(1, 2), 1, 2, 3, 5, R(11, 2), 7, 9, 12)], every=False))
Ta, Tb = sp.atan(3), sp.atan(2)
sa = sp.asin(R(1, 3)); qa = sp.asin(R(1, 4))
truth("11-2", E((sqrt(6) - sqrt(2))/4 if abs(float(sin(pi/12).evalf()) - float(((sqrt(6) - sqrt(2))/4).evalf())) < 1e-12 else None), E(sp.nsimplify(tan(Ta + Tb).evalf(30)), env={aa: Ta, bb: Tb}), E(2*sin(sa)*cos(sa), env={aa: sa}), E(cos(qa)**2 - sin(qa)**2, env={aa: qa}), E(spot(sin(2*th) - sin(th), 1, True), env=[{th: 0}, {th: pi/3}, {th: pi}]), E([45], env={aa: sp.atan(R(1, 2)), bb: sp.atan(R(1, 3))}))
ph = sp.atan(R(1, 2))
truth("11-3", E([2, pi/6]), E([sqrt(2), pi/4]), E([sqrt(5), -sqrt(5)], env={th: pi/2 - ph, y: sqrt(5), aa: ph}), E(spot(sin(th) + cos(th) - 1), env=[{th: 0}, {th: pi/2}]), E([2, -1], env=[{th: 2*pi/3, y: 2}, {th: 0, y: -1}]), E([5], env={aa: sp.atan(R(4, 3)), th: R(1, 3)}))
gr = [i / 500 * math.pi for i in range(501)] if "math" in globals() else [i / 500 * 3.141592653589793 for i in range(501)]
import math as mt
assert abs(max(2*mt.sin(v*2) + mt.cos(v*2) for v in gr) - 5**.5) < 1e-3 and abs(max(3**.5*mt.sin(v) - mt.cos(v) for v in gr) - 2) < 1e-3 and abs(min(3**.5*mt.sin(v) - mt.cos(v) for v in gr) + 1) < 1e-9
assert all(abs(2*mt.sin(v + mt.pi/6) - 3**.5*mt.sin(v) - mt.cos(v)) < 1e-9 and abs(2**.5*mt.sin(v - mt.pi/4) - mt.sin(v) + mt.cos(v)) < 1e-9 for v in gr)
f1, f3, f5 = x**2 - 2*x, x**3 + 4*x**2 - 5*x + 1, x**3 - 2*x**2 + 3
truth("12-0", E((f1.subs(x, 4) - f1.subs(x, 1))/3, fn={"f": (x, f1)}), E(sp.limit(((3 + h)**2 - 9)/h, h, 0), fn={"f": (x, x**2)}, env={h: 2}), E(diff(f3, x), fn={"f": (x, f3)}), E(diff((x + 2)*(x - 5), x), env={x: 6, y: 8}), E(diff(f5, x).subs(x, 2), fn={"f": (x, f5)}), E(solve(diff(x**2 + a*x + 1, x).subs(x, 3) - 10, a)[0], env={a: 4}, fn={"f": (x, x**2 + 4*x + 1)}, every=False), E(diff(2*t**2 + t, t).subs(t, 3), env={t: 3}))
def tg(f, p): return sp.expand(diff(f, x).subs(x, p)*(x - p) + SS(f).subs(x, p))
def Z(f, p): g = tg(f, p); return Y(g, env=[{x: p, y: g.subs(x, p)}, {x: 7, y: g.subs(x, 7)}], every=False)
p5 = solve(diff(x**2 + 2*x, x) - 6, x)[0]; p6 = [v for v in solve(tg(x**2, a).subs(x, 0) + 4, a)]
truth("12-1", E(diff(x**2 - 3*x, x).subs(x, 4)), Z(x**2, 3), Z(x**2 - 4*x + 5, 1), Z(x**3 - x, 1), Z(x**2 + 2*x, p5), E(sorted([diff(x**2, x).subs(x, v) for v in p6], reverse=True), env=[{a: 2, x: 0, y: -4}, {a: -2, x: 0, y: -4}, {a: 2, x: 2, y: 4}], every=False), E(tg(-x**2 + 4*x, 1).subs(x, 3), env=[{x: 1, y: 3}, {x: 3, y: 7}]))
def ext(f): z_ = [(SS(f).subs(x, v), diff(f, x, 2).subs(x, v)) for v in solve(diff(f, x), x)]; return [v for v, w in z_ if w < 0] + [v for v, w in z_ if w > 0]
g5 = 2*x**3 - 3*x**2 - 12*x; v5 = [g5.subs(x, v) for v in [0, 3] + [v for v in solve(diff(g5, x), x) if 0 < v < 3]]
vol = x*(12 - 2*x)**2
truth("12-2", E("式", env=[{x: 3}, {x: 4}], points=[({x: v}, bool(diff(x**2 - 6*x + 1, x).subs(x, v) > 0)) for v in (-3, 0, 2, 3, R(7, 2), 6, 9)], fn={"f": (x, x**2 - 6*x + 1)}, every=False), E(ext(x**3 - 27*x), env=[{x: 3}, {x: -3}]), E(ext(x**3 - 6*x**2 + 9*x + 2), env=[{x: 1}, {x: 3}, {x: 2}]), E(ext(-x**3 + 3*x**2 + 1), env=[{x: 0}, {x: 2}, {x: 1}]), E([max(v5), min(v5)], env=[{x: 0}, {x: 2}, {x: 3}]), E(len([v for v in sp.Poly(x**3 - 3*x**2 + 2, x).nroots() if abs(sp.im(v)) < 1e-9]), env=[{x: 0}, {x: 2}, {x: 1}]), E([v for v in solve(diff(vol, x), x) if 0 < v < 6], env={x: 2, SYM["V"]: 128}, fn={"dy": sp.expand(diff(vol, x))}))
truth("12-3", E(integrate(6*x**2 - 4*x, x) + C_), E(integrate(x**2 - 2*x + 5, x) + C_), E(integrate(4*x - 3, x) + 3, env={C_: 3}, fn={"F": (x, 2*x**2 - 3*x + 3)}), E(integrate(2*x + 1, (x, 1, 3)), chain=False), E(integrate(3*x**2 - 2*x, (x, -1, 2)), chain=False), E(integrate(3*x**2 + 4*x + 1, (x, -2, 2))), E(integrate(3*t**2 + 2, (t, 0, 2))))
assert (2*x**2 - 3*x + 3).subs(x, 1) == 2
def gap(f, g=0): r = sorted(solve(SS(f) - g, x)); return sp.Abs(integrate(sp.expand(SS(f) - g), (x, r[0], r[-1]))), r
truth("12-4", E(integrate(x**2 + 2, (x, 0, 3))), E(gap(9 - x**2)[0], env=[{x: 3}, {x: -3}]), E(gap(3*x**2 - 6*x)[0], env=[{x: 0}, {x: 2}]), E(gap(x**2, 2*x + 3)[0], env=[{x: 3, y: 9}, {x: -1, y: 1}]), E(gap(x**2 - 3*x, 3*x - x**2)[0], env=[{x: 0, y: 0}, {x: 3, y: 0}]), E(gap(-x**2 + 4*x, x)[0], env=[{x: 0, y: 0}, {x: 3, y: 3}]))
