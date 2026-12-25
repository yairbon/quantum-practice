import {COURSE} from './course.js';
import * as S from './store.js';
import {emptyFilter,tapWeek,applyFilter} from './filter.js';
import {rich,md,esc,fitMath,tex} from './math.js';
import {LABS,openLab,closeLab,refreshLab} from './labs.js';
import * as L from './learn.js';
import {check,parse,toTex} from './calc.js';

const $=s=>document.querySelector(s),view=$('#view');
let topics,G,ver,qs=[],byId={},TD={},F=load(S.NS+'f',emptyFilter()),session=load(S.NS+'s',{ids:[],title:''}),live=null,tries={};
try{const t=JSON.parse(sessionStorage.getItem(S.NS+'t'));for(const [id,A] of Object.entries(t||{}))if(whole(A))tries[id]=A}catch{}
function load(k,d){try{const o={...d},x=JSON.parse(sessionStorage.getItem(k)||'{}');for(const n in d)if(typeof x[n]===typeof d[n]&&Array.isArray(x[n])===Array.isArray(d[n]))o[n]=x[n];return o}catch{return d}}
function whole(A){return !!A&&!!A.parts&&typeof A.parts==='object'&&Number.isInteger(A.cur)&&Object.values(A.parts).every(P=>Array.isArray(P?.tried)&&Array.isArray(P.ans)&&P.ans.every(x=>x==null||typeof x==='string')&&Array.isArray(P.res))}
const keep=()=>{try{sessionStorage.setItem(S.NS+'f',JSON.stringify(F));sessionStorage.setItem(S.NS+'s',JSON.stringify(session))}catch{}};
// Attempts live for the whole visit, so Back, a reload or a look at another screen never loses a half-solved question.
const keepTries=()=>{try{sessionStorage.setItem(S.NS+'t',JSON.stringify(tries))}catch{}};
const finished=(q,A)=>!!A.done;
// The question that was left in the middle is also kept after the app closes, so the home screen can offer to go on.
const LK=S.NS+'last',forget=()=>{try{localStorage.removeItem(LK)}catch{}};
const lastOpen=()=>{try{const x=JSON.parse(localStorage.getItem(LK));return whole(x?.A)&&byId[x.id]&&Array.isArray(x.s?.ids)?x:null}catch{return null}};
function keepLast(q,A){if(finished(q,A)){if(lastOpen()?.id===q.id)forget()}else if(A.hint||A.cur||Object.values(A.parts).some(P=>P.shown||P.tried.length||P.ans.some(Boolean)))try{localStorage.setItem(LK,JSON.stringify({id:q.id,A,s:session}))}catch{}}
/** Opening a question from a list starts it afresh if it was already finished. */
const renew=id=>{if(tries[id]&&byId[id]&&finished(byId[id],tries[id]))delete tries[id]};
const SRC=COURSE.sources,EXAMS=()=>topics.exams.length;
const LV={high:'שכיחות גבוהה',medium:'שכיחות בינונית',low:'שכיחות נמוכה'};
const NEW={cur:0,parts:{},done:null,hint:0};
const KIND={pick:'בחירה או הקלדה',solve:'פתרון'},GRADE={good:'פתרתי נכון',partial:'חלקית',bad:'טעיתי'};
const HEB='אבגדהו';
const EMPTY={guides:{},theorems:[],weeks:[],clues:[]};
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)};
const spec=t=>!EXAMS()?'':`<span class="spec" role="img" aria-label="הופיע ב־${t.exam_count} מתוך ${EXAMS()} בחינות">${topics.exams.map(e=>`<i${t.exams.includes(e.id)?' class="on"':''}></i>`).join('')}</span>`;
const badge=(t,brief)=>`<span class="freq ${t.frequency}">${spec(t)}<span>${EXAMS()?`${brief?'':LV[t.frequency]+', '}${t.exam_count}/${EXAMS()}`:L.PRI[t.frequency]}</span></span>`;
const plural=(n,one,many)=>n===1?one:`${n} ${many}`;
const start=(ids,title)=>{if(!ids.length)return;session={ids,title};keep();ids.forEach(renew);keepTries();const h='#/q/'+ids[0];if(location.hash===h){route();scrollTo(0,0)}else location.hash=h};

