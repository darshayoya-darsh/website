/* المعجم كمصدر للسؤال، والنقط في الداتابيز — مش في المتصفح.
   كل الدوال هنا بتتنادي على السيرفر (term_question_next / term_answer / term_points_me /
   term_board)، فالنقط بتفضل محفوظة على الحساب مهما بدّل الجهاز. */
import { rpc } from './api';

export type TermOption = { id: number; ar: string; en: string };

export type TermQuestion = {
    term_id: number;
    en: string;
    ar: string;
    def: string | null;
    subject: string | null;
    area: string | null;
    options: TermOption[];
};

export type TermAnswer = { correct: boolean; points: number; total: number };
export type TermPoints = { total: number; answered: number; correct: number; week: number };
export type TermBoardRow = { name: string; points: number; me: boolean };

/* null معناها إن المعجم مالقاش مصطلح مستحق للطالب ده دلوقتي. */
export const nextTermQuestion = () => rpc<TermQuestion | null>('term_question_next');
export const answerTerm = (term: number, choice: number) => rpc<TermAnswer>('term_answer', { p_term: term, p_choice: choice });
export const myTermPoints = () => rpc<TermPoints>('term_points_me');
export const termBoard = (period: 'week' | 'all') => rpc<TermBoardRow[]>('term_board', { p_period: period, p_limit: 20 });
