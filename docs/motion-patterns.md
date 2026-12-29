# Motion patterns

How to give a new icon a motion that looks good.
The patterns come from the 264 icons in `lab/`: 219 with one motion and 45 with two states.
The sounds are added by the maintainer.

## The idea

**The object does its real job once, and something comes out of it.**

Moving, squeezing or shaking the whole icon is not enough.
That was tried first and rejected.

## The shape of a story

| Step | Time | What happens |
|---|---|---|
| Wind-up | 100 to 250 ms | it ducks, shakes, pulls back or shrinks to make room |
| Event | 100 to 200 ms | the object does its job, with a contact |
| Pause | 150 to 250 ms | the result stays, so that the eye can read it |
| Return | 100 to 200 ms | it closes or lands, often with a second contact |
| Settle | 200 to 300 ms | two to four swings, each about half of the one before |

Fixed limits:

- 800 to 1,200 ms in total.
- First contact within 400 ms.
- One contact is the main one.
- No part goes more than 5 units outside the 24 unit frame.
- The first and the last frame are the drawing at rest.
- At least two parts move on their own. The only exceptions so far are refresh, which is one shape, and send, where the whole plane flies.

## Story types

Pick the type by what the object does, not by how it looks.
Then copy the nearest icon in `lab/motions.js` and change it.

| Type | What happens | Copy from | Could also fit |
|---|---|---|---|
| Opens and shows | a cover opens, something looks out, it shuts | gift, lock | box, wallet, folder, door |
| Comes out | something slides out, is shown and goes back | letter, camera | printer, inbox, ticket |
| Goes in | something falls or slides in, the object reacts | trash, disk, download | cart, upload, archive |
| Jumps and lands | up, a turn or tilt, down, wobble | pin, trophy | flag, coin, medal |
| Breaks and heals | it bursts or parts, then is whole again | balloon, drop, unlink | egg, shield, plug |
| Cuts or claps | two parts meet, the other thing reacts | scissors, clapperboard, crop | stapler, magnet |
| Turns in notches | overshoots the notch, is pulled back | settings, clock, refresh, key | dial, safe, compass |
| Rings | swings or shakes and sends out waves | bell, alarm | phone, doorbell |
| Writes itself | a line is drawn, then a finish | pen, check, document | signature, edit, list |
| Builds up | parts arrive one after the other, the last is the largest | Wi-Fi, volume, chart | battery, signal, stairs |
| Ignites | a flash or push, then an afterglow | fire, bolt, rocket | wand, bulb, sun |
| Beats or cheers | it pulses, small things fly up | heart, like, bookmark | star, smile |
| Pops up | it grows from its own corner, then content appears | chat | bell badge, tooltip |
| Searches and finds | it moves around, stops, shows the find large | search | eye, scan, radar |

The last column is a proposal and not tested.

## What each icon does

