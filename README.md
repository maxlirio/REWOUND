# REWOUND

[Play on GitHub Pages](https://maxlirio.github.io/REWOUND/) · [Full tabletop rules](https://maxlirio.github.io/REWOUND/rules.pdf)

A two-player card game across five Eras. Choose a Commander, build a ten-card deck and rewrite history in the French Revolution, the Ides of March, World War II or the Protestant Reformation.

## Play with a friend

1. Select **Create room**, pick a scenario and share the six-character code or invite link with one friend.
2. Your friend can open the link or select **Join room** and type the code.
3. Choose different Commanders. Keep the starter deck or swap cards, then both select **Ready up**.
4. Drag a hand card onto a lit Era to play it. Release outside a highlighted space to cancel. Tap a hand card for its complete action list.

## At the table

- Drop a hand card on your discard pile to discard it, or on your Commander or Rewind to pay for that action. You can also drag a Commander or Rewind directly to a legal Era and choose your payment.
- Select a highlighted unit, hand card, Queue card, token or Era to resolve an effect. **Choices** shows the alternatives together. Select a unit marked ✦ to use its Action.
- Historical cards show their scenario backs in the opposing hand. Select the fan or hand count to see all backs, grouped by type. Card faces and hand order stay hidden.
- Each face-up Queue is numbered from the top. Select an Era heading to see all its cards. On small screens, swipe across the hand and timeline, or hold a dragged card near the timeline edge to scroll.
- With reduced motion enabled the clock and card animations are still. Opponents see committed moves. They never receive a preview of a hand card being dragged.

During resolution each card is highlighted for 1.8 seconds, followed by a 3.5-second result. Required choices wait for the player. Either player can **Pause** the Queue, use **Resolve** or **Continue** to advance a step, or **Resume** automatic play. Tap the featured card to pause and read it.

Tokens sent to a Queue by Rewind or a card effect always enter that Queue. Erased tokens immediately return to the available reserve.

When advancing after cleanup, skip Eras with empty Queues. If Era II is empty, the game can go directly from Era I to Era III without an extra round or draw. Rewind still goes to the Era named on its card.

To erase an opposing unit with Idris Okoro or Silas Grey, select the Commander’s Action and discard a card. Idris can target either side in a future Era. Grey can target either side in an Era before his own. The ordinary discard to erase a friendly unit is a separate move.

Keep the host tab open. Closing or refreshing it ends the room. **Practice against AI** works without a second player.

## How it works

GitHub Pages serves static files. PeerJS uses a public signaling service to connect browsers over WebRTC. The host browser runs the rules engine, including shuffling and both players' hands. The guest receives a view with the host's hand hidden. Play with someone you trust. Restrictive networks may block connections. The site has no accounts or saved matches.

## Development

Serve this directory with `python3 -m http.server 4371 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:4371/). No build step is required.

Run `npm test` with Node.js 22 for rules checks. The **Live duel check** workflow runs those tests and uses Playwright to play a round between two browser contexts through the room service.

The game uses the Legacies card art and rules. PeerJS and the Cinzel, Cormorant Garamond, IBM Plex Mono and Manrope font files are served locally. Their licenses are in `vendor/`.

## Cinema

Use **Cinema** on the title screen to watch scene previews and scenario endings. In a duel, the ending follows the winner’s Commander in Paris and the winning faction in other scenarios. The 82 previews include the 40 historical chapters, Rewinds, special actions and all 12 endings. In-play scenes run for 3–4 seconds and endings last 12 seconds. Assassin alternates firing sides. Time Bomb cuts from the explosion to each affected unit in order. Commander actions and cleanup use the same individual reactions. Assassin tracks a moving projectile to the hit point on each painting. Erasure breaks a portrait into large glass pieces, while purged tokens fall or are wrecked. Time Lance sends the target through a rift. Reign of Terror follows the chosen prisoner up the scaffold steps or a group erasure on a tie. The gallery uses example units. Pick a preview target to try a different cast. In battle, participating units, attrition and surviving artillery follow the match. See the [unit and scene checklist](CINEMATICS.md). Skip closes the film locally. Reduced motion turns autoplay off. **Replay ending** is available after an objective victory.

For all new or revised artwork, use the previous paintings as references. Follow the [continuity notes](ART-DIRECTION.md) and check the [sound credits](audio/CREDITS.md).
