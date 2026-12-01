'use strict';
// Local layout review: two through lanes per direction and local turn bays.
const geoTurn='M416 357H330C292 357 276 337 276 297';
const geoBay=geoTurn+'C276 272 258 269 258 245L258 224Q258 212 249 201L242 194Q240 191 240 182V49';
const geoReturn=geoBay+'Q240 37 228 37H194Q181 37 181 50V90';
Object.assign(paths,{
left:geoReturn+'V695',
across:geoReturn+'C181 116 162 133 162 161V174C162 193 142 204 142 228V300C142 337 125 357 106 357H20',
right:geoTurn+'V25',
mainline:'M181 15V90C181 109 196 111 196 132V275C196 327 246 374 330 374H416'
});
const sideRoadSteps=stepsForRoute;
stepsForRoute=function(){if(state.route!=='mainline')return sideRoadSteps();return [
{title:'Start on the highway',text:'Already on the highway and turning left onto the side road? Use the mainline left-turn lane shown here.',callout:'This is different from turning left from a side road.'},
{title:'Enter the left-turn lane',text:'Signal, check traffic, and move into the marked left-turn lane. Slow down as you approach the intersection.',callout:'Follow the posted signs and pavement arrows.'},
{title:'Check opposing traffic',text:'Yield to approaching traffic on the opposite side of the highway. Wait until there is enough room to complete the turn safely.',callout:'The animation shows the route, not a safe gap in traffic.'},
{title:'Turn left onto the side road',text:'When it is safe, follow the marked turn path onto the side road.',callout:'At this example intersection, the mainline left turn does not use the U-turn.'}
]};
let geoDistance=0,geoLastTime=null,geoLength=0,geoStops=[],geoStarts=[];
function geoMeasure(d){const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);return p.getTotalLength()}
function geoLandscape(){
 const ns='http://www.w3.org/2000/svg',box=document.querySelector('.geometry-map'),svg=box.querySelector('svg');
 const group=document.createElementNS(ns,'g');group.setAttribute('transform','translate(722 0) rotate(90)');
 const road=document.createElementNS(ns,'image');road.setAttribute('href','rci-geometry-smooth.svg?v=public1030b');road.setAttribute('width','436');road.setAttribute('height','722');group.append(road);
 const label=svg.querySelector('text');label.remove();
 while(svg.firstChild)group.append(svg.firstChild);
 svg.append(group);svg.setAttribute('viewBox','0 0 722 436');
 label.setAttribute('x',state.route==='mainline'?'695':'390');label.setAttribute('y',state.route==='mainline'?'132':'418');label.setAttribute('text-anchor',state.route==='mainline'?'end':'start');label.setAttribute('font-size','18');svg.append(label);
 box.querySelector('img').remove();
 document.querySelector('.map-topline span').textContent=state.route==='mainline'?'Start on the highway at the right':'Start from the side road below';
 group.querySelector('#route-track').setAttribute('stroke-width','4.5');group.querySelector('#route-track').setAttribute('stroke','#d6382b');group.querySelector('#route-track').setAttribute('stroke-opacity','.8');
 group.querySelector('#route-progress').setAttribute('stroke-width','4.5');group.querySelector('#route-progress').setAttribute('stroke','#b51f17');
 group.querySelector('path').id='route-halo';group.querySelector('#route-halo').setAttribute('stroke-width','6.5');
 const car=document.querySelector('#map-car'),body=document.createElementNS(ns,'g');body.setAttribute('transform','scale(1.55)');while(car.firstChild)body.append(car.firstChild);car.append(body);
}
function geoDraw(){const p=document.querySelector('#route-track');if(!p)return;const at=p.getPointAtLength(geoDistance),a=p.getPointAtLength(Math.max(0,geoDistance-.5)),b=p.getPointAtLength(Math.min(geoLength,geoDistance+.5));document.querySelector('#map-car').setAttribute('transform',`translate(${at.x} ${at.y}) rotate(${Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI})`);const progress=document.querySelector('#route-progress');progress.style.strokeDasharray=`${geoDistance} ${geoLength+1}`;document.querySelector('#route-position').textContent=`${Math.round(geoDistance/geoLength*100)}%`;}
function geoCopy(){const ss=stepsForRoute(),s=ss[state.step];document.querySelector('#lesson-tag').textContent=`STEP ${state.step+1} OF ${ss.length}`;document.querySelector('#lesson-title').textContent=s.title;document.querySelector('#lesson-text').textContent=s.text;document.querySelector('#lesson-callout').textContent=s.callout;document.querySelector('#previous').disabled=state.step===0;document.querySelector('#next').disabled=state.step===ss.length-1;document.querySelectorAll('[data-step]').forEach(b=>{if(+b.dataset.step===state.step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});}
stopPlay=function(){clearTimeout(timer);cancelAnimationFrame(frame);state.playing=false;geoLastTime=null;const b=document.querySelector('#play-route');if(b){b.textContent=geoDistance>=geoLength?'↻ Replay route':'▶ Play route';b.setAttribute('aria-label',b.textContent.slice(2));}};
setStep=function(step,animate=true){
 stopPlay();state.step=Math.max(0,Math.min(step,stepsForRoute().length-1));
 const start=geoDistance,target=geoStops[state.step]||0;geoCopy();
 const button=document.querySelector('#play-route');button.textContent='▶ Play route';button.setAttribute('aria-label','Play route');
 if(!animate||Math.abs(target-start)<.1||matchMedia('(prefers-reduced-motion: reduce)').matches){geoDistance=target;geoDraw();stopPlay();return}
 const duration=Math.max(650,Math.min(2800,Math.abs(target-start)/.15));let elapsed=0,last=null;
 state.playing=true;button.textContent='Ⅱ Pause';button.setAttribute('aria-label','Pause route');
 function tick(now){if(!state.playing||!document.querySelector('#route-track'))return;if(last!==null)elapsed+=Math.min(now-last,80);last=now;const t=Math.min(1,elapsed/duration),ease=t*t*(3-2*t);geoDistance=start+(target-start)*ease;geoDraw();if(t<1)frame=requestAnimationFrame(tick);else stopPlay()}
 frame=requestAnimationFrame(tick);
};
togglePlay=function(){if(state.playing){stopPlay();return}if(geoDistance>=geoLength){geoDistance=0;state.step=0;geoDraw();geoCopy()}state.playing=true;geoLastTime=null;const b=document.querySelector('#play-route');b.textContent='Ⅱ Pause';b.setAttribute('aria-label','Pause route');function tick(now){if(!state.playing||!document.querySelector('#route-track'))return;if(geoLastTime!==null)geoDistance=Math.min(geoLength,geoDistance+Math.min(now-geoLastTime,80)*.095);geoLastTime=now;geoDraw();let step=0;for(let i=1;i<geoStarts.length;i++)if(geoDistance>=geoStarts[i]-.1)step=i;if(step!==state.step){state.step=step;geoCopy()}if(geoDistance>=geoLength){stopPlay();return}frame=requestAnimationFrame(tick)}frame=requestAnimationFrame(tick);};
learn=function(){const ss=stepsForRoute();main.innerHTML=`<div class="learn-heading"><div><p class="eyebrow">Learn the route</p><h1>How do I drive through an RCI?</h1><p class="intro">Choose where you want to go, then follow the car.</p></div></div><div class="route-switch" aria-label="Choose a trip">${[['left','Turn left'],['across','Go across'],['right','Turn right']].map(([k,v])=>`<button data-route="${k}" aria-pressed="${state.route===k}">${v}</button>`).join('')}</div><div class="learn-layout geometry-layout"><section class="map-area" aria-label="Animated route"><div class="map-topline"><strong>Your route</strong><span>Start on the right-hand side road</span></div><div class="geometry-map"><img src="rci-geometry.svg" width="436" height="722" alt="Divided highway with mainline left-turn lanes and two separate U-turn openings"><svg viewBox="0 0 436 722" role="img" aria-label="Car following the selected route"><path d="${paths[state.route]}" fill="none" stroke="white" stroke-width="6"/><path id="route-track" d="${paths[state.route]}" fill="none" stroke="#0966aa" stroke-opacity=".25" stroke-width="3"/><path id="route-progress" d="${paths[state.route]}" fill="none" stroke="#0966aa" stroke-width="3"/><text x="415" y="336" text-anchor="end" fill="#074f7d" font-family="Arial" font-size="14" font-weight="bold">Start here</text><g id="map-car"><rect x="-9" y="-4.2" width="18" height="8.4" rx="2.5" fill="#075d98" stroke="white" stroke-width="1"/><rect x="2" y="-3" width="3" height="6" rx=".7" fill="#d4f1ff"/><rect x="-6" y="-2.8" width="2" height="5.6" rx=".5" fill="#9ac6df"/><path d="M7-3V-1.5M7 1.5V3" stroke="#fff5b3" stroke-width="1.2"/></g></svg></div><div class="playbar"><button class="primary" id="play-route">▶ Play route</button><button class="secondary" id="replay">↻ Restart</button><button class="secondary" id="toggle-route" aria-pressed="true">Hide route</button><span id="route-position" aria-label="Route progress" style="align-self:center;font-size:14px;color:#586674;min-width:35px">0%</span></div><p class="map-note">Follow posted signs and check traffic before each turn or lane change.</p></section><aside class="lesson-panel"><div class="lesson-tag" id="lesson-tag"></div><h2 id="lesson-title"></h2><p id="lesson-text"></p><p class="lesson-callout" id="lesson-callout"></p><div class="steps" aria-label="Jump to a route step">${ss.map((s,i)=>`<button data-step="${i}" aria-label="Step ${i+1}: ${s.title}">${i+1}</button>`).join('')}</div><div class="lesson-controls"><button class="secondary" id="previous">Previous</button><button class="primary" id="next">Next step →</button></div></aside></div>`;
geoLandscape();geoLength=document.querySelector('#route-track').getTotalLength();
// Manual steps stop at each maneuver's end; continuous playback labels its start.
geoStops=state.route==='mainline'?[0,geoMeasure('M181 15V90C181 109 196 111 196 132'),geoMeasure('M181 15V90C181 109 196 111 196 132V275'),geoLength]:state.route==='right'?[0,geoLength]:[0,geoMeasure(geoTurn),geoMeasure(geoBay),geoMeasure(geoReturn),geoLength];
geoStarts=state.route==='mainline'?[0,35,geoStops[1],geoStops[2]]:state.route==='right'?[0,geoMeasure(geoTurn)]:[0,35,geoMeasure(geoTurn),geoMeasure(geoBay),geoMeasure(geoReturn)];
document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>setRoute(b.dataset.route));document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>setStep(+b.dataset.step));document.querySelector('#previous').onclick=()=>setStep(state.step-1);document.querySelector('#next').onclick=()=>setStep(state.step+1);document.querySelector('#play-route').onclick=togglePlay;document.querySelector('#replay').onclick=()=>setStep(0,false);document.querySelector('#toggle-route').onclick=()=>{const hidden=document.querySelector('.geometry-map').classList.toggle('route-hidden');const b=document.querySelector('#toggle-route');b.textContent=hidden?'Show route':'Hide route';b.setAttribute('aria-pressed',String(!hidden));};setStep(state.step,false);
};
const geometryLearn=learn;
learn=function(){geometryLearn();const tabs=document.querySelector('.route-switch');const button=document.createElement('button');button.dataset.route='mainline';button.textContent='Mainline left turn';button.setAttribute('aria-pressed',state.route==='mainline');button.onclick=()=>setRoute('mainline');tabs.append(button);document.querySelector('.intro').textContent='Choose a side-road trip or a left turn from the highway, then follow the car.';};
const originalResources=resources;
resources=function(){originalResources();const video=document.querySelector('#route-video');video.poster='route-poster-new.png?v=public1030b';video.querySelector('source').src='route-walkthrough-new.webm?v=public1030b';video.load();document.querySelector('a[download]').href='route-walkthrough-new.webm?v=public1030b';};
navigate();
