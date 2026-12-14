import React from 'react';
import { Crumb } from './ui';
import { Icon } from './Icon';
import { t, useLang, readLang } from './i18n';
import {
    TEMPLATES, FONTS, MAX_INPUT_SLIDES, MAX_BULLETS, MAX_PLAN_SLIDES,
    buildPlan, bulletLines, parseOutline, exportPptx, safeFileName, fitTitle, fitBody, fitHeading,
} from './deckModel';
import type { DeckSettings, DeckSlide, PlanSlide, TemplateId, FontId, DeckLang } from './deckModel';

/* "منشئ العرض التقديمي": the student writes headings and points, picks a template,
   and gets a .pptx built in the browser. No server, no upload, nothing leaves the device.

   Motion inside a slide is deliberately replaced by splitting the content across more
   slides (one point per press): hand-written animation XML is what broke the file on
   PowerPoint for Android before, so this tool does not write any. */

const DRAFT = 'azu.deck.v1';

const today = (lang: DeckLang) => new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const newSlide = (): DeckSlide => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: '', bullets: '' });

const starter = (): DeckSlide[] => [{ ...newSlide(), title: '', bullets: '' }];

type Draft = { settings: DeckSettings; slides: DeckSlide[]; paste: string };

function loadDraft(): Draft | null {
    try {
        const raw = localStorage.getItem(DRAFT);
        if (!raw) return null;
        const d = JSON.parse(raw) as Draft;
        if (!d || !d.settings || !Array.isArray(d.slides)) return null;
        return d;
    } catch { return null; }
}

/* ---------- preview ----------
   Drawn at 100 px per inch, exactly the geometry the .pptx uses, then scaled to fit. */

const PX = 100;
const pt = (n: number) => (n * PX) / 72;