| Icon | Story | What appears |
|---|---|---|
| bell | swings, the clapper strikes | a wave on the side that was struck |
| lock | the shackle lifts and turns open, then snaps shut | three rays |
| scissors | snip twice | a ribbon that is cut in two |
| trash | the lid opens, takes something in and shuts | a paper ball |
| camera | the shutter closes | a flash and a photo |
| download | the arrow falls into the tray | a tick |
| settings | turns by one tooth and springs back | a small gear that turns the other way |
| heart | beats twice | a small heart per beat |
| water drop | falls and splashes, a new one forms | rings and three splashes |
| fire | is nearly out, then flares up | three embers |
| check | the pen draws the tick | a ring of dots |
| Wi-Fi | the dot hops | one arc per hop |
| key | goes in and turns | three rays |
| toggle | slides off and on again | nothing |
| gift | shakes, the lid opens and shuts | a star |
| pin | jumps, turns once and lands | rings on the ground |
| home | hops once and lands | nothing |
| letter | the envelope opens, the sheet unfolds and goes back | the letter |
| clapperboard | opens and claps | three rays |
| disk | goes into the slot, clicks and comes out | the slot |
| crop | the two frames meet twice | nothing |
| unlink | the links pull apart and hook in again | nothing |
| clock | the minute hand ticks four times | rays when the hour is full |
| refresh | is pulled back and spins past its mark | nothing |
| alarm | jumps, both bells ring | waves on both sides |
| trophy | jumps and lands, its star spins | two sparkles |
| search | looks around and finds something | a large star |
| like | the thumb swings up, the cuff follows | three rays |
| bookmark | is pulled up and drops out again | the page edge and a heart |
| chat | pops up from its tail | three typing dots |
| balloon | swells, bursts, is blown up again | the burst |
| bolt | disappears, strikes and flickers | rays on the ground |
| rocket | shakes, leaves the frame and returns | three puffs of smoke |
| pen | writes a line and lifts off | the line |
| document | folds shut and opens, the lines are written | the crease |
| volume | pumps, the waves go out | a third wave |
| chart | the bars come up one after the other | three rays |
| arrow down | opens a list, points up meanwhile, drops back | three lines |
| help | the dot bumps into the hook, the hook tilts | two small question marks |
| add | the plus spins and snaps into place | "+1" |
| menu | the outer lines cross, then snap back | the cross |
| close | two quick strokes | four marks at the corners |
| users | the friend ducks away and comes back | the friend on the other side |
| phone | rings twice | two arcs per ring |
| user | is greeted with a hat | the hat |
| upload | the arrow flies up | a cloud that takes it in |
| alert | the bar knocks twice on the dot | three rays per knock |
| warning | tips over, lands on a corner and rocks | three rays |
| play | turns over to pause and back | the pause bars |
| info | the stem shoots the dot up and catches it | nothing |
| star | spins | three small stars |
| tag | falls into its string and swings, gets a price | the string |
| arrow right | hits a wall and trembles | the wall |
| remove | gets smaller in three steps | three pieces that fall off |
| eye | winks, then looks left and right | the closed eye |
| money | the coin is tossed, turns over and lands | a sparkle and rings |
| log out | the arrow runs out, the gate falls shut | the gate and dust |
| cart | two things drop in, the cart rolls | a box and a ball |
| card | taps a reader | three arcs |
| calendar | the page turns, the days count up | the page and a ring around the last day |
| image | the sun sets and rises | two stars and rays |
| book | the cover swings open past the spine and falls shut | three lines of text |
| laptop | the lid claps shut and opens | a prompt and a cursor |
| code | the brackets part, the slash is a blinking cursor, they snap shut | four rays |
| brain | one half swells, then the other, then both | an idea |
| robot | the antenna shakes, the eyes blink, it grins | two waves per side |
| target | the sight looks in two wrong places and locks on | four rays |
| dumbbell | is lifted twice, the bar bends | two puffs of dust |
| medal | turns over on its ribbon and swings | two sparkles |
| light bulb | flickers, then stays on | rays, first three, then seven |
| sparkles | go dark and light up in turn | a third star |
| sun | the rays hide behind the disc and shoot out | nothing |
| moon | rocks like a cradle | three Z |
| headphones | the cups squeeze twice | a note per beat |
| database | the lid swings up and shuts, the layers settle | a record that drops in |
| arrow left | the head is pulled out and snaps back, the shaft is a rubber band | nothing |
| next, previous | the chevron pushes a page off to its side | the page |
| arrow up | an open list folds shut from below | three lines |
| delivery | a bump throws the box up, it lands on the cart | two puffs of dust |
| language | the globe spins past two meridians and clicks to a stop | a second pair of meridians |
| verified | the tick is stamped into the badge | the edge of the badge as a ring |
| smile | laughs once | the open mouth |
| more | the first dot swings in and knocks the last one out | nothing |
| filter | three balls drop in, one comes through | the balls |
| dashboard | two tiles swap places, the others make room | nothing |
| list | the short line types itself out and snaps back | the long line and a cursor |
| copy | a fresh sheet lands on the pile | the sheet |
| log in | the arrow runs in, the door clicks shut | the door edge and three rays |
| send | the plane flies one loop and lands | nothing |
| share | one pulse runs down both lines | two dots |
| open in new | the arrow shoots out of the box and drops back in | nothing |
| school | the cap is tossed, turns over and lands, the tassel swings on | nothing |
| shopping bag | is picked up by its handle and set down | nothing |
| history | is wound back three notches, then the spring lets go | nothing |
| add user | the plus snaps on, the person nods | three rays |
| shield | a ball bounces off | the ball and two rays |
| link | is pulled tight once and holds | four rays |
| building | the lights go on, floor by floor | windows in the building behind |
| folder | a sheet looks out and drops back | the sheet |
| wrench | takes a grip and turns a nut one notch | the nut and three rays |
| wallet | the clasp swings open and snaps shut | three rays |
| sliders | both knobs change sides and slide home | nothing |
| printer | the page is pulled in and comes back printed | two lines of text |
| briefcase | the flap lifts with its latch and snaps shut | nothing |
| shop | the awning rolls up and drops open | the wall behind it |
| trend | the line climbs in three moves | three rays |
| video camera | the red dot lights up | three rays |
| smartphone | buzzes twice | a wave per side |
| receipt | the lower half is torn off and put back | the torn edge |
| box | the lid jumps up and lands | three uneven puffs of dust |
| piggy bank | a coin drops into the slot, the pig blinks | the coin |
| map | folds up and snaps open | nothing |
| megaphone | takes a breath and calls once | a second wave |
| power | the switch goes down, the light runs around the ring | five rays |
| restart | the line is taken back half way and runs again, the head leads | nothing |
| paw | the toes come down one after the other | nothing |
| QR code | a line scans the tiles | the line and four corners |
| compass | the needle spins and swings in on its mark | three rays |
| paperclip | snaps onto a sheet | the sheet |
| hourglass | the sand runs out, the glass is turned over | three grains |
| flag | is hoisted and waves once | nothing |
| car | bobs on its wheels and flashes its lights | three rays per side |
| read | the first tick is drawn, then the second | nothing |
| sort | both arrows run out at one end and come in at the other | nothing |
| reply | the arrow is pulled back along its tail and shoots out | nothing |
| tap | the cursor clicks once, the lines burst out | nothing |
| calculator | three keys go down, the answer runs in | the answer |
| cloud upload | the cloud swallows the arrow, the next one is ready | nothing |
| colors | the cards close and fan out | nothing |
| live | the dot sounds, the rings run outwards | a third ring |
| game | a step to the left and a jump | nothing |
| speed | the needle shoots to the red end and trembles | nothing |
| ticket | a hole is punched, the chip falls out | the hole and the chip |
| full screen | the corners are pulled together and spring out | nothing |
| layers | lifted apart and dropped one after the other | nothing |
| battery | the bars fill up one by one | three rays |
| bug | scurries six steps, stops and feels around | nothing |
| coffee | the cup is set down, new steam rises | nothing |
| kitchen | a burst of steam lifts the hat | two puffs |
| umbrella | closes and snaps open | two drops |
| music | two notes come down one after the other | nothing |
| TV | the screen fills with snow until a knob is pressed | the snow |
| server | a unit is pushed home, the lights come on | nothing |
| magic | one flick of the wand | three sparks |
| pie chart | the slice pops out and is put back | nothing |
| medicine | the capsule opens and snaps shut | three grains |
| pause | the two bars run, brake and lean over their feet | three lines behind them |
| keyboard | the space bar is struck, the keys jump from the middle outwards | nothing |
| bluetooth | a dot from each side snaps on | the two dots |
| monitor | a ball drifts across the screen and hits the corner | the ball |
| mouse | the wheel turns three notches and springs back | nothing |
| rain | the cloud is wrung out, new drops form | nothing |
| snowflake | shrinks to a seed, the crystal shoots out axis by axis | nothing |
| wind | one gust sweeps the lines away, the next ones blow in | nothing |
| temperature | the mercury sinks, shoots up and knocks against the top | nothing |
| safe | the wheel is spun once, two bolts shoot home | the bolts |
| crown | the pearls leap off their points and drop back on | nothing |
| atom | the core gives a kick, an electron races around it | the electron |
| test tube | is shaken and fizzes over | three bubbles |
| stethoscope | hears one heartbeat, strong and weak | a ring per beat |
| syringe | the plunger is pushed in, the needle squirts | two drops |
| plug | is pushed in and sparks | three rays |
| USB | is pushed into its port, the arms swing on | the port |
| flashlight | the button slides up, the beam comes on | three rays |
| siren | the lamp turns twice, its light passes from ray to ray | nothing |
| bus | the wiper takes the rain off the windscreen | the wiper and four drops |
| bicycle | the rider does one wheelie | nothing |
| suitcase | the handle is pulled out and pushed home | the rods of the handle |
| basketball | is dribbled once and bounces out | nothing |
| speaker | one thump of the bass, the box hops | nothing |
| undo | a dot is hooked at the tail and pulled back along the arrow | the dot |
| redo | a dot is drawn back and shot forward out of the arrow | the dot |
| zoom in | the plus swells until it fills the lens, and snaps back | nothing |
| swap | the arrows change lanes, and change back | nothing |
| block | the bar goes up and drops like a barrier | nothing |
| fingerprint | the ridges light up from the inside out | nothing |
| task | the clip swings up on one side and bites the board | the edge behind the clip |
| inbox | a letter drops in, the tray dips | the letter |
| edit | the pen scribbles a zigzag on the sheet | the zigzag |
| skip | the triangle hops over the bar, the next one comes in from the left | nothing |
| shuffle | the lines uncross, run side by side and cross again | nothing |
| dislike | the thumb knocks twice on a table | the table |
| my location | the dot sends one ping, the marks jump as it passes | the ping |
| messages | the bubble behind speaks and ducks, the one in front answers | nothing |
| stopwatch | the button is pressed, the hand sweeps around once | nothing |
| password | three dots are typed in, the lock sinks a little deeper each time | nothing |
| cube | the three sides drift apart and snap together | the gaps |
| open book | a page is turned from the right to the left | the page |
| boxing glove | ducks and lands one uppercut | three rays |
| diploma | the seal is lifted and pressed onto the sheet | nothing |
| support | the answer hops up and drops onto the handset | nothing |
| drawers | the upper drawer is pulled out and pushed shut | the cabinet behind it |
| armchair | the springs of the seat throw a pillow out | the pillow |
| sprout | ducks into the ground, shoots up and opens its leaves | nothing |
| floor plan | the walls are pushed over and spring back | nothing |
| move | the arrows shoot out one after the other, clockwise | nothing |
| function | the x is wiped off and written again in two strokes | nothing |
| bank | the roof sinks in, the pillars push it up | nothing |
| puzzle | another piece clicks into the gap and leaves | the other piece |
| hammer | one blow drives a nail in | the nail, a board and two rays |
| terminal | the line scrolls away, a new prompt comes from below | a cursor that blinks |
| stop | the bars of the music dance, then all drop flat | three bars |
| fork | one dot splits into two, the line follows | nothing |
| pull request | the arrow leans over and knocks at the other line | nothing |
| commit | the bead slides along the line and clicks into the middle | nothing |
| branch | a branch grows out of the line, a dot pops out at its end | nothing |
| repeat | one arrow runs off, the other chases it and bumps into it | nothing |
| cpu | the pins are pulled in, the core beats, they shoot out | nothing |
| cloud | moves over and lets the sun look out | the sun |
| workflow | the first box pushes, the push arrives at the second one | nothing |
| balancer | tips to the left, to the right and comes to rest | nothing |
| queue | the first one goes to the end of the line, the others move up | nothing |
| replica | the plus is pressed, a copy slides out from behind | the copy |
| cdn | one dot tells the next, once around | nothing |
| router | the antennas hang down, snap up, the waves are back | nothing |
| storage | the lamps jump one after the other, then the lid snaps down | nothing |
| flask | is swung to and fro, the liquid washes up the wall | nothing |
| grip | two fingers pinch the dots, lift them and let them drop | nothing |

