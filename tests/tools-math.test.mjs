/* Checks for the maths behind the two tool pages (plotMath.ts).
   Run with:  npx tsx tests/tools-math.test.mjs   */
import { compile, evalAst, findRoots, verticalAsymptotes, windowInfo, endBehavior, linearFit, stats, piecewiseBranch, fmtNum } from '../src/plotMath.ts';

let pass = 0;
const fails = [];
const near = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;
function ok(name, cond, got) {
    if (cond) { pass++; console.log('  ok   ' + name); }
    else { fails.push(name + '  got: ' + JSON.stringify(got)); console.log('  FAIL ' + name + '  got ' + JSON.stringify(got)); }
}
function fn(src, deg = false) {
    const c = compile(src, ['x'], { degrees: deg });
    if (!c.ok) throw new Error('compile failed: ' + src + ' ' + JSON.stringify(c.err));
    return (x) => c.fn({ x });
}
function roots(src, a = -10, b = 10) { return findRoots(fn(src), a, b); }

console.log('\n== polynomials ==');
const cub = fn('x^3 - 3*x + 1');
ok('x^3-3x+1 at x=2 is 3', near(cub(2), 3), cub(2));
const r3 = roots('x^3 - 3*x + 1');
ok('x^3-3x+1 has three roots', r3.length === 3, r3);
ok('roots are -1.879, 0.347, 1.532', near(r3[0], -1.8794, 2e-3) && near(r3[1], 0.3473, 2e-3) && near(r3[2], 1.5321, 2e-3), r3);
const r4 = roots('x^4 - 5*x^2 + 4');
ok('x^4-5x^2+4 has four roots ±1, ±2', r4.length === 4 && near(Math.abs(r4[0]), 2, 2e-3) && near(Math.abs(r4[3]), 2, 2e-3), r4);
ok('degree 10 polynomial evaluates', near(fn('x^10')(2), 1024), fn('x^10')(2));

console.log('\n== rational ==');
const rat = fn('1/(x - 2)');
ok('1/(x-2) at 3 is 1', near(rat(3), 1), rat(3));
ok('1/(x-2) at 2 is not finite', !Number.isFinite(rat(2)), rat(2));
const vaRat = verticalAsymptotes(rat, -10, 10);
ok('1/(x-2) has one vertical asymptote at 2', vaRat.length === 1 && near(vaRat[0], 2, 1e-3), vaRat);
const wiRat = windowInfo(rat, -10, 10);
ok('1/(x-2) domain is two stretches', wiRat.domain.length === 2, wiRat.domain);
ok('1/(x-2) has no roots', roots('1/(x - 2)').length === 0, roots('1/(x - 2)'));
ok('1/(x-2) tends to 0 at both ends', endBehavior(rat, 1).kind === 'finite' && near(endBehavior(rat, 1).value, 0, 1e-6) && endBehavior(rat, -1).kind === 'finite', [endBehavior(rat, 1), endBehavior(rat, -1)]);
const hole = fn('(x^2 - 4)/(x - 2)');
ok('(x²-4)/(x-2) is 4 near 2 but empty at 2', near(hole(2.0001), 4.0001, 1e-3) && !Number.isFinite(hole(2)), hole(2));

console.log('\n== roots / radicals ==');
const sq = fn('sqrt(x)');
ok('sqrt(9) is 3', near(sq(9), 3), sq(9));
ok('sqrt(-1) is not a number', Number.isNaN(sq(-1)), sq(-1));
const wiSq = windowInfo(sq, -10, 10);
ok('sqrt domain starts at 0', wiSq.domain.length === 1 && near(wiSq.domain[0].a, 0, 1e-2), wiSq.domain);
ok('sqrt has one root at 0', roots('sqrt(x)').length === 1 && near(roots('sqrt(x)')[0], 0, 1e-3), roots('sqrt(x)'));
ok('cbrt(-8) is -2', near(fn('cbrt(x)')(-8), -2), fn('cbrt(x)')(-8));