/* ---------- home ---------- */
const dayPick=a=>a[Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5)%a.length];
/** The question of the day stays the same until midnight, also after it was solved. */
function dayQ(l){const d=new Date().toDateString();let o;try{o=JSON.parse(localStorage.getItem(S.NS+'day'))}catch{}if(o?.d===d&&byId[o.id])return byId[o.id];const q=dayPick(l);try{localStorage.setItem(S.NS+'day',JSON.stringify({d,id:q.id}))}catch{}return q}
const side=a=>topics.archetypes.find(x=>x.id===a)?.tone==='orange'?'fr':'tm';
const GEAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>';
const anyHigh=()=>qs.some(q=>q.exam_frequency==='high'),frequent=()=>applyFilter(qs,{...emptyFilter(),high:anyHigh()}),HYNAME=()=>anyHigh()?'שכיחות גבוהה':'כל השאלות';
function home(sel){
  view.className='home';
  const due=S.dueErrors().filter(([id])=>byId[id]).map(([id])=>id),P=S.state().progress,hy=frequent(),left=hy.filter(q=>!P[q.id]);
  const T=topics.topics,c=TD[sel]||T.reduce((a,b)=>b.exam_count>a.exam_count?b:a),n=qs.filter(q=>q.topics.includes(c.id)).length,has=qs.length>0,go=has&&lastOpen(),lq=go&&byId[go.id];
  const q=has&&dayQ(left.length?left:hy),done=qs.filter(q=>P[q.id]).length,nx=L.nextTopic(ctx);
  view.innerHTML=`<div class="row sp"><h1>היום</h1><a class="gear" href="#/settings" aria-label="גיבוי, מאגר והגדרות">${GEAR}</a></div>${pace(left.length)}${stale()}
  ${!has?noPack():due.length?`<section class="focal"><h2>חזרות להיום</h2><h3>${plural(due.length,'טעות אחת מחכה לחזרה','טעויות מחכות לחזרה')}</h3><p class="mute">כדאי להתחיל מהן.</p><button class="btn main" data-go="due">לחזור עליהן</button></section>`:go?`<section class="focal"><h2>להמשיך מאיפה שעצרת</h2><h3>${rich(lq.title)}</h3><p class="mute">${esc(lq.source.label)}. עצרת ב${lq.parts.length===1?'אמצע השאלה':'סעיף '+lq.parts[go.A.cur]?.h}.</p><button class="btn main" data-go="last">להמשיך</button></section>`
   :`<section class="focal"><h2>השאלה של היום</h2><h3>${rich(q.title)}</h3><p class="mute">${esc(q.source.label)}</p><div class="peek box">${rich(q.body)}</div><button class="btn main" data-go="one" data-id="${q.id}">לפתור עכשיו</button></section>`}
  <div class="lines">${go&&due.length?`<button data-go="last"><b>להמשיך מאיפה שעצרת</b><span>${rich(lq.title)}</span></button>`:''}${has&&(due.length?!go||q.id!==lq.id:go&&q.id!==lq.id)?`<button data-go="one" data-id="${q.id}"><b>השאלה של היום</b><span>${rich(q.title)}</span></button>`:''}${L.openExam()?'<button data-go="exam"><b>בחינה פתוחה</b><span>להמשיך, השעון רץ</span></button>':''}<button data-go="path"><b>מסלול הקורס</b><span>${nx?`שבוע ${nx.week}: ${esc(nx.name)}`:'הושלם'}</span></button>${has?`<button data-go="high"><b>${anyHigh()?'כל השאלות השכיחות':'כל השאלות'}</b><span>${left.length?`נשארו ${left.length}`:'סיבוב נוסף'}</span></button>`:''}</div>
  ${EXAMS()?`<section><h2>מה חוזר בבחינה</h2><div class="big" id="spec">${T.map(t=>`<button data-t="${t.id}" aria-pressed="${t===c}" aria-label="${esc(t.name)}, ${t.exam_count} מתוך ${EXAMS()}"><i style="height:${t.exam_count/EXAMS()*100}%"></i></button>`).join('')}</div>
   <div class="bigax"><span dir="rtl">שבוע 1</span><span dir="rtl">כל קו הוא נושא, והגובה הוא השכיחות</span><span dir="rtl">שבוע ${COURSE.weeks}</span></div>
   <div class="picked"><div><h3>${esc(c.name)}</h3><p class="mute">${c.exam_count} מתוך ${EXAMS()} בחינות, ${L.wk(c)}</p></div>${has?`<button class="btn" data-go="topic" data-t="${c.id}" ${n?'':'disabled'}>${n?plural(n,'שאלה אחת','שאלות'):'אין שאלות'}</button>`:''}${has?`<p><b>טעות נפוצה:</b> ${rich(G.theorems.find(x=>x.topics[0]===c.id)?.pit||'')}</p>`:''}</div></section>`:''}
  ${has?`<section><div class="bar"><h2>ההתקדמות שלך</h2><span class="mute">${done} מתוך ${qs.length}</span></div>
   ${topics.archetypes.map(a=>{const l=qs.filter(q=>q.exam_archetype===a.id),g=l.filter(q=>P[q.id]?.last==='good').length,m=l.filter(q=>P[q.id]&&P[q.id].last!=='good').length;return `<button class="prog" data-go="arch" data-id="${a.id}"><span>${esc(a.name.split(':')[0])}</span><span class="track"><i style="width:${g/l.length*100}%"></i><i class="half" style="width:${m/l.length*100}%"></i></span><span class="n">${g+m}/${l.length}</span></button>`}).join('')}
   ${done?'<p class="mute">מלא: נפתרה נכון. בהיר: כדאי לחזור אליה.</p>':''}</section>`:''}`;
  view.onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset.go;
    if(g==='path')location.hash='#/path';
    else if(g==='exam')location.hash='#/exam/'+L.openExam();
    else if(g==='due')start(due,'חזרה על טעויות');
    else if(g==='last'){tries[go.id]??=go.A;session=go.s;keep();keepTries();location.hash='#/q/'+go.id}
    else if(g==='high')start((left.length?left:hy).map(q=>q.id),HYNAME());
    else if(g==='one')start([b.dataset.id,...left.map(q=>q.id).filter(i=>i!==b.dataset.id)],HYNAME());
    else if(g==='arch'){F={...emptyFilter(),arch:[b.dataset.id]};keep();location.hash='#/practice'}
    else if(g==='topic')start(applyFilter(qs,{...emptyFilter(),topics:[b.dataset.t]}).map(q=>q.id),TD[b.dataset.t].name);
    else if(b.dataset.t){home(b.dataset.t);fitMath(view);view.querySelector(`#spec [data-t="${b.dataset.t}"]`).focus({preventScroll:true})}
    else if(b.dataset.a)act(b.dataset.a)};
}
const pace=n=>{const d=S.state().settings.exam;if(!d)return qs.length?'<p class="pace"><a href="#/settings">קבעו את תאריך הבחינה</a> כדי לראות כמה שאלות ביום מספיקות.</p>':'';const k=Math.ceil((new Date(d+'T00:00')-Date.now())/864e5);return !(k>=0)?'':`<p class="pace"><b>${k===0?'הבחינה היום. בהצלחה.':`${plural(k,'נשאר יום אחד','ימים')} לבחינה.`}</b> ${n&&k?`${n===1?'נשארה שאלה אחת':`נשארו ${n} שאלות`}${anyHigh()?' בשכיחות גבוהה':''}, כלומר ${Math.ceil(n/k)} ביום.`:''}</p>`};
/** Devices that loaded the pack before the detailed explanations need the personal link once more. */
const stale=()=>qs.length&&ver!==topics.version?'<section class="panel fr"><h2>יש גרסה חדשה של השאלות</h2><p>היא כוללת הסבר לכל תשובה שגויה ופתרון מפורט. פתחו שוב את הקישור האישי, או הדביקו אותו כאן. ההתקדמות נשמרת.</p><div class="row"><input type="text" id="lk" dir="ltr" autocomplete="off" aria-label="הקישור האישי" style="flex:1;width:auto;min-width:0"><button class="btn main" data-a="link">עדכון</button></div></section>':'';
const noPack=()=>`<section class="panel tm"><h2>השאלות עוד לא נטענו למכשיר הזה</h2><p>${topics.count} שאלות מחומרי הקורס. טוענים פעם אחת, והן נשארות זמינות גם בלי רשת.</p><label for="lk"><b>הדבקת הקישור האישי</b></label><div class="row" style="margin:6px 0 12px"><input type="text" id="lk" dir="ltr" autocomplete="off" style="flex:1;width:auto;min-width:0"><button class="btn main" data-a="link">טעינה</button></div><button class="btn" data-a="pack">טעינה מקובץ questions.json</button></section>`;