## Icons with two states

A click goes to the second state and stays there. The next click goes back.
They live in `lab/states.js` as `[there, back]`, and each direction has its own story and its own sound.
Use them where an app has to show something that is on or off. The other icons play once and return to rest.

| Icon | There | Back |
|---|---|---|
| toggle off, on | the knob slides over, rays | it slides back, no rays |
| lock, unlock | the shackle springs open, small rays | it snaps shut, three rays |
| eye, eye off | the lid falls | it opens and looks left and right |
| volume, mute | the speaker swallows its waves, a cross is drawn | the cross leaves, the waves come back one by one |
| play, pause | turns over into two bars that bounce | turns back and shoots forward |
| bell, bell off | a line stops the bell, two Z | the line leaves, the bell rings |
| microphone, muted | a line knocks it over | it jumps and is heard twice |
| heart, filled | fills from the middle and beats, two small hearts | runs empty, one drop falls |
| bookmark, saved | the color comes down like a blind, two sparkles | it is rolled up |
| checkbox, ticked | fills, the tick is drawn, a ring of dots | the tick is rubbed out, crumbs fall |
| sun, moon | the sun goes down, the moon comes up, two stars | the moon goes down, the sun comes up, its rays shoot out |
| menu, close | the lines cross | they snap back |
| star, favorite | fills point by point, then swells | turns over like a coin and is empty |
| like, liked | the thumb is raised, presses down and fills | it is shaken off and runs empty |
| copy, copied | a tick is written on the front sheet | the sheet is tipped, the tick slides off |
| follow, following | the bars of the plus fold into a tick, three rays | the tick unfolds into a plus |
| expand, collapse | the chevron flips up like a spring | it flips down |
| full screen, exit | the corners turn inside out | they turn back, two at a time |
| video, video off | a line crosses the camera and knocks the lens in | the line leaves, the lens shoots out |
| pin, pinned | the tack is pushed in and fills | it is worked loose and comes out with a jerk |
| call, end call | the handset drops onto its rest, four rays | it is lifted off |
| record, stop | the dot is squeezed square | it pops round again |
| repeat, repeat one | a 1 lands in the loop | the loop swings and flings it out |
| share screen, stop | the arrow flies out, a cross stays | the arrow is pulled back in |
| subtitles, off | a line knocks the words about | the words are typed again |
| picture in picture, exit | the window is shot into its corner, an arrow stays | the window swallows the arrow |
| hand, raised hand | the hand ducks and shoots up behind a desk | the desk drops away |
| Wi-Fi, off | the arcs collapse and are crossed out | they fan out one by one |
| Bluetooth, connected | two dots dock at the sides | they spring away |
| battery, charging | the bolt plugs in, three rays | it drops out |
| lamp off, on | the cord is pulled, light falls | the shade takes the light back |
| power off, on | the line is pushed in, the ring closes | the line pops out |
| glasses, incognito | a hat lands on the glasses | the glasses hop and tip it off |
| folder, open | the front falls open | it claps shut |
| mail, read | the flap opens, the letter comes up | it is sealed |
| cart, added | a box drops in | it hops out |
| flag, flagged | the empty flag is taken down, a full one is hoisted | the other way round |
| list, grid | the lines break into tiles | the tiles stretch into lines |
| sort up, down | the bars trade places, the arrow turns over | they trade back |
| link, unlinked | the chain is torn apart | it hooks together |
| chat, unread | a dot pops up | it is poked away |
| add, close | the plus rolls into a cross | it rolls back |
| search, clear | the handle jumps into the lens and becomes a cross | it jumps out |
| sidebar, closed | the panel is pushed in | it slides out |
| plain sidebar, closed | the panel shrinks to a short handle at the edge | it is pulled out by the handle |

