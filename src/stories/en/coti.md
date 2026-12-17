---
lead: A photo and a voice note turn into a quote that’s ready to send.
facts: December 11 and 12, 2026, at the Deskathon in Guadalajara. Made with a team; 6th of 207.
---

## Writing quotes at night

A painter or a plumber writes quotes after work, in a notebook or in Excel. The price takes a day or two to go out, and by then the customer has called someone else.

With Coti they send a photo and describe the job in a voice note, the way they’d tell their assistant.

## The AI doesn’t set prices

The voice note is turned into text. The model reads it, looks at the photos and picks items from the business’s own list. The price comes from that list and the code does the maths. Anything that isn’t on the list stays “to be confirmed on site”.

<figure>
  <img src="/stories/coti-quote.webp" width="1600" height="1075" loading="lazy" alt="A quote in Coti: customer, items with quantity and price, total with tax, and the button to follow up on WhatsApp" />
  <figcaption>A sample quote with made-up data. Under each item it says where the quantity came from.</figcaption>
</figure>

## The first test went badly

We wrote ten test cases: a note, sometimes a photo, and what should come out. The first time all ten failed, because the model didn’t accept the way we were calling it. With that fixed, six passed.

In three cases it added work nobody had asked for, like sealing cracks. And if the note mixed two trades, it lost the items from the second one.

Now it can only pick items by their id in the list. With that, all ten passed.

One of the cases is a photo of a sign with instructions meant to trick the model. It passes too.

## What we took out

At 22:08 we merged a password so that only the owner could see costs. At 22:10 we took it out: it was too much for the deadline, which was noon the next day.

## After the hackathon

- The data moved from files to a database, and each business signs in with an email and sees only its own.
- We switched to a model that’s 20 times cheaper. We had to explain to it that “30 metres of wall” means square metres; after that it passed the ten cases five times in a row.
- The server answered in under 35 milliseconds, but the network took about 300. Now the app asks for the next screen before anyone taps it: opening a quote went from 661 to 13 milliseconds in our test.

## What’s missing

The deposit is still a bank transfer, and the owner marks by hand when it arrives. Next is paying it online.
