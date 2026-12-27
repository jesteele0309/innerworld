import {activeCues,atlasEnabled} from './atlas.js';
import {approaches} from './calendar.js';
import {synthesis} from './language.js';
import {museum} from './birthday.js';
import {patterns} from './patterns.js';
import {describe} from './signature.js';
import {profileFor} from './blend.js';
import {requestFor} from './variations.js';
import {art} from './engine.js';

export const modes={words:'Find words',signature:'See my style',experiment:'Surprise me',technique:'Teach me'};
// Each reference leads to a museum looking exercise and one controlled test.
const moves=[
 ['Broken contours','Let one contour disappear into the shadow. Recover it at the turn of the form with a single sharp mark.','Make two silhouettes. Erase one short stretch of the second outline and see where your eye completes it.'],
 ['Reflected light','Let a warm reflection touch the dark side of the subject. Reserve the brightest value for the focal point.','Put colored paper just beyond the frame beside a white object. Swap the paper and compare the reflected light.'],
 ['Color as structure','Build the composition from three flat color shapes. Use the smallest for the most intense color.','Make three cut paper shapes. Move the smallest one until the space between them becomes interesting.'],
 ['Intervals','Vary the gaps between repeated shapes and leave one conspicuously empty interval.','Draw five equally spaced marks. Change only the gaps in a second row and compare the pace.'],
 ['Directional strokes','Turn the marks with the form. Let the background move in a different direction.','Fill two adjoining shapes with parallel strokes. Rotate the marks in one shape while keeping the value the same.'],
 ['Counterpoint','Interrupt a steady rhythm of small shapes with one tilted shape.','Arrange five scraps along an axis. Turn one slightly and check which arrangement holds your gaze.'],
 ['Surface contrast','Keep the large planes quiet and concentrate tactile detail at one contact edge.','Place a smooth object against rough cloth. Render the point where they meet with just three different marks.'],
 ['Gesture','Lead the eye through a diagonal gesture that connects the main forms.','Trace the strongest movement without lifting your hand. Repeat it once with half as many turns.'],
 ['One color accent','Reserve one saturated accent against a field of closely related tones.','Cover the strongest color in a thumbnail. Bring it back at half the size and check where your eye lands.'],
 ['Negative space','Set a small focal shape against an uninterrupted field. Leave one edge almost empty.','Frame the subject twice with your hands. Double the empty space on one side in the second view.'],
 ['Echoed forms','Echo a dominant curve in a much smaller shape farther away.','Draw a large curve and echo it at three different scales. Keep only the echo that gives the strongest sense of depth.'],
 ['Diagonal movement','Connect the main shapes with an implied diagonal and leave the opposite corner quiet.','Mark the centers of three forms. Move one to change the angle of the invisible line between them.']
];
const materials={
 'Oil painting':'Use a small flat brush and a limited palette. Work in two thin passes.',
 'Photography':'Use a window, a sheet of card and a fixed camera position. Make two exposures.',
 'Paper collage':'Use torn paper and one cut edge. Arrange before gluing.',
 'Woodblock print':'Test the positive and negative shapes with black paper before carving.',
 'Watercolor':'Use a transparent wash on cold-press paper. Reserve the lightest area.',
 'Ink drawing':'Use a brush pen and unmarked paper. Work from large shapes to small marks.'
};
export function signals(data){
 const taste=requestFor('','',profileFor(data,art),false).taste;
 const method=atlasEnabled(data)?approaches[activeCues(data,art).find(c=>c.method!=null)?.method]:null;
 const language=synthesis(data);
 if(language)return {taste,detail:language.detail,evidence:language.evidence.slice(0,300),language,method};
 if(method)return {taste,method,detail:method.name,evidence:'You selected '+method.name.toLowerCase()+' in your Atlas.'};
 const group=data.variations?.enabled===false||data.variations?.exclude?.includes('elements')?null:
  patterns((data.vocabulary||[]).filter(c=>c.influence),describe)[0];
 const detail=group?.label||taste.elements?.split(', ')[0];
 const evidence=group?`“${group.label}” appears in ${group.rows.length} enabled Signature ${group.rows.length===1?'study':'studies'}.`:
  detail?'You chose to remember “'+detail+'”.':taste.atlas?'Your active Atlas suggests '+taste.atlas.slice(0,180):
  taste.preferred?'Your chosen media include '+taste.preferred+'.':'';
 return {taste,detail,evidence:evidence.slice(0,300)};
}
export function chooseMove({offset,ref,brief,detail,goal,language,method}){
 if(method&&offset===0&&!ref&&(!language||goal==='technique')){
  return {quality:method.name,draft:method.phrase+'.',exercise:method.material+'. '+method.lesson,work:museum(method.index)};
 }
 const text=(brief+' '+(detail||'')).toLowerCase();
 const learned=[/contour|edge|outline/,/light|glow|shadow/,/palette|colour|color/,/rhythm|repeat/,/stroke|mark|brush/,/collage/,/texture|surface|linen/,/gesture|motion/,/accent/,/space|scale/,/curve|echo/,/diagonal/].findIndex(r=>r.test(text));
 const first=Number.isInteger(ref?.art)?ref.art:learned>=0?learned:language?.lens.move??0;
 const index=(first+offset*5+(goal==='experiment'?5:0))%moves.length;
 const [quality,draft,exercise]=moves[index];
 if(language&&offset===0){
  const {intent,technique,now,test}=language;
  const direction=[intent&&'Evoke '+intent+'.',technique&&'Explore '+technique+'.',now.expression,draft].filter(Boolean).join(' ');
  return {quality,draft:direction,exercise:goal==='experiment'?test:exercise,work:museum(index)};
 }
 return {quality,draft,exercise,work:museum(index)};
}
export function questionFor(goal,move,detail,editing){
 const topic=detail?'“'+detail+'” through '+move.quality.toLowerCase():move.quality.toLowerCase();
 return ({
  words:editing?'How could I refine this piece through '+move.quality.toLowerCase()+'?':'Help me turn '+topic+' into a visual brief I can make my own.',
  signature:'What might make '+topic+' distinctive in my work? Use specific evidence.',
  experiment:'What happens if I change only '+move.quality.toLowerCase()+' and keep the rest intact?',
  technique:'Show me how to practice '+move.quality.toLowerCase()+' with materials I can use today.'
 })[goal];
}
export function localStudy(move,{goal,medium,evidence,traits=[],detail}){
 const visible=traits.length?'The first selected image has '+traits.join(' and ').toLowerCase()+'. ':'';
 const opening=goal==='signature'&&!evidence?'One study is a starting point. Save a few choices in Signature to look for a pattern. ':evidence?evidence+' ':'';
 const practice=materials[medium]||'Start with a small thumbnail in your usual medium.';
 const observation=opening+visible+(goal==='experiment'?'Change one decision and leave the rest of the piece alone.':
  goal==='technique'?practice:'Try '+move.quality.toLowerCase()+' as a way to direct the eye.');
 return {observation,exercise:(goal==='technique'?'':practice+' ')+move.exercise,
  draft:(detail?'Keep the quality of '+detail+'. ':'')+move.draft,quality:move.quality};
}
export function protectedText(existing,extra){
 if(!extra.trim())return existing;
 const result=[existing,extra.trim()].filter(Boolean).join('\n');
 if(result.length>800)throw Error('Shorten the new protection. Existing details are still safe.');
 return result;
}
