---
lead: It fills in a legal form from a pile of PDFs and checks that every quote exists.
facts: November 28, 2026, at the Super Intelligence hackathon. I made it alone.
---

## Nobody signs what they can’t check

At a law firm, someone reads deeds, powers of attorney and utility bills to fill in a legal report. An AI model can pull that data out, but if it doesn’t say where it came from, the lawyer has to read everything again before signing.

So in Verbatim every answer comes with three things: the document, the page and the exact sentence.

## The code checks the quote

A model can make up a quote too. So I don’t ask it whether it’s sure: the code opens that page of the PDF and looks for the sentence.

```ts
const ok = normalizarTexto(texto)
  .includes(normalizarTexto(d.cita));
```

It ignores accents, capitals and extra spaces before comparing, so a different quotation mark doesn’t throw out a good quote. If the sentence isn’t there, the answer gets flagged.

<figure>
  <img src="/stories/verbatim-review.webp" width="1440" height="900" loading="lazy" alt="Verbatim’s review screen: the table of answers with their quotes and, on the right, the PDF page with the sentence highlighted" />
  <figcaption>A sample case with made-up data. There is one square per answer at the top: yellow if the quote is in the PDF, blue if the page is a scan, dotted if the answer isn’t in the files.</figcaption>
</figure>

## It doesn’t work on scans

A scanned page is a photo, so there’s no text to search. If a page has fewer than 20 characters, the answer isn’t taken as good: it stays blue so that someone compares it by eye.

This is how the three test cases went with a real model:

| Case | Quotes verified |
| --- | --- |
| Clean company | 32 of 32 |
| Company with problems | 27 of 32, the other 5 in a scanned document |
| Company on a watch list | 36 of 36 |

Each case cost between 16 and 18 US cents.

## The day, according to git

```text
12:56  first commit
14:12  split the engine from the legal report
14:28  second form, engine untouched
14:47  it’s no longer called Socius
15:28  redesign the interface
16:41  again, with the PDF alongside
18:41  production was serving old styles
18:45  remove dark mode
19:12  last change
```

Splitting the engine out early is what helped most. The second form, an address check, is just another folder.

## What it doesn’t do

- A sentence being there doesn’t mean it’s the right one for that field. That’s why a person decides at the end.
- The public registry, the tax authority’s lists and the lawsuits are simulated.
- It has no automated tests.
