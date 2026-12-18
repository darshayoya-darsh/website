import React from 'react';
import type { Term } from './dictData';

/* المصطلحات القابلة للضغط: أي مصطلح من المعجم بيظهر جوه تعريف مصطلح تاني بيتحوّل
   لزرار، والضغط عليه بيفتحه. المطابقة بأطول مصطلح الأول وبحدود كلمة، وبنستثني
   الكلمات القصيرة (أقل من ٤ حروف) عشان النص ميبقاش كله لينكات. */

const MIN_LEN = 3;
const MAX_MATCHES = 8;

type Index = { re: RegExp; by: Map<string, Term> };

/* الفهرس بيتبني مرة واحدة لكل قايمة مصطلحات محمّلة (نفس المرجع)، مش لكل كارت. */
const cache = new WeakMap<Term[], Index>();

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function build(all: Term[]): Index {
    const by = new Map<string, Term>();
    for (const t of all) {
        if (t.en && t.en.length >= MIN_LEN) by.set(t.en.toLowerCase(), t);
        if (t.ar && t.ar.length >= MIN_LEN) by.set(t.ar, t);
    }
    const keys = [...by.keys()].sort((a, b) => b.length - a.length).slice(0, 4000);
    if (!keys.length) return { re: /$^/, by };
    const body = keys.map(esc).join('|');
    /* lookbehind مش موجود في سفاري القديم، فبنقع على حدود بسيطة بدل ما الصفحة تقع. */
    try {
        return { re: new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, 'giu'), by };
    } catch {
        return { re: new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, 'giu'), by };
    }
}

export function useGlossIndex(all: Term[]): Index {
    return React.useMemo(() => {
        let idx = cache.get(all);
        if (!idx) { idx = build(all); cache.set(all, idx); }
        return idx;
    }, [all]);
}

export function GlossText({ text, all, onTerm, title }: { text: string; all: Term[]; onTerm: (en: string) => void; title?: string }) {
    const { re, by } = useGlossIndex(all);
    const parts = React.useMemo(() => {
        const out: React.ReactNode[] = [];
        let last = 0;
        let n = 0;
        re.lastIndex = 0;
        let m: RegExpExecArray | null = re.exec(text);
        while (m && n < MAX_MATCHES) {
            const hit = by.get(m[0].toLowerCase());
            const at = m.index + m[0].indexOf(m[0].trim());
            const word = m[0].trim();
            if (!hit || !word) { m = re.exec(text); continue; }
            if (at > last) out.push(text.slice(last, at));
            out.push(<button key={`${at}-${word}`} type="button" className="azu-dict-linkterm azu-gloss" title={title} onClick={() => onTerm(hit.en)}>{word}</button>);
            last = at + word.length;
            n++;
            m = re.exec(text);
        }
        if (last < text.length) out.push(text.slice(last));
        return out;
    }, [text, re, by, onTerm, title]);
    return <>{parts}</>;
}
