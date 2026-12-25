// Energy bands of the Kronig-Penney potential. Units: ħ = m = 1, period a = 1.
import {Plot} from '../plot.js';
import {slider,switcher,onSwitch,inline,block,fx,by} from '../labs-kit.js';
import {fitMath} from '../math.js';
const EMAX=80;
/** Right side of cos(ka)=F(E): finite barriers of height V0 and width D, wells of width 1-D. */
function F(E,V0,D){
  const b=1-D,al=Math.sqrt(2*Math.max(E,1e-9)),d=V0-E;
  if(Math.abs(d)<1e-7) return Math.cos(al*b)-al*D/2*Math.sin(al*b);
  const g=Math.sqrt(2*Math.abs(d)),C=Math.cos(al*b),S=Math.sin(al*b);
  return d>0?C*Math.cosh(g*D)+(g*g-al*al)/(2*al*g)*S*Math.sinh(g*D):C*Math.cos(g*D)-(al*al+g*g)/(2*al*g)*S*Math.sin(g*D);
}
/** Allowed energy ranges, edges refined by bisection. */
function bands(V0,D){
  const ok=E=>Math.abs(F(E,V0,D))<=1,edge=(lo,hi)=>{const s=ok(lo);for(let i=0;i<40;i++){const m=(lo+hi)/2;ok(m)===s?lo=m:hi=m}return (lo+hi)/2};
  // A gap can be narrower than any fixed step, so every extremum of F is located and sampled too.
  const f=E=>F(E,V0,D),pts=[.001];
  for(let E=.021,a=f(.001),b=f(E);E<EMAX*1.6;E+=.02){const c=f(E+.02);
    if((b-a)*(c-b)<0){const top=b>a;let l=E-.02,h=E+.02;for(let i=0;i<50;i++){const m=l+(h-l)/3,n=h-(h-l)/3;(f(m)<f(n))===top?l=m:h=n}const x=(l+h)/2;if(x<E)pts.push(x,E);else pts.push(E,x)}else pts.push(E);
    a=b;b=c}
  const out=[];let prev=ok(.001),from=prev?.001:null,e=.001;
  for(const E of pts){if(out.length>=5)break;const o=ok(E);if(o!==prev){if(o)from=edge(e,E);else out.push([from,edge(e,E)]);prev=o}e=E}
  return out;
}
/** E(k) of one band for 0<=k<=π. */
function Ek([lo,hi],k,V0,D){const c=Math.cos(k),up=F(lo,V0,D)>F(hi,V0,D);let a=lo,b=hi;
  for(let i=0;i<34;i++){const m=(a+b)/2;(F(m,V0,D)>c)===up?a=m:b=m}return (a+b)/2}
