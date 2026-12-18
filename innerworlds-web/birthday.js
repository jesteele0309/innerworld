import {calendar,approaches,monthDays,seasonFor,anniversaryFor} from './calendar.js';
// Original studio calendar. A month sets a visual theme and a day supplies a way
// of working. The associations are creative prompts, never personality scores.
const months=[
 ['Stillness','Working with quiet intervals','Giving every empty area a job','Where could the eye rest?','Leave one generous interval untouched.'],
 ['Intimacy','Finding a telling gesture','Explaining a relationship too fully','What can a hand say on its own?','Let two forms nearly touch.'],
 ['Imagination','Making an ordinary thing feel unfamiliar','Collecting ideas without choosing one','What would you keep if you could finish just one detail?','Give a familiar object an impossible scale.'],
 ['Motion','Catching a change of direction','Giving every mark the same speed','Which mark starts the movement?','Lead the eye with one sweeping diagonal.'],
 ['Touch','Making surfaces feel tangible','Describing every inch in equal detail','Where does the surface change under your eye?','Set a smooth plane against a broken, grainy surface.'],
 ['Conversation','Bringing distinct forms into dialogue','Repeating the same visual weight','Which shape gets the last word?','Echo the dominant shape with a smaller one.'],
 ['Memory','Suggesting a place with one vivid clue','Trying to recreate the entire scene','What remains when the setting disappears?','Leave one luminous detail inside a softened silhouette.'],
 ['Presence','Building a decisive focal point','Letting every color compete','Which color deserves the most space?','Concentrate the strongest contrast in one small area.'],
 ['Structure','Finding a rhythm in small differences','Tidying away the interesting irregularity','Which interruption makes the pattern come alive?','Interrupt a measured sequence once.'],
 ['Balance','Holding two opposites together','Making both sides mirror each other','How little can counterbalance a large shape?','Balance a broad quiet mass with a sharp accent.'],
 ['Mystery','Working with what stays hidden','Losing the clue that invites a closer look','Which single edge would you bring into focus?','Let one contour disappear into shadow.'],
 ['Distance','Shifting between the intimate and the immense','Losing the viewer’s point of entry','Where would you stand inside this scene?','Place a tiny, distinct figure against a wide field.']
];
const gestures=[
 ['First mark','Make a mark before choosing a subject. Build around it.'],
 ['Double image','Repeat a shape as if it were reflected in moving water.'],
 ['Three voices','Give three shapes different weights and a shared direction.'],
 ['Frame within a frame','Use a doorway or fold to divide the image into two depths.'],
 ['Loose thread','Follow one wandering line until it meets the edge.'],
 ['Afterglow','Let a warm color spill into a cooler one.'],
 ['Hidden anchor','Hide most of the largest form beyond the frame.'],
 ['Reversal','Exchange the lightest area and the darkest one.'],
 ['World within','Enlarge a small texture until it reads as a landscape.'],
 ['Turning point','Bend a straight path just before it reaches its destination.'],
 ['Echo','Repeat one contour at two different scales.'],
 ['Suspension','Hold two forms just short of contact.'],
 ['Second life','Turn a discarded shape into the center of the piece.'],
 ['Threshold','Make one boundary crisp at the top and soft below.'],
 ['Gravity','Move the heaviest visual mass toward the bottom edge.'],
 ['Assembly','Join two unlikely materials along a single deliberate seam.'],
 ['Distant light','Place one pale point inside a broad dark field.'],
 ['Veil','Show the subject through a translucent layer.'],
 ['High noon','Confine all shadows to sharp, connected shapes.'],
 ['Recall','Look away and draw only the detail you can still see.'],
 ['Orbit','Arrange marks around an empty center.'],
 ['Leap','Tilt the horizon while keeping one object upright.'],
 ['Counterpoint','Interrupt a quiet passage with a bright, rough stroke.'],
 ['Hinge','Connect two halves with a narrow strip of color.'],
 ['Trace','Remove a shape and leave its shadow behind.'],
 ['Weightless','Lift the subject away from its shadow.'],
 ['Crop','Move in until just one identifiable feature remains.'],
 ['Crossing','Let a single line pass through several planes.'],
 ['Extra beat','Add one unexpected interval to a repeating pattern.'],
 ['Reduction','Take away one shape at a time until the image almost falls apart.'],
 ['Return','Bring the first color back as a tiny final accent.']
];
// These correspondences are a studio exercise using nine tarot motifs.
const symbols=[
 ['The Magician','Sun','Choose one tool. What else can it do?'],
 ['The High Priestess','Moon','Keep part of the composition concealed.'],
 ['The Empress','Jupiter','Let a single motif grow beyond its boundary.'],
 ['The Emperor','Uranus','Set a rule for the grid and break it once.'],
 ['The Hierophant','Mercury','Translate an old technique into a different medium.'],
 ['The Lovers','Venus','Join two colors you usually keep apart.'],
 ['The Chariot','Neptune','Bring two competing directions into one gesture.'],
 ['Strength','Saturn','Find the smallest mark that holds the composition together.'],
 ['The Hermit','Mars','Isolate one detail and give it room.']
];
// Adapted from the artist's two existing creative profiles.
const editions={
 '03-09':['The Intuitive Worldbuilder','Finding hidden worlds in everyday materials','Letting other people’s briefs crowd out your own','Take a familiar object somewhere new. Finish one tiny world inside it.','Ask a collaborator to help you pick one idea to finish.'],
 '03-16':['The Pragmatic Dreamweaver','Turning a surprising idea into a workable design','Leaving the final edit for the next exciting idea','Make the smallest finished version of a project that still holds its central idea.','Invite a collaborator to name what must survive the final edit.']
};
export function birthday(date){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const d=new Date(date+'T12:00:00Z');
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date)return null;
 const m=d.getUTCMonth(),day=d.getUTCDate(),key=date.slice(5);
 const [theme,strength,friction,question,prompt]=months[m];
 const [name,action]=gestures[day-1],special=editions[key];
 const study=calendar[m][day-1],method=approaches[study.focus];
 const number=(day-1)%9+1,[card,planet,symbol]=symbols[number-1];
 const monthName=d.toLocaleDateString('en-US',{month:'long',timeZone:'UTC'});
 const onThisDay='https://en.wikipedia.org/wiki/'+monthName+'_'+day+'#Births';
 const artist=key==='03-09'?['Ornette Coleman','ornette-coleman','Follow a saxophone phrase with one continuous pencil line.']:
  key==='03-16'?['Tommy Flanagan','tommy-flanagan','Paint a quiet rhythm behind a single, bright gesture.']:null;
 return {key,month:m,day,artist,onThisDay,number,card,planet,symbol,theme,gesture:name,
  title:special?.[0]||study.title,method,study:study.practice,
  strength:special?.[1]||strength+'. '+method.strength+'.',friction:special?.[2]||friction+'. '+method.growth+'.',question,
  practice:special?.[3]||study.practice,partner:special?.[4]||'Trade studies. Ask where the other person looked first, then swap one visual decision.',
  direction:study.practice+' '+method.phrase+'. '+prompt,variation:action};
}

