# REWOUND cinematic coverage

Match each public card ID to the card painting in `assets/ID.webp`, the movement poses in `films/cast/act-ID.webp` and the intact unit in the first cell of `films/cast/glass-ID.webp`. Stalker uses the entire transparent painting in `films/cast/glass-d2.webp`. For the Fighter, use `films/cast/airborne.webp` with `flight.js` and the open sky in `films/cast/sky.webp`. The last column gives the scaffold sheet and its zero-based cell. A dash marks a unit that cannot go to the scaffold.

**Blue fade** means the unit turns blue and blows away on a breeze. It applies to erasures by Commanders, Time Bomb, voluntary release, cleanup and historical effects, including erased tokens. Assassin hits on tokens and physical combat have their own outcomes. Time Lance carries the intact unit off screen to the bottom of the Queue. The scene holds on the empty location.

| ID | Unit | Erasure | Assassin hit | Time Lance | Reign of Terror purge |
| --- | --- | --- | --- | --- | --- |
| d1 | Courier | Blue fade | Blue fade | To Queue | 0 / 0 |
| d2 | Stalker | Blue fade | Blue fade | To Queue | 0 / 1 |
| d5 | Concealer | Blue fade | Blue fade | To Queue | 0 / 2 |
| d6 | Informant | Blue fade | Blue fade | To Queue | 0 / 3 |
| d7 | Assassin | Blue fade | Blue fade | To Queue | 1 / 0 |
| d9 | Brute | Blue fade | Blue fade | To Queue | 1 / 1 |
| d11 | Pruner | Blue fade | Blue fade | To Queue | 1 / 2 |
| d12 | Channeler | Blue fade | Blue fade | To Queue | 1 / 3 |
| d13 | Whisperer | Blue fade | Blue fade | To Queue | 2 / 0 |
| d15 | Manipulator | Blue fade | Blue fade | To Queue | 2 / 1 |
| d18 | Echo | Blue fade | Blue fade | To Queue | 2 / 2 |
| d20 | Iconoclast | Blue fade | Blue fade | To Queue | 2 / 3 |
| f3 | Lafayette | Blue fade | Blue fade | To Queue | 3 / 0 |
| f6 | Olympe de Gouges | Blue fade | Blue fade | To Queue | 3 / 1 |
| f9 | Napoleon Bonaparte | Blue fade | Blue fade | To Queue | 3 / 2 |
| f7 | Robespierre | Blue fade | Blue fade | To Queue | — |
| r1 | Mark Antony | Blue fade | Blue fade | To Queue | — |
| r4 | Gaius Cassius | Blue fade | Blue fade | To Queue | — |
| r5 | Marcus Brutus | Blue fade | Blue fade | To Queue | — |
| r7 | Decimus Brutus | Blue fade | Blue fade | To Queue | — |
| r9 | Gaius Trebonius | Blue fade | Blue fade | To Queue | — |
| p1 | John Huss | Blue fade | Blue fade | To Queue | — |
| p3 | Philipp Melanchthon | Blue fade | Blue fade | To Queue | — |
| p5 | Frederick the Wise | Blue fade | Blue fade | To Queue | — |
| p9 | Charles V | Blue fade | Blue fade | To Queue | — |
| luther | Martin Luther | Blue fade | Blue fade | To Queue | — |
| pope | Pope Leo X | Blue fade | Blue fade | To Queue | — |
| s1 | Donovan Hiedrich | Blue fade | Blue fade | To Queue | — |
| s5 | Historical Rights Activists | Blue fade | Blue fade | To Queue | — |
| s7 | Dr. Eames | Blue fade | Blue fade | To Queue | — |
| bn | The Nihilist | Blue fade | Blue fade | To Queue | — |
| bp | The Preservationist | Blue fade | Blue fade | To Queue | — |
| bn4 | Warden | Blue fade | Blue fade | To Queue | — |
| bp4 | Guide | Blue fade | Blue fade | To Queue | — |
| b1 | Dockworker | Blue fade | Blue fade | To Queue | — |
| b2 | Shipwright | Blue fade | Blue fade | To Queue | — |
| b3 | Weaver | Blue fade | Blue fade | To Queue | — |
| b4 | Notary | Blue fade | Blue fade | To Queue | — |
| b5 | Physician | Blue fade | Blue fade | To Queue | — |
| b6 | Ferryman | Blue fade | Blue fade | To Queue | — |
| b7 | Baker | Blue fade | Blue fade | To Queue | — |
| b8 | Bell Ringer | Blue fade | Blue fade | To Queue | — |
| b9 | Midwife | Blue fade | Blue fade | To Queue | — |
| b10 | Gravedigger | Blue fade | Blue fade | To Queue | — |
| c1 | Mara Vale | Blue fade | Blue fade | To Queue | — |
| c2 | Idris Okoro | Blue fade | Blue fade | To Queue | — |
| c3 | Lin Ren | Blue fade | Blue fade | To Queue | — |
| c4 | Soren Voss | Blue fade | Blue fade | To Queue | — |
| c5 | Noor Azad | Blue fade | Blue fade | To Queue | — |
| c6 | Silas Grey | Blue fade | Blue fade | To Queue | — |
| infantry | Infantry | Blue fade | Physical hit | To Queue | — |
| engineer | Engineer | Blue fade | Physical hit | To Queue | — |
| paratrooper | Paratrooper | Blue fade | Physical hit | To Queue | — |
| revolutionary | Revolutionary | Blue fade | Physical hit | To Queue | 3 / 3 |
| armor | Armor | Blue fade | Wreck | To Queue | — |
| artillery | Artillery | Blue fade | Wreck | To Queue | — |
| fighter | Fighter | Blue fade | Wreck | To Queue | — |

