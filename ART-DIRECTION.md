# REWOUND art direction

**Always use the other paintings as visual references.** Supply the established artwork itself with every new scene or revision. Compare each new frame beside the shots immediately before and after it, and check the character against their card. A written prompt alone is insufficient.

## Continuity

- Use the approach up the steps as the master for the French Revolution platform. Match the size of the guillotine relative to the adults, its proportions, the braces, rope, boards, stair position, Paris dome, flags and late sunlight. Account for perspective when changing angles.
- The Commander stands on the scaffold beside the kneeling prisoner, whose head is already through the closed stock. The crowd below faces them. Suggest the faces with small skin-tone daubs.
- Match the place across cuts. Robespierre can stamp an order in his office and the victims can fade away on a Paris street. Carry the same weather, architecture, light and period into the reverse angle. Reuse a shot only if the cut preserves the story.
- Use the actual participants throughout each shot, including historical units, tokens and both players’ Revisionists. The unit Napoleon signals must be the unit that advances. Never replace a chosen target with a generic stand-in. Cast only legal participants from that match. Keep historical costumes and distinguish opposing copies of a Revisionist by their fabric.
- Use airy oils, visible broken brush marks, simple anatomically legible gloves and deep, faceless hoods. Check both hands at full size and in the Queue. Follow the glove from elbow to fingertips through every pose, especially where a sleeve passes over the body. Noor’s free glove rests loosely curled near her hip.
- On the scaffold, cut to complete black before the impact sound. Keep the blade slide audible until impact.

## Timing and paint

Lock the camera and change the action in the painting. Keep the brushwork as loose as Pruner’s cloak. Advance the action every 200 ms using the media clock. Paint weight transfer, reach, contact, recoil and recovery in the same space. Leave room for a readable final pose. Use the Courier’s reach and Stalker run as motion references. Synchronize the Ninety-Five Theses hammer to the nail and soundtrack.

For erasure, first let the viewer recognize the intact figure. Let the silhouette turn blue, then let a breeze carry it away until the original landscape is clear. Keep the motion inside the subject and its wind trail. Leave nearby people, architecture and ground intact. Use a soft gust and the rustle of cloth. Keep footsteps out of the mix.

A Commander erasing themself appears alone throughout the shot. For an order against another unit, hold the Commander in view as the target fades. Check Soren’s outstretched palm, Lin’s empty raised hand, the lantern in Silas’s grip and the Assassin’s gun hand through recoil. Use [the selected Commander poses](order.js) and the original paintings for Soren’s reach.

Time Lance opens on the blue and ivory streak from its card flying alone above the rooftops. Keep the thrower off screen. On contact carry the intact target out in the direction of the strike. Hold the empty scene as the gust fades.

A captured battlefield gets its own scenery and a short loop of painted flag folds. Use physical impacts and wrecks for Attrition and Barrage, with a separate shot for each exchange. Hold the camera steady. Keep extra particles and additional casualties out of these shots.

## Commander and vehicle framing

- Keep both feet planted through the gesture. Check every exposure for a continuous shoulder, wrist and grip. Keep Noor’s pendant suspended from the same hand. Keep the Commander visible through the other unit’s disappearance.
- Put both subjects on the same street and share the ground line. Compare track height, gun wheels and breech height against the Commander. Leave clear space between the gun barrel and the face. Widen the shot to fit a full vehicle.
- A Fighter flies above the landscape. Leave the Commander on the ground and cut to the aircraft alone for the erasure. Check the entire wingspan throughout the pass. Keep the weapon impact on the fuselage for physical hits and the blue wash on the moving plane for erasures.

## Unit cinematic checklist

Whenever a unit is added, add its card painting and new unit-specific painted action frames in the same production plan. Audit every scenario, Commander and token. A card portrait with a procedural effect is a preview until the unit has its own approved reaction art.

