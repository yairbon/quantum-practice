// Guides, formula sheet, quick drill and the exam simulation. Every screen gets the shared context from app.js.
import {COURSE} from './course.js';
import * as S from './store.js';
import {rich,md,esc,fitMath} from './math.js';
const HEB='אבגדהו';
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- the course path and the guides ---------- */
/** Week label. Weeks with no homework sheet are marked as estimated. */
export const wk=x=>`שבוע ${x.week}${x.est?' (משוער)':''}`;
export const PRI={high:'חשיבות גבוהה',medium:'חשיבות בינונית',low:'חשיבות נמוכה'};const pri=t=>`<span class="pri ${t.frequency}">${PRI[t.frequency]}</span>`;
const often=(c,t)=>{const N=c.topics.exams.length;return !N?'אין בחינות בחומרים':t.exam_count?`הופיע ב־${t.exam_count} מתוך ${N} בחינות`:`לא הופיע ב־${N} הבחינות שנסרקו`};
const done=t=>!!S.state().path[t.id]?.done;
/** The first topic that was not marked as studied, in the order of the course. */
export const nextTopic=c=>c.topics.topics.find(t=>!done(t));
/** Week of the running semester, or 0 outside it. */
export const thisWeek=(c,now=Date.now())=>{const n=Math.floor((now-new Date(c.topics.start+'T00:00'))/6048e5)+1;return n>=1&&n<=COURSE.weeks?n:0};
export const guideHTML=(c,id)=>{const t=c.TD[id],g=c.G.guides[id];if(!g)return '';const n=c.qs.filter(q=>q.topics.includes(id)).length,th=c.G.theorems.filter(x=>x.topics.includes(id));
  return `<div class="meta"><span>${wk(t)}</span>${pri(t)}<span>${often(c,t)}</span></div><div class="imp box"><b>בבחינות</b><p>${rich(g.imp)}</p></div><p class="lead box">${rich(g.idea)}</p>
  ${g.see.length?`<h3>מתי זה רלוונטי</h3><ul class="box">${g.see.map(x=>`<li>${rich(x)}</li>`).join('')}</ul>`:''}
  ${g.lists.map(([h,l])=>`<h3>${rich(h||'איך פותרים')}</h3><ol class="recipe box">${l.map(x=>`<li>${rich(x)}</li>`).join('')}</ol>`).join('')}
  ${g.rest.map(x=>md(x)).join('')}
  <h3>איפה טועים</h3><ul class="pits box">${g.pit.map(x=>`<li>${rich(x)}</li>`).join('')}</ul>
  ${th.length?`<h3>המשפטים והנוסחאות</h3>${th.map(thmHTML).join('')}`:''}
  ${g.sec?`<p class="mute">בחומרי הקורס: ${esc(g.sec)}.</p>`:''}
  <div class="row">${n?`<button class="btn" data-topic="${id}">תרגול הנושא (${n})</button>`:''}</div><p class="mute">המדריך נכתב על ידי Claude לפי חומרי הקורס.</p>`};
