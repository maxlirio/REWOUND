# REWOUND

[Play on GitHub Pages](https://maxlirio.github.io/REWOUND/) · [Full tabletop rules](https://maxlirio.github.io/REWOUND/rules.pdf)

A two-player card game across five Eras. Choose a Commander, build a ten-card deck and rewrite history in the French Revolution, the Ides of March, World War II or the Protestant Reformation.

## Play with a friend

1. Select **Create room**, pick a scenario and share the six-character code or invite link with one friend.
2. Your friend can open the link or select **Join room** and type the code.
3. Choose different Commanders. Keep the starter deck or swap cards, then both select **Ready up**.
4. Select a card in hand for its available actions. Each face-up Queue is numbered from the top. Select an Era to expand it, then choose any card to read it. When a choice opens, use **View board** to inspect the timeline and **View choices** to resume. On small screens, swipe across the timeline and hand.

Keep the host tab open. Closing or refreshing it ends the room. **Practice against AI** works without a second player.

## How it works

GitHub Pages serves static files. PeerJS uses a public signaling service to connect browsers over WebRTC. The host browser runs the rules engine, including shuffling and both players' hands. The guest receives a view with the host's hand hidden. Play with someone you trust. Restrictive networks may block connections. The site has no accounts or saved matches.

## Development

Serve this directory with `python3 -m http.server 4371 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:4371/). No build step is required.

Run `npm test` with Node.js 22 for rules checks. The **Live duel check** workflow runs those tests and uses Playwright to play a round between two browser contexts through the room service.

The game uses the Legacies card art and rules. PeerJS and the Cinzel, Cormorant Garamond, IBM Plex Mono and Manrope font files are served locally. Their licenses are in `vendor/`.