Rules:

- The first state is what an app shows by default: off, locked, empty, menu.
- The last frame of `there` is the first frame of `back`. Both list the same parts. `npm test` checks this.
- What only belongs to the second state has a name that starts with `fx`, so it is hidden at rest.
- Switching on is higher and rings. Switching off is lower and dry.
- The way back is not the first motion in reverse. It gets its own small story.
- An empty state is a line drawing in all three styles. In the tonal style that line fades out under the color.
- Crossing out: `slash` draws the line and cuts the gap beside it. The cross, the line, the Z and the pause bars are our own drawings.
- If one thing leaves and another one comes, let them overlap by about 40 ms, or there is an empty frame.
- When a whole drawing is replaced by another one, do not overlap. Swap within half a millisecond, or both outlines show at once. Folder and mail do this.
- At a swap both drawings need the same width. Stretch the new one to the size of the old one and let it settle. Folder needed it.
- If one direction hides a part with `o`, the other direction must set `o: 1` for it. Otherwise it pops up when the icon is clicked twice. Wi-Fi needed it, and `npm run check` finds it.

## Building blocks

Motions, in `lab/motions.js`:

| Block | Use it for |
|---|---|
| `f(time, pose, easing)` | one frame. The easing leads to the next frame. |
| `OUT` | after a push or a contact: fast, then slow |
| `FALL` | before a contact: slow, then fast |
| `SOFT` | everything else |
| `settle(from, to, key, sizes)` | a wobble that dies out |
| `flash(at, total, from)` | rays, bursts and sparkles that appear once |
| `wave(times, total, side)` | sound waves beside something that rings |
| `puff(at, total, x, y)` | smoke, embers and small hearts that drift away |
| `splash(at, total, x, y, long)` | drops that fly up and fall down |
| `ripples(at, total)` | rings on the ground or on water |
| `pop(at, out, total, turn)` | small things that pop up, stay and shrink away |

