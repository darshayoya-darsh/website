import { readFileSync } from 'node:fs';
import postcss from 'postcss';

// The member stylesheet is unchanged. Drop only rules that require a member-only
// class from the guest stylesheet; retain shared selectors, ordering and at-rules.
const memberOnly = /\.azu-(?:admin-(?!(?:ok|err|note|h|badge)\b)[\w-]+|(?:agent|sky|dict|pt|st|planner|lab|calc|sch|research|roadmap|portfolio|grapher|models|race|schedule|notif|faculty|hero|course|term|track|deck|opp|exp|res|alumni|mic|batchbar)(?:-[\w-]+)?)(?![\w-])/;
export function guestStyles() {
    return {
        name: 'azu-guest-styles',
        enforce: 'pre',
        load(id) {
            if (!id.endsWith('/style.css?guest')) return;
            const file = id.slice(0, -'?guest'.length);
            this.addWatchFile(file);
            const css = postcss.parse(readFileSync(file, 'utf8'), { from: file });
            css.walkRules(rule => {
                // Do not infer scope from negation or functional selectors.
                const keep = rule.selectors.filter(selector => /\(|\\/.test(selector) || !memberOnly.test(selector));
                if (keep.length === 0) rule.remove();
                else if (keep.length < rule.selectors.length) rule.selectors = keep;
            });
            return css.toString();
        },
    };
}
