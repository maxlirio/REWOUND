# REWOUND

[Play on GitHub Pages](https://maxlirio.github.io/REWOUND/) · [Full tabletop rules](https://maxlirio.github.io/REWOUND/rules.pdf)

A two-player card game across five Eras. Choose a Commander, build a ten-card deck and rewrite history in the French Revolution, the Ides of March, World War II, the Protestant Reformation, The Shard of Time Travel or The Space Race.

## Play with a friend

1. Select **Create room**, pick a scenario and share the six-character code or invite link with one friend.
2. Your friend can open the link or select **Join room** and type the code.
3. Choose different Commanders. Keep the starter deck or swap cards. Select **Choose Rewind** and pick one card unless you’re playing The Shard of Time Travel or The Space Race. Then select **Ready up**.
4. Drag a hand card onto a lit Era to play it. Release outside a highlighted space to cancel. Tap a hand card for its complete action list.

## The Space Race

Choose five Revisionist deck cards. The other five are Historical Events from your assigned program, the United States or Soviet Union. Ten shared milestones start in the Queues. Both programs draw from the same supply of 15 Funding tokens, with a limit of ten per player. Secure a Historical card to gain one Funding. At cleanup, both sides gain one Funding and can research in Initiative order. You can spend your Funding from any Era.

- **[RESEARCH]** lets you install one available part. Drag the card to the matching slot or tap it. Engines cost one. Fuel tanks and guidance each cost two and require engines. The upper stage costs two and requires fuel tanks. The capsule costs three and requires both the upper stage and guidance.
- **[SABOTAGE]** costs one Funding. Remove one opposing part that has no installed dependents. A rebuilt part resists further sabotage. Losing the capsule aborts an active flight.
- **[LAUNCH]** costs two Funding at cleanup once all five parts are installed. Secure a Historical card in flight to reach orbit and win. When the current and later Queues have no Historical cards left, a flight brings Orbital Insertion into the current Queue. A grounded player who Secures it gets an extra Funding and can delay the opponent. The card returns at cleanup while a rocket remains in flight.

[View or print the Saturn V and N1 sheets](rocket-cards.html). Each rocket is a single painting divided into five borderless cards.

## The Shard of Time Travel

Both players pursue **Profiting Off Time**. Secure a Historical card to put one of the 15 shared Funding tokens in its Era. At the end of an Era, choose how much Funding to carry forward. Spent and purged Funding returns to the common supply. Select the Funding pile to see the reserve and each player’s purged Revisionists.

You cannot discard units, add Legacies to a Queue or play Rewind cards. Kairos 1.0 costs two local Funding before discounts. Donovan can discount a friendly Legacy Action by one Funding only if its Era is later than his. The minimum cost is one. Purge one opposing unit if present, then one friendly unit if present. If your opponent is alone in the Era, only their unit is purged. Tap Dr. Eames when he glows to spend a local Funding and move a friendly unit into an earlier Era. Activate Kairos 3.0 in Era IV or V to return to III. Legacies and Funding stay put.

Once someone Secures **Going Public** while Era V is current, the player with fewer purged Revisionists wins. Initiative breaks a tie.

## At the table

- Keep your one Rewind outside your deck. Both players may choose the same card. Discard a card in its starting Era to go back one Era, then purge the Rewind. You cannot swap it or get another until the next game.
- Drop a hand card on your discard pile to discard it, or on your Commander or Rewind to pay for that action. You can also tap Deploy or Rewind to choose the discard directly, or drag a Commander or Rewind to a legal Era.
- Activate an Action on a friendly card in **any Era**, even while your Commander is in the Command Zone. Select a ✦ card on the board or in the expanded Era view, then choose a discard. You can also drag a discard onto the card and confirm. “This Era” refers to the card’s own Era. Its costs and target restrictions still apply.
- Select a highlighted unit, hand card, Queue card, token or Era to resolve an effect. **Choices** shows the alternatives together.
- Historical cards show their scenario backs in the opposing hand. Select the fan or hand count to see all backs, grouped by type. Card faces and hand order stay hidden.
- Each face-up Queue is numbered from the top. Select an Era heading to see all its cards. On small screens, swipe across the hand and timeline, or hold a dragged card near the timeline edge to scroll.
- With reduced motion enabled the clock and card animations are still. Opponents see committed moves. They never receive a preview of a hand card being dragged.

The host sets Queue speed in Settings or the Duel menu. Standard gives each card 1.45 seconds to reveal and 2.5 seconds to show the result. Quick uses 0.76 and 1.2 seconds. When a film plays, the host’s countdown waits for it to finish or be skipped. Required choices wait for the player. Either player can **Pause** the Queue, use **Secure**, **Resolve** or **Continue** to advance a step, or **Resume** automatic play. Tap the featured card to pause and read it.

Tokens other than Funding sent to a Queue by Rewind or a card effect always enter that Queue. Erased tokens immediately return to the available reserve.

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

During play, each short film temporarily covers the cards in the affected Era’s Queue. The rest of the table stays available. Use **Skip** or Escape to reveal the cards early. Endings and Cinema previews fill the screen.

Units enter the board quietly. A film plays when an **ON PLAY** ability takes effect, an action succeeds or a passive triggers. Declining an optional effect or having no valid target skips the film. Queue results still show Power, Funding and token gains.

Open **Cinema** from the title screen. Search for a card or choose a chapter. Select a target above the gallery to change the cast. Open **Cast & battlefield options** to select a Commander, a capture flag or a token matchup before a capture. **Flag only** is the default.

Each of the six scenarios has ten historical chapters. Short films use 3–4 seconds per effect. Endings run 12 seconds. Select **Skip** to return to the table, or **Replay ending** after an objective victory. Use the settings icon to choose All films, Finales only or Off. Reduced motion turns off autoplay. The gallery always plays the selected film. The painted action advances in 200 ms steps using the soundtrack as its clock.

- Erased units turn blue and drift away on a breeze. The scenery stays still. This includes tokens, which return to the reserve. A Commander erasing themself appears alone. When a Commander erases another unit, you see both participants.
- Assassin fires from either side. A non-token target fades into the breeze after the bullet hits. A token takes a physical hit or becomes a wreck.
- Time Lance carries the intact target off screen to the bottom of the Queue.
- Time Bomb detonates in place. Affected units fade in resolution order, with larger groups shown side by side. Reign of Terror follows the selected prisoner to the scaffold for a purge. An Initiative tie shows the actual units erased.
- Each chosen Attrition or Barrage exchange plays before the capture. The flag belongs to the winning Objective and flies over the battlefield you just took. Capturing without exchanges plays the flag alone.
- Paris uses the winning Commander. The Shard ends with the public opening of the institute. The other endings follow the winning faction. See [the scene catalogue](CINEMATICS.md) and [audio credits](audio/CREDITS.md).
