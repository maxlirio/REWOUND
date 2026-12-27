# REWOUND art direction

**Always use the other paintings as visual references.** Supply the established artwork itself with every new scene or revision. Compare each new frame beside the shots immediately before and after it, and check the character against their card. A written prompt alone is insufficient.

## Continuity

- Use the approach up the steps as the master for the French Revolution platform. Match the size of the guillotine relative to the adults, its proportions, the braces, rope, boards, stair position, Paris dome, flags and late sunlight. Account for perspective when changing angles.
- The Commander stands on the scaffold beside the kneeling prisoner, whose head is already through the closed stock. The crowd below faces them. Suggest the faces with small skin-tone daubs.
- Establish the set once. When casting different participants, change the necessary figures and keep the set fixed. Use the actual match participants.
- Use airy oils, visible broken brush marks, simple anatomically legible gloves and deep, faceless hoods. Check free hands at full size and on the card. Noor’s free glove rests loosely curled near her hip.
- Cut to complete black before the impact sound. Never show contact.

## Timing and paint

Use a locked camera for related poses. Change the action in the painting. Keep the brushwork as loose as Pruner’s cloak. Carry cracks across the horizon and leave clear, empty gaps where the world separates. Keep the Whisperer alone in the fracture shot. Paint the bomb intact, igniting and in detonation in the same position. Use the Courier leap and Stalker run as motion references. Advance the action every 200 ms using the media clock. Paint weight transfer, reach, contact, recoil and recovery in the same space. Leave room for a readable final pose. Keep footsteps out of all sound beds and cues. Synchronize the Ninety-Five Theses hammer to the nail and soundtrack.

Time Lance opens on the blue and ivory streak from its card flying alone above the rooftops. Keep the thrower off screen. The tip reaches the target at the origin of the fracture. The unit returns intact to the Queue.

A captured battlefield gets its own scenery and a short loop of painted flag folds. Keep muzzle flashes, impacts and casualties in the separate token exchange shots. Hold the camera steady. Keep extra particles and additional casualties out of these shots.

## Unit cinematic checklist

Whenever a unit is added, add its card painting and new unit-specific painted action frames in the same production plan. Audit every scenario, Commander and token. A card portrait with a procedural effect is a preview until the unit has its own approved reaction art.

- Keep one record per unit ID. Track card art, standard erasure, Assassin hit, Time Lance displacement, Time Bomb response, physical purge and Reign of Terror eligibility. Mark each as missing, preview, approved, reused from a named shot or inapplicable. Recheck whenever targeting rules change.
- Paint each unit’s intact pose, shock, fracture and matching empty scenery. Stage the fracture over successive exposures in rupture.js until the empty landscape is visible. Reuse this erasure in different scenes where it fits. For tokens, erasure immediately becomes a purge. Show a physical death or a wreck instead. Preserve the actual resolved target after protection or substitution.
- Assassin needs the victim reacting to the bullet. Match the muzzle, bullet, impact, fall and stereo direction for both angles. Time Bomb needs all affected units in the same blast, each with its own outcome. Time Lance needs a matching fracture and return pose and leaves the target intact in the Queue.
- Reign of Terror needs a separate scaffold scene for every legal purge target except Commanders and Robespierre. Use the existing Paris staging and scale. Plan a distinct destruction shot for eligible vehicles and equipment. When Initiative triggers a mass erasure instead, use the normal erasure and token rules, including Commanders and Robespierre.
- For movement, use a four-by-four sheet in reading order. A chapter occupies all 16 frames. A pair of unit movements uses eight frames per person. Check gutters and provide a fixed aperture in cels.js when needed. For matched stills and reaction plates use two-by-two sheets. Supply original card art and neighboring approved shots as visual references. Check each panel at full size and in the final framing. Verify both seats, timing, sound and outcome before calling a unit complete. In-play scenes run 3–4 seconds. Reserve longer sequences for endings.

- For every new unit painting, mark the chest or hull in the centers table in action.js. Verify that shots from both sides meet that point. Play Time Bomb as one explosion followed by individual reactions in resolution order, showing larger groups in parallel with synchronized impacts.
- Update [the coverage table](CINEMATICS.md), reactionCells in action.js and the escort order in story.js together. Add new artwork for each new unit. Never reuse a different character in a reaction. Keep the camera and set reference next to the card painting when generating or checking a new shot.
- Run the unit tests, then preview both Assassin directions, Lance, a group erasure and the appropriate purge. The game composes the scenes from public IDs and media time. Keep private choices and unplayed cards out of the animation data.
