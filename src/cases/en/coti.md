---
lead: "Case study: from the job site to an accepted quote, on a phone and with a poor signal."
facts: December 2026, after the hackathon. A quoting tool for contractors in Mexico, live at coti.sebasval.dev.
---

## The problem

A contractor quotes standing up, with one hand and often with a bad signal. If the photos are lost or the price takes days to go out, so does the job. The customer shouldn’t have to install anything either.

## The whole flow

- **Capture.** Photos, a voice note or text, from the phone.
- **Review.** The contractor adjusts items and quantities before sending.
- **Send.** WhatsApp opens with the message and the link ready. There is also a PDF.
- **Accept.** The customer opens the link, without an account, and accepts there.

## What makes it hold up

| Situation | What Coti does |
| --- | --- |
| The signal drops while sending | The capture stays on the phone and is sent when the connection returns, without duplicating the quote. |
| A quantity changes | The line, the subtotal and the total roll to their new value before saving. |
| The quote changes after the customer opened it | The customer is offered the new version. |
| WhatsApp opens and the browser goes to the background | The request that marks the quote as sent is kept alive. |

## Security

The customer’s link works like a key. An audit found no critical or high issues, but two places could expose more than they should: the analytics proxy received the full link, and the API’s error log kept query data. Now the proxy only passes the site’s address, and query parameters stay out of that log.

There are also request limits, and writes coming from other sites are blocked.

## Being found on Google

The landing page was the only page that could answer a search. Now there are [four public guides](https://coti.sebasval.dev/guias), in Spanish, with templates that work without signing up. Private pages ask search engines not to index them.

## What’s missing

- Building the quote needs internet: offline, the capture is only stored. The new quote screen can’t be opened from scratch without a connection either.
- Offline capture hasn’t been tried on a physical iPhone.
- The deposit is still a bank transfer that the owner confirms by hand.