Only French Revolution participants can appear in Reign of Terror. On an Initiative tie, show the actual erasures, including Commanders or Robespierre when applicable.

Mirror the entire Assassin shot and stereo perspective together. The bullet reaches its target before the fade, fall or wreck.

## Place and identity

The match supplies the scenario, controller and public card IDs. [cast.js](cast.js) selects the location. Historical cards and tokens retain their clothing, uniforms and equipment. A Revisionist can have two copies in play, differentiated by blue or red fabric. An action may cut from an office to the street outside. Match the period, light and architecture across the cut. Keep the ground and buildings still during an impact.

In the archive, select a target to narrow the available films. Open **Cast & battlefield options** to change the setting for shared effects, the Revisionist target color, the Commander or a battlefield exchange. The original historical cast takes precedence over a conflicting location.

## Historical chapters

| No. | French Revolution | Reformation | Ides of March | World War II | The Shard of Time Travel |
| --- | --- | --- | --- | --- | --- |
| 01 | Tennis Court Oath | John Huss | Mark Antony | Evacuation of Dunkirk | Donovan Hiedrich |
| 02 | Storming of the Bastille | The Ninety-Five Theses | Dictator for Life | Battle of Britain | Project Rewind |
| 03 | Lafayette | Philipp Melanchthon | The Lupercalia | Operation Barbarossa | Kairos 1.0 |
| 04 | March on Versailles | Diet of Worms | Gaius Cassius | Battle of Moscow | Unscheduled Combustion |
| 05 | Flight to Varennes | Frederick the Wise | Marcus Brutus | Battle of Midway | Historical Rights Activists |
| 06 | Olympe de Gouges | German New Testament | Calpurnia’s Dream | Stalingrad | Kairos 2.0 |
| 07 | Robespierre | Augsburg Confession | Decimus Brutus | Operation Husky | Dr. Eames |
| 08 | Reign of Terror | Schmalkaldic League | Artemidorus’s Warning | Monte Cassino | Breakthrough |
| 09 | Napoleon Bonaparte | Charles V | Gaius Trebonius | D-Day | Kairos 3.0 |
| 10 | Fall of Robespierre | Peace of Augsburg | The Ides of March | Battle of the Bulge | Going Public |

There are also twenty deck cards, four Rewinds, Martin Luther and Pope Leo X. Public events are assembled after targeting and protection. Private hands, rejected choices and hidden draws do not drive cinematics.

## World War II

A capture shows the winning flag alone. A crimson field with the REWOUND hourglass represents Axis. A navy field with a star represents Allies. These are game symbols. Side assignment follows the Objective, independent of seat. Each sheet contains four painted positions of the cloth at one location.

| Site | Axis | Allies |
| --- | --- | --- |
| Battle of Britain | crimson0.webp | standard1.webp |
| Battle of Moscow | crimson2.webp | standard3.webp |
| Stalingrad | crimson4.webp | standard5.webp |
| Monte Cassino | crimson6.webp | standard7.webp |
| Battle of the Bulge | crimson8.webp | standard9.webp |

