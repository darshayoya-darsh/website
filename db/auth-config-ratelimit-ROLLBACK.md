Rate limit change 2026-11-30: rate_limit_otp 100 -> 300 (only this key changed; full before-config in auth-config-BEFORE-ratelimit.json, smtp_pass redacted).
Rollback: PATCH /v1/projects/<ref>/config/auth with {"rate_limit_otp":100} using a write-capable Supabase token.
Note: burst bucket per IP is fixed at 30 (Supabase docs); this key only changes the refill rate.