Poses: `x`, `y` move, `r` turns, `k` and `q` slant, `s`, `sx`, `sy` scale, `o` is opacity, `d` is how much of a line is missing.

Drawings, in `lab/build.mjs`:

| Block | Use it for |
|---|---|
| `part(name, pivot, content)` | anything that moves on its own |
| `sub(element, i)` | one shape out of a path with several |
| `punch`, `punched` | a hole that can move, for the solid style |
| `clip(id, area, content)` | hiding what is still inside a box, a slot or an envelope |
| `rays`, `spark`, `dot`, `waves`, `ripples` | the matching extras for the motions above |
| `STAR`, `HEART`, `at` | small things that appear |
| `slash(id, art)`, `stroke(name, path)` | crossing something out, lines that are drawn and leave again |
| `inset(art)` | a line drawing at the size of the solid and tonal ones |
| `outset(art)` | a solid drawing at the size of the line drawing, the reverse of `inset` |
| `reveal(id, art, shapes)` | showing only what lies under some shapes, which can move |
| `fills(id, line, solid, tonal, shapes)` | an empty icon that fills up, in all three styles at once |
| `badge(id, l, t, marks)` | a sign on a disc, in all three styles at once |
| `LINE`, `SHAPE` | the line and fill look of all extras |
| `BOLD` | the line of extras that stay, as thick as the Solar lines around them |

