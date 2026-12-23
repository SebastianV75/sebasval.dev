---
lead: "Case study: deciding on a pull request written by an agent by looking at the result, not only the diff."
facts: December 2026. A native app for Linux and macOS, written in Rust. It’s at version 0.1.0, the first one.
---

## The problem

Agents open pull requests faster than anyone can read them. A diff shows which lines moved. It doesn’t show whether the page looks right, or whether the agent did what I asked.

Twoup puts the result first: what I asked for, the page before, the page after, and the numbers that changed.

## The whole loop

The agent learns the commands once per project: `twoup setup` asks me and writes them in `AGENTS.md` or `CLAUDE.md`. They ask it to send its work when a pull request changes what people see or how fast it is:

```sh
twoup add --repo harbor-web --pr 512 \
  --title "Show the total on the pay button" \
  --ask "Show the final total before people pay." \
  --agent "Claude Code" \
  --before http://localhost:3000/cart \
  --after http://localhost:3001/cart
```

I compare both captures in the window and answer. The agent reads it:

```sh
twoup reply --repo harbor-web --pr 512
```

It gets “approved”, “merged” if I merged the pull request from Twoup, or “changes” with one request per line. If I haven’t decided, it gets “waiting”. When the agent works in T3 Code, Twoup also sends the changes I ask for to its thread, if it can tell which one it is.

With GitHub connected, I can also act on GitHub from the window: merge my own pull requests, and approve or request changes on the ones waiting for my review.

## Decisions

| Decision | What it gives |
| --- | --- |
| The app and the agent talk through a folder on the computer | No account, no server, no telemetry. Any agent that can run a command can use it. Without GitHub connected, the only thing the app goes online for on its own is to look for a new version, about once a day, and that can be turned off. |
| Every answer keeps the revision I looked at | If the agent sends a new revision, my old “approved” no longer counts. On my own pull request, a push alone doesn’t cancel it. |
| The agent can mark what changed. If it doesn’t, Twoup compares the captures and outlines up to five areas | I don’t have to hunt for the change. If that comparison finds nothing, it tells the agent to check the captures. |
| Pages are captured in an installed Chromium-based browser, with an empty profile | My sessions and cookies stay out. A page behind a login has to be sent as an image. |
| Pull requests are read and written through `gh`, GitHub’s command-line tool | Twoup never sees the token, and writes only what I decide in the window. The list refreshes at most once a minute, and at most every five minutes while I’m not using the window. |
| What goes to GitHub waits ten seconds, and the pull request is read again right before sending | I can undo it meanwhile. If there are new commits, the target branch changed or there’s a new reason not to merge, nothing is sent. |

## Making it fast

With 200 pull requests in the inbox, moving to the next one already fit in a 60 Hz frame. An optimization pass cut it to a third. The times are medians of five runs without a real window, on a Ryzen 7 5800X, before the GitHub list was added:

| Measure | Before | After |
| --- | --- | --- |
| Moving to the next pull request, 95th percentile | 3.97 ms | 1.35 ms |
| Comparing two 2880 × 1800 captures with a small change | 13.9 ms | 0.96 ms |
| Size of the program | 52 MiB | 35 MiB |

With 20 pull requests with real captures, moving to the next one took 5.1 to 5.6 ms in a later test (95th percentile). The method and the rest of the measurements are in [the performance notes](https://github.com/SebastianV75/twoup/blob/main/docs/PERFORMANCE.md).

## What’s missing

- Undoing what was sent. Once a merge or a review reaches GitHub, Twoup can’t take it back.
- Asking for changes on my own pull request reaches the agent, not GitHub. Captures aren’t published there either.
- Findings, the check of the request against the result and timelines only exist in the sample pull requests that come with the app.
- Twoup doesn’t verify what the agent sends: the request, the pages or images to compare, and the numbers. If the agent sends no request and the pull request is linked to a GitHub issue, Twoup shows what the issue says.
- The agent has to run on the same computer as the app.
- Nobody has tried the window or an update by hand on a Mac yet. The automated tests do run on macOS.
- The Linux download needs x86_64 and glibc 2.39 or newer. The Mac one needs macOS 13 or newer; it isn’t notarized, so macOS blocks it the first time and it has to be allowed in System Settings.
- Nobody has tried it with a real screen reader yet. So far, accessibility has only been checked in the tree the app exposes.
