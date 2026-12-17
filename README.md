# Pulse — service overview

Run `npm start` with Node.js 20 or newer and open http://127.0.0.1:3000.
No dependency install or credentials are needed. Run `npm test` for the data checks.

## Where to start

Inspect **search** first. Its error rate went from 0.84% on Oct 17–23 to 2.70% on Oct 24–30. On Oct 30, 9,911 of 276,439 requests failed and p95 latency reached 1,389 ms. I would check the search logs and deployment history around Oct 21, when the sustained increase began. The export alone can't identify the cause.

The three headline numbers show traffic, failed requests and the fraction of traffic affected. The service and inclusive date controls update the whole page. Search narrows only the table. Hover, focus or tap a daily bar for its rate. Stripes mark partial coverage.

## How it works

- The Node server reads the supplied JSON once at startup. GET /api/usage returns cleaned daily records and notes. Restart after replacing the file.
- The browser filters the small response locally. The rate is total errors divided by total requests. A zero denominator gives a dash. The table shows p95 for the final selected date because averaging daily percentiles would be misleading.
- The review panel compares the last seven selected days to the preceding seven. A service needs both complete weeks. The largest increase of at least 0.25 percentage points wins. This is a triage heuristic. Otherwise the panel shows the highest error count.

## Data decisions

The file has one region per service. I assumed one record per service and date. There are 239 usable records from 241 input rows, covering 8 services over 30 days.

- Oct 12 has an identical payments-api record twice. Count it once.
- Oct 19 has both payments-api and Payments-API, with different counts. The latter looks like the missing web-gateway row given its traffic and latency, but the label cannot be verified. Keep the canonical payment record and set the ambiguous row aside. The day's totals may be understated. No missing value is filled with zero.
- Two missing p95 values (media-resize on Oct 5 and auth-api on Oct 15) stay null. The negative search cost on Oct 9 is flagged. These issues leave valid traffic counts intact.
- The original file stays unchanged. Conflicting totals with exactly the same canonical key stop the import for review.

## Quick checks

1. Reset the filters. Expect 44,229,319 requests, 167,518 errors and a 0.38% error rate.
2. Inspect search. Expect 79,002 errors across the full export.
3. Select web-gateway for Oct 19 alone. Expect a missing-data message.
4. Select auth-api for Oct 15. The p95 cell should show a dash.

With more time I would use service-specific alert thresholds based on each team's reliability target.
