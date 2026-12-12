import React from 'react';

/* ترتيب دخول عناصر الهيدر: بنرقّم كل عنصر ظاهر في الهيدر بالترتيب اللي هو
   مرسوم بيه (اللوجو، التابات، البحث، المساعد، الثيم، اللغة، الجرس، الحساب)،
   وCSS بيستخدم الرقم ده في تأخير الحركة. المراقب بيعيد الترقيم لو عنصر
   اتضاف بعدين (زي جرس الإشعارات اللي بيظهر بعد ما نتأكد إن الحساب مشرف). */
export function useHeaderStagger(ref: React.RefObject<HTMLElement | null>) {
    React.useEffect(() => {
        const root = ref.current;
        if (!root) return;
        const apply = () => {
            const items = root.querySelectorAll<HTMLElement>('.azu-topbar > *, .azu-nav > a, .azu-drawer-nav > a');
            let i = 0;
            items.forEach((el) => {
                if (el.classList.contains('azu-nav') || el.classList.contains('azu-drawer-nav')) return;
                el.style.setProperty('--i', String(i++));
            });
        };
        apply();
        const mo = new MutationObserver(apply);
        mo.observe(root, { childList: true, subtree: true });
        return () => mo.disconnect();
    }, [ref]);
}