Useful tricks:

- **A turn in space**: scale `sx` or `sy` to -1. Used by pin, key, lock and document.
- **A door**: scale `sx` to about 0.2 around the hinge and slant it with `q`.
- **Room for an extra**: shrink the object to 0.86 to 0.9 while the extra shows. Used by camera, settings and letter.
- **Signs on a disc** (help, add, close, alert, info, remove, money): the disc is only the stage, the sign has the story. Give each sign a different one.
- **A hole that leaves its disc**: add a black copy with the same part name, cut off inside the disc. Parts with the same name move together. Used by info.
- **A thing that tips over**: two nested parts, one pivot per corner. Used by warning.
- **A turn that also moves**: pick the pivot so that the turn ends in the right place. Used by menu, where the pivot differs per style.
- **A reaction**: whatever is hit squeezes for 50 ms, then stretches back.
- **A cover that opens too far**: let `sx` go below 0, so it shows on the other side of the hinge. Used by book.
- **One line around everything**: cut it with `clip` where the parts meet, and let them overlap. Used by dumbbell.
- **A turn in the tonal style**: check that light parts land on light parts. The sun may turn by 90 degrees, not by 45.
- **A thing that spins like a ball**: slide its lines sideways under a `clip` of the disc and make them narrow at the edge. A second set follows the first. Used by globe.
- **Two parts that look the same may swap**: each stays in the other's place, then both step home in the same frame. Used by dashboard.
- **Something that lies on top**: `punch` a slightly larger copy out of what is below, with the same frames. It works in all three styles. Used by copy.
- **A part that is larger in one style**: give only that style an extra part around it. Used by more, where the outlined dots shrink to touch.
- **A line that is taken back and drawn again**: turn its head around the middle by the same share as `d`. Used by restart.
- **A rail that follows its knob**: move a line that is too long and cut it with `clip` at its fixed end. Used by sliders.
- **A half turn that has to start over**: let every part step home in the last frame. Used by hourglass, where the sand has changed sides.
- **A head that runs along its own line**: give the head the place and angle of the end of the line at the same moments as `d`. Used by reply.
- **A fan**: draw whole cards around one pin, each one cut out of those behind it, and cut the turned ones off below the pin. Used by colors.
- **Out at one end, in at the other**: move by more than the frame and jump to the other side while nothing shows. Used by sort.
- **A gust along a line**: let `d` go below 0 and the line leaves from its tail. Then start again at 1.1. Used by wind.
- **A long part that slides out of an edge**: draw it longer and cut it with `clip` at the edge, instead of stretching it. Used by mouse and suitcase.
- **Points under something that lifts off**: draw the missing tip inside the shape, or as an extra while the thing is in the air. Used by crown.
- **Two parts that change lanes**: turn each one over on its way with `sy: -1`, so that its head points outwards in the other lane too. Used by swap.
- **A pen that writes near the edge**: turn it upright while it writes, or its end leaves the frame. Used by edit.
- **Follow-through**: a loose part moves 30 to 60 ms later than the part that carries it.
- **A part turns into a sign**: fly the real part in, then let equal bars take over in the frame of the hit. Used by clear, where the handle becomes a cross.
- **A frame with a notch**: when the thing in the notch leaves, show the whole frame and cut only the moving gap out of it. Used by picture in picture.
- **A piece that fits**: draw the other piece with the same edge and cut the first one, with a gap around it, out of it. Used by puzzle.
- **Arcs on an oval**: two arrows that turn at different speeds cross each other. Keep them within about 20 degrees. Used by repeat.
- **An arrow that turns over**: squash it to 0.45, jump to -0.45 and stretch it. Going through 0 leaves a speck. Used by sort up and down.

