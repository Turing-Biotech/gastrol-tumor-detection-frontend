'use strict';
const $=id=>document.getElementById(id);
const paths={
screen:'M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2M9 21h6M10 8l5 3-5 3z',
chart:'M4 19h16M6 15v-5m6 5V4m6 11V8',
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
flask:'M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
close:'M6 6l12 12M6 18L18 6',help:'M3 12a9 9 0 1018 0 9 9 0 10-18 0M9 9a3 3 0 115 2q-2 1-2 3m0 2.8v.2',
info:'M3 12a9 9 0 1018 0 9 9 0 10-18 0M12 11v5m0-8v.3',
bookmark:'M6 3h12v18l-6-4-6 4z',reset:'M4 10a8 8 0 118 10 8 8 0 01-7-4M4 4v6h6',
back:'M4 9a9 9 0 117 12 9 9 0 01-6-3M4 4v5h5M14 9h-4v3h2a2 2 0 110 4h-2',
forward:'M20 9a9 9 0 10-7 12 9 9 0 007-3M20 4v5h-5M14 9h-4v3h2a2 2 0 110 4h-2',
play:'M6 4l14 8-14 8z',pause:'M6 4h4v16H6zM14 4h4v16h-4z'
};
function icon(k){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
}
document.querySelectorAll('i[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const video=$('video'), fmt=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
const zones=['胃窦','胃体下部','胃体中上部','胃底贲门','胃体反转位','胃角'];
const walls={A:'前壁',P:'后壁',L:'小弯',G:'大弯'};
const label=v=>v==='OTHER'?'其他视野':zones[Number(v[1])-1]+' · '+walls[v[0]];
function error(msg){$('error').textContent=msg;$('error').hidden=false}
function initOrgan(){
 const outline='M56 5 C56 30 61 37 72 44 C106 9 145 54 140 108 C137 161 101 199 59 189 C36 184 30 165 15 174 L6 155 C34 137 44 162 65 143 Q83 121 74 95 C67 70 40 60 39 5';
 $('organ').innerHTML='<svg viewBox="0 0 155 208" role="img" aria-label="胃部区域及各视野覆盖示意"><defs><linearGradient id="tissue" x2="1" y2="1"><stop stop-color="#264658"/><stop offset="1" stop-color="#132939"/></linearGradient></defs><path d="'+outline+'" fill="url(#tissue)" stroke="#7696a7" stroke-width="2"/><path d="M72 44 Q82 56 75 64 M78 78 Q104 96 131 80 M76 114 Q101 131 133 128 M69 139 Q91 157 103 175 M45 152 L42 181" fill="none" stroke="#688796" stroke-dasharray="3 4"/><g id="regions"></g></svg>';
 const spots=[[49,172],[100,148],[119,102],[101,54],[89,81],[65,127]];
 $('regions').innerHTML=spots.map(([x,y],i)=>'<g id="zone'+(i+1)+'" transform="translate('+x+' '+y+')"><title>'+zones[i]+'</title><circle r="12"/><text text-anchor="middle" y="4.5">'+(i+1)+'</text></g>').join('');
 document.querySelectorAll('.slot>span').forEach((el,i)=>el.textContent=(i+1)+' '+zones[i]);
}
function paintOrgan(r){
 for(let i=1;i<=6;i++){
  const el=$('zone'+i),row=$('grid').children[i-1];if(!row)continue;
  const n=row.querySelectorAll('.hit').length;
  el.classList.toggle('hit',n>0);
  el.classList.toggle('current',!!r.good&&r.conf>=.7&&+r.view[1]===i);
  const note=zones[i-1]+' 已记录 '+n+' / '+(i>4?3:4)+' 个视野';
  if(el.firstChild.textContent!==note)el.firstChild.textContent=note;
 }
}
function renderReport(r,key){
 const m=r[key],cm=m.confusion,labels=r.labels,percent=n=>(100*n).toFixed(1)+'%',sum=row=>row.reduce((a,b)=>a+b,0);
 $('cohorts').querySelectorAll('button').forEach(b=>b.classList.toggle('active',key===b.dataset.key));
 $('cohortHint').textContent=key==='oof'?'每个病例仅计入一次折外预测':key==='pilot'?'原小样本分类头 · 130 例':'全量微调模型 · 130 例';
 $('stats').innerHTML=[['评估病例',m.n],['四分类准确率',percent(m.accuracy)],['宏平均 F1',m.macro_f1.toFixed(3)],['早癌召回率',percent(m.egc_recall)]].map(([n,v])=>'<div>'+n+'<strong>'+v+'</strong></div>').join('');
 $('matrix').innerHTML='<table><thead><tr><th>真实 ＼ 预测</th>'+labels.map(l=>'<th>'+l+'</th>').join('')+'</tr></thead><tbody>'+cm.map((row,i)=>'<tr><th>'+labels[i]+'</th>'+row.map((v,j)=>'<td style="background:rgba('+(i===j?'35,177,150,':'213,125,53,')+(.065+.55*v/sum(row))+')">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 $('matrixNote').textContent=sum(cm[0])+' 个早癌病例中，'+cm[0][0]+' 个分类正确，'+cm[0][1]+' 个被归为 HGIN。';
 $('classes').innerHTML=cm.map((row,i)=>{
  const rate=row[i]/sum(row);
  return '<div class="bar"><span>'+labels[i]+'</span><div class="meter"><div style="width:'+100*rate+'%"></div></div><small>'+row[i]+' / '+sum(row)+'</small><b>'+percent(rate)+'</b></div>';
 }).join('');
 const c=r.coverage;
 $('compare').innerHTML='<table><tr><th>模型</th><th>静帧宏 F1</th><th>短序列宏 F1</th><th>记录命中率</th></tr>'+['base','model'].map((k,i)=>{
  const n=c[i?'fused':'base'].hits;
  return '<tr><th>'+(i?'融合模型':'原模型')+'</th><td>'+r.anatomy.image[k].toFixed(3)+'</td><td>'+r.anatomy.sequence[k].toFixed(3)+'</td><td>'+percent(n/c.clips)+' ('+n+'/'+c.clips+')</td></tr>';
 }).join('')+'</table>';
}
