// One original study per civil date, ordered by month. The leading letter
// links the work to one of the twelve looking exercises in the collection.
const pages=[
// January · Stillness
`d Keeper of the White Room|Draw a room using only the places where the walls meet.
b First Light Gatherer|Catch a blade of morning light before it leaves the table.
i Ice Listener|Break a reflected roof into floating plates of blue.
f Bell Counter|Space five circles as if a distant bell were fading.
h Sleeper’s Witness|Describe a sleeping figure through the dent in a pillow.
g Stone Reader|Make three stones feel different using one gray pencil.
j Snowfield Navigator|Place the last footprint where the page begins to empty.
a Still Point Finder|Trace a resting horse from shoulder to folded knee.
c Coal Painter|Hide a grain of orange inside a field of soot.
k Architect of Breath|Enlarge a patch of fog on glass into a mountain pass.
l Quiet Archivist|Stack translucent scraps until only one word remains legible.
e Wind Recorder|Show a gust passing through an otherwise motionless hedge.
b Lamp Tender|Draw the pool of lamplight and omit the lamp.
g Frost Engraver|Scratch a delicate branching pattern across a dark plane.
d Empty Chair Keeper|Let a single chair divide two unequal expanses of floor.
i Mirror Watcher|Paint a mirror that returns only the color of the room.
j Harbor Sentinel|Set one dark hull beneath a sky with almost no horizon.
h Mender of Silence|Sew a loose line across two halves of a torn photograph.
f Clock Without Hands|Build a clock face from twelve gradually lighter marks.
a Pause Collector|Draw the instant a hand hovers above a piano key.
l Mist Weaver|Veil a distant tree twice and its nearest branch once.
c Winter Ember|Repeat a single red window at half its first intensity.
k Cartographer of Dust|Turn the dust on a sill into an aerial map.
b Pale Fire Keeper|Separate a white candle from daylight using temperature alone.
e Reed Conductor|Bend a bank of reeds around a perfectly vertical stem.
d Doorway Poet|Frame a vacant room through a door left barely ajar.
g Porcelain Carver|Model a white bowl with three nearly identical tones.
i Pool of Midnight|Float an upside-down streetlight in black water.
f Rest Between Notes|Arrange narrow bars around one unusually generous gap.
h Warmth Keeper|Show where two hands warmed a cup after they let go.
j Last Star Surveyor|Shrink a pale star until it almost disappears into dawn.`,
// February · Intimacy
`h Thread Between Hands|Stretch a fine thread between two very different gestures.
b Keeper of Two Shadows|Let two shadows meet before their owners do.
g Velvet Interpreter|Contrast a worn velvet cuff with the skin beside it.
d Table for Two|Describe a conversation through the space between plates.
a Gesture Translator|Draw an apology using only the angle of a wrist.
l Letter Keeper|Layer two envelopes so their openings make a third shape.
i Twin Flame Observer|Give one flame two reflections in a curved spoon.
k Collector of Small Kindnesses|Fill the page with a single carefully tied knot.
c Red Seamstress|Run one vermilion seam along an otherwise pale sleeve.
f Pulse Keeper|Pair short marks in a rhythm that gradually falls out of step.
e Curtain Dancer|Let a moving curtain brush the edge of a still figure.
j Faraway Friend|Connect two distant boats with a shared wake.
h Witness of Care|Crop a scene tightly around someone fastening a button.
g Rose Press Keeper|Render the folds of a crushed petal without outlining it.
b Window Confidant|Let light touch a cheek and miss the eyes.
a Choreographer of Trust|Show one body leaning into the balance of another.
i Borrowed Blue|Reflect a blue scarf in a polished brass object.
d Builder of Shelters|Make a shelter from the triangle between two elbows.
l Secret Correspondent|Hide a handwritten line under a wash of pale pigment.
f Two Part Singer|Interleave a steady pattern with a hesitant one.
c Warm Core Colorist|Protect one warm shape inside several rings of cool color.
k Miniature Monument Maker|Give a lost earring the presence of a public sculpture.
h Familiar Stranger|Identify someone by the way they hold a book.
e Ribbon Guide|Lead a loose ribbon around two forms without binding them.
g Thumbprint Historian|Use a fingertip impression as the texture of a keepsake.
j Long Distance Listener|Let a tiny gesture travel across a nearly empty table.
a Keeper of the Almost|Stop two reaching hands one brush width apart.
b Last Light at Home|Paint the light beneath a door as a welcome.
f Maker of the Extra Beat|Slip one luminous stitch between two matching rows of thread.`,
// March · Imagination
`k Pocket Astronomer|Place a complete night sky inside an open matchbox.
l Paper Alchemist|Turn folded paper into a staircase that returns to its first step.
i Cloud Collector|Give a puddle a sky that the street above it lacks.
a Dream Anatomist|Borrow the curve of a running animal for a piece of furniture.
c Unlikely Botanist|Grow one cobalt flower out of a charcoal chimney.
g Inventor of Skins|Give a stone the soft nap of a ripe peach.
d Impossible Surveyor|Draw two vanishing points that suggest different rooms.
e Kite Engineer|Lift a heavy building using the sweep of a kite string.
k Intuitive Worldbuilder|Build a tiny inhabited landscape within the eye of a needle.
b Lantern Inventor|Let a paper lantern cast the shadow of a forest.
j Moon Ferryman|Carry a crescent moon across a narrow river in a rowboat.
h Fable Tailor|Give a small animal a coat sewn from its own tracks.
f Echo Gardener|Grow a tree from repetitions of a single punctuation mark.
i Upside Down Explorer|Let the reflected city climb higher than its original.
g Ceramic Dreamer|Make a cracked cup appear to be shedding its skin.
l Pragmatic Dreamweaver|Turn an impossible costume into three flat pattern pieces.
a Wing Designer|Build a wing from the gestures of five open hands.
d Hidden City Planner|Fit a neighborhood into the negative spaces of a key.
c Electric Orchardist|Illuminate a dark orchard with fruit in one unexpected hue.
e Weather Magician|Pour a small thunderstorm out of a tilted jug.
b Shadow Puppeteer|Cast a bird’s shadow from a folded napkin.
k Scale Smuggler|Make a spoon large enough to cradle a harbor.
f Pattern Escape Artist|Let a flock of dots escape a piece of wallpaper.
j Horizon Collector|Stack distant hills inside three open drawers.
h Myth Maker|Show an invisible companion through a second set of mitten prints.
l Folded Time Traveler|Join dawn and midnight along the crease of a page.
i Silver Portal Keeper|Open an unfamiliar landscape on the back of a spoon.
g Shell Architect|Turn a seashell’s ridges into a vaulted ceiling.
b Inventor of Daybreak|Let sunrise begin inside a partially opened book.
d Cartographer of Elsewhere|Draw a map whose roads lead into the margins.
e Comet Catcher|Trace a comet’s tail through the bristles of a brush.`,
// April · Motion
`a Rider of the First Curve|Draw a horse turning before its mane catches up.
e Storm Calligrapher|Write a storm in one loaded brushstroke.
f Staircase Drummer|Make each successive stair a little shorter and brighter.
j Tide Runner|Leave a thin trail behind a swimmer crossing a wide bay.
l Time Lapse Tailor|Overlap three positions of the same swinging sleeve.
b Sun Chaser|Mark the path of a shadow at three imagined hours.
k Giant Step Maker|Make a single stride span the width of a city.
h Partner in Flight|Show the instant a dancer transfers weight to a partner.
i Ripple Messenger|Disturb a perfect reflection with one expanding ring.
c Signal Runner|Move a bright stripe from the center to the leading edge.
g Gravel Skater|Drag a rough mark until it dissolves into individual grains.
d Open Gate Keeper|Direct the eye through a gap in a crowded fence.
a Archer of Lines|Tense a long curve against one short straight line.
f Raindrop Composer|Increase the density of rain marks toward one corner.
e Wind Sculptor|Describe an invisible gust through the shape of a coat.
l Moving Picture Maker|Repeat a silhouette with a small delay between layers.
i River Translator|Stretch a reflected face into horizontal ribbons.
j Wake Tracer|Draw the wake of a boat already outside the frame.
b Flash Photographer|Freeze a turning figure in a narrow band of light.
h Relay Artist|Focus on the space where a baton changes hands.
k Falling Leaf Pilot|Use a single falling leaf to tilt an entire landscape.
g Brush Racer|Let a fast dry stroke catch on the tooth of the paper.
c Scarlet Navigator|Guide the eye between three increasingly small red flags.
d Passage Designer|Make a corridor feel fast by narrowing the gaps between doors.
e Spiral Maker|Sweep scattered petals into an off-center spiral.
a Pendulum Poet|Show the weight at the bottom of a swinging chain.
f Restless Metronome|Accelerate a row of marks and stop it abruptly.
l Veil in Motion|Let two transparent hems cross in opposite directions.
i Fountain Observer|Break a reflected arch into droplets and recover its curve.
j Arrival Watcher|Bring a distant train almost to the edge of the platform.`,
// May · Touch
`g Keeper of Raw Linen|Leave the weave exposed along the brightest plane of a portrait.
b Pearl Diver|Paint a pearl using reflected colors from its surroundings.
a Clay Whisperer|Describe a pinch of clay with the curve of a thumb.
l Textile Excavator|Separate a fraying hem into three transparent layers.
i Pewter Polisher|Bend a straight window frame around a dull metal jug.
k Moss Cartographer|Magnify a patch of moss until it becomes a forest canopy.
f Needle Musician|Alternate taut stitches and loops in an uneven rhythm.
c Copper Gilder|Touch a matte gray surface with a single copper edge.
h Palm Reader of Objects|Draw the worn places where a tool meets the palm.
d Keeper of Bare Wood|Leave a clear rectangle in a field of dense wood grain.
e Fur Interpreter|Suggest the direction of fur with five broad strokes.
j Dune Walker|Let rippled sand lose its texture toward the horizon.
g Soft Armorer|Build a protective shell from folded pieces of felt.
i Rain Glass Painter|Distort a flower stem through beads of water on glass.
b Silk Illuminator|Draw the light traveling along a twisted strip of silk.
l Bark Historian|Layer paper rubbings to show a tree shedding its outer skin.
a Fingerprint Sculptor|Give a smooth sphere one deep thumb-sized hollow.
c Chalk Alchemist|Lay a powdery white mark over an intensely colored ground.
k Weaver of Hills|Turn the folds of a blanket into a mountain range.
h Careful Restorer|Show a repaired handle with its binding left visible.
f Bead String Composer|Change the size of each bead as the necklace turns.
d Plaster Poet|Find a window shape inside a patch of missing plaster.
g Brass and Bread Artist|Contrast a crust of bread with the blade of a butter knife.
e Comb of the Sea|Pull a wide comb through wet paint to suggest surf.
b Wax Lantern Maker|Trap a soft patch of light inside an opaque wax shape.
i Glaze Watcher|Let a ceramic glaze hold a crooked strip of sky.
l Paper Geologist|Expose the strata beneath a torn stack of colored paper.
c Rust Gardener|Grow a small rust-colored bloom across a cool blue plane.
j Weathered Wall Keeper|Describe a distant coast with the crumbling edge of a wall.
h Knot Conservator|Draw the pressure where a knot tightens against cloth.
a Maker of Impressions|Press a leaf into soft material and draw only its absence.`,
// June · Conversation
`h Interpreter of Glances|Connect two figures through the object both are watching.
f Call and Response Maker|Answer every long brushstroke with two short ones.
c Complement Collector|Let a small green shape answer a large red one.
d Interpreter of Intervals|Place a chair between two visually unrelated objects.
j Hilltop Correspondent|Send a shape from one hillside to another at half the scale.
a Conversation Choreographer|Sketch a disagreement using only the angles of two backs.
i Mirror Translator|Give a reflected figure a different posture.
l Chorus Weaver|Overlap three translucent portraits around a common eye line.
b Shared Light Keeper|Unite two separate rooms with the same band of sunlight.
g Material Diplomat|Join glass and rough stone with a continuous contour.
e Wind Duet Maker|Send smoke and hair drifting in different directions.
k Small Voice Amplifier|Let a tiny seed interrupt a monumental arch.
h Listening Portraitist|Draw the listener while leaving the speaker outside the frame.
d Bridge Builder|Span a wide empty gap with a narrow paper bridge.
f Countermelody Writer|Weave an angular line through a chorus of round shapes.
a Handshake Sculptor|Find the single silhouette made by two clasped hands.
c Color Interpreter|Translate a conversation into three alternating fields of color.
j Island Connector|Link two islands with a thin line of migrating birds.
i Twin Horizon Keeper|Place different coastlines above and below one waterline.
b Candlelight Host|Use one source of light to gather unrelated objects together.
l Open Circle Maker|Arrange overlapping figures around an inviting empty place.
g Seam Negotiator|Let a soft edge gradually take on the texture of its neighbor.
e Gesture Echo Artist|Repeat the curve of a speaker’s arm in a curtain behind them.
k Stage for a Whisper|Build a huge stage around the smallest possible exchange.
h Witness at the Table|Show who has just arrived by the movement of a place setting.
d Corridor Listener|Use two doorways to suggest a conversation across rooms.
f Pattern Mediator|Let two competing grids meet in one aligned row.
c Indigo Negotiator|Use a narrow ochre line to separate two kinds of blue.
i Waterline Singer|Answer each solid shape with a loose reflection beneath it.
a Unfinished Dialogue Maker|End two reaching lines before either closes the gap.`,
// July · Memory
`b Keeper of Fading Light|Leave one sunlit corner sharp in a room drawn from memory.
g Relic Collector|Describe a favorite object by its scratches alone.
j Navigator of Home|Reduce a familiar route to a horizon and one landmark.
h Keeper of Family Gestures|Draw a familiar habit without drawing a face.
l Album Editor|Layer two scenes that took place years apart in one doorway.
c Lost Color Finder|Bring back one remembered color in an otherwise gray study.
i Lake of Yesterday|Reflect an absent tree in water beside an empty bank.
f Counting House Poet|Turn the rhythm of a remembered address into a row of windows.
a Signature Keeper|Build a figure around the movement of a handwritten initial.
d Archivist of Absence|Draw a room after removing its most familiar object.
e Summer Wind Listener|Show a remembered breeze through the tilt of tall grass.
k Souvenir Architect|Transform a ticket stub into the facade of a station.
b Projector Keeper|Cut a bright rectangle through a soft field of darkness.
h Keeper of Borrowed Clothes|Suggest a person through a coat too large for its hanger.
g Patina Painter|Let the corners of a painted box reveal a former color.
j Distant Music Listener|Place a tiny band of musicians across a wide river.
l Archivist of Echoes|Overlay a current street map with a route you remember.
c Postcard Colorist|Fade every hue except the blue of a single stamp.
i Rainy Window Historian|Merge a reflected face with the street behind the glass.
f Refrain Collector|Repeat a familiar shape until only its rhythm remains.
a Returning Traveler|Draw the gesture of setting down a heavy bag.
k Toy Landscape Builder|Photograph a small toy from the height of its wheels.
d Keeper of the Landing|Show a childhood staircase from the height of a child.
e Ribbon of Time Weaver|Follow a loose ribbon through three remembered places.
b Night Train Witness|Let a passing square of light describe a sleeping passenger.
g Salt Archive Keeper|Trace the drying edge of a water stain like a coastline.
h Heirloom Keeper|Draw the place where a new repair meets old stitching.
j Vanishing Road Artist|Dissolve a road into the color of the sky.
l Palimpsest Maker|Draw over an erased figure and leave both gestures visible.
c Keeper of the Last Red|Let a trace of red survive beneath a pale wash.
i Double Exposure Poet|Combine a remembered garden with the reflection of a new room.`,
// August · Presence
`c One Note Colorist|Let a single acid yellow mark command a dark ground.
a Portraitist of Resolve|Describe a standing figure through its weight on one foot.
b Spotlight Director|Cut a beam of light across the least expected object.
d Keeper of the Center|Make the middle feel powerful by emptying it completely.
k Monument Builder|View a garden chair as if it were a stone tower.
g Impasto Sculptor|Reserve the thickest paint for one raised ridge.
e Banner Carrier|Stretch a single bold gesture across a quiet sky.
f Soloist in a Crowd|Rotate one figure away from an orderly procession.
h Steady Gaze Painter|Crop a portrait so the gaze occupies the highest contrast.
i Halo Maker|Place a bright reflection just outside a dark silhouette.
l Stage Curtain Keeper|Reveal one crisp form behind several soft veils.
j Lone Beacon Artist|Carry the eye across a wide sea with a single flash.
c Vermilion Witness|Gather a field of warm grays around a vermilion coat.
b Keeper of Noon|Pin a standing object to the ground with a short hard shadow.
a Weight Shifter|Make a figure lean without losing its sense of balance.
d Niche Designer|Carve an alcove of untouched space around one shape.
g Gold Leaf Interpreter|Concentrate metallic detail at the edge of a worn surface.
k Petal Architect|Give a flower the scale and lighting of a cathedral.
h Quiet Soloist|Show a speaker holding the room during a pause.
f Accent Conductor|Change the density of repeated marks around a single focal point.
e Flame Tamer|Make one upright flame resist a diagonal wind.
l Silhouette Cutter|Lift one sharp profile out of a stack of soft shadows.
i Glass Crown Maker|Build a crown of highlights around the rim of a tumbler.
j Summit Keeper|Place a lone figure just below the crest of a ridge.
c Deep Blue Anchor|Set a dense indigo square inside a field of pale peach.
b Eclipse Designer|Hide the light source and keep only its brightest rim.
a Stance Collector|Draw three attitudes with the same pair of feet.
d Framing Architect|Use the edges of a doorway to hold a figure still.
k Eye of the Giant|Crop an animal until a single eye becomes the landscape.
g Marble Interpreter|Reveal the mass of a stone through one chipped corner.
h Keeper of the Final Bow|Catch the held breath before a performer leaves the stage.`,
// September · Structure
`f Grid Gardener|Plant one irregular shape inside an exact grid.
d Builder of Thresholds|Construct a passage using only upright rectangles.
g Brick Collector|Make identical blocks feel different through surface alone.
a Spine Designer|Build a standing figure around one continuous backbone.
l Transparent Architect|Overlap two floor plans to invent a third room.
b Shadow Engineer|Use cast shadows as the supports of an imaginary building.
c Color Block Mason|Make three unequal colors carry the same visual weight.
k Miniature City Maker|Turn a row of pencil tips into a skyline.
i Ripple Architect|Rebuild a straight bridge from broken reflections.
e Compass Dancer|Send a loose freehand curve through a set of precise circles.
h Joint Interpreter|Examine how a hinge and an elbow solve the same problem.
j Field Surveyor|Divide a landscape into strips that narrow with distance.
f Pattern Breaker|Replace one tile in a repeating floor with open water.
d Stair Builder|Design a staircase entirely from the gaps between dark shapes.
g Grain Inspector|Let the grain of wood determine the direction of a building.
a Skeleton Poet|Show the structure of an umbrella through its ribs.
l Scaffolding Weaver|Build a translucent scaffold around an opaque core.
b Light Draftsperson|Map a window grid using the light it casts on the floor.
c Cornerstone Painter|Anchor a tilted structure with a single cool block.
k Seed Pod Engineer|Borrow the chambers of a seed pod for a public square.
i Crystal Surveyor|Refract a checkerboard through a glass of water.
e Tension Weaver|Bend a woven pattern around an invisible sphere.
h Link Designer|Connect two hands through a chain of shared shapes.
j Vanishing Point Keeper|Bring parallel rows of trees toward an interrupted horizon.
f Column Composer|Change the width of each column without changing the gaps.
d Vault Engineer|Build an arch from the blank spaces between objects.
g Paper Mason|Stack torn edges until they suggest a retaining wall.
a Fold Interpreter|Reduce a moving body to five hinged planes.
l Blueprint Dreamer|Layer an unfinished structure over its imagined shadow.
b Keeper of the Skylight|Let a tilted shaft of light reveal the height of a room.`,
// October · Balance
`c Copper Counterweight|Balance a broad indigo plane with a copper pinhead.
a Tightrope Observer|Hold a leaning figure upright with one extended arm.
d Asymmetric Architect|Shift a doorway sideways and rebalance the wall with a narrow window.
f Measure of Silence|Give a single pause the weight of four repeated beats.
g Feather and Stone Keeper|Balance rough stone against a barely visible feather.
i Water Scale Maker|Make the reflection heavier than the object above it.
h Partner of Opposites|Pair an open hand with a tightly folded sleeve.
j Island Balancer|Place a tiny island beneath a great bank of cloud.
k Sculptor of Small Forces|Rest an enormous volume on a delicate point.
b Dusk Mediator|Give equal attention to the last light and the first shadow.
l Layer Negotiator|Set one opaque strip against many transparent ones.
e Wind and Anchor Artist|Pull a rope taut between a moving sail and a fixed post.
c Warm Shadow Maker|Offset a cool highlight with a surprisingly warm shadow.
a Counterpose Choreographer|Turn the shoulders and hips in opposing directions.
d Master of the Margin|Move all the detail to one edge and leave the rest unmarked.
f Broken Symmetry Maker|Mirror a pattern except for one missing unit.
g Soft Geometry Sculptor|Set a soft textile sphere beside a sharp paper cube.
i Horizon Mirror Keeper|Shift a mirrored landscape slightly out of alignment.
h Keeper of Shared Weight|Draw two people carrying one object at different heights.
j Sky and Earth Broker|Let a thick band of earth support a thin strip of brilliant sky.
k Needlepoint Acrobat|Balance an entire city on the tip of a needle.
b Twin Light Director|Light a face from two sides at unequal strengths.
l Density Interpreter|Match a dark square with a larger field of pale overlapping paper.
e Pendulum Keeper|Stop a pendulum just before it reverses direction.
c Red Compass Maker|Pull the eye back from a busy corner with a small red dot.
a Figure of Eight Dancer|Join two unequal loops at a single point of tension.
d Interior Balancer|Counter a crowded shelf with the empty frame beside it.
f Ratio Collector|Repeat the proportions of a tall door in a tiny inset panel.
g Porous Wall Builder|Balance solid stone with the open pattern of lace.
i Shadow Twin Painter|Give a fragile object a bold, weighty shadow.
h Mask and Mirror Artist|Let a held mask and a visible face share a single eye line.`,
// November · Mystery
`b Keeper of Half Light|Reveal a figure through the light on one cheekbone.
d Secret Passage Maker|Show a sliver of another room behind a bookcase.
l Veiled Portraitist|Layer patterned fabric over a face and recover one feature.
g Relic Excavator|Uncover a glint of metal beneath a field of rough marks.
j Fog Signal Keeper|Let a distant signal appear through two bands of fog.
c Dark Jewel Colorist|Place a small pool of emerald inside a nearly black shape.
h Witness Behind the Door|Tell a story through the hand resting on a doorknob.
i Moonlit Glass Maker|Reflect a moon that lies beyond the picture.
f Cipher Weaver|Hide a familiar outline in a repeated pattern.
e Smoke Choreographer|Follow a plume of smoke until it merges with a cloud.
a Phantom Gesture Artist|Draw a figure by the motion of the objects around it.
k Keyhole Explorer|Compress an entire landscape into the opening of a lock.
b Night Garden Keeper|Illuminate only the undersides of leaves in a dark garden.
d Architect of Suspense|Build a corridor whose final turn remains out of view.
l Keeper of Unread Letters|Cover a message with washes until one shape remains.
g Fossil Reader|Trace an unfamiliar creature through impressions in stone.
j Hidden Coast Surveyor|Suggest land through the behavior of birds above water.
c Midnight Alchemist|Separate two near-black forms with a fine violet seam.
h Unseen Guest Keeper|Suggest an unseen guest with the tilt of a second glass.
i Distorted Witness|Curve a reflected doorway around a dark bottle.
f Missing Step Composer|Leave a deliberate break in a pattern of footprints.
e Shadow Rider|Let a running shadow enter the scene ahead of its owner.
a Whisper Director|Show the beginning of a gesture and conceal its destination.
k Labyrinth Designer|Make a simple fingerprint large enough to get lost in.
b Last Window Watcher|Leave a single illuminated window in an otherwise dark block.
d Keeper of the Closed Box|Describe the contents of a sealed box through its shadow.
l Curtain of Rain Weaver|Hide a street behind rain and recover a single letter.
g Buried Color Finder|Rub back a painted surface until a buried hue appears.
j Night Crossing Navigator|Mark a route across dark water with three broken lights.
c Keeper of the Blue Hour|Let the final warm tone disappear into a deep blue ground.`,
// December · Distance
`j Horizon Walker|Make a distant figure almost indistinguishable from a fence post.
k Miniature Mountaineer|Fit a snow-covered ridge inside a porcelain rim.
b Long Shadow Keeper|Stretch the shadow of a small thing beyond the frame.
d Deep Room Builder|Nest three increasingly narrow doors inside one another.
f Perspective Drummer|Let the spaces between streetlights narrow toward the horizon.
i Star Well Keeper|Place a distant constellation in the reflection of a well.
a Messenger Across Water|Make a distant hand wave legible with two strokes.
h Near and Far Portraitist|Frame a distant figure between two hands in the foreground.
g Texture Cartographer|Lose the grain of a road as it travels away from you.
l Mountain Veil Maker|Place a thin veil of color between each pair of ridges.
e Migration Conductor|Curve a flock of birds from the foreground into a single dot.
c Distant Fire Keeper|Place a small campfire at the foot of a dark mountain.
j Keeper of the Far Shore|Let one roof interrupt the opposite bank of a river.
k Observatory Builder|Turn a drop of water into a lens on a faraway city.
b Winter Sun Director|Light the tops of distant trees and leave the foreground cool.
d Courtyard Surveyor|Measure a courtyard through the repeated frames of its arches.
f Constellation Weaver|Connect a few widely scattered points into a familiar silhouette.
i Reflected Traveler|Fit the landscape behind a traveler into a small mirror.
a Compass of the Body|Point a whole figure toward something beyond the page.
h Intimate Astronomer|Frame a remote moon between two close fingertips.
g Edge Cartographer|Keep the nearest stone sharp and let the farthest dissolve.
l Sky Layer Collector|Separate a crowded skyline into four overlapping values.
e Current Navigator|Follow a river bend from a wide sweep to a hairline.
c Warm Window Painter|Draw the eye through snow toward one amber pane.
j Lighthouse Listener|Leave only the arc of a beam to locate a distant tower.
k Pocket Ocean Keeper|Fit an entire tide into the curved surface of a shell.
b Dawn Surveyor|Move from a dim foreground through mist to a bright ridge.
d Keeper of the Open Road|Let a road leave the picture before reaching its destination.
f Vanishing Choir Director|Repeat a small figure until it becomes a distant pattern.
i Last Reflection Collector|Set a near reflection against a nearly invisible shore.
l Keeper of the Turning Year|Overlap the last landscape you remember with the first one you imagine.`
];
export const calendar=pages.map(month=>month.split('\n').map(line=>{
 const [name,practice]=line.slice(2).split('|');
 return {title:'The '+name,practice,focus:line.charCodeAt(0)-97};
}));