function SlideView({ p, s }: { p: PlanSlide; s: DeckSettings }) {
    const tpl = TEMPLATES[s.template];
    const font = FONTS[s.font];
    const rtl = s.lang === 'ar';
    const side = rtl ? 'right' : 'left';
    const box: React.CSSProperties = { position: 'absolute', fontFamily: font.css, direction: rtl ? 'rtl' : 'ltr', textAlign: rtl ? 'right' : 'left' };
    const logo = `${import.meta.env.BASE_URL}icon-192.png`;

    if (p.kind === 'cover') {
        return <div style={{ position: 'absolute', inset: 0, background: `#${tpl.bg}`, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, bottom: 0, [side]: 0, width: 20, background: `#${tpl.accent}` }} />
            {s.logo && <img src={logo} alt="" style={{ position: 'absolute', top: 45, [rtl ? 'left' : 'right']: 62, width: 70, height: 70, borderRadius: '50%' }} />}
            <div style={{ ...box, top: 155, left: 90, width: 820, height: 145, display: 'flex', alignItems: 'flex-end', justifyContent: rtl ? 'flex-end' : 'flex-start' }}>
                <span style={{ fontSize: pt(fitTitle(p.title)), fontWeight: 700, lineHeight: 1.05, color: `#${tpl.ink}` }}>{p.title}</span>
            </div>
            <div style={{ position: 'absolute', top: 312, [side]: 90, width: 170, height: 5.5, background: `#${tpl.accent}` }} />
            {p.subtitle ? <div style={{ ...box, top: 328, left: 90, width: 820, fontSize: pt(17), color: `#${tpl.dim}` }}>{p.subtitle}</div> : null}
            {[s.author.trim(), s.date].filter(Boolean).length ? <div style={{ ...box, top: 562 - 85, left: 90, width: 820, fontSize: pt(12.5), color: `#${tpl.dim}` }}>
                {[s.author.trim(), s.date].filter(Boolean).join('  ·  ')}
            </div> : null}
        </div>;
    }

    if (p.kind === 'end') {
        return <div style={{ position: 'absolute', inset: 0, background: `#${tpl.bg}`, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, bottom: 0, [side]: 0, width: 20, background: `#${tpl.accent}` }} />
            <div style={{ position: 'absolute', top: 235, [side]: 90, width: 170, height: 5.5, background: `#${tpl.accent}` }} />
            <div style={{ ...box, top: 245, left: 90, width: 820, fontSize: pt(40), fontWeight: 700, color: `#${tpl.ink}` }}>{rtl ? 'شكرًا' : 'Thank you'}</div>
            {[p.title, s.author.trim()].filter(Boolean).length ? <div style={{ ...box, top: 355, left: 90, width: 820, fontSize: pt(14), color: `#${tpl.dim}` }}>
                {[p.title, s.author.trim()].filter(Boolean).join('  ·  ')}
            </div> : null}
        </div>;
    }

    const bandH = 92;
    const hasBand = tpl.band !== tpl.bg;
    return <div style={{ position: 'absolute', inset: 0, background: `#${tpl.bg}`, overflow: 'hidden' }}>
        {hasBand
            ? <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bandH, background: `#${tpl.band}` }} />
            : <div style={{ position: 'absolute', top: bandH, left: 0, right: 0, height: 2.5, background: `#${tpl.line}` }} />}
        <div style={{ ...box, top: 16, left: 90, width: 820, height: bandH - 30, display: 'flex', alignItems: 'center', justifyContent: rtl ? 'flex-end' : 'flex-start' }}>
            <span style={{ fontSize: pt(fitHeading(p.title)), fontWeight: 700, color: `#${hasBand ? tpl.bandInk : tpl.ink}`, lineHeight: 1.15 }}>{p.title}</span>
        </div>
        <div style={{ position: 'absolute', top: bandH + 18, [side]: 90, width: 220, height: 5, background: `#${tpl.accent}` }} />
        {p.bullets.length ? <ul style={{
            ...box, top: bandH + 48, left: 90, width: 820, margin: 0,
            paddingInlineStart: 24, paddingInlineEnd: 0,
            fontSize: pt(fitBody(p.bullets.length)), lineHeight: 1.15, listStyle: 'disc',
        }}>
            {p.bullets.map((b, i) => <li key={i} style={{
                marginBottom: pt(12), color: `#${b.hot ? tpl.accent : tpl.ink}`,
                fontWeight: b.hot ? 700 : 400, paddingInlineStart: 4,
            }}>{b.text}</li>)}
        </ul> : null}
        {s.numbers ? <div style={{ ...box, top: 562 - 45, [rtl ? 'right' : 'left']: 55, width: 50, fontSize: pt(10), color: `#${tpl.dim}` }}>{p.page}</div> : null}
    </div>;
}

function Stage({ p, s }: { p: PlanSlide; s: DeckSettings }) {
    const ref = React.useRef<HTMLDivElement>(null);
    const [k, setK] = React.useState(0.5);
    React.useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const fit = () => setK(el.clientWidth / 1000);
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return <div ref={ref} className="azu-dk-stage">
        <div className="azu-dk-frame" style={{ transform: `scale(${k})` }}>
            <SlideView p={p} s={s} />
        </div>
    </div>;
}

/* ---------- the page ---------- */

