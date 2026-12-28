'use strict';
const {clips,report}=GASTROL;
const query=new URLSearchParams(location.search);
const secs=t=>fmt(t)+'.'+Math.round(t*10)%10;
const num=i=>String(i+1).padStart(2,'0');
const title=i=>'片段 '+num(i);
const art=c=>'videos/'+c.name+'.jpg';
const dur=c=>c.frames.length/c.fps;
let index=0, item=clips[0], mode='track', layer='track', range='all', galleryLayer='det';
let playingList=false, pointer=0, frameRequest=null, loaded=false, pending=0;
function highlight(id,key){
 for(const b of $(id).children){
  b.classList.toggle('active',b.dataset.mode===key);
  b.setAttribute('aria-pressed',String(b.dataset.mode===key));
 }
}
function bind(id,fn){
 for(const b of $(id).children)b.onclick=()=>{highlight(id,b.dataset.mode);fn(b.dataset.mode)};
}
function box(b,gold=false,text=''){
 const [x,y,x2,y2]=b;
 const pos='left:'+100*x+'%;top:'+100*y+'%;width:'+100*(x2-x)+'%;height:'+100*(y2-y)+'%';
 return '<div class="box'+(gold?' gold':'')+(y<.14?' down':'')+'" style="'+pos+'">'+(text?'<b>'+text+'</b>':'')+'</div>';
}
function overlay(c,n,kind,caption){
 if(kind==='raw')return '';
 const f=c.frames[n];
 let html=kind==='track'?box(f.track,false,caption?'T'+f.track[5]+' · '+f.track[4].toFixed(2):''):
   f.det.map(b=>box(b,false,caption?'D · '+b[4].toFixed(2):'')).join('');
 if(n===c.anchor)html+=box(c.reference,true);
 return html;
}
function resizeBoxes(){
 const m=$('media'),s=Math.min(m.clientWidth/item.w,m.clientHeight/item.h);
 const w=item.w*s,h=item.h*s;
 Object.assign($('boxes').style,{left:(m.clientWidth-w)/2+'px',top:(m.clientHeight-h)/2+'px',width:w+'px',height:h+'px'});
}
new ResizeObserver(resizeBoxes).observe($('media'));
function refCard(i,kind){
 const c=clips[i],n=c.anchor,btn=document.createElement('button');
 btn.className='panel refCard';
 const val=kind==='raw'?'原始画面':(kind==='det'?'检测':'追踪')+' IoU '+(kind==='det'?c.detIoU:c.trackIoU).toFixed(3);
 btn.innerHTML='<p class="bar">'+title(i)+'<small>第 '+(n+1)+' 帧</small><strong class="push">'+val+'</strong></p><div><img src="'+art(c)+'" alt="回看'+title(i)+'的标注帧">'+overlay(c,n,kind,false)+'</div>';
 btn.onclick=()=>{tab('review');setMode('track');setLayer(kind);select(i)};
 return btn;
}
function gallery(){
 $('stills').replaceChildren(...clips.map((c,i)=>refCard(i,galleryLayer)));
}
function drawChart(){
 const canvas=$('chart'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const x=i=>i/(item.frames.length-1)*w;
 const y=v=>h-6-v*(h-12);
 ctx.clearRect(0,0,w,h);
 ctx.setLineDash([9,8]);ctx.strokeStyle='#768ca7';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,y(.5));ctx.lineTo(w,y(.5));ctx.stroke();ctx.setLineDash([]);
 function curve(list,color){
  ctx.beginPath();
  list.forEach((v,i)=>ctx[i?'lineTo':'moveTo'](x(i),y(v)));
  ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();
 }
 if(mode==='track'){
  curve(item.frames.map(f=>f.track[4]),'#54dfc3');
 }else{
  const series=k=>item.frames.map((_,i)=>item.samples[Math.floor(i/2)][k]);
  curve(series('tuned'),'#c29cff');curve(series('egc'),'#54dfc3');
 }
 $('marks').innerHTML='<span style="left:'+100*x(item.anchor)/w+'%"></span>';
 $('lineTitle').textContent=mode==='track'?'追踪分数':'原模型 EGC';
 $('timeline').title='分数范围 0 至 1，虚线为 0.50。拖动可逐帧查看。';
 $('ticks').innerHTML=Array.from({length:5},(_,k)=>'<span>'+((item.frames.length-1)*k/item.fps/4).toFixed(1)+' s</span>').join('');
}
function render(n){
 pointer=Math.max(0,Math.min(item.frames.length-1,n));
 const f=item.frames[pointer],t=pointer/item.fps,r=item.samples[Math.floor(pointer/2)];
 const anchor=pointer===item.anchor,tracking=mode==='track';
 $('time').innerHTML=secs(video.ended?dur(item):t)+' <b>/ '+secs(dur(item))+'</b>';
 $('seek').value=pointer;
 $('prev').disabled=pointer===0;$('next').disabled=pointer===item.frames.length-1;
 $('boxes').innerHTML=overlay(item,pointer,layer,true);
 $('site').textContent=tracking?title(index)+'  ·  '+(pointer+1)+' / '+item.frames.length:r.conf>=.70&&r.good?label(r.view):'视野待确认';
 $('quality').textContent=anchor?'人工标注帧':tracking?(layer==='raw'?'原始画面':layer==='det'?'检测框 '+f.det.length+' 个':'ByteTrack  ·  T'+f.track[5]):r.good?'画质通过':'画质未通过';
 $('score').textContent=(tracking?f.track[4]:r.egc).toFixed(3);
 $('extra').textContent=tracking?'':'微调 '+r.tuned.toFixed(3);
 if(!tracking){
  let count=0;
  for(const v of item.views){
   const yes=item.seen[v]<=(range==='now'?t:dur(item));
   const el=$(v);
   el.disabled=!yes;el.classList.toggle('hit',yes);
   el.classList.toggle('current',r.good&&r.conf>=.7&&r.view===v);
   count+=Number(yes);
  }
  $('nSeen').textContent=count;$('meter').style.width=count/22*100+'%';
  $('missing').textContent=(22-count)+' 个未确认';paintOrgan(r);
 }
}
function state(){
 const pause=video.paused;
 $('play').innerHTML=icon(pause?'play':'pause');
 $('play').setAttribute('aria-label',pause?'播放':'暂停');
}
function play(){
 video.play().catch(e=>{if(e.name!=='AbortError')error('视频无法播放，请确认已完整解压并使用支持 MP4 的浏览器。')});
}
function playlist(on){
 playingList=on;
 $('playlist').innerHTML=icon(on?'pause':'play')+(on?'结束连播':'连续播放');
 $('playingList').hidden=!on;
}
function pause(){
 playlist(false);video.pause();
}
function seek(n){
 pause();
 pending=Math.max(0,Math.min(n,item.frames.length-1));
 if(loaded)video.currentTime=pending/item.fps;
 render(pending);
}
function toggle(){
 if(!video.paused)pause();
 else{if(video.ended||pointer===item.frames.length-1)seek(0);play()}
}
function tick(_,metadata){
 if(!video.paused&&loaded&&!video.seeking){
  const t=metadata?metadata.mediaTime:video.currentTime;
  const n=Math.floor(t*item.fps+.0001);
  if(n!==pointer)render(n);
 }
 if(!video.paused)requestTick();
}
function requestTick(){
 if(video.requestVideoFrameCallback){
  if(frameRequest!==null)video.cancelVideoFrameCallback(frameRequest);
  frameRequest=video.requestVideoFrameCallback(tick);
 }else{
  cancelAnimationFrame(frameRequest);frameRequest=requestAnimationFrame(tick);
 }
}
video.onplaying=()=>{state();requestTick()};
video.onpause=state;
video.onseeked=()=>{
 if(loaded&&!video.seeking){
  render(Math.floor(video.currentTime*item.fps+.0001));
  if(!video.paused)requestTick();
 }
};
video.onended=()=>{
 if(playingList)select((index+1)%clips.length,true);
 else{state();render(item.frames.length-1)}
};
video.onerror=()=>{playlist(false);error('视频载入失败。请保留 videos 文件夹，并使用支持 H.264 的浏览器。')};
function select(i,auto=false){
 video.pause();playlist(auto);
 index=i;item=clips[i];loaded=false;pending=auto?0:item.anchor;
 $('error').hidden=true;
 $('current').textContent=title(i)+'  /  '+clips.length+' 段';
 $('counter').textContent=num(i)+' / '+num(clips.length-1);
 $('diou').textContent=item.detIoU.toFixed(3);$('tiou').textContent=item.trackIoU.toFixed(3);
 $('jump').textContent='标注帧 '+secs(item.anchor/item.fps);
 $('seek').max=item.frames.length-1;
 for(const [j,b] of [...$('bookmarks').children].entries()){
  b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',String(j===i));
 }
 for(const v of item.views)$(v).title=label(v)+(v in item.seen?' · '+secs(item.seen[v]):' · 未确认');
 video.poster=art(item);
 video.onloadedmetadata=()=>{
  loaded=true;
  video.currentTime=pending/item.fps;
  video.playbackRate=Number($('speed').value);
  if(playingList)play();
 };
 video.src='videos/'+item.name+'.mp4';
 video.load();
 resizeBoxes();drawChart();render(pending);state();
}
function setLayer(key){
 layer=key;highlight('layers',layer);render(pointer);
}
function setMode(key){
 mode=key;highlight('mode',mode);
 const tracking=mode==='track';
 $('verify').hidden=!tracking;$('anatomy').hidden=tracking;
 $('reviewNote').textContent=tracking?
  '四段均为定位命中示例，按 10 帧/秒回放。画面中的框只表示候选区域，不能据此诊断早癌。':
  '每秒抽样 5 帧。两条曲线为 ResNet-50 整帧分类分数，与病灶定位独立。仅统计所选片段的视野。';
 drawChart();render(pointer);
}
function anchor(){
 if(layer==='raw')setLayer('track');
 seek(item.anchor);
}
function prepare(){
 for(let i=0;i<6;i++){
  const row=document.createElement('div');row.className='slot';row.innerHTML='<span></span>';
  for(const v of item.views.filter(k=>Number(k[1])===i+1)){
   const b=document.createElement('button');b.id=b.textContent=v;
   b.onclick=()=>seek(Math.round(item.seen[v]*item.fps));row.append(b);
  }
  $('grid').append(row);
 }
 initOrgan();
 clips.forEach((c,i)=>{
  const b=document.createElement('button');b.className='clip';
  b.innerHTML='<img src="'+art(c)+'" alt=""><span>'+title(i)+'<time>'+dur(c).toFixed(1)+' 秒 · '+c.frames.length+' 帧</time></span><span class="push clipScore"><small>检测 IoU</small>'+c.detIoU.toFixed(3)+'</span><i>'+icon('play')+'</i>';
  b.onclick=()=>{select(i);if(innerWidth<960)$('player').scrollIntoView({block:'nearest'})};
  $('bookmarks').append(b);
 });
}
function summary(){
 return {
  clip:title(index),format:'10 fps 回放，原始帧率未知',durationSeconds:dur(item),
  frames:item.frames.length,referenceFrameNumber:item.anchor+1,referenceSeconds:item.anchor/item.fps,
  detectionIoU:item.detIoU,trackingIoU:item.trackIoU,
  goodSamples:item.samples.filter(s=>s.good).length, samples:item.samples.length,analysisHz:5,
  firstStableSeconds:item.seen,unconfirmed:item.views.filter(v=>!(v in item.seen)),
  source:'Zeng Ziyi, Images of gastric lesions v1, doi:10.6084/m9.figshare.33142637.v1, CC BY 4.0',
  note:'仅标注帧可验证病灶定位。预选片段仅供研究，禁止临床使用。'
 };
}
function quality(){
 const data=summary();
 const stats=[['视野已记录',Object.keys(item.seen).length+' / 22'],['画质通过',data.goodSamples+' / '+data.samples],['检测框 IoU',item.detIoU.toFixed(3)],['追踪框 IoU',item.trackIoU.toFixed(3)]];
 const group=zones.map((z,j)=>{
  const cells=item.views.filter(v=>Number(v[1])===j+1).map(v=>v in item.seen?
   '<button data-view="'+v+'">'+v+'<small>'+secs(item.seen[v])+'</small></button>':
   '<b>'+v+'<small>未确认</small></b>').join('');
  return '<div class="qcZone"><span>'+z+'</span>'+cells+'</div>';
 }).join('');
 $('summaryDoc').innerHTML='<div class="qcIntro">Gastrol AI &nbsp; / &nbsp; '+data.clip+' · '+data.durationSeconds.toFixed(1)+' 秒回放 · '+data.frames+' 帧 · 标注帧 '+secs(data.referenceSeconds)+'</div>'+
 '<div id="qcStats">'+stats.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'+
 '<div class="resultsGrid"><section class="panel"><h2>首次稳定记录</h2><div class="qcGrid">'+group+'</div><p class="caption">点击绿色视野回看该帧。未确认表示选段证据不足，不能据此判断完整检查漏查。</p></section><div id="qcFrame"></div></div>'+
 '<p class="note">青色实线为检测框，橙色虚线为人工标注。时间相对选段起点，按 10 帧/秒回放。'+data.note+'</p><p class="caption">'+data.source+'</p>';
 $('qcFrame').append(refCard(index,'det'));
 $('summaryDoc').querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
  tab('review');setMode('view');seek(Math.round(item.seen[b.dataset.view]*item.fps));
 });
}
function tab(which){
 if(which!=='review')pause();
 for(const key of ['review','gallery','qc','results']){
  $(key).hidden=key!==which;
  $(key+'Tab').classList.toggle('selected',key===which);
  $(key+'Tab').setAttribute('aria-pressed',String(key===which));
 }
 if(which==='qc')quality();
 if(which==='gallery')gallery();
 if(which==='review')resizeBoxes();
 window.scrollTo(0,0);
}
async function full(el){
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(el.classList.contains('large')){el.classList.remove('large');return}
 try{await el.requestFullscreen()}
 catch{if(el===$('player'))el.classList.toggle('large');else error('请使用浏览器全屏模式。')}
}
for(const id of ['review','results','qc','gallery'])$(id+'Tab').onclick=()=>tab(id);
$('compareBtn').onclick=()=>{galleryLayer=layer==='raw'?'det':layer;highlight('galleryLayer',galleryLayer);tab('gallery')};
$('print').onclick=()=>window.print();
window.addEventListener('beforeprint',quality);
$('export').onclick=()=>{
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob([JSON.stringify(summary(),null,2)],{type:'application/json'}));
 a.href=url;a.download='Gastrol-'+item.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('help').onclick=$('credits').onclick=()=>{pause();$('about').showModal()};
