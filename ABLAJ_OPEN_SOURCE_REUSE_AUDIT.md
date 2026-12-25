# Open-source reuse audit
Shallow clones, 2026-12-26. Looked at licences, layout, dates and a few files; no code was run, and dependency, security and authentication reviews were **not** done in depth. No code was copied. Licence points are not legal advice.

| Repo | Last commit | Licence | Stack / size | Verdict |
|---|---|---|---|---|
| restax/freehold | 2026-10-21 | Elastic 2.0, plus separate `ee/` licence | TS, Next.js, Prisma, Postgres RLS, BullMQ; 1,051 files, 111 test files | **Reimplement ideas only** |
| OCA/pms | 2026-11-25 | AGPL-3 | Odoo modules, hospitality/property management; 689 files | **Reject code; study domain** (integrate only as a separate service if ever needed) |
| orpms/orpms | 2018-12-30 | GPL-2 | Node/Express, Passport 0.3; 245 files | **Reject**: stale and copyleft |
| frappe/erpnext | 2026-12-25 | GPL-3 | Python/Frappe ERP, 6,163 files | **Integrate externally** for accounting; no code in ABLAJ |

- Freehold is closest in stack. ELv2 forbids offering it as a hosted service, which is ABLAJ's model. Worth studying: RLS-based tenancy, e-signature adapter shape, AI extraction with human confirmation.
- Effort: external accounting integration L; reimplementing an adapter pattern S–M.
- Odoo's own real-estate modules were not surveyed; no specific candidate identified.
- Policy: MIT/Apache/BSD libraries are acceptable after review; no GPL/AGPL/ELv2 code in the product without legal advice.