// Each work has its own slow-looking exercise. Links go straight to The Met.
const works=[
 [487834,'Edward Hopper','From Williamsburg Bridge','Look at the spaces between the windows for 30 seconds. Which one feels inhabited?'],
 [352205,'Mary Cassatt','The Bath','Follow the hands before looking at the faces. Where does the gesture begin?'],
 [39799,'Katsushika Hokusai','Under the Wave off Kanagawa','Find the mountain, then trace its shape in the water. How does scale change the feeling?'],
 [435702,'Rosa Bonheur','The Horse Fair','Follow the horses as one moving mass. Which single turn breaks the rhythm?'],
 [435883,'Paul Cézanne','Still Life with Apples and Pears','Find the edge where fruit meets cloth. How would you suggest the difference in touch?'],
 [438817,'Edgar Degas','The Dance Class','Choose two figures across the room. Trace the invisible line between them.'],
 [437127,'Claude Monet','Bridge over a Pond of Water Lilies','Look away after 20 seconds. Which color can you still picture?'],
 [488694,'Georgia O’Keeffe','Cow’s Skull: Red, White, and Blue','Cover the red with your hand. What happens to the shape of the white?'],
 [459117,'Georges Seurat','Study for A Sunday on La Grande Jatte','Count the vertical figures. Find one tilt that changes the rhythm.'],
 [437881,'Johannes Vermeer','Young Woman with a Water Pitcher','Trace the light from window to pitcher. Where does it stop?'],
 [11122,'Winslow Homer','The Gulf Stream','Find the smallest clue on the horizon. How does it change the story?'],
 [436535,'Vincent van Gogh','Wheat Field with Cypresses','Follow one stroke in the sky, then another in the field. Where do their directions meet?']
];
// Match each Studio reference to a related museum work, in collection order.
export function museum(index){
 const i=[3,9,7,0,11,8,4,1,6,10,2,5][index];
 const [id,artist,title,look]=works[i];
 return {url:'https://www.metmuseum.org/art/collection/search/'+id,artist,title,look};
}

// A leap-year anchor validates month/day without assigning a fictitious birth year
// to a chart, weekday, account, or external request.
export function personalBirthday(sky){
 if(!sky?.on||!sky.discovery)return null;
 return birthday(sky.date||('2000-'+sky.monthDay));
}
export function dailyPractice(profile,day,settings={},offset=0){
 if(!profile)return null;
 const now=monthDays.indexOf(day.slice(5)),birth=monthDays.indexOf(profile.key);
 if(now<0||birth<0)return null;
 const serial=Math.floor(Date.parse(day+'T12:00:00Z')/86400000);
 const anniversary=anniversaryFor(profile.key,day,settings.leap);
 const season=seasonFor(day,settings.hemisphere);
 const favorites=approaches.filter(x=>settings.votes?.[x.index]===1);
 const pool=approaches.filter(x=>settings.votes?.[x.index]!==-1);
 const available=pool.length?pool:approaches;
 const shift=Math.abs(serial+birth*7);
 const useFavorite=!!favorites.length&&shift%3===0;
 const start=useFavorite?favorites[shift%favorites.length]:available[shift%available.length];
 const pinned=settings.cycle?.day===day&&available.find(x=>x.index===settings.cycle.method);
 const first=pinned||(anniversary&&available.includes(profile.method)?profile.method:start);
 const method=available[(available.indexOf(first)+offset)%available.length];
 const page=anniversary&&!offset?profile:birthday('2000-'+monthDays[(now+birth*13+offset*37)%366]);
 const brief=[page.study,settings.votes?.[profile.method.index]===-1?'':profile.method.phrase+'.',method.lesson,season?.exercise].filter(Boolean).join(' ');
 return {anniversary,season,method,brief,subject:page.study,variation:page.variation,
  why:anniversary&&!offset?'Your birthday study returns today.':method===start&&useFavorite?'You asked for more of this technique.':'Your month and day set the starting point. The exercise rotates daily.'};
}
