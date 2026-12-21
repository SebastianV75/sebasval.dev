---
lead: "Case study: forms that don’t lose data, a search that keeps up, and fewer requests per screen."
facts: December 2026, on an app that 10 to 15 people at a solar panel company use every day. I build it with a teammate.
---

## The problem

Technicians fill in long forms on site, from their phones, and the office searches and quotes all day. Two audits in December found lost input, duplicated records, repeated queries and buttons that were hard to read.

## What changed

| Before | After |
| --- | --- |
| If the server returned an error, the form was cleared. | What you typed stays, in visits, appointments and sales. |
| Autosaving and submitting at once could create two quotes. | Saves wait in line and reuse the same quote. |
| The job search lost focus while loading. | It stays active and waits 300 ms before searching. |
| Each navigation validated the session twice. | It validates it once. |
| The staff list made one request per person. | One request per page of the list. |
| White text on the green button: 2.77:1 contrast. | 4.57:1, above the 4.5:1 that WCAG AA asks for. |

## Three decisions

- **One queue for saving.** Each save receives the id created by the previous one. Blocking the button would not have covered autosave.
- **Fewer requests, same checks.** The middleware only refreshes the session. Every page and action still validates the user.
- **Two greens.** The brand green stays for accents. Buttons with white text use a darker one.

## How it was checked

132 automated tests pass, along with types, lint and the build. The forms and the search were tried in a browser against a simulated database.

## Where it stands

These changes are merged into the development branch and are not in production yet. First they need to be checked with real data. That’s why there are no usage results here.
