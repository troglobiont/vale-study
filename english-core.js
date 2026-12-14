(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./english-practice.js'):root.ValePractice,common?require('./english-workbook.js'):root.ValeEnglishWorkbook);if(typeof module==='object'&&module.exports)module.exports=api;else root.ValeEnglishCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(P,W){
'use strict';
const DAY=86400000,INTERVALS=[1,3,7,14,30];
const fresh=()=>({schemaVersion:1,records:{},customWords:[],session:null,workbook:W?.normalise(),...P.fresh()});
function audioURL(raw){
 if(!String(raw||'').trim())return '';
 try{const u=new URL(String(raw).trim());return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
function searchKey(value){return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f’'‘`]/g,'').toLocaleLowerCase().trim();}
function validWord(w){return w&&typeof w.id==='string'&&/^custom-[\w-]+$/.test(w.id)&&typeof w.en==='string'&&w.en.trim().length>0&&w.en.length<=80&&typeof w.ru==='string'&&w.ru.trim().length>0&&w.ru.length<=160&&typeof w.sr==='string'&&w.sr.length<=160&&audioURL(w.audio)!==null;}
function normalise(input){
 const out=fresh();if(!input||input.schemaVersion!==1)return out;
 if(input.records&&typeof input.records==='object'&&!Array.isArray(input.records)){
  for(const [id,r] of Object.entries(input.records))if(r&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=5&&Number.isFinite(r.due)&&r.due>=0&&Number.isInteger(r.reviews)&&r.reviews>0)out.records[id]={stage:r.stage,due:r.due,reviews:r.reviews,last:Number.isFinite(r.last)?r.last:0};
 }
 const seen=new Set();
 if(Array.isArray(input.customWords))out.customWords=input.customWords.filter(w=>validWord(w)&&!seen.has(w.id)&&seen.add(w.id)).slice(0,300).map(w=>({...w,unit:'custom',audio:audioURL(w.audio)}));
 for(const w of out.customWords) {
  if(w.variantOf===w.id||!out.customWords.some(base=>base.id===w.variantOf&&!base.variantOf))delete w.variantOf;
 }
 out.workbook=W?.normalise(input.workbook);
 const s=input.session;
 if(s&&Array.isArray(s.ids)&&s.ids.length<=12&&s.ids.every(id=>typeof id==='string')&&new Set(s.ids).size===s.ids.length&&Number.isInteger(s.index)&&s.index>=0&&s.index<=s.ids.length)out.session={ids:s.ids,index:s.index,revealed:s.revealed===true,scope:typeof s.scope==='string'?s.scope:'all'};
 Object.assign(out,P.normalise(input));
 return out;
}
function saveCustomWords(state, currentId, entries, makeId = () => 'custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9)){
 const saved=state.customWords;
 const existing=currentId?saved.find(word=>word.id===currentId&&!word.variantOf):null;
 if(currentId&&!existing)return {error:'invalid'};
 const linked=existing?saved.find(word=>word.variantOf===existing.id):null;
 const rootId=existing?.id||makeId();
 const clean=(entry,id)=>{
  const field=name=>String(entry?.[name]||'').trim();
  return {id,unit:'custom',en:field('en'),ru:field('ru'),sr:field('sr'),audio:audioURL(field('audio'))};
 };
 const single=clean(entries.single,rootId);
 const plural=clean(entries.plural,linked?.id||rootId+'-plural');
 const hasPlural=Boolean(plural.en||plural.ru||plural.sr||linked);
 if(!validWord(single)||single.audio===null)return {error:'invalid'};
 if(hasPlural&&!validWord(plural))return {error:'pluralInvalid'};
 const edited=new Set([existing?.id,linked?.id]);
 const other=saved.filter(w=>!edited.has(w.id));
 const key=value=>value.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 if(hasPlural)single.form='singular';
 const newWords=hasPlural?[single,{...plural,form:'plural',variantOf:single.id}]:[single];
 const names=new Set(other.map(w=>key(w.en))),ids=new Set(other.map(w=>w.id));
 for(const word of newWords){
  const name=key(word.en);
  if(names.has(name)||ids.has(word.id))return {error:'duplicate'};
  ids.add(word.id);
 }
 if(other.length+newWords.length>300)return {error:'limit'};
 const replacements=new Map(newWords.map(word=>[word.id,word]));
 const customWords=saved.map(word=>replacements.get(word.id)||word);
 if(!existing)customWords.push(single);
 if(hasPlural&&!linked){
  customWords.splice(customWords.findIndex(word=>word.id===single.id)+1,0,newWords[1]);
 }
 return {state:{...state,customWords}};
}
function inScope(w,scope){return scope==='all'||String(w.unit)===String(scope);}
function stats(words,state,now=Date.now()){
 const s={total:words.length,new:0,due:0,later:0,learned:0};
 for(const w of words){const r=state.records[w.id];if(!r)s.new++;else {if(r.due<=now)s.due++;else s.later++;if(r.stage>=3)s.learned++;}}
 return s;
}
function progress(words,state,now=Date.now()){
 const result={...stats(words,state,now),seen:0,reviews:0};
 for(const w of words){const r=state.records[w.id];if(r){result.seen++;result.reviews+=r.reviews;}}
 return result;
}
function queue(words,state,scope='all',now=Date.now(),limit=8){
 const selected=words.filter(w=>inScope(w,scope));
 const due=selected.filter(w=>state.records[w.id]?.due<=now).sort((a,b)=>state.records[a.id].due-state.records[b.id].due);
 const unseen=selected.filter(w=>!state.records[w.id]);
 return [...due,...unseen].slice(0,Math.max(1,Math.min(12,limit))).map(w=>w.id);
}
function schedule(record,rating,now=Date.now()){
 if(!['again','hard','know'].includes(rating)||!Number.isFinite(now)||now<0)throw Error('Invalid review');
 const old=record||{stage:0,reviews:0};
 const stage=rating==='again'?0:rating==='hard'?Math.max(0,old.stage-1):Math.min(5,old.stage+1);
 const delay=rating==='again'?600000:rating==='hard'?DAY:INTERVALS[Math.max(0,stage-1)]*DAY;
 return {stage,due:now+delay,reviews:old.reviews+1,last:now};
}
function rate(state,words,rating,now=Date.now()){
 const s=state.session;if(!s||!s.revealed||s.index>=s.ids.length)return null;
 const id=s.ids[s.index];if(!words.some(w=>w.id===id))return null;
 return {...state,records:{...state.records,[id]:schedule(state.records[id],rating,now)},session:{...s,index:s.index+1,revealed:false}};
}
return {DAY,INTERVALS,fresh,normalise,audioURL,searchKey,validWord,saveCustomWords,inScope,stats,progress,queue,schedule,rate};
});
