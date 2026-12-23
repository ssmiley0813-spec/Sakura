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
truth("8-3", E(sp.expand((4 + 3*I) - (1 - 2*I))), E(sp.expand((2 + 3*I)*(4 - I))), E(list(sp.roots(x**2 + 49, x)), env=[{x: 7*I}, {x: -7*I}]), E(list(sp.roots(x**2 - 4*x + 13, x)), env=[{x: 2 + 3*I}]), E([sp.discriminant(x**2 + 3*x + 5, x)], env={SYM["D"]: -11}), E(simplify(al**2 + be**2), env=AB),
      E("範囲", env=[{k: 2, SYM["D"]: -4}, {k: 1}], points=[({k: v}, bool(Dk.subs(k, v) < 0)) for v in (-3, 0, R(1, 2), 1, R(3, 2), 5)]))
truth("8-4", E(sp.rem(x**3 - 2*x**2 + 4, x - 3, x), fn=P_(x**3 - 2*x**2 + 4)), E(sp.rem(x**3 + 2*x - 5, x + 1, x), env={x: -1}, fn=P_(x**3 + 2*x - 5)), E(sp.factor(x**3 + 2*x**2 - 5*x - 6), env={x: -1}, fn=P_(x**3 + 2*x**2 - 5*x - 6)), E(solve(x**3 - 3*x**2 - 4*x + 12, x), env=[{x: 2}, {x: 3}, {x: -2}]), E(solve(x**4 - 5*x**2 + 4, x), env=[{x: 1, A_: 1}, {x: 2, A_: 4}, {x: -1, A_: 1}, {x: -2, A_: 4}]), E(sp.expand(om**5 + om**4)), E([s for s in solve(x*(x + 1)*(x + 2) - 60, x) if s.is_real], env=[{x: 3}, {x: -3 + sqrt(11)*I}]))
