const $=(s,r=document)=>r.querySelector(s), esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// ---- Exam pattern (edit here to change the paper format) ----
const SECTIONS=[
 {id:"A",label:"Section A: Short Answer",n:5,attempt:4,marks:5,words:100,tip:"2-4 sentences: define it, give one key point, add one example."},
 {id:"B",label:"Section B: Medium Answer",n:5,attempt:4,marks:15,words:400,tip:"Introduction (3 lines), 4-5 clear points each with a line of explanation, one example, short conclusion."},
 {id:"C",label:"Section C: Long Answer",n:3,attempt:1,marks:20,words:800,tip:"Introduction, background, 6-8 headed points with examples, a critical view, conclusion."}];
const LEVELS={easy:"Easy",moderate:"Moderate",hard:"Hard"};
const T={A:{easy:n=>`Define ${n}.`,moderate:n=>`Write a short note on ${n}.`,hard:n=>`Briefly explain the significance of ${n}.`},
 B:{easy:n=>`Explain ${n}.`,moderate:n=>`Discuss ${n} with suitable examples.`,hard:n=>`Analyse ${n} and comment on its relevance today.`},
 C:{easy:n=>`Describe ${n} in detail.`,moderate:n=>`Discuss ${n} in detail with examples and explain its importance.`,hard:(a,b)=>`Critically examine ${a} in relation to ${b}.`}};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let S={sub:null,level:"moderate",paper:null,result:false};

// ---- Paper generation ----
function makePaper(sub,level){
  const used=new Set(), pick=(u)=>{const t=shuffle(sub.units[u].topics).find(t=>!used.has(t.n))||sub.units[u].topics[0];used.add(t.n);return t};
  const qs=[];
  SECTIONS.forEach(sec=>{
    const units=shuffle([0,1,2,3,4]).slice(0,sec.n); if(sec.n>5)units.push(0);
    units.forEach(u=>{
      let topics=[pick(u)], text;
      if(sec.id==="C"&&level==="hard"){topics.push(pick(u));text=T.C.hard(topics[0].n,topics[1].n)}
      else text=T[sec.id][level](topics[0].n);
      qs.push({sec:sec.id,text,topics,unit:sub.units[u].t,ans:"",show:false});
    });
  });
  return {sub:sub.id,level,qs,date:new Date().toLocaleDateString()};
}

// ---- Intent based evaluation ----
const STOP=new Set("the a an and or of to in on for with is are was were be by as at it its this that these those from into than then also can may such which who whom their there have has had not but if so do does did about over under more most very".split(" "));
const stem=w=>w.length>5?w.slice(0,5):w.replace(/(s|es)$/,"");
const words=t=>(t.toLowerCase().match(/[a-z0-9\u0900-\u097f]+/g)||[]);
const content=t=>words(t).filter(w=>!STOP.has(w)&&w.length>2);
function lev1(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++}else{if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}}return d+(a.length-i)+(b.length-j)<=1}
function hit(w,set,arr){const s=stem(w);if(set.has(s))return true;return w.length>=6&&arr.some(x=>lev1(stem(x),s))}
function evaluate(q,sec){
  const ans=q.ans.trim(), wc=words(ans).length, aw=content(ans), set=new Set(aw.map(stem));
  const facts=q.topics.flatMap(t=>t.facts), got=[],miss=[]; let cov=0;
  facts.forEach(f=>{const c=content(f), r=c.filter(w=>hit(w,set,aw)).length/(c.length||1), sc=Math.min(1,r/0.55); cov+=sc; (sc>=.5?got:miss).push(f)});
  cov/=facts.length;
  const tw=content(q.topics.map(t=>t.n).join(" ")), mention=tw.filter(w=>hit(w,set,aw)).length/(tw.length||1);
  const intent=wc<3?0:Math.min(1,(0.9*cov+0.1*mention)/0.7);   // covering ~70% of key ideas earns full marks
  const shortfall=Math.max(0,1-wc/sec.words), penalty=Math.min(0.1,shortfall*0.1); // length costs at most 10%
  const marks=Math.round(intent*(1-penalty)*sec.marks*2)/2;
  return {marks,wc,got,miss,penalty:Math.round(penalty*sec.marks*2)/2,mention};
}

// ---- Example answers ----
const cap=s=>s[0].toUpperCase()+s.slice(1);
function example(q,sec){
  const t=q.topics, f=t.flatMap(x=>x.facts), n=t.map(x=>x.n).join(" and ");
  if(sec.id==="A")return `<p><b>${esc(n)}:</b> ${f.slice(0,3).map(x=>esc(cap(x))+".").join(" ")}</p><p class="muted">Add one real example from Indian media or society if you can.</p>`;
  const ps=f.map(x=>`<li>${esc(cap(x))}. <span class="muted">(Expand this with a line of explanation and an example.)</span></li>`).join("");
  return `<p><b>Introduction:</b> Begin by introducing <i>${esc(n)}</i> in two or three lines and say why it matters for media students.</p><p><b>Main points:</b></p><ul>${ps}</ul><p><b>Conclusion:</b> Sum up in 2-3 lines${sec.id==="C"?", with your own critical view":""}.</p>`;
}

