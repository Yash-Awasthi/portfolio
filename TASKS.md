# Tasks

1. [x] Speech bubble ("Hi there!") renders behind Jolly; it must sit in front of the model.
2. [x] Reload shows a static poster image of Jolly before the model; drop it.
3. [x] On first load the bubble shows before the model exists; it must wait for Jolly.
4. [x] Run-in plays about one frame, then Jolly snaps to his spot; the run-in must play in full.
5. [x] Remove the "Now: <repo> — <commit> / <date>" line from the hero.
6. [x] CPI 9.26 becomes 9.31 everywhere.
7. [x] Remove the "Copy link" button from the footer.
8. [x] General lag: drop reduced-motion handling so every visitor gets the animated site; cap the canvas
       pixel ratio floor at 1.5.
9. [x] Fur colour: soft skin beige (about #ddc3ac), face a little lighter, lighter blush.
10. [x] Project artefacts wait about 1 s before animating on swap; they must start at once.
11. [x] Warp Lane: laptop, a line of VPN nodes and a server; two accepted round trips, the third is refused,
        the lane hops to another node and traffic carries on.
12. [x] Jolly speaks: a line for each click reaction, touch, mood and idle quirk, and once per visit for
        each nav item.
13. [x] Peek: once the hero scrolls away, Jolly peeks round the right edge in place of the back-to-top
        arrow. Hover: he leans out and asks "Back to top?". Click: he swishes out, the page scrolls up, and
        he comes running back into the hero. While peeking he has a line for projects, links, the
        internship and each journey milestone.
14. [x] Positions: Student Representative, Central Library Committee, NIT Raipur (Oct 2026 – present).
15. [x] Header hover: the nav lines still misbehave on hover; look again.
        Cause: `useActiveSection` ran while the lazy route was still loading, the one-viewport document tripped
        the "at the bottom" rule, and Contact was marked current on the hero, so hovering any link showed two
        underlines. The hook now ignores "at bottom" with no sections on the page and re-checks when the
        document resizes.

## Drafts

- High five: the cursor near him raises a paw; a click slaps it ("Up top!").
- Scroll wobble: fast scrolling makes him windmill his arms, then steady himself ("Whoa!").
- Typing buddy: key presses anywhere make him tap along on an invisible keyboard.
- Stargazing: after a long idle he looks up and points ("Ooh, a shooting star!").