## Making a new icon

1. Write the story in one sentence: "The [object] [does its job], [something] appears, and it [closes]."
   If the sentence only says that it moves, shakes or grows, look for a better one.
2. Look at the outline, solid and tonal drawing in Solar. Note the order of the elements, since it differs between the three.
3. Split the drawing in `parts`. All three styles use the same part names.
4. Draw the extras. Prefer the blocks above to a new drawing.
5. Write the motion in this order: contacts, main part, reactions, extras.
6. Add the title and the sentence to `about` in `lab/page.js` and the drawing name to `names` if it differs. The entries for sound are explained in `CONTRIBUTING.md`.
7. Run `npm run build` and `npm test`.
8. Run `npm run film` for the icon in all three styles and look at the pictures. Fix what looks wrong, then look again.
9. Run the other checks below.

## Mistakes already made

Drawing:

- Three things in a row above a curve look like a sad face. Make them uneven in size, height and time.
- A small copy of an icon needs thicker lines. Lines get thinner when a part is scaled.
- Points at even distances around a small circle look like a virus, not like a gear. Scale down the real gear.
- A part that turns away must stay attached. The open lock floated until one leg stayed in the body.
- Halves that only touch show a thin gap. Let them overlap by 0.8 units.
- Two dots beside a box look like a colon. Use three uneven ones.
- Rays must start outside everything they can touch, also while the icon tilts.
- A clip that is a little too generous cuts a hairline out of the neighbor, and it turns with the part. TV and umbrella had one.
- A thin line that is squeezed to nothing leaves a stroke. Set `o: 0` while it is flat. Server needed it.
- Turning legs come loose from a round body. Move them inwards a little.
- A curl or shine that is flipped with `sx` is a jagged line in the middle. Fade it out there. Siren needed it.
- Light lines that cross are darker where they meet. Put them into one group with one opacity. USB needed it.
- What is behind a lid or a clasp shows when it opens. Draw the body there too, or the solid icon has a hole. Wallet and shop needed it.
- A line around a loop needs a filled gap (`punch`), or scraps of what is below show inside the loop.
- Something that comes out of a box must be cut off at the edge with `clip`. Making it smaller looks like growing.
- In the solid style a door or a lens is a hole. Use a mask, or it vanishes in the black shape.
- Solar's solid gear is slightly off center. Check that a turned drawing fits on itself, or use the outline shape.
- Two rounded shapes, one behind the other, melt together in the solid style when they move. Cut the front one out of the back one with `punch`. Messages and copy needed it.
- Only the visible part of what is behind is drawn. If the front one shrinks, a gap opens. Keep both changes below about 9 percent. Messages needed it.
- A part that stays squeezed in the second state has thin lines in the outline style. Stay at 0.8 or above. The lens of video needed it.
- A half transparent line on top of a half transparent ring shows dark specks at both ends. Draw both opaque in one group with `opacity`. Power needed it.
- Things that wait in the middle of a gap look like a part of the object. A small pillow on the backrest looked like an eye until it was cut out and dropped into the seat.
- A line that starts behind a ring shows inside the ring when the ring moves. Cut the ring out of the line with `punch`. Commit needed it.
- A wave that is longer than its glass needs a smooth join outside too, because it slides in. Flask had a kink at the wall.
- What slides out needs what it came from behind it. The chest of drawers looked squashed until its back stayed in place.
- Something that is driven in must get shorter at a fixed line. The nail only sank until it got a board and a `clip`.
- What stands on a box that is squeezed must go down with it. Put it into a part with the name of the box. Router needed it.
- Do not squeeze a line drawing to nothing, it leaves two hairlines. Move two halves that are cut off in the middle. Fork needed it.
- A thing that travels along a line needs a gap around it. `punch` it out of the line while it is on its way. Queue needed it.
- A line with a very tight bend ends too early when it is drawn with `d`. Set its `pathLength` to .95. Function needed it, and `npm run check` finds it.
- Things that take each other's place must have the same shape. The first box of queue carried a stub of the arrow with it.
- A mask must be made from full black shapes. A shape at half opacity leaves the hole gray. Charging needed it.