// ---- UI ----
function home(){S.paper=null;$("#app").innerHTML=`<h2>Choose your paper</h2><p class="muted">Semester III · MAJMC · Shri Ram College, Muzaffarnagar</p><div class="grid">${SUBJECTS.map(s=>`<button class="card" data-s="${s.id}"><small>${s.code}</small><b>${s.name}</b><span class="muted">${s.units.length} units · ${s.units.reduce((a,u)=>a+u.topics.length,0)} topics</span></button>`).join("")}</div>`;
  document.querySelectorAll(".card").forEach(b=>b.onclick=()=>subject(b.dataset.s));}
function subject(id){S.sub=SUBJECTS.find(s=>s.id===id);const s=S.sub;
  $("#app").innerHTML=`<button class="link" id="back">&larr; All subjects</button><h2>${s.name}</h2><p class="muted">${s.code} · 100 marks</p>
  <div class="box"><b>Difficulty</b><div class="seg">${Object.entries(LEVELS).map(([k,v])=>`<button data-l="${k}" class="${k===S.level?"on":""}">${v}</button>`).join("")}</div>
  <p class="muted">A: answer 4 of 5 × 5 marks · B: answer 4 of 5 × 15 marks · C: answer 1 of 3 × 20 marks = 100</p><button class="primary" id="gen">Generate question paper</button></div>
  <h3>Syllabus</h3>${s.units.map(u=>`<details><summary>${u.t}</summary><ul>${u.topics.map(t=>`<li>${esc(t.n)}</li>`).join("")}</ul></details>`).join("")}`;
  $("#back").onclick=home;$("#gen").onclick=()=>{S.paper=makePaper(s,S.level);S.result=false;paper()};
  document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{S.level=b.dataset.l;subject(id)});}
function paper(){const P=S.paper,sub=S.sub;
  let h=`<button class="link" id="back">&larr; Back</button><h2>${sub.name}</h2><p class="muted">${LEVELS[P.level]} paper · Max marks 100 · ${P.date}</p><div class="actions"><button id="new">New paper</button><button id="print">Print</button></div>`;
  SECTIONS.forEach(sec=>{h+=`<h3>${sec.label}</h3><p class="muted">Attempt any ${sec.attempt} of ${sec.n} · ${sec.marks} marks each · about ${sec.words} words</p>`;
    P.qs.forEach((q,i)=>{if(q.sec!==sec.id)return;const k=P.qs.filter((x,j)=>x.sec===sec.id&&j<=i).length;
      h+=`<div class="q"><p><b>Q${sec.id}${k}.</b> ${esc(q.text)} <span class="tag">${sec.marks}</span></p>
      <textarea data-i="${i}" placeholder="Write your answer here (about ${sec.words} words)...">${esc(q.ans)}</textarea>
      <div class="muted"><span id="wc${i}">${words(q.ans).length}</span> / ${sec.words} words · <button class="link" data-h="${i}">${q.show?"Hide":"Show"} how to write &amp; example</button></div>
      <div class="help ${q.show?"":"hide"}" id="h${i}"><p><b>How to write:</b> ${sec.tip}</p>${example(q,sec)}</div>${S.result?feedback(q,sec,i):""}</div>`})});
  h+=`<div class="box"><button class="primary" id="sub">Evaluate my answers</button></div><div id="res"></div>`;
  $("#app").innerHTML=h;
  $("#back").onclick=()=>subject(sub.id);$("#new").onclick=()=>{S.paper=makePaper(sub,P.level);S.result=false;paper()};$("#print").onclick=()=>window.print();
  document.querySelectorAll("textarea").forEach(t=>t.oninput=()=>{const i=t.dataset.i;P.qs[i].ans=t.value;$("#wc"+i).textContent=words(t.value).length});
  document.querySelectorAll("[data-h]").forEach(b=>b.onclick=()=>{const q=P.qs[b.dataset.h];q.show=!q.show;$("#h"+b.dataset.h).classList.toggle("hide");b.textContent=(q.show?"Hide":"Show")+" how to write & example"});
  $("#sub").onclick=()=>{S.result=true;const y=scrollY;paper();summary();scrollTo(0,y)};
  if(S.result)summary();}
function feedback(q,sec,i){if(!q.ans.trim())return"";const r=q.r=evaluate(q,sec);
  return `<div class="fb"><b>${r.marks} / ${sec.marks}</b> · ${r.wc} words${r.penalty?` (length deduction only ${r.penalty})`:""}
  ${r.got.length?`<p>&#10003; <b>Ideas you covered:</b> ${r.got.map(x=>esc(cap(x))).join("; ")}.</p>`:""}
  ${r.miss.length?`<p>&#9888; <b>Ideas to add:</b> ${r.miss.map(x=>esc(cap(x))).join("; ")}.</p>`:""}</div>`}
function summary(){const P=S.paper;let tot=0,rows="";
  SECTIONS.forEach(sec=>{const sc=P.qs.filter(q=>q.sec===sec.id&&q.ans.trim()).map(q=>q.r?q.r.marks:evaluate(q,sec).marks).sort((a,b)=>b-a).slice(0,sec.attempt);
    const m=sc.reduce((a,b)=>a+b,0);tot+=m;rows+=`<tr><td>${sec.label}</td><td>${m} / ${sec.attempt*sec.marks}</td></tr>`});
  $("#res").innerHTML=`<div class="box"><h3>Your score: ${tot} / 100</h3><table>${rows}</table><p class="muted">Only your best ${"4 / 4 / 1"} answers per section count. Marks are an estimate based on ideas covered, not an examiner's verdict. Use the "ideas to add" lists to improve.</p></div>`;
  $("#res").scrollIntoView({behavior:"smooth"})}
home();
