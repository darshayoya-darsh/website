/* Official Arabic name inside an English page.
   It sits on its own line under the sentence, at a smaller size, so it never
   breaks a line mid-phrase and never mixes text directions inside a sentence. */
export function OfficialName({ label, ar }: { label?: string; ar?: string | null }) {
    if (!ar) return null;
    return <span className="azu-offname">
        {label ? <span className="azu-offname-l">{label + ' '}</span> : null}
        <bdi dir="rtl">{ar}</bdi>
    </span>;
}
