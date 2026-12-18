import React from 'react';
import { FileCard, Link, Navigate, Route, Routes } from '@app/router';
import { ThemeSwitch } from './ThemeSwitch';
import { LangSwitch } from './LangSwitch';
import { useHeaderStagger } from './headerStagger';
import { t, useLang } from './i18n';
import { pickLang } from './labels';
import { useAuth } from './auth';
import { profileComplete } from './AcademicFields';
import { Welcome, CompleteProfile, Suspended } from './Gate';
import SessionExpired from './SessionExpired';
import { ChunkBoundary, lazyChunk } from './chunk';
import { RightsLine, ScrollToTop, useRouteTitle } from './ShellShared';
import logo64 from './photos/azu-logo-64.webp';
import logo128 from './photos/azu-logo-128.webp';
import logo256 from './photos/azu-logo-256.webp';

const MemberApp = lazyChunk(() => import('./App').then(m => ({ default: m.MemberApp })));
const MessagePage = lazyChunk(() => import('./MessagePage').then(m => ({ default: m.MessagePage })));
const PrivacyPage = lazyChunk(() => import('./Legal').then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazyChunk(() => import('./Legal').then(m => ({ default: m.TermsPage })));

function GuestApp() {
    useLang();
    useRouteTitle();
    const guestHeaderRef = React.useRef<HTMLElement | null>(null);
    useHeaderStagger(guestHeaderRef);
    return <FileCard>
        <div className="azu-page">
            <ScrollToTop />
            <header className="azu-topbar" ref={guestHeaderRef}>
                <Link to="/" className="azu-brand">
                    <img src={logo128} srcSet={`${logo64} 64w, ${logo128} 128w, ${logo256} 256w`} sizes="(max-width: 640px) 38px, 46px" alt="AZU Science logo" className="azu-brand-logo" width={46} height={46} />
                    <span className="azu-brand-text">
                        <span className="azu-brand-name">AZU Science</span>
                        <span className="azu-brand-sub">{t('header.brand_sub')}</span>
                    </span>
                </Link>
                <nav className="azu-nav" aria-label={t('nav.main')}>
                    <Link to="/contact" style={{ '--i': 0 } as React.CSSProperties}>{t('nav.contact')}</Link>
                    <Link to="/report" style={{ '--i': 1 } as React.CSSProperties}>{t('nav.report')}</Link>
                </nav>
                <ThemeSwitch />
                <LangSwitch />
            </header>
            <div className="azu-route">
            <ChunkBoundary><React.Suspense fallback={<div className="azu-route-wait" aria-busy="true" />}>
            <Routes>
                <Route path="/" element={<Welcome />} />
                <Route path="/signin" element={<Welcome />} />
                <Route path="/contact" element={<MessagePage kind="contact" />} />
                <Route path="/report" element={<MessagePage kind="report" />} />
                {/* صفحتان قانونيتان لازم يتقروا قبل إنشاء الحساب، فمسموح للزائر يشوفهم */}
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </React.Suspense></ChunkBoundary>
            </div>
            <footer className="azu-footer"><div className="azu-footer-bar"><RightsLine /><span><Link to="/contact">{t('nav.contact')}</Link> · <Link to="/report">{t('nav.report')}</Link> · <Link to="/notes">{pickLang('Notes', 'ملاحظات')}</Link> · <Link to="/privacy">{pickLang('Privacy', 'الخصوصية')}</Link> · <Link to="/terms">{pickLang('Terms', 'الشروط')}</Link></span></div></footer>
        </div>
    </FileCard>;
}

export function App() {
    const session = useAuth();
    /* الشريط بره الشلّين: لما الجلسة تنتهي التطبيق بيرجّع للواجهة العامة،
       ولو الشريط جوه شل العضو كان هيختفي في نفس اللحظة اللي محتاجينه فيها. */
    if (!session) return <><SessionExpired /><GuestApp /></>;
    if (session.user.status === 'suspended') return <FileCard><div className="azu-page"><Suspended /></div></FileCard>;
    /* Only students are held at the data gate: an admin, or a supervisor (an account with
       an admin grant), keeps working even if its own profile has no faculty. */
    if (session.user.role !== 'admin' && !session.user.supervisor && !profileComplete(session.user)) return <FileCard><div className="azu-page"><CompleteProfile /></div></FileCard>;
    return <><SessionExpired /><ChunkBoundary><React.Suspense fallback={<div className="azu-route-wait" aria-busy="true" />}><MemberApp /></React.Suspense></ChunkBoundary></>;
}