- Keep one record per unit ID. Track card art, standard erasure, Assassin hit, Time Lance displacement, Time Bomb response, physical purge and Reign of Terror eligibility. Mark each as missing, preview, approved, reused from a named shot or inapplicable. Recheck whenever targeting rules change.
- For ground targets, supply an intact, transparent full figure in cell zero of `films/cast/glass-ID.webp`. Use that cell alone for the blue fade in every setting. Preserve the resolved target after protection or substitution. Erased tokens use the same effect as other units and return to the reserve.
- Match the Assassin’s muzzle, bullet, impact and stereo direction from both angles. After a hit, a non-token target fades on the breeze. A shot token falls or is wrecked. Keep the gunshot and physical impacts in sync. Paint Time Bomb intact, igniting and detonating in the same position. Show the blue fade for every affected unit, including tokens.
- Reign of Terror needs a separate scaffold scene for every legal purge target except Commanders and Robespierre. Use the existing Paris staging and scale. Only the twelve deck units, three eligible French historical figures and Revolutionary qualify. When Initiative triggers a mass erasure instead, use the normal erasure and token rules, including Commanders and Robespierre.
- For movement, use a four-by-four sheet in reading order. A chapter occupies all 16 frames. Use a separate four-by-two transparent sheet per unit for movement, plus a three-by-three sheet with the intact unit in the top-left cell. Check gutters and provide a fixed aperture in cels.js when needed. For matched stills and reaction plates use two-by-two sheets. Supply original card art and neighboring approved shots as visual references. Check each panel at full size and in the final framing. Verify both seats, timing, sound and outcome before calling a unit complete. In-play scenes run 3–4 seconds. Reserve longer sequences for endings.

- For every new unit painting, mark the chest or hull in the centers table in action.js. Verify that shots from both sides meet that point. Play Time Bomb as one explosion followed by individual reactions in resolution order, showing larger groups in parallel with synchronized gusts.
- Update [the coverage table](CINEMATICS.md), reactionCells in action.js and the escort order in story.js together. Add new artwork for each new unit. Never reuse a different character in a reaction. Keep the camera and set reference next to the card painting when generating or checking a new shot.
- Run the unit tests, then preview both Assassin directions, Lance, a group erasure and the appropriate purge. The game composes the scenes from public IDs and media time. Keep private choices and unplayed cards out of the animation data.

## The Shard of Time Travel

Keep the oil daubs broad. Paint Historical Rights Activists from within the crowd on the steps. Keep the figures varied and loosely painted, with a cardboard Hands Off History sign and a smaller red hourglass sign. The back of Donovan’s plan is plain blue. In Going Public he holds the microphone in his right hand and lifts his left palm from behind his coat. Keep the Funding coins blank, Donovan without spectacles, and Dr. Eames out of Breakthrough. The first two Kairos machines have twin coils and a central capsule. Keep the camera on one passenger at the door until it closes and glows. End the shot there. Kairos 3.0 connects to the same angular landscape shard used for Breakthrough. Each lower clamp has one hose ending at a brass socket on the steel housing.

## Shard checklist for every new scenario

- Design one collectible Shard with the expansion, including print-only expansions. It commemorates a whole-game win. Give it an action specific to that history, once per game before spending a card. Use a clear limit such as one Era, a temporary reinforcement or a positional requirement. Keep victory conditions out of Shard effects. Offer it alongside the Rewind at setup and place it beside the deck.
- Use the airy oil paintings in Kairos 3.0 and A World Without Us as references. Show the historical scene inside one coherent piece of glass. Keep the turquoise frame, gold trim and single-line title when it fits above 45 pt. Put the scenario name at left and SHARD in the right-hand Number slot, like TOKEN. Never print a sequence number. Keep all pictures on the fronts. Reuse the shared faceted dark teal glass and gold hourglass back in `faces/back-shard.webp`.
- Add the editable front to the CardForge Shards set. For digital releases, add the matching entry to `shards.js`, implement and test its effect in `engine.js`, and ship `faces/shard-{scenario key}.webp` at 640 × 896. Include the Shard in the README. Run the reward, cross-scenario, and browser tests. Check win, save, rematch, private choices and once-per-game use.
- The Cold War already has a physical Shard, The Hotline. When adding that scenario to the game, use its existing painting and effect.