Motion:

- Four hooks that turn the same way look like a pinwheel with a bad meaning halfway. Turn neighbors against each other. Full screen needed it.
- When a body sinks under a push, everything that stands on it must sink by the same amount. The lock of password needed it.
- Two parts that swap places and step home at different times leave a hole in between. `npm run check` does not see that, the film does.
- Too many things that fall in from above look like one motion. The bolt of charging now comes from the upper right, because the cart, the hat and the 1 fall too.
- If one frame of a part sets `o` or `d`, every frame of it must. The browser blends across missing values.
- A line that is not drawn yet needs `d` slightly above 1, or its round end shows as a dot.
- `step` lets an interrupted turn go on in its direction. Only use less than 360 if the shape looks exactly the same after that turn. The trophy's star does not.
- Use `step-end` for parts that appear or disappear at once.
- A lid open by 43 degrees left the frame too far. 36 degrees was enough.
- Too much in one icon looks messy. Home had a door that grew and swung, a heart, and all of it backwards. It became one hop. One event is enough, and what appears should not need a stage of its own.
- Slower is not better. 1,200 to 1,800 ms was tried and rejected.

Sound:

- Two icons may share a recording, but not the same balance.
- A footstep or a thud can be too deep for small speakers. Add a tick on top.
- In `latch` the thunk comes 30 ms after the tick. If the thunk is much louder, set `at: 0.015`, or it seems late.
- Do not judge a sound by its name. An alarm recording was so shrill that it had to be replaced.

## Using icons in an app

`npm run export -- outline ../app/icons.json home lock` writes the drawings and silent motions of the named icons into one file.
Each part of a drawing has a `data-part`. Play its frames with `element.animate(tracks[part], total)`.
An icon with two states also has `back`, with its own `total` and `tracks`. Play both with `fill: 'forwards'`, so that the state stays.
Shapes with an `id` need their own id per copy on a page.

Some drawings are later additions to Solar under MIT. They are listed in `LICENSE-THIRD-PARTY`.

## Checks

`npm test` covers: rest at start and end, frames in order, `o` and `d` in every frame, 1,200 ms, first contact within 400 ms, one main contact, and for two states that they fit together.

These need `npm run build` first and use the Chrome that is installed. The code is in `lab/checks/`.

| Command | What it does | Time |
|---|---|---|
| `npm run film -- outline home lock` | 12 still pictures per motion, in `lab/.cache/film-outline.png`. Somebody has to look at them. | seconds |
| `npm run check` | at most 5 units outside the frame, no jumps, no empty frames, own sound per click, nothing on hover, nothing moves with reduced motion | 1 minute for all icons, or name some |
| `npm run timing -- home lock` | sound and picture meet at the main contact, within 10 ms early to 25 ms late | 9 s per icon, three at a time |
| `npm run loudness` | no sound is more than 4 dB away from the middle one | seconds |

With all icons at once, `npm run check` can time out on a computer with 16 GB. Name about 66 icons at a time, one group after the other.

Only ears can judge a sound. The checks were made for Chrome on Windows, other browsers are not covered.
