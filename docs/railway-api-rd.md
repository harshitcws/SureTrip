# Railway API R&D

Date: 22 Jun 2026

## Decision

Use a configurable railway data gateway for launch. Do not show static fallback train, PNR, passenger, alert, or favorite data in the app. Do not scrape official railway enquiry pages.

Current implementation:

- `src/config/railwayApi.ts` selects provider, base URL, API key, plan, free daily limit, and endpoint paths. The MVP default provider is RapidAPI's `IRCTC API` host: `irctc-api4.p.rapidapi.com`.
- `src/services/railwayService.ts` calls the provider only when enabled and within free quota. RapidAPI calls use `application/x-www-form-urlencoded` POST bodies for train search, schedule, live running status, PNR, and seat availability.
- If the provider is unavailable, screens show loading, empty, or error states instead of fake railway records.
- Firebase Firestore is used as a shared cache before RapidAPI calls. The app reads `railwayApiCache` first and hits RapidAPI only when no unexpired cache document exists.
- Local `Stations_list.json` and `Trains_List.json` stay bundled for immediate code/name lookup and are synced to Firestore once per month after the first signed-in user opens the app.
- Screens consume hooks from `src/hooks/useRailwayData.ts`, so provider changes do not touch UI code.

## Firebase collections

| Collection | Purpose |
| --- | --- |
| `railwayApiCache` | Raw RapidAPI responses keyed by feature/query with `expiresAtMs` |
| `railwayStations` | Station `code` and `name` copied from `Stations_list.json` |
| `railwayTrains` | Train `code` and `name` copied from `Trains_List.json` |
| `railwayMeta/referenceData` | Current synced month, counts, and version |

Cache TTLs are configurable in `railwayApiConfig.cacheTtlMs`.

RapidAPI endpoints currently wired:

| Feature | Method | Endpoint | Request fields |
| --- | --- | --- | --- |
| Train search | POST | `/search.php` | `source`, `destination`, `date` |
| Train schedule/details | POST | `/train-schedule.php` | `train_no` |
| Live train status | POST | `/train-running-status.php` | `train_no` |
| PNR status | POST | `/pnr-status.php` | `pnr` |
| Seat availability | POST | `/seat-availability.php` | `source`, `destination`, `date` |
| Stations list | GET | `/stations.php` | none |
| Trains list | GET | `/train.php` | none |
| Alternates all dates | POST | `/alternatesalldates.php` | provider-specific fields |
| Availability by date | POST | `/fetchAvailability.php` | provider-specific fields |

## Comparison

| Option | Strengths | Risks | Launch fit |
| --- | --- | --- | --- |
| Official NTES / Indian Railways enquiry pages | Authoritative passenger-facing source for live train enquiry, PNR, seat availability, fare, and schedule | Public web pages are not a clean mobile app JSON API; scraping can break and may create compliance risk | Use as verification/reference, not direct app integration |
| API Setu / government API onboarding | Government API gateway model, formal access path, better long-term compliance | API availability/onboarding must be confirmed for exact railway products and may take approval time | Best long-term official route |
| Railway API aggregator, including RapidAPI-hosted IRCTC/Indian Railways APIs | Fastest to launch, usually includes key auth, quotas, and paid upgrades | Vendor quality, endpoint shape, and SLA vary; must validate data freshness and terms before production | Best short-term launch route |
| In-house backend proxy | Protects keys, normalizes vendors, supports caching and usage limits | Needs backend hosting and monitoring | Recommended before App Store / Play Store production release |

## Recommendation

For development and first launch testing, connect the app to a paid-capable aggregator through `railwayApiConfig` and keep `plan: 'free'` with a daily limit until the paid provider is selected.

Before production release:

1. Put API keys behind a backend proxy instead of shipping them in the app bundle.
2. Confirm terms for live train status, PNR, seat availability, train schedule, and notification usage.
3. Add provider monitoring and outage messaging thresholds.
4. Apply for official/API Setu access if the business requires long-term compliance and direct government-provider reliability.

## Sources checked

- National Train Enquiry System: `https://enquiry.indianrail.gov.in/`
- Indian Railways Passenger Reservation Enquiry: `https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html`
- API Setu platform: `https://apisetu.gov.in/`