Each optional Attrition or Barrage choice creates a separate scene before the flag. A mutual exchange costs both tokens. Barrage spares Artillery. Preserve duplicate units and action order. The fourth capture can end play before any exchanges.

The archive has 31 directed matchups at printed Power. The rules allow equal or lower targets, including Armor attacking a weaker token. A weaker token cannot attack Armor at its full 2 Power. The game records Power after modifiers and plays the actual exchanges.

## Relentless Pursuit

Stalker plays only when its passive actually moves it at the end of an Era. The departure and arrival Queues share one clock and one painting. The painted blue fracture occupies the gutter between them. An empty Era in the middle folds away for the crossing, then the original board returns. Keep the watch on the near wrist and alternate the arm swing opposite the stepping leg. The caption uses the actual departure and arrival. Two simultaneous Stalkers share a crossing and the caption counts them. A cleanup film finishes first. A deployment, a blocked move or another card moving Stalker never triggers this sequence.

## The Shard of Time Travel

Iconoclast shows the chosen Legacy in a window of time. On contact the artwork turns blue and blows away, leaving the plaza empty. The same shot applies when Echo copies the ability. Without a target, the hammer stays down. The gallery lets you preview all 13 Legacies, including Funding and both Reformation tokens.

The ten chapters use [shard.js](shard.js). At the protest, the crowd calls up the steps and raises the two placards in succession. Kairos 1.0 and 2.0 each show a single passenger at the capsule. The doors open, the passenger steps inside, and the doors shut. Hold the glow through the final frame. Both use the same shot for every target. Kairos 2.0 still purges its passenger at round end without replaying a film. Kairos 3.0 uses the wired shard. Breakthrough opens in an empty hall. A recovered Revisionist steps through only when the effect succeeds.

The Funding reel uses blank gold coins. Its captions count gains, payments and transfers, including the route between Eras. The shared 12-second ending moves from a page turning in the ledger to the first crossing and sunrise above the institute.

## The Black Death

The 24 chapters in [black.js](black.js) cover the ten shared Historical units, two Commanders, ten faction cards and both Objectives. Play the result for the actual cards moved, recovered, erased or purged. Draws use the black card back so the opponent cannot see what entered the hand. The two victory films also appear under Endings.

## Motion and sound

A full-length action sheet holds 16 consecutive paintings. The game samples the media clock in [cels.js](cels.js) at five frames per second and draws only when the exposure changes. The review uses the same painters. Film times come from the media, so holding the last pose does not delay the next turn.

Each actor has eight poses in two rows of four, with the left and right edges registered for that actor. Stasis Field freezes that exact figure. Erasure and Time Lance use only cell zero of the three-by-three unit sheet. Keep the scenery and bystanders still as the blue silhouette disperses. The Senate keeps the resolved conspirators together through the last shot. Hired Muscle resolves as a separate follow-up after the Event.

Use the passing gust and cloth sounds for erasure. Let the Time Lance rush fade as the unit leaves. Keep the Assassin’s gunshot, physical hits on tokens and battlefield impacts distinct. Keep footsteps out of these shots.

Choose the resolved target after protection. When a Commander erases themself, keep the Commander alone on the same set from the first frame until the breeze clears. This includes voluntary release and cleanup. When the target is another unit, keep the Commander visible through the target’s fade.

Check [the Commander gestures](order.js) in the Queue and at full size. Lin begins with her empty hand raised. Soren’s reaching arm and cloak use the original painting in `films/story/run-order-c4.webp`. Check the pointing hand, sleeve and cloak on every exposure. Check [the Assassin’s grip](action.js) through recoil in both directions.

## Review catalogue

[review.js](review.js) builds the screening catalogue from the production plans. The catalogue includes both Assassin angles, every unit’s reaction, the six standard Commanders and the two Black Death Commanders, both flags at each site, each printed matchup, the Roman conspiracies, protection and transfer variants, fifteen endings and the different victory casts. A cast with several targets uses the same per-unit paintings in resolution order. The review includes examples of groups alongside the individual outcomes. Repeated game states, shuffled deck orders, arbitrary rosters and player names are not separate animations.

When adding a unit, follow the [art checklist](ART-DIRECTION.md), update the assignments and run the rules, rendering and two-browser tests. Refresh the review and index before publishing.
