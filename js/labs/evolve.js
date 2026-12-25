// Time evolution of a superposition of two stationary states. Units: ħ = m = 1.
import {Plot} from '../plot.js';
import {slider,switcher,onSwitch,inline,block,fx,by} from '../labs-kit.js';
import {fitMath} from '../math.js';
const SYS={
 well:{x:[0,1],E:n=>(n*Math.PI)**2/2,phi:(n,x)=>Math.SQRT2*Math.sin(n*Math.PI*x),levels:[1,2,3,4],h:5,xt:[[0,'0'],[.5,'L/2'],[1,'L']]},
 ho:{x:[-5,5],E:n=>n+.5,phi:(n,x)=>{let a=0,b=Math.PI**-.25*Math.exp(-x*x/2);for(let k=0;k<n;k++){[a,b]=[b,Math.sqrt(2/(k+1))*x*b-Math.sqrt(k/(k+1))*a]}return b},levels:[0,1,2,3],h:.9,xt:[-4,-2,0,2,4]}};
export default {id:'evolve',name:'התפתחות בזמן של סופרפוזיציה',desc:'מחברים שני מצבים עצמיים ורואים מתי צפיפות ההסתברות זזה, באיזה קצב, ומתי הממוצע של x נשאר במקום.',topics:['dynamics','wells','ho','ehrenfest'],freq:'wells',
 ico:'<path stroke="var(--time)" d="M6 52C18 52 20 8 32 8s14 44 26 44 14-22 32-22"/><path stroke="var(--mute)" d="M4 56h88"/>',
 open(root){
  root.innerHTML=`<div class="lab"><div>${switcher('s',[['well','בור אינסופי'],['ho','אוסילטור']])}<canvas id="c" role="img" aria-label="צפיפות ההסתברות כתלות במקום"></canvas><canvas id="m" role="img" aria-label="הממוצע של x כתלות בזמן"></canvas><p class="mute">למעלה ${inline('|\\psi(x,t)|^2')}, והקו המקווקו הוא ${inline('\\langle x\\rangle')}. למטה ${inline('\\langle x\\rangle(t)')} לאורך שני מחזורים.</p></div>
   <div><p>מצב ראשון:</p><div id="na"></div><p>מצב שני:</p><div id="nb"></div>${slider('w','משקל המצב השני '+inline('|c_2|^2'),0,1,.05,.5)}${slider('t','זמן '+inline('t/T'),0,2,.01,0)}<button class="btn" id="pl">הפעלה</button><div id="i" class="say"></div></div></div>
   <div class="card"><h3>נחשו לפני שמגלים</h3><p>בבור אינסופי מחברים את המצבים 1 ו־3. האם ${inline('\\langle x\\rangle')} תלוי בזמן? והאם ${inline('|\\psi|^2')} תלוי בזמן?</p><button class="btn" id="rv">הצגת התשובה</button><div id="a"></div></div>`;
  const $=by(root),C=new Plot($('c'),{x:[0,1],y:[0,5],h:200}),M=new Plot($('m'),{x:[0,2],y:[0,1],h:130,xt:[[0,'0'],[1,'T'],[2,'2T']]});
  let sys='well',a=1,b=2,run=0,time=0;
  const pick=()=>{const S=SYS[sys];for(const [id,v] of [['na',a],['nb',b]])$(id).innerHTML=`<div class="seg" role="group">${S.levels.map(n=>`<button data-k="${n}" aria-pressed="${n===v}">${n}</button>`).join('')}</div>`};
  const state=()=>{const S=SYS[sys],w=a===b?0:+$('w').value,c1=Math.sqrt(1-w),c2=a===b?1:Math.sqrt(w),dE=S.E(b)-S.E(a);
    const N=300,[x0,x1]=S.x,dx=(x1-x0)/N;let x11=0,x22=0,x12=0;
    for(let i=0;i<N;i++){const x=x0+(i+.5)*dx,p=S.phi(a,x),q=S.phi(b,x);x11+=x*p*p*dx;x22+=x*q*q*dx;x12+=x*p*q*dx}
    const k1=a===b?0:c1,mean=ph=>k1*k1*x11+c2*c2*x22+2*k1*c2*x12*Math.cos(ph);return {S,c1:k1,c2,dE,mean,x12}};
  const draw=()=>{const {S,c1,c2,dE,mean,x12}=state(),tau=time,ph=2*Math.PI*tau;
    $('wo').textContent=fx(+$('w').value,2);$('to').textContent=fx(tau,2);
    Object.assign(C,{x:S.x,y:[0,S.h],xt:S.xt});const rho=x=>{const p=c1*S.phi(a,x),q=c2*S.phi(b,x);return p*p+q*q+2*p*q*Math.cos(ph)};
    C.begin().area(rho,'--time').line(rho,'--time').vline(mean(ph),'--freq');
    const d=S.x[1]-S.x[0],mid=(S.x[0]+S.x[1])/2,half=sys==='well'?.3:2.5;Object.assign(M,{y:[mid-half,mid+half],yt:[[mid,sys==='well'?'L/2':'0']]});
    M.begin().line(t=>mean(2*Math.PI*t),'--freq').dot(tau,mean(ph),'--freq');
    const moves=Math.abs(c1*c2*x12)>1e-4;
    $('i').innerHTML=a===b||c1*c2===0?'<b>מצב עצמי יחיד.</b> זהו מצב סטציונרי: שום דבר לא תלוי בזמן.':`${block(`T=\\frac{2\\pi\\hbar}{|E_{${b}}-E_{${a}}|}`)}<p>${moves?`הממוצע ${inline('\\langle x\\rangle')} מתנדנד.`:`הצפיפות משתנה, אבל ${inline('\\langle x\\rangle')} <b>קבוע</b>, כי ${inline(`\\langle ${a}|x|${b}\\rangle`)} ${sys==='well'?'מתאפס כששני המצבים באותה זוגיות':'שונה מאפס רק כשהמספרים נבדלים ב־1'}.`}</p>`;
    fitMath(root)};
  const stop=()=>{cancelAnimationFrame(run);run=0;$('pl').textContent='הפעלה'};
  const play=()=>{let last=performance.now();const step=now=>{if(!$('c').isConnected)return;time=(time+Math.min(now-last,60)/3500)%2;$('t').value=time;last=now;draw();run=requestAnimationFrame(step)};run=requestAnimationFrame(step);$('pl').textContent='עצירה'};
  $('pl').onclick=()=>run?stop():play();$('t').oninput=()=>{stop();time=+$('t').value;draw()};$('w').oninput=draw;
  onSwitch(root,'s',k=>{sys=k;[a,b]=k==='well'?[1,2]:[0,1];pick();draw()});
  for(const id of ['na','nb'])$(id).onclick=e=>{const n=e.target.closest('button');if(!n)return;id==='na'?a=+n.dataset.k:b=+n.dataset.k;pick();draw()};
  $('rv').onclick=()=>{a=1;b=3;sys='well';for(const x of $('s').children)x.setAttribute('aria-pressed',x.dataset.k==='well');$('w').value=.5;pick();draw();$('a').innerHTML='<div class="say">הצפיפות כן משתנה, כי יש הפרש אנרגיות. הממוצע לא: שני המצבים סימטריים סביב אמצע הבור, ולכן איבר המטריצה בין 1 ל־3 מתאפס. הגרף עודכן למקרה הזה.</div>'};
  pick();draw();return draw}};
