'use strict';
// Route paths follow the lane centres in rci-geometry-indot.svg (portrait coordinates, 436 x 722; the page turns the drawing to landscape).
// Through lanes: x=182.2, 169.8 (southbound) and 253.8, 266.2 (northbound). Right-turn lanes: x=157.5, 278.5.
// Median lanes: U-turn x=195 and 241; left-turn x=195 widening to 205 (southbound) and x=241 narrowing to 231 (northbound) as the chevron buffer opens.
// Solid lane lines: U-turn lane y=273 to 64.5 (northbound side), right-turn lane y=117.5 to 300.5 (southbound side). The car joins each lane before its solid line starts.
const geoTurn='M420 356.5H392C372 356.5 372 353 352 353H300C280 353 266.2 342 266.2 321';
const geoBay=geoTurn+'C266.2 303 241 292 241 270V67';
const geoReturn=geoBay+'V60Q241 44.5 226 44.5H198Q182.2 44.5 182.2 60V62';
const geoMainStart='M182.2 15V76C182.2 92 195 100 195 118';
const geoMainLane=geoMainStart+'L205 300';
Object.assign(paths,{
left:geoReturn+'V700',
across:geoReturn+'C182.2 82 157.5 94 157.5 118V297C157.5 327 140 353 110 353H85C66 353 66 356.5 46 356.5H22',
right:geoTurn+'V25',
mainline:geoMainLane+'A76 76 0 0 0 281 376H352C372 376 372 372.5 392 372.5H420'
});
const sideRoadSteps=stepsForRoute;
stepsForRoute=function(){if(state.route!=='mainline')return sideRoadSteps();return [
{title:'Start on the highway',text:'Already on the highway and turning left onto the side road? Use the mainline left-turn lane shown here.',callout:'This is different from turning left from a side road.'},
{title:'Enter the left-turn lane',text:'Signal, check traffic, and move into the marked left-turn lane. Slow down as you approach the intersection.',callout:'Follow the posted signs and pavement arrows.'},
{title:'Check opposing traffic',text:'Yield to approaching traffic on the opposite side of the highway. Wait until there is enough room to complete the turn safely.',callout:'The animation shows the route, not a safe gap in traffic.'},
{title:'Turn left onto the side road',text:'When it is safe, follow the marked turn path onto the side road.',callout:'At this example intersection, the mainline left turn does not use the U-turn.'}
]};
let geoDistance=0,geoLastTime=null,geoLength=0,geoStops=[],geoStarts=[];
// Control points where the car waits: just behind the stop bar or yield line (portrait coordinates).
const geoControls={left:[[311.3,353,'stop'],[207.8,44.5,'yield']],across:[[311.3,353,'stop'],[207.8,44.5,'yield']],right:[[311.3,353,'stop']],mainline:[[228.7,355.1,'yield']]};
let geoPauses=[],geoPending=[],geoHold=0,geoLastPause=null;
function geoNearest(x,y){const p=document.querySelector('#route-track');let best=0,gap=Infinity;for(let d=0;d<=geoLength;d+=.5){const q=p.getPointAtLength(d),e=(q.x-x)**2+(q.y-y)**2;if(e<gap){gap=e;best=d}}return best}
function geoStatus(text){const el=document.querySelector('#route-status');if(el)el.textContent=text}
function geoMessage(kind){return kind==='stop'?'STOP sign: stop and wait for a safe gap':'YIELD sign: wait for a safe gap'}
function geoMeasure(d){const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);return p.getTotalLength()}
function geoLandscape(){
 const ns='http://www.w3.org/2000/svg',box=document.querySelector('.geometry-map'),svg=box.querySelector('svg');
 const group=document.createElementNS(ns,'g');group.setAttribute('transform','translate(722 0) rotate(90)');
 const road=document.createElementNS(ns,'image');road.setAttribute('href','rci-geometry-indot.svg?v=indot1202b');road.setAttribute('width','436');road.setAttribute('height','722');group.append(road);
 const label=svg.querySelector('text');label.remove();
 while(svg.firstChild)group.append(svg.firstChild);
 svg.append(group);svg.setAttribute('viewBox','0 0 722 436');
 label.setAttribute('x',state.route==='mainline'?'695':'390');label.setAttribute('y',state.route==='mainline'?'132':'418');label.setAttribute('text-anchor',state.route==='mainline'?'end':'start');label.setAttribute('font-size','18');svg.append(label);
 box.querySelector('img').remove();
 document.querySelector('.map-topline span').textContent=state.route==='mainline'?'Start on the highway at the right':'Start from the side road below';
 const routeColour={left:'#eb272a',across:'#eb272a',right:'#00aeef',mainline:'#f26522'}[state.route];
 group.querySelector('#route-track').setAttribute('stroke-width','4.5');group.querySelector('#route-track').setAttribute('stroke',routeColour);group.querySelector('#route-track').setAttribute('stroke-opacity','.45');
 group.querySelector('#route-progress').setAttribute('stroke-width','4.5');group.querySelector('#route-progress').setAttribute('stroke',routeColour);
 group.querySelector('path').id='route-halo';group.querySelector('#route-halo').setAttribute('stroke-width','6.5');group.querySelector('#route-halo').setAttribute('stroke-opacity','.55');
 const car=document.querySelector('#map-car'),body=document.createElementNS(ns,'g');body.setAttribute('transform','scale(1.15)');while(car.firstChild)body.append(car.firstChild);car.append(body);
}
function geoDraw(){const p=document.querySelector('#route-track');if(!p)return;const at=p.getPointAtLength(geoDistance),a=p.getPointAtLength(Math.max(0,geoDistance-.5)),b=p.getPointAtLength(Math.min(geoLength,geoDistance+.5));document.querySelector('#map-car').setAttribute('transform',`translate(${at.x} ${at.y}) rotate(${Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI})`);const progress=document.querySelector('#route-progress');progress.style.strokeDasharray=`${geoDistance} ${geoLength+1}`;document.querySelector('#route-position').textContent=`${Math.round(geoDistance/geoLength*100)}%`;}
function geoCopy(){const ss=stepsForRoute(),s=ss[state.step];document.querySelector('#lesson-tag').textContent=`STEP ${state.step+1} OF ${ss.length}`;document.querySelector('#lesson-title').textContent=s.title;document.querySelector('#lesson-text').textContent=s.text;document.querySelector('#lesson-callout').textContent=s.callout;document.querySelector('#previous').disabled=state.step===0;document.querySelector('#next').disabled=state.step===ss.length-1;document.querySelectorAll('[data-step]').forEach(b=>{if(+b.dataset.step===state.step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});}
stopPlay=function(keepStatus){clearTimeout(timer);cancelAnimationFrame(frame);state.playing=false;geoLastTime=null;geoHold=0;if(!keepStatus)geoStatus('');const b=document.querySelector('#play-route');if(b){b.textContent=geoDistance>=geoLength?'↻ Replay route':'▶ Play route';b.setAttribute('aria-label',b.textContent.slice(2));}};
setStep=function(step,animate=true){
 stopPlay();state.step=Math.max(0,Math.min(step,stepsForRoute().length-1));
 const start=geoDistance,target=geoStops[state.step]||0;geoCopy();
 const button=document.querySelector('#play-route');button.textContent='▶ Play route';button.setAttribute('aria-label','Play route');
 if(!animate||Math.abs(target-start)<.1||matchMedia('(prefers-reduced-motion: reduce)').matches){geoDistance=target;geoDraw();stopPlay();return}
 // Manual steps use the same stop and yield points as playback: the car eases to each one, holds, then goes on.
 const between=target>start?geoPauses.filter(p=>p.d>start+.01&&p.d<=target+.01):[];
 const legs=[];let from=start;
 for(const p of between){legs.push({from,to:p.d,pause:p});from=p.d}
 if(Math.abs(target-from)>.1)legs.push({from,to:target});
 let leg=0,elapsed=0,last=null,hold=0;
 state.playing=true;button.textContent='Ⅱ Pause';button.setAttribute('aria-label','Pause route');
 function tick(now){if(!state.playing||!document.querySelector('#route-track'))return;const dt=last===null?0:Math.min(now-last,80);last=now;
  if(hold>0){hold-=dt;if(hold<=0){geoStatus('');leg++;elapsed=0}frame=requestAnimationFrame(tick);return}
  if(leg>=legs.length){stopPlay();return}
  const g=legs[leg],duration=Math.max(500,Math.min(2800,Math.abs(g.to-g.from)/.15));elapsed+=dt;
  const t=Math.min(1,elapsed/duration),ease=t*t*(3-2*t);geoDistance=g.from+(g.to-g.from)*ease;geoDraw();
  if(t>=1){
   if(g.pause){geoStatus(geoMessage(g.pause.kind));
    if(leg===legs.length-1){stopPlay(true);return}   // the step ends at the sign: stay there with the message showing
    hold=g.pause.kind==='stop'?1300:1000}
   else{leg++;elapsed=0}}
  frame=requestAnimationFrame(tick)}
 frame=requestAnimationFrame(tick);
};
togglePlay=function(){if(state.playing){stopPlay();return}if(geoDistance>=geoLength){geoDistance=0;state.step=0;geoDraw();geoCopy()}state.playing=true;geoLastTime=null;geoPending=geoPauses.filter(p=>p.d>geoDistance+.01);geoHold=0;geoLastPause=null;const b=document.querySelector('#play-route');b.textContent='Ⅱ Pause';b.setAttribute('aria-label','Pause route');function tick(now){if(!state.playing||!document.querySelector('#route-track'))return;if(geoLastTime!==null){const dt=Math.min(now-geoLastTime,80);
 if(geoHold>0){geoHold-=dt;if(geoHold<=0)geoStatus('')}
 else{const next=geoPending[0];let factor=1;
  if(next)factor=Math.min(factor,Math.max(.3,(next.d-geoDistance)/28));
  if(geoLastPause!==null)factor=Math.min(factor,Math.max(.3,(geoDistance-geoLastPause)/28));
  let ahead=geoDistance+dt*.095*factor;
  if(next&&ahead>=next.d){ahead=next.d;geoPending.shift();geoLastPause=ahead;geoHold=next.kind==='stop'?1300:1000;geoStatus(geoMessage(next.kind))}
  geoDistance=Math.min(geoLength,ahead)}}
 geoLastTime=now;geoDraw();let step=0;for(let i=1;i<geoStarts.length;i++)if(geoDistance>=geoStarts[i]-.1)step=i;if(step!==state.step){state.step=step;geoCopy()}if(geoDistance>=geoLength){stopPlay();return}frame=requestAnimationFrame(tick)}frame=requestAnimationFrame(tick);};
learn=function(){const ss=stepsForRoute();main.innerHTML=`<div class="learn-heading"><div><p class="eyebrow">Learn the route</p><h1>How do I drive through an RCI?</h1><p class="intro">Choose where you want to go, then follow the car.</p></div></div><div class="route-switch" aria-label="Choose a trip">${[['left','Turn left'],['across','Go across'],['right','Turn right']].map(([k,v])=>`<button data-route="${k}" aria-pressed="${state.route===k}">${v}</button>`).join('')}</div><div class="learn-layout geometry-layout"><section class="map-area" aria-label="Animated route"><div class="map-topline"><strong>Your route</strong><span>Start on the right-hand side road</span></div><div class="geometry-map"><img src="rci-geometry.svg" width="436" height="722" alt="Divided highway with mainline left-turn lanes and two separate U-turn openings"><svg viewBox="0 0 436 722" role="img" aria-label="Car following the selected route"><path d="${paths[state.route]}" fill="none" stroke="white" stroke-width="6"/><path id="route-track" d="${paths[state.route]}" fill="none" stroke="#0966aa" stroke-opacity=".25" stroke-width="3"/><path id="route-progress" d="${paths[state.route]}" fill="none" stroke="#0966aa" stroke-width="3"/><text x="415" y="336" text-anchor="end" fill="#074f7d" font-family="Arial" font-size="14" font-weight="bold">Start here</text><g id="map-car"><rect x="-9" y="-4.2" width="18" height="8.4" rx="2.5" fill="#075d98" stroke="white" stroke-width="1"/><rect x="2" y="-3" width="3" height="6" rx=".7" fill="#d4f1ff"/><rect x="-6" y="-2.8" width="2" height="5.6" rx=".5" fill="#9ac6df"/><path d="M7-3V-1.5M7 1.5V3" stroke="#fff5b3" stroke-width="1.2"/></g></svg></div><div class="playbar"><button class="primary" id="play-route">▶ Play route</button><button class="secondary" id="replay">↻ Restart</button><button class="secondary" id="toggle-route" aria-pressed="true">Hide route</button><span id="route-position" aria-label="Route progress" style="align-self:center;font-size:14px;color:#586674;min-width:35px">0%</span></div><p class="map-note">Follow posted signs and check traffic before each turn or lane change.</p></section><aside class="lesson-panel"><div class="lesson-tag" id="lesson-tag"></div><h2 id="lesson-title"></h2><p id="lesson-text"></p><p class="lesson-callout" id="lesson-callout"></p><div class="steps" aria-label="Jump to a route step">${ss.map((s,i)=>`<button data-step="${i}" aria-label="Step ${i+1}: ${s.title}">${i+1}</button>`).join('')}</div><div class="lesson-controls"><button class="secondary" id="previous">Previous</button><button class="primary" id="next">Next step →</button></div></aside></div>`;
geoLandscape();geoLength=document.querySelector('#route-track').getTotalLength();
geoPauses=geoControls[state.route].map(([x,y,kind])=>({d:geoNearest(x,y),kind})).sort((a,b)=>a.d-b.d);
document.querySelector('.geometry-layout .playbar').insertAdjacentHTML('beforeend','<span id="route-status" role="status" aria-live="polite"></span>');
// Manual steps stop at each maneuver's end; continuous playback labels its start.
geoStops=state.route==='mainline'?[0,geoMeasure(geoMainStart),geoPauses[0].d,geoLength]:state.route==='right'?[0,geoLength]:[0,geoMeasure(geoTurn),geoMeasure(geoBay),geoMeasure(geoReturn),geoLength];
geoStarts=state.route==='mainline'?[0,35,geoStops[1],geoStops[2]+.5]:state.route==='right'?[0,geoMeasure(geoTurn)]:[0,35,geoMeasure(geoTurn),geoMeasure(geoBay),geoMeasure(geoReturn)];
document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>setRoute(b.dataset.route));document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>setStep(+b.dataset.step));document.querySelector('#previous').onclick=()=>setStep(state.step-1);document.querySelector('#next').onclick=()=>setStep(state.step+1);document.querySelector('#play-route').onclick=togglePlay;document.querySelector('#replay').onclick=()=>setStep(0,false);document.querySelector('#toggle-route').onclick=()=>{const hidden=document.querySelector('.geometry-map').classList.toggle('route-hidden');const b=document.querySelector('#toggle-route');b.textContent=hidden?'Show route':'Hide route';b.setAttribute('aria-pressed',String(!hidden));};setStep(state.step,false);
};
const geometryLearn=learn;
learn=function(){geometryLearn();const tabs=document.querySelector('.route-switch');const button=document.createElement('button');button.dataset.route='mainline';button.textContent='Mainline left turn';button.setAttribute('aria-pressed',state.route==='mainline');button.onclick=()=>setRoute('mainline');tabs.append(button);document.querySelector('.intro').textContent='Choose a side-road trip or a left turn from the highway, then follow the car.';};
const originalResources=resources;
// The walkthrough video shows the route animation beside the in-cabin simulator recording; its poster is the video's first frame.
resources=function(){originalResources();const video=document.querySelector('#route-video');video.poster='route-walkthrough-poster.png?v=indot1202c';video.querySelector('source').src='route-walkthrough-new.webm?v=indot1202c';video.querySelector('track').src='route-captions.vtt?v=indot1202c';video.load();document.querySelector('a[download]').href='route-walkthrough-new.webm?v=indot1202c';document.querySelector('.resource-feature .eyebrow').textContent='35-second video';};
navigate();