console.log('\n== absolute and piecewise ==');
const abs = fn('|x|');
ok('|−3| is 3 and |3| is 3', near(abs(-3), 3) && near(abs(3), 3), [abs(-3), abs(3)]);
ok('|x| has a single root at 0', roots('|x|').length === 1 && near(roots('|x|')[0], 0, 1e-3), roots('|x|'));
const pw = fn('if(x < 0, -x, x^2)');
ok('piecewise: f(-2)=2 and f(3)=9', near(pw(-2), 2) && near(pw(3), 9), [pw(-2), pw(3)]);
ok('piecewise: f(0)=0', near(pw(0), 0), pw(0));
const pc = compile('if(x < 0, -x, x^2)', ['x']);
const sigL = piecewiseBranch(pc.ast, { x: -1 });
const sigR = piecewiseBranch(pc.ast, { x: 1 });
ok('piecewise branch changes at 0', sigL !== sigR, [sigL, sigR]);
const three = fn('if(x < -1, 1, if(x > 1, 3, 2))');
ok('three-branch piecewise: 1, 2, 3', near(three(-5), 1) && near(three(0), 2) && near(three(5), 3), [three(-5), three(0), three(5)]);

console.log('\n== trigonometry ==');
const tan = fn('tan(x)');
ok('tan(0) is 0', near(tan(0), 0), tan(0));
const vaTan = verticalAsymptotes(tan, -10, 10);
ok('tan has six vertical asymptotes in -10..10', vaTan.length === 6, vaTan);
const want = [-7.8539816, -4.7123890, -1.5707963, 1.5707963, 4.7123890, 7.8539816];
ok('tan asymptotes sit at ±π/2, ±3π/2, ±5π/2', vaTan.length === 6 && vaTan.every((v, i) => near(v, want[i], 1e-2)), vaTan);
const tanRoots = roots('tan(x)');
ok('tan roots are the multiples of π', tanRoots.length === 7 && near(tanRoots[3], 0, 1e-6) && near(Math.abs(tanRoots[0]), 3 * Math.PI, 1e-2), tanRoots);
ok('sin has the expected roots', roots('sin(x)').length === 7, roots('sin(x)'));
ok('sin(30°) is 0.5 in degrees mode', near(fn('sin(x)', true)(30), 0.5, 1e-9), fn('sin(x)', true)(30));
ok('sin(pi/2) is 1 in radians', near(fn('sin(x)')(Math.PI / 2), 1), fn('sin(x)')(Math.PI / 2));

console.log('\n== exponential and logarithm ==');
const ex = fn('e^x');
ok('e^0 is 1 and e^1 is e', near(ex(0), 1) && near(ex(1), Math.E), [ex(0), ex(1)]);
ok('e^x has no roots', roots('e^x').length === 0, roots('e^x'));
ok('e^x runs to +∞ on the right', endBehavior(ex, 1).kind === 'posinf', endBehavior(ex, 1));
ok('e^x tends to 0 on the left', endBehavior(ex, -1).kind === 'finite' && near(endBehavior(ex, -1).value, 0, 1e-6), endBehavior(ex, -1));
const ln = fn('ln(x)');
ok('ln(e) is 1', near(ln(Math.E), 1), ln(Math.E));
ok('ln(-1) is not a number', Number.isNaN(ln(-1)), ln(-1));
ok('ln has one root at 1', roots('ln(x)').length === 1 && near(roots('ln(x)')[0], 1, 1e-6), roots('ln(x)'));
const wiLn = windowInfo(ln, -10, 10);
ok('ln domain is the positive side only', wiLn.domain.length === 1 && wiLn.domain[0].a > -0.05, wiLn.domain);
ok('ln has a vertical asymptote at 0', verticalAsymptotes(ln, -10, 10).length === 1, verticalAsymptotes(ln, -10, 10));
ok('sqrt runs to +∞ on the right', endBehavior(fn('sqrt(x)'), 1).kind === 'posinf', endBehavior(fn('sqrt(x)'), 1));
ok('ln runs to +∞ on the right', endBehavior(fn('ln(x)'), 1).kind === 'posinf', endBehavior(fn('ln(x)'), 1));
ok('sin has no limit at infinity', endBehavior(fn('sin(x)'), 1).kind === 'none', endBehavior(fn('sin(x)'), 1));
ok('2 - 1/x settles on 2', endBehavior(fn('2 - 1/x'), 1).kind === 'finite' && near(endBehavior(fn('2 - 1/x'), 1).value, 2, 1e-6), endBehavior(fn('2 - 1/x'), 1));
ok('log10(1000) is 3', near(fn('log(x)')(1000), 3, 1e-9), fn('log(x)')(1000));

