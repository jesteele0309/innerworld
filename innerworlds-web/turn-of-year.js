// Dated stories are keyed to local calendar days. The season is opt-in.
// Each stop is [horizontal fraction, vertical fraction, zoom, heading, observation].
export const works={
 silk:['Woven portrait of Joseph Marie Jacquard, 1839, after Claude Bonnefond','A seated man surrounded by the tools of his trade, woven in silk.',[
  [.48,.29,2.6,'The collar','Notice the tiny changes in tone between the cheek, the collar and the coat. All of them are thread.'],
  [.18,.45,2.7,'A machine within a picture','Look left of the sitter for a small loom. A loom made the image of this loom.'],
  [.73,.72,2.25,'The edge of the cloth','Follow the dark shadow beside the chair until it meets the lighter floor. Where would you change threads?']
 ]],
 whites:['Patrick Syme, Whites, Werner’s Nomenclature of Colours, 1821 edition','A yellowed page lists eight whites with examples from animals, plants and minerals.',[
  [.43,.15,2.5,'A bird, a flower, a stone','Read across the top row. A gull’s breast and a snowdrop stand in for the same white.'],
  [.43,.76,2.6,'The seventh white','Look at the animal column beside skimmed milk. The example is the white of a human eye.'],
  [.31,.48,1.65,'Paper and paint','Compare the margins to the little squares. Time and reproduction change colour, too.']
 ]],
 magpie:['Claude Monet, The Magpie, 1868–69 · Musée d’Orsay','A small black bird perches on a gate above a snowfield crossed by blue shadows.',[
  [.20,.45,3.5,'One black note','Find the bird. Try covering it with a fingertip. How empty does the gate feel now?'],
  [.33,.82,2.45,'A second fence','Follow the blue marks across the snow. The gate casts a second drawing of itself.'],
  [.67,.49,1.9,'Warm light','Compare the pale sky behind the branches with the snow below. Which white would you warm with ochre?']
 ]],
 factory:['Louis Lumière, Workers Leaving the Lumière Factory, still from the film series','People stream through a factory gate in Lyon. A bicycle wheel enters the foreground.',[
  [.74,.76,2.35,'The wheel','Find the bicycle wheel against the bright ground. Which direction will it leave the frame?'],
  [.51,.45,2.1,'Two doorways','Compare the openings. Watch how the dark behind the workers separates the hats and shoulders.'],
  [.32,.85,2.2,'A strip of light','Trace the line where the building’s shadow ends. Imagine the instant each person crosses it.']
 ]],
 school:['Elizabeth Forbes, School Is Out, 1889 · Penlee House Gallery & Museum','Children gather books and move toward the door as a window casts a bright grid on the floor.',[
  [.52,.64,2.4,'A small delay','Look down at the books beside the kneeling pupil. How long will it take to catch up?'],
  [.72,.89,2.5,'A patch of sunlight','Count the bright panes on the floor. They give the room a second window.'],
  [.16,.66,2.3,'At the edge','There is still someone sitting in the shade on the left. Where does the story end for you?']
 ]],
 whale:['Rudyard Kipling, The Whale Swallowing the Mariner · scan by George P. Landow, The Victorian Web','A black ink whale opens its jaws above a tiny figure on a raft. Ripples crowd the edges.',[
  [.61,.78,3.1,'The mariner','Look between the lower edges of the mouth. The sailor is small enough to miss.'],
  [.85,.8,2.7,'Pull of the water','Follow the curves on the right. How can a drawing show which way the water is going?'],
  [.41,.37,2.1,'Ink against air','The paper above the whale is almost bare. What would a sky full of marks do here?']
 ]],
 collioure:['Henri Matisse, Open Window, Collioure, 1905 · National Gallery of Art, Washington','Open casements frame pink water, vertical masts and pots of flowers in a bright room.',[
  [.51,.48,2.65,'Pink water','Find the boats first. Which nearby colours persuade you that the pink beneath them is water?'],
  [.2,.4,2.15,'The left pane','Compare the colour inside the pane with the wall across the room. Light carries one side into the other.'],
  [.55,.83,2.15,'The sill','Follow the dots of leaves up from the pots. Where does the room give way to the harbour?']
 ]],
 gismonda:['Alphonse Mucha, Gismonda, 1894 · poster for the 1895 revival','Sarah Bernhardt stands beneath an ornamental arch in a long patterned gown, holding a palm branch.',[
  [.54,.24,3,'An arch around a face','See how the curved ornament gives the profile a quiet space inside the lettering.'],
  [.45,.46,2.9,'Follow the palm','Trace the branch as it passes the figure. One long line holds the tiny patterns together.'],
  [.49,.76,2.75,'The hem','Follow the fabric down to the lettering. Where does the costume become graphic design?']
 ]]
};

