---
lead: A solar panel company runs each installation in this app, from the first appointment to the documents it hands over.
facts: Since July 9, 2026. Made by two of us, a teammate and me, for a real client. I own the documents, the database and the access rules.
---

## It used to be paper and Excel

The company kept track of each installation on paper and in Excel sheets. The documents were filled in by hand in Excel, one by one, and then printed.

Since August 2026 they do it in the app. Between 10 and 15 people at the business use it every day.

## One installation, five stages

Each installation is a “trabajo” (a job) and goes through five stages, always in this order:

```ts
const trabajoStageOrder = [
  "agenda", "visita", "cotizacion", "venta", "descargables",
] as const;
```

Technicians work from their phones and the office works from an admin area. A stage won’t let you move on until the previous one is complete. At the end come the documents for that installation: the request to CFE (the national power utility), the contract, the single-line diagram and the customer’s location sheet.

The first plan put documents first, then quotes, and visits last.

## Clients first, then jobs

On July 10 we built a client registry. On July 21 the model changed: according to the proposal in the repository, the app asked for a reusable client too early, when the first contact is still just a name and a phone number. The job became the central piece, and the contact is free text.

Between July 27 and 30 the clients module was removed entirely. Then, on August 12, the database started to require a single quote per job:

```sql
create unique index if not exists quotations_one_per_trabajo_idx
  on public.quotations (trabajo_id)
  where trabajo_id is not null;
```

Standalone quotes, with no job, are still allowed.

## The CFE PDF, five attempts in one afternoon

The request to CFE goes in as a PDF and the app fills it in. On August 6, between 17:06 and 18:38:

- 17:06, HTML with Puppeteer.
- 17:14, back to pdf-lib: Puppeteer doesn’t run in serverless environments like Cloudflare Workers, where the app is deployed.
- 17:34, `@react-pdf/renderer`.
- 18:20, pdf-lib drawing everything from scratch.
- 18:38, pdf-lib writing on top of the request’s own template, which is bundled in the code.

```ts
const pdf = await PDFDocument.load(getCfeTemplateBytes());
```

On October 28 something else changed: the request asked for the location in decimal degrees, and the PDF printed UTM coordinates. Now it prints latitude and longitude with 9 decimals and the WGS84 label.

## The wiring diagram is one image per range

The code doesn’t draw the diagram. It picks an image based on the number of panels:

```ts
{ key: "panels_8_9", label: "8 a 9 paneles", min: 8, max: 9, fallback: "8-paneles.png" },
```

There are six ranges, from 0 to 14 panels. With 15 or more, or with no number, the app asks for the diagram to be uploaded by hand for that job. The image for a range can also be replaced; earlier versions are kept.

## Signing the contract online

The customer signs from a link. The link carries a random 32-byte token, and the database only stores its SHA-256 hash. It lasts 7 days. The signature is a PNG that the server checks before accepting it: up to 512 KB, up to 2000 by 1000 pixels, and it has to contain ink. The typed name must match the one on the contract.

## Access

There are three roles: administrator, administrative and technician. A technician can only open the visits assigned to them. The role counts if it comes in `app_metadata` and matches the active worker’s; whatever is in `user_metadata` authorizes nothing. The database repeats the rules with RLS, as a second barrier.

There are 115 tests with `node:test`. All 115 pass today.

## What we took out

- On July 27 we removed voice input from the visit forms, to simplify the technician’s screen.
- We removed Puppeteer and `@react-pdf/renderer` the same day we tried them.

## What’s missing

- There is no continuous integration: nothing runs the tests before a deploy.
- There are no end-to-end tests and no per-route error boundaries.
- Installation isn’t a stage: the flow ends at the documents.