console.log('\n== parsing and errors ==');
ok('implicit multiply: 2x at 3 is 6', near(fn('2x')(3), 6), fn('2x')(3));
ok('implicit multiply: 3sin(x)', near(fn('3sin(x)')(Math.PI / 2), 3), fn('3sin(x)')(Math.PI / 2));
ok('implicit multiply: (x+1)(x-1)', near(fn('(x+1)(x-1)')(3), 8), fn('(x+1)(x-1)')(3));
ok('precedence: -x^2 at 3 is -9', near(fn('-x^2')(3), -9), fn('-x^2')(3));
ok('power is right associative: 2^3^2 is 512', near(fn('2^3^2')(0), 512), fn('2^3^2')(0));
const errOf = (src) => { const c = compile(src, ['x']); return c.ok ? 'ok' : c.err.code; };
ok('empty input is reported as empty', errOf('') === 'empty', errOf(''));
ok('unclosed bracket is reported', errOf('sin(x') === 'paren', errOf('sin(x'));
ok('unknown name is reported', errOf('foo(x)') === 'name', errOf('foo(x)'));
ok('unknown parameter is reported', errOf('z*x') === 'name', errOf('z*x'));
ok('wrong number of arguments is reported', errOf('min(x)') === 'arity', errOf('min(x)'));
ok('stray characters are reported', errOf('x @ 2') === 'syntax', errOf('x @ 2'));

console.log('\n== what the window shows ==');
const rTan = windowInfo(fn('tan(x)'), -10, 10).range;
ok('tan range reads as unbounded both ways', rTan.unboundedUp && rTan.unboundedDown, rTan);
const rCub = windowInfo(fn('x^3 - 3*x + 1'), -10, 10).range;
ok('cubic range stays bounded', !rCub.unboundedUp && !rCub.unboundedDown && near(rCub.max, 971, 1), rCub);
const rExp = windowInfo(fn('e^x'), -10, 10).range;
ok('e^x range is bounded below and unbounded above', rExp.unboundedUp && !rExp.unboundedDown, rExp);
const rRat = windowInfo(fn('1/(x - 2)'), -10, 10).range;
ok('1/(x-2) range is unbounded both ways', rRat.unboundedUp && rRat.unboundedDown, rRat);
const rLn = windowInfo(fn('ln(x)'), -10, 10).range;
ok('ln range in the window is about -4.6 to 2.3', near(rLn.min, -4.0943, 5e-2) && near(rLn.max, 2.3026, 1e-2), rLn);

console.log('\n== table helpers ==');
const st = stats([2, 4, 4, 4, 5, 5, 7, 9]);
ok('mean is 5', near(st.mean, 5), st.mean);
ok('sample standard deviation is 2.138', near(st.sd, 2.1381, 1e-3), st.sd);
const fit = linearFit([{ x: 1, y: 2.1 }, { x: 2, y: 4.2 }, { x: 3, y: 6.3 }]);
ok('least squares finds y = 2.1x', near(fit.m, 2.1) && near(fit.b, 0) && near(fit.r2, 1), fit);
ok('fmtNum rounds to the asked places', fmtNum(2.10049, 3) === '2.100', fmtNum(2.10049, 3));

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) { fails.forEach((f) => console.log('FAILED: ' + f)); process.exit(1); }
