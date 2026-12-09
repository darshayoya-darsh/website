// dist/404.html is only a redirect: old path-style links (/website/academic) are
// sent to the hash route (/website/#/academic); everything else goes to the root.
import { writeFileSync } from 'node:fs';
// The redirect keeps its own base: a path under /website/test/ goes back to a hash
// route inside the lane, never to the site root.
const js = `var m=location.pathname.match(/^\\/(website\\/test|website)\\/?/);var base=m?'/'+m[1]+'/':'/';var p=location.pathname.slice(base.length);location.replace(base+(p?'#/'+p:'')+location.search);`;
writeFileSync('dist/404.html', `<!doctype html><html lang="ar"><head><meta charset="UTF-8" /><meta name="robots" content="noindex, nofollow" /><title>AZU Science</title><script>${js}</script></head><body></body></html>`);
// GitHub Pages serves files under underscore paths only when .nojekyll exists.
writeFileSync('dist/.nojekyll', '');
console.log('404.html (redirect) + .nojekyll written');