function local(season,winter,summer,neutral){
 return season==='Winter'?winter:season==='Summer'?summer:neutral;
}
export const stories={
 '12-26':{
  links:[
   ['Computer History Museum · Babbage','https://www.computerhistory.org/babbage/charlesbabbage'],
   ['Science Museum Group · The silk portrait','https://collection.sciencemuseumgroup.org.uk/documents/aa110065138/woven-portrait-of-j-m-jacquard'],
   ['Computer History Museum · The punched cards','https://www.computerhistory.org/storageengine/punched-cards-control-jacquard-loom/'],
   ['IEEE Computer Society · Babbage’s copy','https://history.computer.org/pioneers/jacquard.html']
  ],
  slides:s=>[
   ['silk','On this day in 1791','This portrait came off a loom.','Charles Babbage was born on December 26. The computing pioneer owned a silk portrait so detailed it could pass for an engraving.','49% 30%',1.55],
   ['silk','Lyon · 1839','The sitter is Jacquard.','Look to his left. A small loom appears inside the very image a loom produced.','18% 46%',1.9],
   ['silk','How it worked','24,000 punched cards.','Holes in the cards told the loom which threads to lift. A sequence of small decisions made the shadow under a chin.','49% 28%',2.1],
   ['silk','In your hands','Read a piece of cloth.',local(s,'Hold a winter scarf up to the light. Which tiny openings let the sky through?','Hold a summer shirt up to the sun. Watch its weave draw a second pattern on your hand.','Turn a patterned cloth over. What does the back reveal about how the front was made?'),'60% 52%',1.2],
   ['silk','Today','Pinch to zoom, by hand.','A phone image breaks into pixels. A woven face breaks into thread. Which marks would you keep if you could only use two colours?','52% 26%',2.4],
   ['silk','Your turn','How few marks can make a face?','Sketch a face on squared paper. Fill only whole squares. Keep one shadow that makes the person unmistakable.','50% 50%',1]
  ]
 },
 '12-27':{
  links:[
   ['HMS Beagle Project · December 27, 1831','https://hmsbeagleproject.org.uk/the-timeline/hms-beagles-second-voyage/'],
   ['Natural History Museum · Darwin’s colour guide','https://www.nhm.ac.uk/discover/natures-colours-page-paint.html'],
   ['Public Domain Review · Syme’s colour plates','https://publicdomainreview.org/collection/werner-s-nomenclature-of-colours-1814/'],
   ['Musée d’Orsay · The Magpie','https://www.musee-orsay.fr/en/artworks/la-pie-715'],
   ['Pantone · Colour of the Year 2026','https://www.pantone.com/color-of-the-year/2026']
  ],
  slides:(s,y)=>[
   ['magpie','On this day in 1831','How many whites can you see?','On December 27, Charles Darwin sailed from Plymouth aboard HMS Beagle. He packed a colour guide by a painter. Its first page of swatches has eight whites.','22% 49%',1.08],
   ['whites','Patrick Syme’s field guide','A gull, a flower and a stone.','Read across the first row. To explain Snow White, Syme offered the breast of a black-headed gull, a snowdrop and Carrara marble.','50% 14%',1.32],
   ['whites','Look at row seven','The white of your eye has a name.','Syme filed it under Skimmed-Milk White. Imagine trying to explain that shade to someone a whole ocean away.','35% 79%',1.9],
   ['magpie','Claude Monet · 1868–69','Now look under the gate.','Decades later, Monet painted this field near Étretat. Follow the shadow into the snow. How much blue did he need to make you see white?','25% 78%',1.7],
   ['magpie','December light','Borrow a sheet of paper.',local(s,'Hold it beside a window on a winter afternoon. Turn on a lamp. Can you get two seasons of light on the same page?','Carry it from summer sun into the shade of a tree. What colour does the underside of a leaf lend the paper?','Hold it halfway between a window and a lamp. Where does one white turn into another?'),'66% 54%',1.2],
   ['whites',y==='2026'?'Design · 2026':'Colour in design','Who gets to name a colour?',y==='2026'?'Pantone chose a white called Cloud Dancer for 2026. Syme gave you a bird to look for. Cloud Dancer gives you a feeling. Which one is easier to picture?':'Pantone named its 2026 white Cloud Dancer. Compare that name with a gull’s breast. Which one changes what you see?','46% 20%',1],
   ['magpie','Your turn','What would you call the white of today?','Make three swatches from things within reach. Name each after where you found it. Start with the one that surprised you.','22% 47%',1]
  ]
 },
 '12-28':{
  links:[
   ['National Science and Media Museum · Paris screening','https://blog.scienceandmediamuseum.org.uk/the-lumiere-brothers-pioneers-of-cinema-and-colour-photography/'],
   ['German Patent and Trade Mark Office · The programme','https://www.dpma.eu/english/our_office/publications/milestones/inventionsthatmadehistory/lumiere/index.html'],
   ['Catalogue Lumière · Workers leaving the factory','https://catalogue-lumiere.com/sortie-dusine-i/']
  ],
  slides:s=>[
   ['factory','On this day in 1895','People paid to watch people leave work.','On December 28 in Paris, the Lumière brothers screened short films for a paying audience. One showed workers leaving their factory in Lyon.','52% 50%',1],
   ['factory','Look again','Watch the bicycle.','Even in a still frame, your eye sends that wheel rolling ahead. Where will it be a second from now?','75% 76%',1.9],
   ['factory','At the gate','The doorway does the editing.','Faces appear out of the dark, catch the light and slip past the edges. The camera can stay put.','63% 45%',1.5],
   ['factory','December streets','Go looking for a threshold.',local(s,'In winter, a bright shop door can throw a moving rectangle onto the pavement. Who passes through it?','In summer, the first strip of shade outside a station can change how quickly people walk.','Find the edge of a building’s shadow. Watch what changes as someone crosses it.'),'34% 77%',1.2],
   ['factory','Camera roll','What did your year-end recap skip?','Between the birthdays and trips, there was a route you took so often you stopped seeing it. Picture the last turn before home.','50% 54%',1],
   ['factory','Your turn','Which ordinary ten seconds belong in your year?','Frame a doorway. Draw the same view three times, moving only a shadow, a wheel or the edge of a coat.','56% 50%',1]
  ]
 },
 '12-29':{
  links:[
   ['Oxford Dictionary of National Biography · Elizabeth Forbes','https://academic.oup.com/oxford-dictionary-of-national-biography/reference/63486/reference-article-abstract/580444606'],
   ['Penlee House · School Is Out','https://penleehouse.org.uk/school-is-out/'],
   ['New English Art Club · The painting','https://www.newenglishartclub.co.uk/past-members/elizabeth-forbes/']
  ],
  slides:s=>[
   ['school','On this day in 1859','The bell rang. Who stayed?','Painter Elizabeth Forbes was born on December 29 near Ottawa. In School Is Out, she lets the end of the day happen at several speeds.','52% 55%',1],
   ['school','1889','Most of the room is moving.','Start at the crowded doorway. Now follow the figures back to the pupil kneeling on the floor. A book can delay an exit.','57% 55%',1.38],
   ['school','The far left','One child is still sitting.','We can see the posture. We can’t know the reason. Try giving the same figure two very different endings.','14% 66%',2],
   ['school','December light','A window on the floor.',local(s,'Winter light can reach deep into a room. Trace one bright corner on your floor and see where it is ten minutes later.','Follow a patch of summer light across the floor. At what point does the room offer the most shade?','Watch a patch of light move across your floor. How long until its edge touches something new?'),'74% 85%',1.7],
   ['school','Between holidays','The group chat says everyone’s leaving.','Someone is still looking for a glove. Someone is quietly stacking plates. Which small goodbye would you keep in the picture?','46% 63%',1.1],
   ['school','Your turn','Where are you in the room?','Draw the room after a gathering. Leave one object exactly where the last person touched it.','50% 50%',1]
  ]
 },
 '12-30':{
  links:[
   ['Academy of American Poets · Kipling’s birth','https://poets.org/poet/rudyard-kipling'],
   ['The Victorian Web · Illustration scanned by George P. Landow','https://www.victorianweb.org/victorian/art/illustration/kipling/4.html'],
   ['The Kipling Society · Reading the illustration','https://www.kiplingsociety.co.uk/readers-guide/rg_whale_notes.htm']
  ],
  slides:s=>[
   ['whale','On this day in 1865','The author drew the whale, too.','Rudyard Kipling was born on December 30. In Just So Stories, he gave his sea monster a mouth big enough to swallow most of the page.','50% 50%',1],
   ['whale','In the margins','Can you find the sailor?','Look low in the mouth. The drawing makes you search for the person whose story you’re reading.','60% 77%',1.85],
   ['whale','An illustrator’s joke','Where’s the little fish?','Kipling’s caption explains that the fish is hiding underneath the whale. He found a way to draw your attention to something he left out.','78% 76%',1.46],
   ['whale','Water study','Take a line from moving water.',local(s,'Follow a bead of condensation down a cold window. Try to draw the moment it joins another drop.','Watch a piece of ice turn in a summer drink. Trace the curve it leaves on the surface.','Swirl a spoon in a glass and follow one line until the surface settles.'),'86% 79%',1.8],
   ['whale','Image and caption','What would you put below the fold?','A caption can introduce someone outside the crop. Pick a photograph from this week and remember who was behind the camera.','48% 54%',1],
   ['whale','Your turn','Who’s just outside your frame?','Draw a scene in black ink. Give the person outside it a single line of dialogue.','50% 48%',1]
  ]
 },
 '12-31':{
  links:[
   ['Guggenheim · Henri Matisse','https://www.guggenheim.org/artwork/artist/henri-matisse'],
   ['National Gallery of Art · Open Window, Collioure','https://www.nga.gov/artworks/106384-open-window-collioure']
  ],
  slides:s=>[
   ['collioure','On this day in 1869','What colour is the sea?','Henri Matisse was born on the last day of the year. In 1905, he opened a window in Collioure and gave the harbour a generous helping of pink.','50% 50%',1],
   ['collioure','Through the glass','The room trades colours with itself.','Find the blue-green wall on the left. Then look for its colour in the pane on the right. The two sides have quietly swapped places.','50% 40%',1.06],
   ['collioure','At the sill','The flowers almost escape.','Follow the little marks above the pots as they climb toward the boats. At what point are you looking at reflections?','50% 76%',1.65],
   ['collioure','The last light', 'Give the window a minute.',local(s,'On a winter evening, wait for the glass to hold both your room and the darkening street. Which colour crosses over first?','As a summer evening stretches out, watch a sunlit wall lend its colour to the shade indoors.','Wait until your window holds both the room and the street. Which colour seems to cross the glass?'),'75% 44%',1.3],
   ['collioure','Year in review','Your camera roll can be a paint box.','Pick a photograph from January and one from this week. Ignore the occasions. Find the colour that made it all the way through.','49% 48%',1.5],
   ['collioure','Your turn','Which colour will you carry forward?','Paint a window in three colours. Let just one cross the sill from this year into the next.','50% 50%',1]
  ]
 },
 '01-01':{
  links:[
   ['Petit Palais · The New Year’s Day poster, p. 20','https://www.petitpalais.paris.fr/sites/default/files/content/press-kits/dp_sarahbernhardt_en.pdf#page=20'],
   ['Mucha Foundation · Gismonda','https://muchafoundation.org/en/gallery/browse-works/object/21']
  ],
  slides:s=>[
   ['gismonda','On this day in 1895','Paris woke up to this poster.','On January 1, Alphonse Mucha’s Gismonda appeared on Paris streets. It advertised Sarah Bernhardt’s new production, opening three days later.','51% 25%',1.78],
   ['gismonda','The commission','She was also the director.','Bernhardt directed the play and performed the title role. Mucha gave her an orchid headdress and a palm branch that runs through the design.','52% 32%',2.3],
   ['gismonda','Street design','A silhouette as tall as a doorway.','Follow the hem into the theatre lettering. How much of the poster could you recognise from across the street?','50% 77%',2.1],
   ['gismonda','First walk of the year','Read the street in silhouettes.',local(s,'A bare branch, a long coat, a lamppost. Find three winter shapes that could fit this narrow page.','A leaf, a sun umbrella, the edge of an awning. Choose a summer shape that would survive a narrow crop.','Find a tall shape on your street. What would you need to leave out to make it fit this page?'),'50% 55%',1.12],
   ['gismonda','Portrait format','Now picture it on a phone.','The narrow shape feels familiar. Where would your thumb cover the lettering? Where does the face land when the full poster fits?','50% 48%',1],
   ['gismonda','Your turn','What deserves a public announcement?','Make a tall poster for one small thing you want to begin. Give it a single figure, a plant and a title of three words or fewer.','50% 42%',1.15]
  ]
 }
};