/* ---------- practice ---------- */
let shown=30,pane='';
const weeksName=w=>!w.length?'שבוע':w.length===1?`שבוע ${w[0]}`:w.at(-1)-w[0]===w.length-1?`שבוע ${w[0]} עד ${w.at(-1)}`:`${w.length} שבועות`;
function practice(){
  view.className='wide';
  if(!qs.length){view.innerHTML=`<h1>תרגול</h1>${L.modes('practice')}${noPack()}`;view.onclick=e=>{const a=e.target.closest('[data-a]');a&&act(a.dataset.a)};return}
  const chip=(k,v,l)=>`<button class="chip" data-f="${k}" data-v="${v}" aria-pressed="${F[k].includes(v)}">${l}</button>`;
  const count=(n,l)=>l.length?`${n} (${l.length})`:n,any=F.weeks.length||F.arch.length||F.src.length||F.topics.length||F.high||F.status!=='all'||F.text;
  // On a phone each filter opens from its button; on a wide screen all of them stay open beside the list.
  const opener=(k,l,on)=>`<button class="chip" data-pane="${k}" aria-expanded="${pane===k}" aria-pressed="${!!on}">${l}</button>`,box=(k,h,x)=>`<div class="f" ${pane===k?'':'data-shut'}><h3>${h}</h3>${x}</div>`;
  view.innerHTML=`<div class="split"><div class="side"><div class="row sp"><h1>תרגול</h1><button class="gear" data-pane="text" aria-expanded="${pane==='text'}" aria-label="חיפוש"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg></button></div>${L.modes('practice')}
   <div class="fl"><button class="chip" data-f="high" aria-pressed="${F.high}">שכיח בבחינה</button>${opener('week',weeksName(F.weeks),F.weeks.length)}${opener('arch',count('נושא',F.arch),F.arch.length)}${opener('src',count('מקור',F.src),F.src.length)}${opener('status',{all:'מצב',new:'חדשות',err:'טעיתי'}[F.status],F.status!=='all')}</div>
   ${box('week','שבוע',`<div class="seg" style="margin-bottom:10px">${[['single','יחיד'],['range','טווח'],['multi','כמה']].map(([k,n])=>`<button data-f="mode" data-v="${k}" aria-pressed="${F.mode===k}">${n}</button>`).join('')}</div><div class="chips">${Array.from({length:COURSE.weeks},(_,i)=>`<button class="chip" data-f="week" data-v="${i+1}" aria-pressed="${F.weeks.includes(i+1)}">${i+1}</button>`).join('')}</div><p class="mute">${esc(topics.weeks_note)}</p>`)}
   ${box('arch','נושא',`<div class="chips">${topics.archetypes.map(a=>chip('arch',a.id,esc(a.name))).join('')}</div>`)}
   ${box('src','מקור',`<div class="chips">${Object.entries(SRC).map(([k,n])=>chip('src',k,n)).join('')}</div>`)}
   ${box('status','מצב',`<div class="seg">${[['all','הכול'],['new','עוד לא תרגלתי'],['err','טעיתי']].map(([k,n])=>`<button data-f="status" data-v="${k}" aria-pressed="${F.status===k}">${n}</button>`).join('')}</div>`)}
   ${box('text','<label for="txt">חיפוש</label>',`<input type="search" id="txt" value="${esc(F.text)}" placeholder="נושא, בחינה או מספר שאלה">`)}
   ${F.topics.length?`<div class="chips picks">${F.topics.map(t=>`<button class="chip" data-f="topics" data-v="${t}" aria-pressed="true" aria-label="הסרת ${esc(TD[t].name)}">${esc(TD[t].name)} ✕</button>`).join('')}</div>`:''}
   </div><div id="list"></div></div><div class="go" id="go"></div>`;
  const list=()=>{const r=applyFilter(qs,F,S.state()),P=S.state().progress;
    $('#list').innerHTML=`<div class="bar"><h2 aria-live="polite">${r.length?plural(r.length,'שאלה אחת','שאלות'):'אין שאלה שמתאימה לכל הסינונים'}${r.length>1&&F.high?', מהנושא השכיח ביותר':''}</h2>${any||F.text?'<button class="btn text" data-clear>ניקוי הסינון</button>':''}</div>${r.length?'':'<p>הסירו אחד מהסינונים, למשל השבוע או המקור.</p>'}
     ${r.slice(0,shown).map(q=>`<a class="q ${P[q.id]?.last==='good'?'done':''}" href="#/q/${q.id}" data-id="${q.id}"><h3>${rich(q.title)}</h3><div class="meta"><span>${esc(q.source.label)}</span>${badge(TD[q.topic],1)}</div></a>`).join('')}
     ${r.length>shown?'<button class="btn" data-more>עוד שאלות</button>':''}`;
    $('#go').innerHTML=`<button class="btn main" data-start ${r.length?'':'disabled'}>${r.length?'להתחיל לפי הסדר':'אין שאלות מתאימות'}</button><button class="btn" data-shuf ${r.length>1?'':'disabled'}>סדר אקראי</button>`;
    list.r=r;fitMath($('#list'))};
  list();
  $('#txt').oninput=e=>{F.text=e.target.value;shown=30;keep();list()};
  view.onclick=e=>{const b=e.target.closest('button,a.q');if(!b)return;const {f,v,pane:pn}=b.dataset;if(f||'clear' in b.dataset)shown=30;
    if(b.matches('a.q')){session={ids:list.r.map(q=>q.id),title:'תרגול מסונן'};keep();return}
    if('more' in b.dataset){shown+=30;return list()}
    if('start' in b.dataset)return start(list.r.map(q=>q.id),'תרגול מסונן');
    if('shuf' in b.dataset){const a=list.r.map(q=>q.id);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return start(a,'תרגול מעורבב')}
    if(pn)pane=pane===pn?'':pn;
    else if('clear' in b.dataset){F=emptyFilter();pane=''}
    else if(f==='week')F=tapWeek(F,+v);
    else if(f==='mode')F={...F,mode:v,weeks:v==='single'?F.weeks.slice(0,1):F.weeks};
    else if(f==='high')F.high=!F.high;
    else if(f==='status')F.status=v;
    else if(f)F[f]=F[f].includes(v)?F[f].filter(x=>x!==v):[...F[f],v];
    else return;
    keep();const y=scrollY,s=$('.side').scrollTop;practice();scrollTo(0,y);$('.side').scrollTop=s;
    (f?view.querySelector(`[data-f="${f}"]${v?`[data-v="${v}"]`:''}`):pn?pn==='text'&&pane?$('#txt'):view.querySelector(`[data-pane="${pn}"]`):$('#go .main'))?.focus({preventScroll:true})};
}

