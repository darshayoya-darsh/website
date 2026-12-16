import * as A from 'astronomy-engine';
const t = new Date('2026-12-16T13:01:00Z');
const obs = new A.Observer(30.05, 31.0, 20);
const bodies = [['Sun', A.Body.Sun],['Moon', A.Body.Moon],['Mercury', A.Body.Mercury],['Venus', A.Body.Venus],['Mars', A.Body.Mars],['Jupiter', A.Body.Jupiter],['Saturn', A.Body.Saturn]];
const out = {};
for (const [name, body] of bodies) {
  const eq = A.Equator(body, t, obs, true, true);
  const h = A.Horizon(t, obs, eq.ra, eq.dec, 'normal');
  out[name] = { raDeg: +(eq.ra * 15).toFixed(4), dec: +eq.dec.toFixed(4), az: +h.azimuth.toFixed(3), alt: +h.altitude.toFixed(3) };
}
console.log(JSON.stringify(out));
