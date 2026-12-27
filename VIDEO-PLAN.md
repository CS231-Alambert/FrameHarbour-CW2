# CW2 video plan — FrameHarbour (current 2026-12-26)

**Master shot list:** `VIDEO-SCRIPT.md` (4:45–4:50 target; timing map to 4:55 ceiling; hard stop 5:00).  
**Click/setup checklist:** `VIDEO-RUNBOOK.md`.  
**Advanced quality dossier:** `ADVANCED-FEATURES.md` — teacher focuses on Advanced to judge quality tier; 62s block.  
**Captions/annotations:** `VIDEO-CAPTION-PLAN.md` — accurate burned-in English captions + sparse `Advanced #1–#4` labels; not a second lecture.
**Azure/rubric evidence map:** `AZURE-EVIDENCE-MAP.md`.

## Objective

Maximise 80+ evidence per second: **Implementation 35% + Azure Resources 35% +
Advanced Features 20% + Video 10%**. The video is the only submission; system
completeness alone is not a mark until it is shown and explained.

## Coverage priorities (in order)

1. **One asset, full CRUD** — upload temp JPEG (auto-inspect), RAI/tabs/multi-event,
   RIPS, UIPS `If-Match`, DIPS delete, gallery restored; no seeded asset touched.
2. **Four advanced features on the same selected asset** — inspector (auto +
   manual), Translator, Language insights, contextual Custom QnA with task
   actions; client view read-only demonstration.
3. **Azure synthesis** — resource group; native Logic Apps + Blob/Cosmos;
   Functions; Translator/Language/Search; Key Vault + Managed Identity;
   Log Analytics + 8 alerts + budget; GitHub Actions deploy/health/E2E/reconcile.
4. **CW1 differences + limitations + focused reflection** — regions; previews
   browser-generated; Functions/Key Vault/Log Analytics beyond Labs 1–6; 59
   licensed demo photos; no Entra/RBAC/owner; client view UI-only; backend manual;
   validation structural; events/retention/staging open; lesson + next steps.
5. **Video craft** — face at open/close, clear audio, roadmap, causal chains,
   strong close, AI acknowledgment; strictly ≤5:00 (over 5:00 = 10–20% penalty).

## Deliberately cut / optional (B-round)

- Mention in Azure block: Key Vault/MI, 8 alerts/Log Analytics/budget, CI E2E
  30 checks + reconciliation; backend manual host-first deploy in reflection.
- Optional one clause: axe WCAG A/AA, load probe cold finding, uptime.
- **Do not** spend screen time on: uptime workflow, alert test-notification error,
  budget currency, individual 8 alerts, cold-load details, server binary
  validation attempt, events/retention roadmap detail, CDN/DR, staging.
- Do not add more features before recording; marginal marks now come from
  rehearsal and execution.

## Timeline

| When | Action |
|---|---|
| Now→Dec 30 | Read master script/runbook; verify current numbers; two timed rehearsals (no recording pressure); fix only blockers (None known; do not change architecture). |
| Dec 31–Jan 3 | Record 2 takes at 4:45–4:50 (script map to 4:55; hard stop 5:00); pick best; verify no secrets/overclaims; backup. |
| Jan 4–5 | Submit early via Blackboard/Panopto; complete AI declaration; keep video backup; final live data check. |
| Jan 6, 12:00 noon | **Hard deadline** (Ulster/Blackboard time); do not upload at the last minute. |

## Pre-record checklist

- [ ] `npm run test:health` PASS (both events; 59 docs/118 blobs baseline).
- [ ] No `E2E-*`/temp assets; wedding 51 (48/2/1), conference 8 (7/1/0);
      `$web` 6; media 118.
- [ ] Latest CI green (build → deploy → smoke → health → E2E 30 → reconcile);
      record the actual run ID visible on the day.
- [ ] Key Vault references + MI visible; translate/insights/qna 200; 8 alerts;
      budget; Log Analytics rows; no secret values on screen.
- [ ] `VIDEO-RUNBOOK.md` tab set prepared; clean browser profile, zoom 100%;
      face/mic/1080p/timer.
- [ ] Two rehearsals timed; target 4:45–4:50; backup take; AI wording true.
- [ ] Final watch: ≤5:00; full CRUD; four advanced; resource group/URIs; honest
      limitations; focused reflection; face at open/close; no secrets.

## Honest limitations to state (do not hide)

- No Entra login/RBAC/owner; client view is UI-only; read SAS is capability, mailto out-of-band.
- Backend Functions manual deploy (CI blocked by tenant/Kudu); no staging/rollback/CDN/DR.
- No server-side JPEG/malware validation; structural validation only.
- No events entity/ownership/consent/retention/audit; multi-event is config + 2 partitions.
- No transactions/idempotency; compensation + ETag + read-only reconciliation only.
- 59 licensed Unsplash demo photos (51 wedding + 8 conference), not client work;
  conference authors unresolved; demo data and event metadata.
- 8 alerts configured/enabled; test notification blocked by Free subscription;
  budget currency unverified; KQL is Function error logs not strict 5xx-only.
- Bounded read probe only: warm c3/36 36/36; cold c6/60 58/60 with 2 RAI timeouts;
  not capacity-certified for 3,000 assets/120 clients.



Post-audit notes (2026-12-27): 30-check E2E; 6 Functions/6 KV refs; additive PDF report beat 1:45–1:54 (after History, before delete); History+PDF are additive CW1→CW2 differences to state in reflection.