// The index is also the index of the related Studio image and museum exercise.
export const approaches=[
 ['Gesture','Vine charcoal on toned paper','Sweep a line through the whole pose before drawing the outline.','One dark, continuous gesture with a broken outer edge','Trust the large movement','Release one joint that looks rigid','Horsehair','Momentum','241f2b b65331 deb788 f5e8cf',[0,11,3]],
 ['Borrowed light','Transparent watercolor on cotton paper','Reserve the brightest shape before laying in a thin wash.','Luminous paper whites and cool reflected light','Notice the color inside a shadow','Try leaving the highlight unpainted','Window','Openness','213c5a 618299 d5b698 f6efdd',[1,2,7]],
 ['Color tension','Opaque gouache on board','Paint two broad color fields and place a tiny accent at their meeting point.','A single saturated accent against broad, quiet color','Let a small color carry the scene','Lower the intensity of a competing color','Petal','Possibility','1b3956 cc3f28 f3b13c f7e5ca',[2,0,10]],
 ['Intervals','Black paper and a white ground','Cut the gaps between objects first and arrange the offcuts last.','Asymmetric framing with deliberate open intervals','Build a rhythm from empty space','Vary the width of two adjacent gaps','Threshold','A choice','27292e 66676d b4aea6 f7f5e8',[3,9,8]],
 ['Moving marks','A flat brush and thick acrylic','Turn the brush with the form, then change direction at a boundary.','Directional strokes turning around a quieter center','Give the surface a sense of movement','Leave one plane still enough to rest the eye','Cypress','Endurance','293832 707437 b7a24e e9dcb6',[4,11,0]],
 ['Visual rhythm','Colored pencil on warm paper','Build a small field of repeated marks. Alter the spacing in one corner.','Repeated small marks with a single syncopated break','Create energy through repetition','Let one variation interrupt the grid','Stepping stones','Continuity','232943 3758a1 e4957e f5dec4',[5,8,10]],
 ['Tactile planes','Soft pastels on textured paper','Drag the broad side of a pastel across the grain. Compress one edge with the tip.','Broken surface grain beside a smooth modeled plane','Describe weight through touch','Simplify the texture behind the subject','Vessel','Containment','3c3040 866052 cab5b2 f3e2d3',[6,4,0]],
 ['Intimate framing','Ink and wash in a small sketchbook','Start at the point where two forms meet. Crop away the explanation.','A tight crop and a sharply observed point of contact','Find the gesture inside a relationship','Pull back enough to reveal a second clue','Clasp','Care','332b30 8c4935 e6b646 f9e5b8',[7,1,0]],
 ['Reflected color','A camera and a reflective surface','Frame only the reflection. Shift the angle until one real edge enters.','Layered reflections with a single solid anchor','Look for echoes across surfaces','Restore one clear edge to orient the eye','Bridge','Connection','272445 71609a c27286 f5cfbd',[8,6,1]],
 ['Depth','Diluted ink on absorbent paper','Build a distant plane with a pale wash and bring one dark shape forward.','A low horizon with a small silhouette and atmospheric depth','Suggest distance through value','Sharpen just the nearest contour','Sail','Independence','13353d 256961 94b4a2 e9dfbd',[9,3,8]],
 ['Shifts of scale','Two paper stencils and a sponge','Print the same silhouette at two scales and crop the larger impression.','Overlapping silhouettes with a dramatic scale shift','Make a small detail feel monumental','Give the viewer a familiar scale reference','Wave','Change','192844 3f607c c08b54 f0e5cb',[10,8,2]],
 ['Overlapping forms','Tracing paper and graphite','Draw separate silhouettes on two sheets. Slide them until a third shape appears.','Overlapping translucent forms and a decisive diagonal','Compose several gestures as one','Separate any edges that meet by accident','Ribbon','Exchange','241f29 823239 cf5343 f0ccad',[11,3,5]]
].map(([name,material,lesson,phrase,strength,growth,motif,idea,colors,matches],index)=>({
 index,name,material,lesson,phrase,strength,growth,motif,idea,palette:colors.split(' ').map(s=>'#'+s),matches
}));

export const monthDays=calendar.flatMap((rows,m)=>rows.map((_,i)=>String(m+1).padStart(2,'0')+'-'+String(i+1).padStart(2,'0')));
const seasons=[
 ['Winter','Keep a broad field pale and concentrate warmth in one place.'],
 ['Spring','Let a small new color emerge along a familiar edge.'],
 ['Summer','Set a sunlit plane against a short, decisive shadow.'],
 ['Autumn','Let a transparent warm layer reveal cooler marks beneath.']
];
export function seasonFor(day,hemisphere){
 if(!['north','south'].includes(hemisphere))return null;
 const slot=Math.floor((Number(day.slice(5,7))%12)/3);
 const [name,exercise]=seasons[(slot+(hemisphere==='south'?2:0))%4];
 return {name,exercise};
}
export function anniversaryFor(key,day,policy){
 if(key===day.slice(5))return true;
 if(key!=='02-29'||!['02-28','03-01'].includes(policy))return false;
 return new Date(Date.UTC(Number(day.slice(0,4)),2,0)).getUTCDate()===28&&day.slice(5)===policy;
}
