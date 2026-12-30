# Deploying the site — read this first (30 December 2026)

**`gh-pages` is a protected ref.** The `deploy-live` workflow builds correctly and passes every
gate, then fails at its last step: GitHub refuses the push with
`GH013: Repository rule violations found for refs/heads/gh-pages — Cannot update this protected ref`.
The token the workflow runs with is not exempt from that rule.

**So: publishing is manual for now.** The built files are committed to `gh-pages` directly, from a
branch that has been built and checked (see `docs/deploy-source.txt` on `gh-pages` for the record of
what is live). Do not "fix" this by removing or loosening the protection on `gh-pages`: the
protection is a deliberate hardening decision by the owner, and changing it is his call, not ours.

Two ways forward, both his to choose:
- exempt the Actions token from the ruleset (or allow that one ref update from Actions), or
- keep publishing by hand and delete/disable `deploy-live`, so nobody trusts a green button that
  cannot finish.

Until he decides, `deploy-live` will keep failing at the publish step. Its build and its gates still
run and are still worth reading — only the push fails.

---

# النشر — اقرأ ده الأول (٣٠ ديسمبر ٢٠٢٦)

فرع `gh-pages` محمي. الـworkflow بتاع `deploy-live` بيبني صح وبيعدّي كل البوابات، وبيفشل في آخر
خطوة بس: جيت هَب بيرفض الدفع برسالة `Cannot update this protected ref`. التوكن اللي الـworkflow
بيشتغل بيه مش مستثنى من القاعدة دي.

يعني النشر دلوقتي يدوي: ملفات البناء بتتكوميت على `gh-pages` على طول، من فرع اتبني واتفحص
(سجل اللي على الحي في `docs/deploy-source.txt` على فرع `gh-pages`). متشيلش الحماية دي ولا تخففها
عشان الأتوماتة تبقى أسهل — الحماية قرار تحصين متعمّد، وتغييرها قرار صاحبه مش قرارنا.
