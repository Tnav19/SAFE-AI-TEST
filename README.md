# Ops Desk

A morning dashboard for the 30-day service usage snapshot in `public/service-usage.json`.

Run `npm install && npm run dev` from the repository root with Node.js 22 or newer, then open http://localhost:3000.

## Dashboard and API

The dashboard reports total requests, request-weighted error rate (total errors divided by total requests), and recorded spend in USD. The service picker, search, and inclusive date range update the whole view. The service table is sorted by error rate and shows the highest recorded daily p95 per service.

The alert highlights the service with the largest error-rate increase of at least 0.10 percentage points, comparing two consecutive seven-day windows ending on the selected end date. Both windows must fit inside the selected range, with a daily reading and traffic in both windows.

`GET /api/usage` returns cleaned rows, service names, date bounds, and cleanup counts. The page and API share the same server-side preparation.

## Data handling

- Standardized service names to lowercase, so `Payments-API` and `payments-api` appear together.
- Removed one duplicate payment record so traffic, errors, and cost are counted once.
- Skipped two missing p95 readings in the peak p95 calculation while retaining the rest of each row.
- Excluded one negative search cost because the snapshot does not identify it as a credit. The dashboard labels affected spend as partial and preserves the row's other metrics.

Run `npm test` to check the cleanup and aggregation.
