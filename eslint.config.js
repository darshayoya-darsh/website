// ESLint (flat config) لكود src/ المشترك — نفس الشجرة اللي web/ بيبنيها.
// الهدف مش «تجميل» الكود: القواعد هنا بتمسك أعطال حقيقية (hook في مكان غلط،
// فرع مستحيل، مقارنة غلط، catch مش بيعمل حاجة). التنسيق مسؤولية Prettier.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
    {
        ignores: [
            'node_modules/**', 'web/**', 'worker/**', 'scripts/**', 'tests/**',
            'db/**', 'backup/**', 'docs/**', 'src/fallback/**',
        ],
    },
    {
        files: ['src/**/*.{ts,tsx}'],
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        plugins: { 'react-hooks': reactHooks },
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        rules: {
            /* القواعد اللي بتوقف الـCI: أعطال حقيقية مش ذوق. */
            /* ١٣ نداء hook شرطي موجود في الكود حاليًا (نفس عطل لوحة الإدارة اللي
               وقع ٢٧ ديسمبر). القاعدة بتتحوّل لـ'error' في باتش الإصلاح بتاعها،
               وبعدها البوابة هتمنع أي واحدة جديدة. */
            'react-hooks/rules-of-hooks': 'warn',
            'no-cond-assign': 'error',
            'no-fallthrough': 'error',
            'no-self-compare': 'error',
            'no-unmodified-loop-condition': 'error',
            'no-unreachable-loop': 'error',
            'no-constant-binary-expression': 'error',
            'no-dupe-else-if': 'error',
            'no-async-promise-executor': 'error',
            'no-empty': ['error', { allowEmptyCatch: true }],
            'no-useless-catch': 'error',
            'no-template-curly-in-string': 'warn',
            'eqeqeq': ['warn', 'smart'],

            /* ضوضاء معروفة في الكود الحالي: تحذيرات مش أخطاء، عشان البوابة تبدأ
               شغالة من غير ما توقف ٥٠ ألف سطر في يوم واحد. بتنزل تدريجيًا. */
            'react-hooks/exhaustive-deps': 'warn',
            '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-unused-expressions': 'warn',
            '@typescript-eslint/ban-ts-comment': 'warn',
        },
    },
    /* Prettier آخر واحد: بيطفي القواعد اللي بتتعارض مع التنسيق. */
    prettier,
);