export function DeckMakerPage() {
    const lang = useLang();
    const draft = React.useMemo(() => loadDraft(), []);
    const [settings, setSettings] = React.useState<DeckSettings>(() => draft?.settings ?? {
        title: '', subtitle: '', author: '', date: today(readLang()),
        lang: readLang(), template: 'cream', font: 'cairo',
        progressive: true, numbers: true, closing: true, logo: true,
    });
    const [slides, setSlides] = React.useState<DeckSlide[]>(() => (draft?.slides?.length ? draft.slides : starter()));
    const [paste, setPaste] = React.useState(draft?.paste ?? '');
    const [at, setAt] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    const [msg, setMsg] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

    const set = <K extends keyof DeckSettings>(k: K, v: DeckSettings[K]) => setSettings((s) => ({ ...s, [k]: v }));

    /* The byline date follows the deck language until the student writes their own. */
    const autoDate = React.useRef(true);
    React.useEffect(() => { if (autoDate.current) setSettings((s) => ({ ...s, date: today(s.lang) })); }, [settings.lang]);

    React.useEffect(() => {
        const d: Draft = { settings, slides, paste };
        try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* storage full or blocked */ }
    }, [settings, slides, paste]);

    const filled = slides.filter((s) => s.title.trim() || bulletLines(s.bullets).length);
    const plan = React.useMemo(() => buildPlan(settings, filled), [settings, filled.length, JSON.stringify(filled.map((f) => [f.title, f.bullets]))]);
    const cur = plan[Math.min(at, plan.length - 1)];

    React.useEffect(() => { if (at > plan.length - 1) setAt(Math.max(0, plan.length - 1)); }, [plan.length]);

    const patch = (id: string, p: Partial<DeckSlide>) => setSlides((all) => all.map((s) => (s.id === id ? { ...s, ...p } : s)));
    const move = (i: number, by: number) => setSlides((all) => {
        const j = i + by;
        if (j < 0 || j >= all.length) return all;
        const next = [...all];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
    });
    const remove = (id: string) => setSlides((all) => (all.length > 1 ? all.filter((s) => s.id !== id) : all));
    const addSlide = () => setSlides((all) => (all.length >= MAX_INPUT_SLIDES ? all : [...all, newSlide()]));

    const importOutline = () => {
        const parsed = parseOutline(paste);
        if (!parsed.length) return;
        setSlides(parsed.map((p) => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, title: p.title, bullets: p.bullets.join('\n') })));
        setPaste('');
        setAt(0);
        setMsg(null);
    };

    const reset = () => { setSettings((s) => ({ ...s, title: '', subtitle: '', author: '' })); setSlides(starter()); setPaste(''); setAt(0); setMsg(null); };

    const onBuild = async () => {
        if (!settings.title.trim()) { setMsg({ kind: 'err', text: t('deck.err_title') }); return; }
        if (!filled.length) { setMsg({ kind: 'err', text: t('deck.err_empty') }); return; }
        if (plan.length > MAX_PLAN_SLIDES) { setMsg({ kind: 'err', text: t('deck.err_big', { n: MAX_PLAN_SLIDES }) }); return; }
        setBusy(true); setMsg(null);
        try {
            const { blob, fileName } = await exportPptx(plan, settings);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = fileName;
            document.body.appendChild(a); a.click(); a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 5000);
            setMsg({ kind: 'ok', text: t('deck.ok', { f: fileName }) });
        } catch {
            setMsg({ kind: 'err', text: t('deck.err_fail') });
        }
        setBusy(false);
    };

    const TPL: { id: TemplateId; k: string }[] = [
        { id: 'cream', k: 'deck.tpl.cream' }, { id: 'white', k: 'deck.tpl.white' },
        { id: 'dark', k: 'deck.tpl.dark' }, { id: 'graphite', k: 'deck.tpl.graphite' },
    ];
    const FNT: { id: FontId; k: string }[] = [
        { id: 'cairo', k: 'deck.font.cairo' }, { id: 'almarai', k: 'deck.font.almarai' }, { id: 'office', k: 'deck.font.office' },
    ];

    return <section className="azu-section azu-flow">
        <Crumb items={[{ label: t('crumb.home'), to: '/' }, { label: t('nav.tools'), to: '/tools' }, { label: t('deck.title') }]} />
        <div className="azu-kicker">{t('deck.kicker')}</div>
        <h1 className="azu-title">{t('deck.title')}</h1>
        <p className="azu-lead">{t('deck.lead')}</p>

        <div className="azu-dk-wrap">
            <div className="azu-dk-main">
                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">1</span>{t('deck.s1')}</h2>
                    <div className="azu-dk-field">
                        <label htmlFor="dk-title">{t('deck.f_title')}</label>
                        <input id="dk-title" type="text" dir="auto" maxLength={90} value={settings.title}
                            placeholder={t('deck.f_title_ph')} onChange={(e) => set('title', e.target.value)} />
                    </div>
                    <div className="azu-dk-grid2">
                        <div className="azu-dk-field">
                            <label htmlFor="dk-sub">{t('deck.f_sub')}</label>
                            <input id="dk-sub" type="text" dir="auto" maxLength={90} value={settings.subtitle}
                                placeholder={t('deck.f_sub_ph')} onChange={(e) => set('subtitle', e.target.value)} />
                        </div>
                        <div className="azu-dk-field">
                            <label htmlFor="dk-author">{t('deck.f_author')}</label>
                            <input id="dk-author" type="text" dir="auto" maxLength={60} value={settings.author}
                                placeholder={t('deck.f_author_ph')} onChange={(e) => set('author', e.target.value)} />
                        </div>
                    </div>
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">2</span>{t('deck.s2')}</h2>
                    <div className="azu-dk-tpls" role="group" aria-label={t('deck.tpl')}>
                        {TPL.map((x) => {
                            const tp = TEMPLATES[x.id];
                            return <button key={x.id} type="button" className="azu-dk-tpl" aria-pressed={settings.template === x.id}
                                onClick={() => set('template', x.id)}>
                                <span className="azu-dk-swatch" style={{ background: `#${tp.bg}` }}>
                                    <i style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 14, background: `#${tp.band}` }} />
                                    <i style={{ position: 'absolute', top: 20, insetInlineStart: 8, width: 18, height: 3, background: `#${tp.accent}` }} />
                                    <i style={{ position: 'absolute', top: 29, insetInlineStart: 8, width: 34, height: 2, background: `#${tp.dim}` }} />
                                    <i style={{ position: 'absolute', top: 35, insetInlineStart: 8, width: 26, height: 2, background: `#${tp.dim}` }} />
                                </span>
                                <span>{t(x.k)}</span>
                            </button>;
                        })}
                    </div>

                    <div className="azu-dk-grid2" style={{ marginTop: 16 }}>
                        <div className="azu-dk-field">
                            <label htmlFor="dk-font">{t('deck.font')}</label>
                            <select id="dk-font" value={settings.font} onChange={(e) => set('font', e.target.value as FontId)}>
                                {FNT.map((f) => <option key={f.id} value={f.id}>{t(f.k)}</option>)}
                            </select>
                        </div>
                        <div className="azu-dk-field">
                            <label>{t('deck.lang')}</label>
                            <div className="azu-dk-seg" role="group" aria-label={t('deck.lang')}>
                                <button type="button" aria-pressed={settings.lang === 'ar'} onClick={() => set('lang', 'ar')}>{t('deck.lang.ar')}</button>
                                <button type="button" aria-pressed={settings.lang === 'en'} onClick={() => set('lang', 'en')}>{t('deck.lang.en')}</button>
                            </div>
                        </div>
                    </div>
                    <p className="azu-dk-note">{t('deck.font_note')}</p>
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">3</span>{t('deck.s3')}</h2>
                    <div className="azu-dk-list">
                        {slides.map((sl, i) => <div key={sl.id} className="azu-dk-slidecard">
                            <div className="azu-dk-slidebar">
                                <span className="azu-dk-idx">{i + 1}</span>
                                <input className="azu-dk-stitle" type="text" dir="auto" maxLength={90} value={sl.title}
                                    placeholder={t('deck.slide_title_ph')} aria-label={t('deck.slide_n', { n: i + 1 })}
                                    onChange={(e) => patch(sl.id, { title: e.target.value })} />
                                <button type="button" className="azu-dk-iconbtn" onClick={() => move(i, -1)} disabled={i === 0}
                                    aria-label={t('deck.up')} title={t('deck.up')}><Icon name="up" size={15} /></button>
                                <button type="button" className="azu-dk-iconbtn" onClick={() => move(i, 1)} disabled={i === slides.length - 1}
                                    aria-label={t('deck.down')} title={t('deck.down')}><Icon name="down" size={15} /></button>
                                <button type="button" className="azu-dk-iconbtn azu-dk-del" onClick={() => remove(sl.id)} disabled={slides.length === 1}
                                    aria-label={t('deck.del')} title={t('deck.del')}><Icon name="close" size={15} /></button>
                            </div>
                            <textarea dir="auto" rows={3} maxLength={1200} value={sl.bullets} placeholder={t('deck.bullets_ph')}
                                aria-label={t('deck.bullets_aria', { n: i + 1 })} onChange={(e) => patch(sl.id, { bullets: e.target.value })} />
                        </div>)}
                    </div>
                    <button type="button" className="azu-dk-add" onClick={addSlide} disabled={slides.length >= MAX_INPUT_SLIDES}>
                        <Icon name="add" size={15} />{t('deck.add_slide')}
                    </button>

                    <details className="azu-dk-paste">
                        <summary>{t('deck.paste')}</summary>
                        <p className="azu-dk-note">{t('deck.paste_hint')}</p>
                        <textarea dir="auto" rows={5} value={paste} placeholder={'# عنوان الشريحة\n- النقطة الأولى\n- النقطة التانية'}
                            aria-label={t('deck.paste')} onChange={(e) => setPaste(e.target.value)} />
                        <button type="button" className="azu-dk-btn" onClick={importOutline} disabled={!paste.trim()}>{t('deck.paste_btn')}</button>
                    </details>
                </div>

                <div className="azu-dk-card">
                    <h2 className="azu-dk-h"><span className="azu-dk-n">4</span>{t('deck.s4')}</h2>
                    <label className="azu-dk-check"><input type="checkbox" checked={settings.progressive} onChange={(e) => set('progressive', e.target.checked)} />
                        <span><b>{t('deck.opt_progressive')}</b><i>{t('deck.opt_progressive_note')}</i></span></label>
                    <label className="azu-dk-check"><input type="checkbox" checked={settings.numbers} onChange={(e) => set('numbers', e.target.checked)} />
                        <span><b>{t('deck.opt_numbers')}</b></span></label>
                    <label className="azu-dk-check"><input type="checkbox" checked={settings.closing} onChange={(e) => set('closing', e.target.checked)} />
                        <span><b>{t('deck.opt_closing')}</b></span></label>
                    <label className="azu-dk-check"><input type="checkbox" checked={settings.logo} onChange={(e) => set('logo', e.target.checked)} />
                        <span><b>{t('deck.opt_logo')}</b></span></label>
                    <p className="azu-dk-note">{t('deck.note_anim')}</p>
                    <button type="button" className="azu-dk-reset" onClick={reset}>{t('deck.reset')}</button>
                </div>
            </div>

            <aside className="azu-dk-side">
                <div className="azu-dk-preview">
                    <div className="azu-dk-preview-head">
                        <span>{t('deck.preview')}</span>
                        <span className="azu-dk-count">{t('deck.of', { i: Math.min(at + 1, plan.length), n: plan.length })}</span>
                    </div>
                    {cur ? <Stage p={cur} s={settings} /> : <div className="azu-dk-stage azu-dk-stage-empty">{t('deck.empty_preview')}</div>}
                    <div className="azu-dk-nav">
                        <button type="button" className="azu-dk-iconbtn" onClick={() => setAt((v) => Math.max(0, v - 1))} disabled={at === 0}
                            aria-label={t('deck.prev')} title={t('deck.prev')}><Icon name="back" size={16} /></button>
                        <span className="azu-dk-count">{t('deck.count', { n: plan.length })}</span>
                        <button type="button" className="azu-dk-iconbtn" onClick={() => setAt((v) => Math.min(plan.length - 1, v + 1))} disabled={at >= plan.length - 1}
                            aria-label={t('deck.next')} title={t('deck.next')}><Icon name="arrow" size={16} /></button>
                    </div>
                </div>

                <button type="button" className="azu-dk-build" onClick={onBuild} disabled={busy}>
                    <Icon name="download" size={17} />{busy ? t('deck.building') : t('deck.build')}
                </button>
                {msg && <p className={msg.kind === 'ok' ? 'azu-dk-msg ok' : 'azu-dk-msg err'} role="status" dir="auto">{msg.text}</p>}
                <p className="azu-dk-note azu-dk-note-save">{t('deck.saved')}</p>
            </aside>
        </div>
    </section>;
}
