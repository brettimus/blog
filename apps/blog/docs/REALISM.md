# Shelf review procedure

Use one goal per change. Record the starting commit, device, time on the shelf clock and one visible defect. Keep a before and after capture at the same size and hour.

## Repeat the test

Run bun run verify and then bun run preview from the repository root.
In a second terminal, run the following against the local preview only. These tests write messages and move pieces.

```sh
cd apps/blog
bun worker/check.ts 8894
bun scripts/rooms.ts 8894 "$(mktemp -d)"
bun scripts/explore.ts 8894
```

Use a fresh preview data directory if the local game is over. Check reconnects, expired history and stale moves. The public chat keeps up to 50 messages for two hours. Chess retains its position between visits.

## Review a change

1. Give one agent the material or animation change. Give another the interaction test. Keep their files separate.
2. Record a cold load, fast hover, object selection and return at morning, noon and night. Capture the phone layout, reduced motion and disabled WebGL. Check the first and last frame for jumps. Compare frame times and download size with the starting commit.
3. In Herdr, give Yogy (yogy) the two captures without labels. Ask which looks more natural and why. Ask Clyde (clyde) to identify the first frame where motion breaks. Share public assets and synthetic test data only.
4. Keep a change if it fixes the defect without new flicker, hit area errors or keyboard traps. Repeat the tests. Record the result in the commit.
5. Coordinate with the gallery owner. Scan the outgoing Git range for secrets. Release from the tested commit. Check live connections without sending public messages or changing the board.

## Next experiments in order

- Trace the Pentax cap edge at three lighting angles. Add fine wear only where the rim catches light. Reject sparkle on pointer movement.
- Let the camera viewfinder reveal the next verified frame. Preload only that frame and preserve focus on return.
- Give the plant a shared watering state with a daily limit. Test simultaneous visitors and provide a still pose for reduced motion.
- Try a rain shadow on the wall at dusk. Stop drawing when hidden and compare idle GPU use before keeping it.

## Explore motion check

Open Explore after the shelf has settled. Repeat after moving the pointer across the shelf. Compare the first open and repeated opens at the same clock setting. Record a browser performance trace without screenshots. Check the number of layouts, paints and WebGL renders. The camera should stay still during pointer movement. The compass and labels should respond immediately. Check a desktop at 1440 × 900 and a phone at 375 × 667, where the shelf needs to fit between the labels.

The Explore script checks the nine buttons and markers on a phone, including reopen, rotation, keyboard navigation, chess and reduced motion. It connects to local chess without moving a piece.

## Mac ideas for later

Keep the shared room for now. Consider a private contact form or an optional puzzle that reveals a way to contact Brett. Provide a direct accessible route. Decide how to handle spam and message retention before implementation.

## Chess motion check

On a desktop with motion enabled, record a click on the shelf board. The zoom takes 590 ms. Compare the rank numbers, square edges and hinge during the next 330 ms. Only opacity should change during the dissolve. The return plays the same sequence in reverse at 1.4 times the speed. Press Escape at several points during entry to check for a jump.

The room test samples the zoom and opacity on each animation frame. Its screen coordinates assume a 1080 × 720 viewport and the current shelf position. Update the reference points after a change to the shelf geometry. Also check a phone in portrait and landscape. If the viewport changes during play, the old crop is invalid and the game fades directly to the resized shelf.