/* ---------- a question: one part at a time ---------- */
const PART={tried:[],open:false,shown:false,g:null,ans:[],res:[],miss:0};
const part=(A,i)=>A.parts[i]??=structuredClone(PART);
const allGraded=(q,A)=>q.parts.every((_,i)=>A.parts[i]?.g);
// A proof or a sketch cannot be checked by a typed result, so the reader grades it even when every field is right.
const proves=p=>/הוכיחו|הראו|נמקו|הסבירו|שרטט|ציירו|מדוע|למה/.test(p.ask);
const pname=(q,i)=>q.parts.length===1?'השאלה':`סעיף ${q.parts[i].h}`;
function question(id){
  const q=byId[id];if(!q){view.innerHTML=qs.length?'<h1>השאלה לא נמצאה</h1><p>ייתכן שהיא שייכת לגרסה אחרת של המאגר.</p><a class="btn" href="#/practice">לכל השאלות</a>':noPack();view.onclick=e=>{const a=e.target.closest('[data-a]');a&&act(a.dataset.a)};return}
  const at=session.ids.indexOf(id),A=live=tries[id]??=lastOpen()?.id===id?lastOpen().A:{...structuredClone(NEW),id},e=S.state().errors[id];
  const i=Math.min(A.cur,q.parts.length-1),p=q.parts[i],P=part(A,i),last=at===session.ids.length-1,one=q.parts.length===1;
  const next=q.parts.findIndex((_,j)=>j>i&&!A.parts[j]?.g),back=q.parts.findIndex((_,j)=>!A.parts[j]?.g),to=next>=0?next:back;
  const o=p.choices,picked=P.tried.includes(o.answer);
  const opts=o.options.map((t,k)=>{const tried=P.tried.includes(k),ok=(P.shown||picked)&&k===o.answer;return `<button class="opt ${ok?'ok':tried?'no':''}" data-i="${k}" ${P.shown||picked||tried?'disabled':''}><span class="k">${HEB[k]}</span><span>${rich(t)}</span></button>${tried&&o.why[k]?`<div class="why no box"><b>איפה זה נשבר:</b> ${rich(o.why[k])}</div>`:''}`}).join('');
  const others=o.options.map((_,k)=>k).filter(k=>k!==o.answer&&!P.tried.includes(k));
  const work=P.shown?`<div class="psol box">${md(p.sol)}</div><div class="say box"><b>תשובה סופית</b>${md(p.answer)}</div>
    ${p.unofficial?'<p class="note">פתרון לא רשמי: בחומרי הקורס אין פתרון רשמי לסעיף הזה, ו־Claude כתב אותו.</p>':''}${p.note?`<div class="note box"><b>שימו לב:</b> ${rich(p.note)}</div>`:''}
    <details class="others"><summary>טעויות אפשריות ולמה הן שגויות</summary>${others.concat(P.tried.filter(k=>k!==o.answer)).sort().map(k=>`<div class="box"><b>${rich(o.options[k])}</b><br>${rich(o.why[k])}</div>`).join('')}</details>
    ${P.g?`<p class="say ${P.g==='good'?'ok':'bad'}">${P.auto?'סומן לפי בדיקת התשובה':'סימנתם'}: <b>${GRADE[P.g]}</b>. <button class="btn text" data-regrade>לשנות</button></p>`:'<p class="mute">השוו לדף שלכם וסמנו למטה איך הלך.</p>'}`
   :`${p.check?answerBox(p,P):'<p class="mute">פתרו על דף. כשתסיימו, פתחו את הפתרון והשוו.</p>'}
    ${P.open?`<section class="stage live"><h3>איזו תשובה נכונה?</h3>${opts}${picked?'<p class="say ok"><b>נכון.</b> עכשיו השוו גם את הדרך: פתחו את הפתרון.</p>':''}</section>`:'<p><button class="btn text" data-open>לבחור מבין אפשרויות</button></p>'}`;
  const nav=at<0?'<a class="btn main" href="#/practice">לכל השאלות</a>':last?'<a class="btn main" href="#/">סיום הסבב</a>':`<a class="btn main" href="#/q/${session.ids[at+1]}">השאלה הבאה</a>`;
  const primary=!P.shown?'<button class="btn main" data-sol>לפתרון הסעיף</button>':!P.g?'<div class="grade"><button class="btn" data-g="good">פתרתי נכון</button><button class="btn" data-g="partial">חלקית</button><button class="btn" data-g="bad">טעיתי</button></div>':to>=0?`<button class="btn main" data-part="${to}">לסעיף ${q.parts[to].h}</button>`:nav;
  view.className='solve';
  view.innerHTML=`<div class="qbar"><a class="gear" href="#/practice" aria-label="סגירה, לכל השאלות"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a><span class="mute grow">${one?'':`סעיף ${i+1} מתוך ${q.parts.length}`}</span>${at>=0?`<span class="mute" title="${esc(session.title)}">שאלה ${at+1} מתוך ${session.ids.length}</span>`:''}</div>
  <div class="qside"><section class="qhead"><h1>${rich(q.title)}</h1><div class="meta"><span>${esc(q.source.label)}</span><span>שבוע ${q.week}</span>${badge(TD[q.topic])}${q.points?`<span>${q.points} נקודות${q.bonus?', בונוס':''}</span>`:''}</div></section>
  <div class="card box body">${md(q.body)}${q.fig?`<figure class="qfig">${q.fig}</figure>`:''}</div>
  ${q.hints.length&&!P.shown?L.hintBox(q.hints,A.hint||0):''}</div>
  <div class="qmain">  ${one?'':`<div class="seg wideseg ptabs" role="group" aria-label="סעיפים">${q.parts.map((x,j)=>`<button data-part="${j}" aria-pressed="${j===i}" class="${A.parts[j]?.g||''}">${x.h}</button>`).join('')}</div>`}
  <section class="stage live end"><h2>${pname(q,i)}${p.points&&!one?` <span class="mute">${p.points} נקודות</span>`:''}</h2><div class="box ask">${md(p.ask)}</div>${work}</section>
  ${A.done?`<section>${q.note?`<div class="note box"><b>על השאלה:</b> ${rich(q.note)}</div>`:''}${A.won?'<p class="say ok"><b>יפה, הפעם זה יצא.</b> השאלה יצאה מבנק הטעויות.</p>':e?.status==='open'?`<p class="mute">${whySaved(q,A,e)}</p><label for="note"><b>נשמר בבנק הטעויות.</b> כתבו במשפט אחד מה השתבש. זה מה שיופיע בחזרה.</label><textarea id="note" rows="2" placeholder="למשל: שכחתי את גורם הניוון">${esc(e.note)}</textarea>`:''}${sim(q).length?`<h3 style="margin-top:18px">עוד שאלות עם אותו רעיון</h3>${sim(q).map(x=>`<a class="q" href="#/q/${x.id}"><h3>${rich(x.title)}</h3><div class="mute">${esc(x.source.label)}</div></a>`).join('')}`:''}</section>`:''}
  <div class="row sp move">${at>0?`<a class="btn text" href="#/q/${session.ids[at-1]}">לשאלה הקודמת</a>`:'<span></span>'}${A.done?'<button class="btn text" data-redo>לתרגל מחדש</button>':at>=0&&!last?`<a class="btn text" href="#/q/${session.ids[at+1]}">לדלג על השאלה</a>`:''}</div></div>
  <div class="go"><button class="btn text" data-help="sheet">נוסחאות</button><button class="btn text" data-help="why">אינטואיציה</button>${primary}</div>`;
  keepLast(q,A);fitMath(view);keepTries();
  for(const t of view.querySelectorAll('details'))t.ontoggle=()=>fitMath(t);
  if(p.check&&!P.shown)bindAnswers(q,A,i);
  const n=$('#note');if(n)n.onchange=()=>{S.setNote(id,n.value);toast('ההערה נשמרה')};
  const redraw=sel=>{const y=scrollY;question(id);scrollTo(0,y);due();if(sel){const t=view.querySelector(sel);if(t){t.tabIndex=-1;t.focus({preventScroll:true});t.scrollIntoView({block:sel==='.psol'?'start':'nearest'})}}};
  view.onclick=ev=>{const b=ev.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
    if(d.help)return help(d.help,q);
    if(d.ins!=null)return;
    if(d.part!=null){A.cur=+d.part;question(id);view.querySelector('.stage.end')?.scrollIntoView({block:'start'});view.querySelector(`.ptabs [data-part="${d.part}"]`)?.focus({preventScroll:true});return}
    if('hint' in d){A.hint=(A.hint||0)+1;return redraw('.hint:last-of-type')}
    if('check' in d)return checkAnswers(q,A,i);
    if('redo' in d){delete tries[id];if(lastOpen()?.id===id)forget();question(id);return scrollTo(0,0)}
    if('open' in d){P.open=true;return redraw('.stage .stage')}
    if(d.i!=null){const k=+d.i;P.tried.push(k);if(k!==o.answer)S.logError(id,'pick');return redraw(k===o.answer?'.stage .stage .say':`[data-i="${k}"]+.why`)}
    if('sol' in d){P.shown=true;return redraw('.psol')}
    if('regrade' in d){P.g=null;A.done=null;return redraw('.psol')}
    if(d.g){P.g=d.g;P.auto=0;complete(q,A);if(d.g==='good'&&advance(q,A,i))return;return redraw(A.done?'.say':'.stage.end .say')}};
}
/** A part that came out right opens the next one that has no grade yet. */
function advance(q,A,i){
  const free=j=>!A.parts[j]?.g,n=q.parts.findIndex((_,j)=>j>i&&free(j)),to=n>=0?n:q.parts.findIndex((_,j)=>free(j));if(to<0)return false;
  A.cur=to;question(q.id);view.querySelector('.stage.end')?.scrollIntoView({block:'start'});view.querySelector(`.ptabs [data-part="${to}"]`)?.focus({preventScroll:true});due();toast(`${pname(q,i)}: נכון. עוברים ל${pname(q,to)}.`);return true;
}
const when=t=>{const d=S.daysTo(t);return d<=0?'לחזרה היום':d===1?'לחזרה מחר':`לחזרה בעוד ${d} ימים`};
function whySaved(q,A,e){
  const slip=q.parts.some((p,i)=>{const P=A.parts[i];return P&&(P.miss||P.tried.some(k=>k!==p.choices.answer))});
  const own=q.parts.some((_,i)=>!A.parts[i]?.auto&&A.parts[i]?.g!=='good');
  return `${!own&&slip?'בדרך הייתה תשובה שגויה, בהקלדה או בבחירה, גם אם בסוף זה יצא.':A.done!=='good'?'לא כל הסעיפים יצאו נכון.':'נשארה כאן טעות מניסיון קודם.'} ${when(e.due)}.`;
}
/** When every part has a grade the question is recorded once: all right, all wrong, or partly. */
function complete(q,A){
  if(A.done||!allGraded(q,A))return;
  const g=q.parts.map((_,i)=>A.parts[i].g),all=g.every(x=>x==='good')?'good':g.every(x=>x==='bad')?'bad':'partial';
  // A grade that was changed to "right" takes back the error that the first grade of this attempt opened.
  const e=S.state().errors[q.id];A.had??=e?.status==='open'&&e.kinds.includes('solve');
  if(all==='good'&&!A.had&&e?.status==='open'&&e.kinds.every(k=>k==='solve'))S.closeError(q.id);
  const tried=q.parts.map((p,i)=>[p,A.parts[i]]).filter(([,P])=>P.miss||P.tried.length||P.res.some(r=>r?.ok));
  if(tried.length)S.recordStep(q.id,'pick',tried.every(([p,P])=>!P.miss&&P.tried.every(k=>k===p.choices.answer)));
  A.done=all;S.recordStep(q.id,'solve',all==='good');if(all!=='good')S.logError(q.id,'solve');mark(A,q.id,all);if(lastOpen()?.id===q.id)forget();
}
/** Records the result, and remembers when it was the last review that the question needed. */
function mark(A,id,g){const o=S.state().errors[id]?.status==='open';S.grade(id,g);A.won=o&&S.state().errors[id].status==='resolved'}
/* ---------- typed final answers ---------- */
const PAD=[['π','π'],['√','√(|)'],['x²','^2'],['xⁿ','^(|)'],['e','e^(|)'],['a/b','/'],['( )','(|)'],['|x|','|\u0001|']];
const NAMES={hbar:'ħ',w:'ω',al:'α',be:'β',th:'θ',ph:'φ',lam:'λ',la:'λ',eps:'ε',mu:'μ',Om:'Ω',De:'Δ',psi:'ψ'};
const vname=v=>v==='I0'?'I':NAMES[v]||v;
function answerBox(p,P){
  const ok=p.check.every((_,i)=>P.res[i]?.ok);
  return `<div class="ans"><h3>בדיקת התשובה שלי</h3>
  ${p.check.map((f,i)=>{const r=P.res[i];return `<div class="af ${r?r.ok?'ok':'bad':''}"><label for="a${i}" class="box">${rich(f.l)}</label><input id="a${i}" data-ans="${i}" type="text" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(P.ans[i]||'')}" ${r?.ok?'readonly':''}><div class="prev" id="p${i}">${preview(P.ans[i],f,r)}</div>${r?r.ok?'<div class="fb"><b>נכון.</b></div>':r.bad?`<div class="fb box"><b>${r.refused?'לא התקבל.':'אי אפשר לקרוא את התשובה.'}</b> ${esc(r.bad)}</div>`:`<div class="fb box"><b>לא מתאים.</b> ${rich(r.hint||'בדקו סימן, גורמים קבועים ויחידות, או פתחו את פתרון הסעיף.')}</div>`:''}</div>`}).join('')}
  ${ok?'<div class="say ok"><b>התוצאה נכונה.</b> בסעיף יש גם הסבר או הוכחה, ולכן פתחו את הפתרון, השוו את הדרך וסמנו איך הלך.</div>':`<div class="pad" dir="ltr">${PAD.map(([l,v])=>`<button data-ins="${esc(v)}" aria-label="הוספת ${esc(l)}">${esc(l)}</button>`).join('')}${[...new Set(p.check.flatMap(f=>f.v||[]))].map(v=>`<button data-ins="${vname(v)}">${vname(v)}</button>`).join('')}</div><button class="btn" data-check>בדיקה</button>`}</div>`;
}
function preview(s,f,r){if(!s?.trim())return '';try{const side=x=>toTex(parse(x,f.v||[])),eq=f.eq&&s.includes('='),t=eq?s.split('=').map(side).join('='):side(s);return `<span class="md" dir="ltr" tabindex="0">${tex(!eq&&r?.tex||t,true)}</span>`}catch(e){return `<span class="mute">${esc(e.message)}</span>`}}
let field=null;
function bindAnswers(q,A,pi){
  const p=q.parts[pi],P=part(A,pi);
  for(const e of view.querySelectorAll('[data-ans]')){const i=+e.dataset.ans;e.onfocus=()=>field=e;e.oninput=()=>{P.ans[i]=e.value;P.res[i]=null;keepTries();e.closest('.af').className='af';e.closest('.af').querySelector('.fb')?.remove();$('#p'+i).innerHTML=preview(e.value,p.check[i]);fitMath($('#p'+i))};e.onkeydown=k=>{if(k.key==='Enter')checkAnswers(q,A,pi)}}
  // pointerdown keeps the phone keyboard open while a symbol is inserted.
  for(const b of view.querySelectorAll('[data-ins]')){b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{
    const e=field?.isConnected&&!field.readOnly?field:view.querySelector('[data-ans]:not([readonly])');if(!e)return;const [a,z,c]=[e.selectionStart,e.selectionEnd,b.dataset.ins],bar=c.includes('\u0001')?'\u0001':'|',one=c.length===1,at=one?-1:c.indexOf(bar),t=at<0?c:c.replace(bar,e.value.slice(a,z));
    e.focus();e.setRangeText(t,a,z,'end');if(at>=0){const p=a+at+(z-a);e.setSelectionRange(p,p)}e.dispatchEvent(new Event('input'))}}
}
const TWICE={ok:false,refused:1,bad:'את הערך הזה כבר כתבתם בשדה אחר.'};
/** A field of a set is right if it matches any of the values that no other field has taken. */
function anyOrder(s,p,P){
  const taken=new Set(P.res.filter(r=>r?.ok).map(r=>r.j)),free=p.check.map((f,j)=>[f,j]).filter(([f,j])=>f.anyorder&&!taken.has(j));
  let first;for(const [f,j] of free){const r=check(s,f);if(r.ok)return {...r,j};first??={...r,hint:null,near:r.near}}
  if(p.check.some(f=>f.anyorder&&taken.has(p.check.indexOf(f))&&check(s,f).ok))return TWICE;
  return first;
}
function checkAnswers(q,A,i){
  const p=q.parts[i],P=part(A,i);
  let n=0;p.check.forEach((f,k)=>{const s=P.ans[k];if(P.res[k]?.ok||!s?.trim())return;n++;try{P.res[k]=f.anyorder?anyOrder(s,p,P):check(s,f)}catch(e){P.res[k]={ok:false,bad:e.message};return}
    if(f.mult4&&P.res[k].ok&&p.check.some((g,j)=>j!==k&&g.mult4&&P.res[j]?.ok&&P.res[j].val===P.res[k].val)){P.res[k]=TWICE;return}
    // A value that is already right in another field is a slip of the fingers, not a wrong sign or factor.
    const same=x=>(x||'').replace(/\s/g,'');if(!P.res[k].ok&&p.check.some((g,j)=>j!==k&&P.res[j]?.ok&&same(P.ans[j])===same(s)))P.res[k]=TWICE;
    if(!P.res[k].ok&&!P.res[k].near&&!P.res[k].refused)P.miss++});
  if(!n)return toast('קודם מקלידים תשובה');
  // Two different quantities cannot both be the very same text, even if each has a reading that fits.
  const txt=k=>(P.ans[k]||'').replace(/\s/g,'');
  p.check.forEach((f,k)=>{if(P.res[k]?.ok&&!f.anyorder&&p.check.some((g,j)=>j!==k&&g.e!==f.e&&P.res[j]?.ok&&txt(j)===txt(k)))P.clash=(P.clash||[]).concat(k)});
  if(P.clash){for(const k of P.clash)P.res[k]={ok:false,refused:1,bad:'אותו ביטוי נכתב בשני שדות של גדלים שונים. הוסיפו סוגריים כדי שיהיה ברור מה במכנה.'};delete P.clash}
  const ok=p.check.every((_,k)=>P.res[k]?.ok);
  if(P.miss&&!P.missed){P.missed=1;S.logError(q.id,'pick')}
  if(ok&&!proves(p)){P.shown=true;P.g=P.miss?'partial':'good';P.auto=1;complete(q,A);if(P.g==='good'&&advance(q,A,i))return}
  const y=scrollY;question(q.id);scrollTo(0,y);due();view.querySelector('.af.bad,.ans .say,.psol')?.scrollIntoView({block:'center'});
}
/** Same main topic first, then most shared topics; unseen questions before seen ones. */
function sim(q){const P=S.state().progress;return qs.filter(x=>x.id!==q.id&&x.topic===q.topic).map(x=>[x,x.topics.filter(t=>q.topics.includes(t)).length-(P[x.id]?2:0)+(x.source.type==='exam'?.5:0)]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0])}
function help(k,q){
  if(k==='sheet')showHelp('משפטים ונוסחאות',L.sheetHTML(ctx));else showHelp('אינטואיציה',L.intuition(ctx,q));
}
function showHelp(title,html){
  const d=$('#help');d.innerHTML=`<div class="row sp"><h2>${title}</h2><button class="btn" data-x>סגירה</button></div>${html}`;for(const x of d.querySelectorAll('details'))x.ontoggle=()=>fitMath(x);
  d.onclick=e=>{const b=e.target.closest('[data-topic]');if(e.target===d||e.target.closest('[data-x],a'))d.close();if(b){d.close();ctx.topic(b.dataset.topic)}};d.showModal();d.scrollTop=0;fitMath(d);document.fonts?.ready.then(()=>fitMath(d));
}

/* ---------- labs ---------- */
function labs(){
  view.innerHTML=`<h1>מעבדות</h1><p>נחשו קודם, ורק אז הזיזו. ליד כל מעבדה רואים כמה הנושא שלה שכיח בבחינות.</p><div class="labgrid">${LABS.map(l=>`<a class="card labcard" href="#/labs/${l.id}"><svg viewBox="0 0 96 64" aria-hidden="true">${l.ico}</svg><div><h2>${l.name}</h2><p class="mute">${l.desc}</p>${l.freq?badge(TD[l.freq]):'<span class="mute">העשרה</span>'}</div></a>`).join('')}</div>`;view.className='wide';view.onclick=null;
}
function lab(id){
  const l=LABS.find(x=>x.id===id);if(!l)return labs();view.className='wide';
  const rel=applyFilter(qs,{...emptyFilter(),topics:l.topics,high:false});
  view.innerHTML=`<div class="row sp"><h1>${l.name}</h1><a class="btn text" href="#/labs">לכל המעבדות</a></div><p class="mute">${l.desc}</p><div id="lab"></div>${rel.length?`<section><button class="btn" id="rel">${plural(rel.length,'שאלה קשורה אחת','שאלות קשורות')}</button></section>`:''}`;
  view.onclick=null;openLab(id,$('#lab'));fitMath(view);
  $('#lab').addEventListener('click',e=>{if(e.target.closest('button')){fitMath($('#lab'));const r=$('#lab .say');if(r&&e.target.closest('#ck,#sl,#rv'))r.scrollIntoView({block:'nearest'})}});
  if($('#rel'))$('#rel').onclick=()=>{F={...emptyFilter(),topics:[...l.topics]};keep();location.hash='#/practice'};
}

/* ---------- errors and weakness map ---------- */
const pct=x=>Math.round(x*100)+'%';
function weakPanel(n){
  const w=S.weakness(qs,topics.topics).slice(0,n),r=S.stageRates(),tot=r.pick.n+r.solve.n;
  if(tot<4||!qs.length)return `<section class="panel"><h2>מפת החולשות</h2><p class="mute">אחרי כמה שאלות תופיע כאן תמונה של מה כדאי לחזק, ובאיזה נושא.</p></section>`;
  const st=[['pick','ניסיון ראשון'],['solve','שאלה שלמה']].filter(([k])=>r[k].n);
  return `<section class="panel"><h2>מפת החולשות</h2><div class="rates">${st.map(([k,l])=>`<div><b>${pct(r[k].rate)}</b><span>${l}</span></div>`).join('')}</div><p class="mute">ניסיון ראשון: הקלדה או בחירה נכונה בפעם הראשונה. שאלה שלמה: כל הסעיפים סומנו כנכונים. לפי התרגול האחרון של כל שאלה.</p>${w.map(x=>`<div class="weak ${side(x.t.archetype)}"><div><b>${esc(x.t.name)}</b> ${spec(x.t)}</div><span class="n">${pct(x.rate)}</span><span class="track"><i style="width:${x.rate*100}%"></i></span><div class="row"><button class="btn" data-topic="${x.t.id}">תרגול</button><a class="btn text" href="#/guide/${x.t.id}">מדריך</a></div></div>`).join('')}</section>`;
}
function errors(){
  const o=S.openErrors();
  const cnt={};for(const [,e] of o)for(const k of e.kinds)cnt[k]=(cnt[k]||0)+1;
  view.innerHTML=`<h1>טעויות וחולשות</h1>${weakPanel(6)}<h2 style="margin-top:22px">בנק הטעויות</h2>${o.length?`<p>${Object.entries(cnt).map(([k,n])=>`${KIND[k]||esc(k)}: ${n}`).join(', ')}</p><div class="row"><button class="btn main" data-a="run">תרגול הטעויות</button></div>`:'<div class="card"><p>עוד אין טעויות. כל בחירה שגויה, תשובה מוקלדת שגויה או סעיף שסומן כטעות יישמרו כאן ותחזור אחרי יום, 3, 7 ו־16 ימים.</p><a class="btn" href="#/practice">לתרגול</a></div>'}
  ${o.map(([id,e])=>{const q=byId[id];return `<article class="card"><h3>${q?`<a class="tap" href="#/q/${id}">${rich(q.title)}</a>`:esc(id)}</h3><div class="meta"><span>${q?esc(q.source.label):'שאלה שאינה במאגר הטעון'}</span><b>${when(e.due)}</b><span>${e.kinds.map(k=>KIND[k]||esc(k)).join(', ')}</span></div><textarea rows="1" data-n="${id}" aria-label="הערה לטעות" placeholder="מה השתבש?" style="margin-top:10px">${esc(e.note)}</textarea><button class="btn text" data-rm="${id}">הסרה מהבנק</button></article>`}).join('')}
  <section><h2>מעבר בין הטלפון לטאבלט</h2><p class="mute">מייצאים קובץ במכשיר אחד וטוענים בשני. לכל שאלה נשמר העדכון האחרון, ודבר לא נמחק.</p><div class="row"><button class="btn" data-a="export">ייצוא</button><button class="btn" data-a="import">ייבוא</button></div></section>`;
  view.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='run')start(o.map(([i])=>i).filter(i=>byId[i]),'תרגול טעויות');else if(b.dataset.a)act(b.dataset.a);else if(b.dataset.topic)ctx.topic(b.dataset.topic);else if(b.dataset.rm){S.closeError(b.dataset.rm);errors();due();toast('הוסר מהבנק')}};
  view.onchange=e=>{if(e.target.dataset.n){S.setNote(e.target.dataset.n,e.target.value);toast('ההערה נשמרה')}};
}

function settings(){
  const t=S.state().settings.theme;
  view.innerHTML=`<h1>גיבוי, מאגר והגדרות</h1>
  <section class="card"><h2>מאגר השאלות</h2><p>${qs.length?`טעונות ${qs.length} שאלות. המאגר שמור במכשיר הזה בלבד.`:'עדיין לא נטען מאגר.'}</p><div class="row"><button class="btn ${qs.length?'':'main'}" data-a="pack">${qs.length?'טעינת גרסה אחרת':'טעינת מאגר השאלות'}</button>${qs.length?'<button class="btn text" data-a="drop">הסרה מהמכשיר</button>':''}</div></section>
  <section class="card"><h2>ההתקדמות שלי</h2><p>שאלות שתורגלו: ${Object.keys(S.state().progress).length}. טעויות פתוחות: ${S.openErrors().length}.</p><div class="row"><button class="btn" data-a="export">ייצוא</button><button class="btn" data-a="import">ייבוא</button><button class="btn text" data-a="wipe">מחיקת ההתקדמות</button></div></section>
  <section class="card"><h2>תאריך הבחינה</h2><label for="xd" class="mute">לחישוב קצב יומי בדף הבית</label><input type="date" id="xd" value="${esc(S.state().settings.exam||'')}"></section>
  <section class="card"><h2>תצוגה</h2><div class="seg">${[['auto','לפי המכשיר'],['light','בהיר'],['dark','כהה']].map(([k,n])=>`<button data-th="${k}" aria-pressed="${t===k}">${n}</button>`).join('')}</div></section>
  <section class="card"><h2>התקנה למסך הבית</h2><p>באייפון ובאייפד: פתחו בספארי, הקישו על שיתוף ואז על „הוספה למסך הבית”. באנדרואיד: תפריט הדפדפן ואז „התקנת אפליקציה”.</p><p>האפליקציה המותקנת שומרת נתונים בנפרד מהדפדפן, לכן ייתכן שתתבקשו להדביק בה את הקישור האישי פעם אחת. בלי התקנה, ספארי עלול למחוק נתונים של אתר שלא נפתח שבוע, ולכן כדאי להתקין או לייצא גיבוי.</p></section>`;
  $('#xd').onchange=e=>{S.setSetting('exam',e.target.value);toast('נשמר')};
  view.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.th){S.setSetting('theme',b.dataset.th);theme();settings()}
    else if((b.dataset.a==='wipe'||b.dataset.a==='drop')&&!b.dataset.sure){b.dataset.sure=1;b.textContent='לחיצה נוספת תמחק';b.style.color='var(--bad)'}else act(b.dataset.a)};
}

/* ---------- actions ---------- */
async function unlock(k){
  try{const p=await S.unlockPack(k);use(p);toast(p.unsaved?'השאלות נטענו, אבל אין מקום לשמור אותן במכשיר. בפתיחה הבאה תצטרכו שוב את הקישור.':`נטענו ${p.questions.length} שאלות`);return true}catch{toast('הקישור לא תקין, או שאין חיבור לרשת');return false}
}
async function act(a){
  if(a==='link'){const k=$('#lk').value.trim().split(/[\/#]/).pop();if(!k)return toast('קודם מדביקים את הקישור האישי');if(await unlock(k)){route();due()}return}
  if(a==='pack'||a==='import'){const i=$('#file');i.value='';i.onchange=async()=>{try{const f=i.files[0];if(!f)return;const d=JSON.parse(await f.text());
      if(d.kind==='question-pack'){if(!S.validPack(d))throw 0;await S.savePack(d);use(d);toast(`נטענו ${d.questions.length} שאלות`)}
      else if(d.kind==='course-progress')toast(`עודכנו ${S.importData(d)} רשומות`);else throw 0;
      route();due()}catch{toast('הקובץ אינו קובץ מאגר או גיבוי תקין של הקורס הזה')}};i.click()}
  else if(a==='export'){const name=`${COURSE.id}-${new Date().toLocaleDateString('en-CA')}.json`,f=new File([JSON.stringify(S.exportData())],name,{type:'application/json'});
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
    const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),5e3);toast('קובץ הגיבוי ירד למכשיר')}
  else if(a==='wipe'){S.clearAll();L.reset();tries={};keepTries();forget();due();settings();toast('ההתקדמות נמחקה')}
  else if(a==='drop'){await S.dropPack();use(null);settings();toast('המאגר הוסר מהמכשיר')}
}
const use=p=>{G=p?.guides||EMPTY;qs=p?.questions||[];ver=p?.version;byId=Object.assign(Object.create(null),Object.fromEntries(qs.map(q=>[q.id,q])));
  // What the search box also looks in: the names of the topics and theorems of a question.
  const th=Object.fromEntries(G.theorems.map(t=>[t.id,t.name]));for(const q of qs)q.names=[...q.topics.map(t=>TD[t]?.name),...(q.theorems||[]).map(t=>th[t])].join(' ')};
const due=()=>{const n=S.dueErrors().filter(([i])=>byId[i]).length,b=$('#due');b.hidden=!n;b.textContent=n};
const theme=()=>{const t=S.state().settings.theme;t==='auto'?delete document.documentElement.dataset.theme:document.documentElement.dataset.theme=t;for(const m of document.querySelectorAll('meta[name=theme-color]')){m.dataset.own??=m.content;m.content=t==='auto'?m.dataset.own:getComputedStyle(document.body).backgroundColor}refreshLab()};
const needPack=()=>{view.innerHTML=`<h1>לימוד</h1>${noPack()}`;view.onclick=e=>{const a=e.target.closest('[data-a]');a&&act(a.dataset.a)}};
function route(){
  if(!topics)return;const [,a='',b]=location.hash.split('/');
  if(a==='unlock'){history.replaceState(null,'','#/');view.innerHTML='<h1>טוען את השאלות</h1>';unlock(b||'').then(()=>{route();due()});return}
 view.className='';view.onclick=view.onchange=null;document.body.classList.toggle('solving',a==='q'&&!!byId[b]);closeLab();L.stopTick();$('#help').close();if(a!=='q')live=null;
  ({__proto__:null,'':home,practice,q:()=>question(b),labs:()=>!LABS.length?home():b?lab(b):labs(),errors,sheet:()=>qs.length?L.learn(ctx):needPack(),path:()=>qs.length?L.learn(ctx,'path'):needPack(),guide:()=>qs.length?L.guide(ctx,b):needPack(),exam:()=>L.exam(ctx,b),drill:()=>L.drill(ctx),settings}[a]||home)();
  fitMath(view);const tab={q:'practice',exam:'practice',drill:'practice',guide:'sheet',path:'sheet',settings:''}[a]??a;
  for(const l of document.querySelectorAll('#nav a'))l.getAttribute('href')==='#/'+tab?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current');
}
// Back returns to the place that was left; a tap on a link opens at the top.
history.scrollRestoration='manual';const pos={};let here=location.hash,tapped=0;
addEventListener('scroll',()=>{pos[here]=scrollY},{passive:true});
addEventListener('hashchange',()=>{const back=Date.now()-tapped>700,h=$('#help');
  // Where the browser does not close a dialog on Back by itself, Back closes it and the page underneath stays.
  if(h.open){h.close();history.forward();return}
  here=location.hash;const y=back?pos[here]||0:0;route();scrollTo(0,y);view.focus({preventScroll:true})});
// The second tap of a double tap must not land on whatever the first one has just drawn, or confirm a deletion.
let last={t:0};addEventListener('click',e=>{const now=Date.now(),b=e.target.closest?.('button,a');tapped=now;
  if(b&&e.clientX&&now-last.t<350&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<12&&(b!==last.b||b.dataset.sure)&&!b.closest('#lab')){e.preventDefault();e.stopPropagation();return}
  last={t:now,x:e.clientX,y:e.clientY,b};
  if(b?.matches('a[href^="#/q/"]')&&!b.closest('.go,.move')){renew(b.hash.slice(4));keepTries()}},true);
document.querySelector('.skip').onclick=e=>{e.preventDefault();view.focus();view.scrollIntoView()};
addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='lk')act('link')});
// The app often stays in memory overnight: the due badge and the home screen follow the date.
let today=new Date().toDateString();document.addEventListener('visibilitychange',()=>{const d=new Date().toDateString();if(document.hidden||d===today)return;today=d;due();if(/^#?\/?$/.test(location.hash)||location.hash==='#/errors'){route()}});
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{fitMath(view);refreshLab()},120)});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',refreshLab);
const ctx={view,start,pane:showHelp,badge,spec,side,noPack,act:a=>act(a),due:()=>due(),topic:t=>start(applyFilter(qs,{...emptyFilter(),topics:[t]}).map(q=>q.id),TD[t].name),get qs(){return qs},get byId(){return byId},get TD(){return TD},get topics(){return topics},get G(){return G}};
S.onSaveError(()=>toast('אין מקום פנוי במכשיר, ולכן ההתקדמות לא נשמרת. פנו מקום וייצאו גיבוי.'));
try{topics=await(await fetch('data/topics.json')).json()}catch(e){view.innerHTML='<h1>האפליקציה לא נטענה</h1><p>בדקו את החיבור לרשת ונסו שוב.</p><button class="btn main">לנסות שוב</button>';view.onclick=e=>e.target.closest('button')&&location.reload();throw e}
TD=Object.assign(Object.create(null),Object.fromEntries(topics.topics.map(t=>[t.id,t])));
theme();use(await S.loadPack());
// Offline, an older offline copy answers the personal link with the app itself: hide the key and say what happened.
if(location.pathname.endsWith('open.html')){history.replaceState(null,'','./#/');toast('אין חיבור לרשת, ולכן הקישור לא נטען. התחברו ופתחו אותו שוב.')}
route();due();
if(qs.length&&ver!==topics.version)S.packKey().then(async k=>{if(k){use(await S.unlockPack(k));if(!live)route()}}).catch(()=>{});
document.fonts?.ready.then(()=>{fitMath(view);refreshLab()});
if(navigator.serviceWorker?.controller){let once;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!once&&!live&&!L.busy()){once=1;location.reload()}})}
if('serviceWorker' in navigator&&location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});