$('close').onclick=()=>$('about').close();
$('cinema').onclick=()=>full($('player'));$('expand').onclick=()=>full(document.documentElement);
$('speed').onchange=e=>video.playbackRate=+e.target.value;
$('playlist').onclick=()=>{if(playingList)pause();else select(0,true)};
$('stage').onclick=$('play').onclick=toggle;
$('prev').onclick=()=>seek(pointer-1);$('next').onclick=()=>seek(pointer+1);
$('mark').onclick=$('jump').onclick=anchor;
$('seek').oninput=e=>seek(+e.target.value);
document.onkeydown=e=>{
 if(e.key==='Escape')$('player').classList.remove('large');
 if($('review').hidden||$('about').open||e.ctrlKey||e.altKey||e.metaKey||['INPUT','SELECT'].includes(e.target.tagName))return;
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(pointer+(e.key==='ArrowLeft'?-1:1))}
};
bind('layers',setLayer);bind('mode',setMode);
bind('range',key=>{range=key;render(pointer)});
bind('galleryLayer',key=>{galleryLayer=key;gallery()});
highlight('range',range);highlight('layers',layer);highlight('galleryLayer',galleryLayer);
$('cohorts').querySelectorAll('button').forEach(b=>b.onclick=()=>renderReport(report,b.dataset.key));
prepare();
renderReport(report,'oof');
const initial=Number(query.get('clip'))-1;
select(Number.isInteger(initial)&&clips[initial]?initial:0);
setMode(query.get('mode')==='view'?'view':'track');
if(['qc','gallery','results'].includes(query.get('tab')))tab(query.get('tab'));