export default {id:'bands',name:'פסי אנרגיה (קרוניג פני)',desc:'משנים את המחסום ורואים איך נפתחים פערים, מה קורה למסה האפקטיבית ומתי החומר מוליך.',topics:['bands'],freq:'bands',
 ico:'<path stroke="var(--time)" d="M8 56C26 54 36 44 48 42S70 54 88 56"/><path stroke="var(--freq)" d="M8 8C26 12 36 24 48 26S70 12 88 8"/><path stroke="var(--line)" d="M4 34h88"/>',
 open(root){
  root.innerHTML=`<div class="lab"><div><canvas id="c" role="img" aria-label="גרף E כתלות ב־k באזור ברילואן הראשון"></canvas><p class="mute">אופקי: ${inline('ka')} באזור ברילואן הראשון. אנכי: אנרגיה ביחידות ${inline('\\hbar^2/ma^2')}.</p></div>
   <div>${slider('v','גובה המחסום '+inline('V_0'),1,60,1,15)}${slider('d','רוחב המחסום '+inline('\\Delta/a'),.05,.5,.01,.2)}
   <p>אלקטרונים לתא יחידה:</p>${switcher('ne',[['1','1'],['2','2'],['3','3'],['4','4']])}<div id="m" class="say" aria-live="polite"></div>
   <p>מסה אפקטיבית בתחתית הפס:</p>${switcher('bn',[['0','פס 1'],['1','פס 2'],['2','פס 3']])}<div id="em" class="say" aria-live="polite"></div></div></div>
   <div class="card"><h3>נחשו לפני שמזיזים</h3><p>מגביהים את המחסום. מה יקרה לרוחב של הפס הראשון, ומה יקרה למסה האפקטיבית בתחתיתו?</p><button class="btn" id="rv">הצגת התשובה</button><div id="a"></div></div>
   <details><summary>מאיפה הגרף</summary><p>זהו ידע כללי, לא מחומרי הקורס: תנאי הקיום של פתרון בלוך בפוטנציאל של מחסומים מלבניים הוא ${inline('\\cos ka=F(E)')}. אנרגיה שבה ${inline('|F(E)|>1')} נמצאת בפער.</p></details>`;
  const $=by(root),P=new Plot($('c'),{x:[-Math.PI,Math.PI],y:[0,EMAX],h:320,xt:[[-Math.PI,'−π'],[0,'0'],[Math.PI,'π']],yt:[20,40,60]});
  let ne=1,bn=0;
  const draw=()=>{const V0=+$('v').value,D=+$('d').value;$('vo').textContent=V0;$('do').textContent=fx(D,2);
   const B=bands(V0,D);P.begin();const g=P.g,css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
   // each band holds 2 electrons per cell, spin included
   const full=Math.floor(ne/2),half=ne%2;
   B.forEach((band,i)=>{g.globalAlpha=.1;g.fillStyle=css('--time');const t=Math.min(band[1],EMAX*2);g.fillRect(0,P.Y(t),P.w,P.Y(band[0])-P.Y(t));g.globalAlpha=1;
     P.line(k=>Ek(band,Math.abs(k),V0,D),'--time',{w:i===bn?3.6:2});
     if(i<full)P.line(k=>Ek(band,Math.abs(k),V0,D),'--freq',{w:3});
     if(i===full&&half){const low=F(band[0],V0,D)>0?[[-Math.PI/2,Math.PI/2]]:[[-Math.PI,-Math.PI/2],[Math.PI/2,Math.PI]];for(const [from,to] of low)P.line(k=>Ek(band,Math.abs(k),V0,D),'--freq',{w:3,from,to})}});
   const gap=B[full]&&!half&&full?B[full][0]-B[full-1][1]:0;
   $('m').innerHTML=half?`<b>מתכת.</b> הפס העליון שמאוכלס מלא רק בחציו, ויש מצבים פנויים צמודים לרמת פרמי.`:gap>1e-3?`<b>מבודד או מוליך למחצה.</b> הפסים המאוכלסים מלאים, והפער לפס הבא הוא ${inline(fx(gap,gap<.1?3:1))}. ככל שהפער קטן יותר, יותר אלקטרונים עוברים אותו בחום.`:`<b>מתכת.</b> אין כאן פער בין הפס המלא לפס הבא.`;
   const band=B[bn];
   if(band){const k0=F(band[0],V0,D)>0?0:Math.PI,h=.002,k1=k0?Math.PI-h:h,m=h*h/(2*(Ek(band,k1,V0,D)-Ek(band,k0,V0,D)));
     P.line(k=>band[0]+(Math.abs(k)-k0)**2/(2*m),'--freq',{w:1.6,dash:[5,4],from:k0?Math.PI-1.3:-1.3,to:k0?Math.PI:1.3});if(k0)P.line(k=>band[0]+(k+k0)**2/(2*m),'--freq',{w:1.6,dash:[5,4],from:-Math.PI,to:-Math.PI+1.3});
     $('em').innerHTML=`${block(`m^*/m\\approx ${m>99?'\\text{>99}':m<.001?'\\text{<0.001}':fx(m,m<.1?3:2)}`)}<p class="mute">התחתית ב־${inline(k0?'ka=\\pm\\pi':'k=0')}. הקו המקווקו הוא קירוב פרבולי. רוחב הפס: ${inline(fx(band[1]-band[0],2))}.</p>`}
   else $('em').textContent='הפס מחוץ לתחום.';
   fitMath(root)};
  for(const i of ['v','d'])$(i).oninput=draw;
  onSwitch(root,'ne',k=>{ne=+k;draw()});onSwitch(root,'bn',k=>{bn=+k;draw()});
  $('rv').onclick=()=>{$('a').innerHTML='<div class="say">הפס מצטמצם, כי קשה יותר לעבור בין בורות שכנים. פס שטוח יותר הוא עקמומיות קטנה יותר, ולכן מסה אפקטיבית גדולה יותר. בגבול של מחסום אינסופי כל פס הופך לרמה בודדת של בור אינסופי.</div>'};
  draw();return draw}};