export function guide(c,id){
  const t=c.TD[id];if(!t)return learn(c,'path');const T=c.topics.topics,i=T.indexOf(t),nx=T[i+1],pv=T[i-1],d=done(t);
  c.view.className='';
  c.view.innerHTML=`<div class="row sp"><span class="mute">נושא ${i+1} מתוך ${T.length}</span><a class="btn text" href="#/path">למסלול הקורס</a></div><h1>${esc(t.name)}</h1><section class="panel ${c.side(t.archetype)}">${guideHTML(c,id)}</section>
  <div class="row sp move">${pv?`<a class="btn text" href="#/guide/${pv.id}">הקודם: ${esc(pv.name)}</a>`:'<span></span>'}${d?'<button class="btn text" data-undo>ביטול הסימון</button>':nx?`<a class="btn text" href="#/guide/${nx.id}">לדלג</a>`:''}</div>
  <div class="go">${d&&nx?`<a class="btn main" href="#/guide/${nx.id}">הבא: ${esc(nx.name)}</a>`:d?'<a class="btn main" href="#/path">למסלול הקורס</a>':`<button class="btn main" data-done>${nx?`למדתי. הבא: ${esc(nx.name)}`:'למדתי, סוף המסלול'}</button>`}</div>`;
  c.view.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.topic)c.topic(b.dataset.topic);else if('done' in b.dataset){S.setPath(id,true);location.hash=nx?'#/guide/'+nx.id:'#/path'}else if('undo' in b.dataset){S.setPath(id,false);guide(c,id);fitMath(c.view)}};
  for(const x of c.view.querySelectorAll('details'))x.ontoggle=()=>fitMath(x);
}
function pathHTML(c){
  const T=c.topics.topics,n=T.filter(done).length,nx=nextTopic(c),now=thisWeek(c),P=S.state().progress;
  const mark=q=>P[q.id]?`<span class="st ${P[q.id].last==='good'?'ok':'half'}">${P[q.id].last==='good'?'נפתר':'לחזור'}</span>`:'';
  const ask=q=>`<li><button class="qlink" data-q="${q.id}"><span>${rich(q.title)}<small>${esc(q.source.label)}</small></span>${mark(q)}</button></li>`;
  const kind={homework:0,tutorial:1,exam:2,interactive:3,book:4},inWeek=w=>c.qs.filter(q=>q.week===w).sort((a,b)=>kind[a.source.type]-kind[b.source.type]||a.id.localeCompare(b.id,'en',{numeric:true}));
  const row=t=>`<li class="${done(t)?'on':t===nx?'cur':''}"><a href="#/guide/${t.id}"><h3>${esc(t.name)}</h3><div class="meta">${pri(t)}<span>${often(c,t)}</span></div></a></li>`;
  return `<p>הקורס לפי שבועות הסילבוס, משבוע 1 עד ${COURSE.weeks}. בכל שבוע: מה המטרה, מה לקרוא, אילו נושאים ושאלות, ועל מה לחזור.</p>
  <section class="focal"><h2>${!nx?'עברת על כל הנושאים':n?'הנושא הבא':'מתחילים כאן'}</h2>${nx?`<h3>${esc(nx.name)}</h3><p class="mute">${wk(nx)}. ${often(c,nx)}.</p>`:'<p>עכשיו כדאי לתרגל בחינות שלמות ולחזור על מה שלא יצא.</p>'}<div class="track thin" role="img" aria-label="${n} מתוך ${T.length} נושאים"><i style="width:${n/T.length*100}%"></i></div><p class="mute">${n} מתוך ${T.length} נושאים</p>${nx?`<a class="btn main" href="#/guide/${nx.id}">${n?'להמשיך':'להתחיל'}</a>`:'<a class="btn main" href="#/exam">לבחינות</a>'}</section>
  ${c.G.weeks.map(w=>{const l=w.topics.map(i=>c.TD[i]).filter(Boolean),W=inWeek(w.w),th=c.G.theorems.filter(x=>w.theorems.includes(x.id)),rv=w.review.map(i=>c.byId[i]).filter(Boolean),all=l.length&&l.every(done);
    return `<details class="week" data-w="${w.w}" ${openW.get(w.w)??(now?w.w===now:nx?.week===w.w)?'open':''}><summary><span class="no ${all?'on':''}">${all?'✓':w.w}</span><span><b>${esc(w.name)}</b><small>שבוע ${w.w}${w.w===now?', השבוע בקורס':''}</small></span></summary>
     <div><p class="box"><b>המטרה:</b> ${rich(w.goal)}</p><p class="box mute">${rich(w.read)}</p><h4>הנושאים</h4><ol class="topics">${l.map(row).join('')}</ol>${W.length?`<details class="wq"><summary>${W.length===1?'שאלה אחת':`${W.length} שאלות`} לשבוע הזה</summary><ol>${W.map(ask).join('')}</ol></details><button class="btn main" data-week="${w.w}">לתרגל את השבוע</button>`:''}${rv.length?`<details class="wq"><summary>לחזרה מהשבועות הקודמים (${rv.length})</summary><ol>${rv.map(ask).join('')}</ol></details>`:''}${th.length?`<h4>משפטים ונוסחאות של השבוע</h4>${th.map(thmHTML).join('')}`:''}</div></details>`}).join('')}
  <p class="mute">${esc(c.topics.weeks_note)}</p>`;
}
const SHEET={2027:['בדף הנוסחאות','insheet'],old:['רק בדף הישן','nosheet'],partial:['בדף רק חלקית','nosheet'],no:['לא בדף הנוסחאות','nosheet']};
const tag=x=>{const [l,k]=SHEET[x.sheet]||SHEET.no;return `<span class="${k}">${l}</span>`};
export const sheetHTML=c=>`<div class="sheet"><p class="mute">זה לא דף הנוסחאות הרשמי. כאן המשפטים והנוסחאות של הקורס, מחולקים לפי מה שמופיע בדף (מהדורת 2027) ומה שצריך לזכור. בבחינה קובע הדף שמצורף לטופס.</p>${[['no','לא בדף, צריך לזכור'],['partial','בדף רק חלקית'],['old','רק בדף הישן'],['2027','בדף הנוסחאות']].map(([k,h])=>{const l=c.G.theorems.filter(x=>String(x.sheet)===k);return l.length?`<section class="panel"><h2>${h} (${l.length})</h2>${l.map(thmHTML).join('')}</section>`:''}).join('')}</div>`;
const thmHTML=x=>`<details class="thm"><summary><span>${rich(x.name)}</span><small>${tag(x)}</small></summary><div class="box">${md(x.say)}</div><h4>מתי משתמשים</h4><p class="box">${rich(x.when)}</p>${x.cases.length?`<h4>לפי המקרה</h4><dl>${x.cases.map(([a,b])=>`<dt class="box">${rich(a)}</dt><dd class="box">${rich(b||'')}</dd>`).join('')}</dl>`:''}<h4>זהירות</h4><p class="box">${rich(x.pit)}</p>${x.src?`<p class="mute">בחומרי הקורס: ${esc(x.src)}.</p>`:''}</details>`;
let tab='path';const openW=new Map();
/** #/path always opens the path; #/sheet returns to the tab that was open. */
export function learn(c,to){
  if(to)tab=to;c.view.className='wide';
  const body={path:()=>pathHTML(c),
    clues:()=>`<p>מה שכתוב בנוסח השאלה, ולידו הכלי שפותח אותה. לחיצה פותחת את המדריך. הטבלה נכתבה על ידי Claude לפי הפתרונות.</p><div class="clues">${c.G.clues.map(([a,b,t])=>`<a href="#/guide/${t}"><span class="box">${rich(a)}</span><span class="box"><b>${rich(b)}</b><small>${wk(c.TD[t])}</small></span></a>`).join('')}</div>`,
    thms:()=>`<p>כל המשפטים לפי סדר הקורס. <a href="#/drill">לתרגול בזק</a></p>${c.G.weeks.map(w=>{const l=c.G.theorems.filter(x=>x.week===w.w);return l.length?`<section class="panel"><h2>שבוע ${w.w}: ${esc(w.name)}</h2>${l.map(thmHTML).join('')}</section>`:''}).join('')}`,
    sheet:()=>sheetHTML(c)}[tab]();
  c.view.innerHTML=`<h1>לימוד</h1><div class="seg wideseg">${[['path','מסלול'],['thms','משפטים'],['clues','איזה כלי'],['sheet','מה בדף']].map(([k,n])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${n}</button>`).join('')}</div>${body}`;
  c.view.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.tab){tab=d.tab;learn(c);fitMath(c.view);c.view.querySelector(`[data-tab="${tab}"]`).focus({preventScroll:true})}
    else if(d.week||d.q){const w=+d.week||c.byId[d.q].week,ids=c.qs.filter(q=>q.week===w).map(q=>q.id),P=S.state().progress;c.start(d.q?[d.q,...ids.filter(i=>i!==d.q&&!P[i])]:[...ids].sort((x,y)=>!!P[x]-!!P[y]),`שבוע ${w}`)}};
  for(const t of c.view.querySelectorAll('details'))t.ontoggle=()=>{if(t.dataset.w)openW.set(+t.dataset.w,t.open);fitMath(t)};
}

/** The three ways to practise share one switch. */
export const modes=k=>`<nav class="seg wideseg modes" aria-label="סוג התרגול">${[['practice','שאלות'],['drill','בזק'],['exam','בחינה מלאה']].filter(([h])=>h!=='exam'||COURSE.exams).map(([h,n])=>`<a href="#/${h}" ${h===k?'aria-current="page"':''}>${n}</a>`).join('')}</nav>`;

/** The material behind a question: the idea in words, the topic and the theorems. Nothing here is the solution. */
export function intuition(c,q){
  const G=c.G.guides,[id,...more]=q.topics,t=c.TD[id],th=(q.theorems||[]).map(i=>c.G.theorems.find(x=>x.id===i)).filter(Boolean);
  return `<div class="intu"><section class="panel ${c.side(t.archetype)}"><h3>במילים פשוטות</h3><div class="lead box">${md(q.intuition)}</div></section>
  <section class="panel"><p class="mute">הנושא, ${wk(t)}</p><h3>${esc(t.name)}</h3><p class="box">${rich(G[id].idea)}</p></section>
  ${more.length?`<h3>עוד נושאים שנכנסים כאן</h3>${more.map(i=>`<details class="thm"><summary><span>${esc(c.TD[i].name)}</span><small>${wk(c.TD[i])}</small></summary><p class="box">${rich(G[i].idea)}</p></details>`).join('')}`:''}
  ${th.length?`<h3>${th.length>1?'המשפטים שקשורים':'המשפט שקשור'}</h3>${th.map(thmHTML).join('')}`:''}
  <div class="row"><a class="btn" href="#/guide/${id}">למדריך המלא</a></div><p class="mute">ההסבר נכתב על ידי Claude.</p></div>`;
}
// Drill items: the idea of a topic in plain words.
const idea=(c,id)=>`<div class="intu"><section class="panel ${c.side(c.TD[id].archetype)}"><p class="mute">הנושא, ${wk(c.TD[id])}</p><h3>${esc(c.TD[id].name)}</h3><p class="lead box">${rich(c.G.guides[id].idea)}</p></section></div>`;
const INT='<button class="btn text" data-why>אינטואיציה</button>';

/** The hints that were asked for, and a button for the next one. */
export const hintBox=(l,n)=>`<div class="hints">${l.slice(0,n).map((h,i)=>`<div class="hint box" tabindex="-1"><b>רמז${l.length>1?` ${i+1}`:''}</b><p>${rich(h)}</p></div>`).join('')}${n<l.length?`<button class="btn text" data-hint>${!n?l.length>1?`רמז (1 מתוך ${l.length})`:'רמז':'עוד רמז'}</button>`:''}</div>`;

/* ---------- quick drill ---------- */
let D=null;
export function drill(c){
  c.view.className='';
  if(!c.qs.length){c.view.innerHTML=`<h1>תרגול</h1>${modes('drill')}${c.noPack()}`;c.view.onclick=e=>{const a=e.target.closest('[data-a]');a&&c.act(a.dataset.a)};return}
  if(!D){
    c.view.innerHTML=`<h1>תרגול</h1>${modes('drill')}<div class="kinds">${[['tool','איזה כלי פותח?','עשר שאלות קצרות: מזהים רמז בנוסח ובוחרים את הכלי. בלי לחשב.'],['thm','לפי המקרה','שם המשפט ומקרה מסוים. אומרים מה מתקבל, ומגלים.'],['cards','מה צריך לזכור','נוסחאות שלא נמצאות בדף הנוסחאות, או נמצאות בו רק חלקית. מה שלא ידעתם חוזר ראשון.'],['hw','שאלת שיעורי בית','בתרגול 1 נאמר שבבחינה שאלה של 20% מתוך שיעורי הבית. שאלה אחת מתרגילי הבית, קודם כאלה שעוד לא פתרתם.']].map(([k,h,p])=>`<button data-d="${k}"><b>${h}</b><span>${p}</span></button>`).join('')}</div>`;
  }else if(D.k==='cards'||D.k==='thm'){
    const x=D.l[D.i];if(!x)return end(c);
    c.view.innerHTML=`${bar()}<section class="panel fr flash"><p class="mute">${D.k==='thm'?rich(x.t.name):wk(x.t)}</p><div class="big box">${rich(x.a)}</div>${D.open?`<div class="back box">${md(x.b)}</div><div class="row"><button class="btn main" data-kn="1">ידעתי</button><button class="btn" data-kn="0">עוד לא</button></div>`:'<button class="btn main" data-open>לגלות</button>'}</section>`;
  }else{
    const x=D.l[D.i];if(!x)return end(c);
    c.view.innerHTML=`${bar()}<section class="panel tm"><p class="mute">בנוסח השאלה:</p><div class="box">${rich(x.q)}</div></section><section class="stage live"><h2>מה הכלי שפותח?</h2>${x.o.map((t,i)=>`<button class="opt ${D.a==null?'':i===x.ans?'ok':i===D.a?'no':''}" data-o="${i}" ${D.a==null?'':'disabled'}><span class="k">${HEB[i]}</span><span>${rich(t)}</span></button>`).join('')}
    ${D.a==null?'':`<div class="say box ${D.a===x.ans?'ok':'bad'}"><b>${D.a===x.ans?'נכון.':`התשובה: ${HEB[x.ans]}.`}</b> ${esc(c.TD[x.topic].name)}, <a href="#/guide/${x.topic}">למדריך</a></div><div class="row"><button class="btn main" data-next>הבאה</button></div>`}</section>`;
  }
  c.view.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.d){const P=S.state(),weak=id=>P.cards[id]?.box??.5,pick=l=>shuffle(l).sort((x,y)=>weak(x.id)-weak(y.id)).slice(0,10);
      if(d.d==='hw'){const l=c.qs.filter(q=>q.source.type==='homework'),left=l.filter(q=>!P.progress[q.id]);return c.start(shuffle(left.length?left:l).map(q=>q.id),'שאלות שיעורי בית')}
      if(d.d==='thm')D={k:'thm',i:0,ok:0,l:pick(c.G.theorems.flatMap(t=>t.cases.map(([a,r],j)=>({t,a,b:r,id:`t:${t.id}:${j}`}))))};
      else if(d.d==='cards')D={k:'cards',i:0,ok:0,l:pick(c.G.theorems.filter(t=>String(t.sheet)!=='2027').map(t=>({t,a:t.name,b:t.say,id:`c:${t.id}`})))};
      else D={k:'tool',i:0,ok:0,l:pick(c.G.clues.map(([q,a,topic],j)=>({q,a,topic,id:`k:${j}`}))).map(x=>{const o=shuffle([x.a,...shuffle(c.G.clues.map(k=>k[1]).filter(a=>a!==x.a)).slice(0,3)]);return {...x,o,ans:o.indexOf(x.a)}})}}
    else if('why' in d){const x=D.l[D.i];return c.pane('אינטואיציה',idea(c,D.k==='tool'?x.topic:x.t.topics[0]))}
    else if('open' in d)D.open=1;
    else if(d.kn){S.card(D.l[D.i].id,+d.kn);D.ok+=+d.kn;D.open=0;D.i++}
    else if(d.o){D.a=+d.o;const ok=D.a===D.l[D.i].ans;D.ok+=ok;S.card(D.l[D.i].id,ok)}
    else if('next' in d){D.a=null;D.i++}
    else if('stop' in d)D=null;else return;
    const y=scrollY;drill(c);fitMath(c.view);scrollTo(0,d.o||'open' in d?y:0);c.due();if(d.o)c.view.querySelector('[data-next]')?.scrollIntoView({block:'nearest'});
    if(!e.detail)(c.view.querySelector('[data-next],[data-kn],[data-open],.opt:not([disabled]),[data-d]')||c.view).focus({preventScroll:true})};
}
const bar=()=>`<div class="row sp"><span class="mute">${D.i+1} מתוך ${D.l.length}</span><span>${INT}<button class="btn text" data-stop>סיום</button></span></div><div class="track thin"><i style="width:${D.i/D.l.length*100}%"></i></div>`;
function end(c){const {ok,l}=D;D=null;c.view.innerHTML=`<h1>${ok} מתוך ${l.length}</h1><section class="panel"><p>${ok===l.length?'הכול נכון.':'מה שלא יצא נשמר, ויחזור בסבב הבא.'}</p><div class="row"><a class="btn main" href="#/drill" data-again>עוד סבב</a><a class="btn" href="#/">לדף הבית</a></div></section>`;c.view.onclick=e=>{if(e.target.closest('[data-again]')){e.preventDefault();drill(c);scrollTo(0,0)}}}

/* ---------- exam simulation ---------- */
const XK=S.NS+'exam';let X=null,C=null;const readX=()=>{try{X=JSON.parse(localStorage.getItem(XK));if(!X?.id||!X.pt)X=null}catch{X=null}};readX();
globalThis.addEventListener?.('storage',e=>{if(e.key===XK||e.key===null){readX();const m=location.hash.match(/^#\/exam(?:\/(.+))?$/);if(m&&C){const y=scrollY;exam(C,m[1]);fitMath(C.view);scrollTo(0,y)}}});
/** A page that must not be reloaded for an update: a drill round or an open exam. */
export const busy=()=>!!D||!!X&&!X.done&&/^#\/exam\//.test(location.hash);
export const reset=()=>{D=X=null;keepX()};
export const openExam=()=>X&&!X.done?X.id:null;
const keepX=()=>{try{X?localStorage.setItem(XK,JSON.stringify(X)):localStorage.removeItem(XK)}catch{}};
let tick;export const stopTick=()=>clearInterval(tick);
const num=q=>q.id.split('-')[1];
/** Questions of one exam in order. The bonus question was asked of one group only, so it is not part of the grade. */
export const examQs=(qs,e,bonus=false)=>qs.filter(q=>q.source.exam===e.id&&!!q.bonus===bonus).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
const took=s=>{const m=Math.max(1,Math.round(s/60));return m<60?`${m} דקות`:`${m/60|0}:${String(m%60).padStart(2,'0')} שעות`};
const fig=q=>q.fig?`<figure class="qfig">${q.fig}</figure>`:'';
const partHead=(q,p)=>q.parts.length>1?`<h3>סעיף ${p.h} <span class="mute">${p.points} נקודות</span></h3>`:'';
const solPart=p=>`<div class="psol box">${md(p.sol)}</div><div class="say box"><b>תשובה סופית</b>${md(p.answer)}</div>${p.unofficial?'<p class="note">פתרון לא רשמי.</p>':''}${p.note?`<div class="note box"><b>שימו לב:</b> ${rich(p.note)}</div>`:''}`;
export function exam(c,id){
  C=c;
  const {view}=c;
  if(!c.qs.length){view.innerHTML=`<h1>תרגול</h1>${modes('exam')}${c.noPack()}`;view.onclick=e=>{const a=e.target.closest('[data-a]');a&&c.act(a.dataset.a)};return}
  if(!id||!c.topics.exams.some(e=>e.id===id))return examList(c);
  const ex=c.topics.exams.find(e=>e.id===id),l=examQs(c.qs,ex),name=ex.label,more=examQs(c.qs,ex,true);
  const keys=l.flatMap(q=>q.parts.map((p,i)=>[`${q.id}:${i}`,p,q])),sum=keys.reduce((a,[,p])=>a+p.points,0);
  if(X?.id!==id){
    view.innerHTML=`<h1>בחינה ${esc(name)}</h1><section class="panel tm"><p><b>${l.length} שאלות, ${sum} נקודות.</b> אין רמזים. לחצן „אינטואיציה” מראה את הנושא ואת המשפטים, ובסוף רואים בכמה שאלות נעזרתם בו. פותרים על דף, ובסוף מקבלים פתרון לכל סעיף ונותנים לעצמכם ניקוד.</p>
    ${X?'<p class="note">יש בחינה אחרת פתוחה. התחלה כאן תסגור אותה.</p>':''}<h3>כמה זמן?</h3><div class="seg mins" id="mins">${[[Math.round(ex.minutes*2/3),'קצר'],[ex.minutes,'רגיל'],[Math.round(ex.minutes*1.25),'תוספת 25%'],[Math.round(ex.minutes*1.5),'תוספת 50%']].map(([m,l])=>`<button data-m="${m}" data-l="${l}" aria-pressed="${l===(S.state().settings.mins||'רגיל')}"><b>${m}</b><span>${l}</span></button>`).join('')}</div><p class="mute">בדקות. הבחינה עצמה נמשכת ${ex.minutes} דקות, והבחירה נשמרת לפעם הבאה.</p>${ex.aids?`<p class="note">${esc(ex.aids)}</p>`:''}${more.length?`<p class="mute">בבחינה הזו יש שאלת בונוס שניתנה לקבוצה אחת בלבד, ולכן היא לא בציון. אפשר לפתור אותה בנפרד: <a href="#/q/${more[0].id}">לשאלת הבונוס</a>.</p>`:''}<div class="row"><button class="btn main" data-begin>להתחיל</button><a class="btn text" href="#/exam">לכל הבחינות</a></div></section>`;
    view.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.m){S.setSetting('mins',b.dataset.l);for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x===b)}else if('begin' in b.dataset){X={id,start:Date.now(),min:+(view.querySelector('#mins [aria-pressed=true]')?.dataset.m||ex.minutes),pt:{},done:false};keepX();exam(c,id);fitMath(view);scrollTo(0,0)}};return}
  const rest=()=>keys.filter(([k])=>X.pt[k]==null).length;
  const head=()=>{const left=rest(),got=keys.reduce((a,[k])=>a+(X.pt[k]||0),0);return `<section class="panel ${left?'':'tm'}" id="sum"><h1>${got} מתוך ${sum}</h1><p>${left?`${left===1?'נשאר סעיף אחד':`נשארו ${left} סעיפים`} בלי ניקוד. פתחו את הפתרון, השוו לדף שלכם ובחרו כמה קיבלתם.`:'הניקוד נשמר. שאלות שלא קיבלו ניקוד מלא נכנסו לבנק הטעויות.'}</p>${X.sec?`<p class="mute">זמן הפתרון: ${took(X.sec)}, מתוך ${X.min} דקות.</p>`:''}${X.look?`<p class="mute">${(n=>n===1?'נעזרתם באינטואיציה בשאלה אחת.':`נעזרתם באינטואיציה ב־${n} שאלות.`)(Object.keys(X.look).length)}</p>`:''}</section>`};
  view.innerHTML=`<div class="clock" id="clock"><b>${esc(name)}</b><span id="tm" dir="ltr"></span></div>${X.done?head():''}
  ${l.map(q=>`<section class="panel ${c.side(q.exam_archetype)}"><div class="bar"><h2>שאלה ${num(q)}</h2><b>${q.points} נקודות</b></div><div class="box">${md(q.body)}</div>${fig(q)}
   ${q.parts.map((p,i)=>`${partHead(q,p)}<div class="box">${md(p.ask)}</div>${X.done?`<details class="sol" data-op="${q.id}:${i}" ${X.op===`${q.id}:${i}`?'open':''}><summary>הפתרון</summary>${solPart(p)}</details><div class="grade five">${[0,.25,.5,.75,1].map(f=>{const v=Math.round(p.points*f*4)/4;return `<button class="btn ${X.pt[`${q.id}:${i}`]===v?'main':''}" data-r="${q.id}:${i}" data-p="${v}" aria-label="${v} נקודות">${v}</button>`}).join('')}</div>`:''}`).join('')}
   <button class="btn text" data-why="${q.id}">אינטואיציה</button></section>`).join('')}
  <div class="go">${X.done?`<button class="btn main" data-close>${rest()?'סגירה בלי שמירה':'סיום'}</button>`:'<button class="btn main" data-end>סיימתי, לפתרונות</button><button class="btn" data-quit>ביטול</button>'}</div>`;
  const clock=()=>{const e=document.querySelector('#tm');if(!e||!X)return stopTick();const s=X.done?0:X.start+X.min*6e4-Date.now(),a=Math.abs(s)/1e3|0;e.textContent=X.done?'':`${s<0?'+':''}${a/3600|0}:${String((a/60|0)%60).padStart(2,'0')}:${String(a%60).padStart(2,'0')}`;e.className=s<0?'late':''};
  stopTick();clock();if(!X.done)tick=setInterval(clock,1000);
  view.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;let top=false;
    if(d.why){if(!X.done){(X.look??={})[d.why]=1;keepX()}return c.pane('אינטואיציה',intuition(c,c.byId[d.why]))}
    if(!X)return exam(c,id);
    if(d.p!=null){X.pt[d.r]=+d.p;if(!rest()){const s=keys.reduce((a,[k])=>a+X.pt[k],0);
      // Changing a score later corrects this attempt; it is not a new one.
      if(!X.log){X.log={};X.best=S.state().exams[id]?.best||0;X.had=l.map(q=>q.id).filter(i=>S.state().errors[i]?.status==='open');S.saveExam(id,s,sum,undefined,X.sec)}else S.saveExam(id,s,sum,X.best,X.sec);
      for(const q of l){const k=q.parts.reduce((a,_,i)=>a+X.pt[`${q.id}:${i}`],0)/q.points,g=k>=.999?'good':k>=.5?'partial':'bad',was=X.log[q.id];if(g===was)continue;X.log[q.id]=g;if(g==='good'){if(was&&!X.had.includes(q.id))S.closeError(q.id)}else if(!was||was==='good')S.logError(q.id,'solve');S.grade(q.id,g);S.recordStep(q.id,'solve',g==='good')}c.due()}}
    else if(('end' in d||'quit' in d||('close' in d&&rest()))&&!d.sure){d.sure=1;b.textContent='לחיצה נוספת לאישור';return}
    else if('end' in d){X.done=true;X.sec=Math.max(1,Math.round((Date.now()-X.start)/1000));top=true}
    else if('quit' in d||'close' in d){X=null;keepX();location.hash='#/exam';return}
    else return;
    keepX();
    // A score changes only its own buttons and the sum. Drawing the whole exam again takes seconds on a slow phone.
    if(d.p!=null){for(const x of b.parentNode.children)x.classList.toggle('main',x===b);const t=document.createElement('div');t.innerHTML=head();view.querySelector('#sum').replaceWith(t.firstElementChild);const z=view.querySelector('[data-close]');delete z.dataset.sure;z.textContent=rest()?'סגירה בלי שמירה':'סיום';return}
    const y=scrollY;exam(c,id);fitMath(view);scrollTo(0,top?0:y)};
  for(const t of view.querySelectorAll('details'))t.ontoggle=()=>{fitMath(t);if(t.open&&t.dataset.op)X.op=t.dataset.op};
}
function examList(c){
  const E=S.state().exams;
  c.view.innerHTML=`<h1>תרגול</h1>${modes('exam')}<p>${c.topics.exams.length} בחינות מהקורס, עם הניקוד ועם שעון. כדאי לשמור את שתי האחרונות לשבוע שלפני הבחינה.</p><div class="exams">${[...c.topics.exams].reverse().map(e=>{const l=examQs(c.qs,e),r=E[e.id];return `<a class="panel ${X?.id===e.id?'fr':'tm'}" href="#/exam/${e.id}"><h2>${esc(e.label)}</h2><span class="mute">${l.length} שאלות</span>${X?.id===e.id?'<b>פתוחה, להמשיך</b>':r?`<b>${r.score} מתוך ${r.of}</b>${r.sec?`<span class="mute"> זמן: ${took(r.sec)}</span>`:''}${r.n>1?`<span class="mute"> הטוב ביותר: ${r.best}</span>`:''}`:'<span class="mute">עוד לא נפתרה</span>'}</a>`}).join('')}</div>`;c.view.className='wide';c.view.onclick=null;
}
