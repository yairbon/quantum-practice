// Spin 1/2 on the Bloch sphere: probabilities along three axes, collapse on measurement, precession about z.
import {slider,inline,block,fx,by} from '../labs-kit.js';
import {fitMath} from '../math.js';
const AX={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
export default {id:'bloch',name:'כדור בלוך ומדידת ספין',desc:'רואים איך מצב ספין חצי נראה על הכדור, מה ההסתברויות לכל תוצאה, מה מדידה עושה למצב ואיך שדה מגנטי מסובב אותו.',topics:['spin'],freq:'spin',
 ico:'<circle cx="48" cy="32" r="28" stroke="var(--mute)"/><ellipse cx="48" cy="32" rx="28" ry="9" stroke="var(--line)"/><path stroke="var(--freq)" d="M48 32 66 16"/>',
 open(root){
  root.innerHTML=`<div class="lab"><div><canvas id="c" role="img" aria-label="כדור בלוך ווקטור הספין"></canvas><div id="st" class="say"></div></div>
   <div>${slider('th',inline('\\theta'),0,180,1,60)}${slider('ph',inline('\\varphi_0'),0,360,1,0)}${slider('t','זמן בשדה בכיוון z: '+inline('\\Omega t'),0,720,5,0)}
   <div id="pr"></div><p>מדידה (תוצאה אקראית לפי כלל בורן, והמצב קורס אליה):</p><div class="row">${['x','y','z'].map(k=>`<button class="btn" data-m="${k}">מדידת σ<sub>${k}</sub></button>`).join('')}</div><div id="res" class="say" aria-live="polite"></div></div></div>
   <div class="card"><h3>נחשו לפני שמודדים</h3><p>המצב הוא ${inline('|0\\rangle')}. מודדים ${inline('\\sigma_x')} ואז שוב ${inline('\\sigma_z')}. מה ההסתברות לקבל שוב ${inline('+1')}?</p><button class="btn" id="rv">הצגת התשובה</button><div id="a"></div></div>`;
  const $=by(root),c=$('c');
  const vec=()=>{const th=+$('th').value*Math.PI/180,ph=(+$('ph').value+ +$('t').value)*Math.PI/180;return [Math.sin(th)*Math.cos(ph),Math.sin(th)*Math.sin(ph),Math.cos(th)]};
  const draw=()=>{const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const w=c.clientWidth||320,h=280,d=Math.min(devicePixelRatio||1,3),g=c.getContext('2d');c.width=w*d;c.height=h*d;c.style.height=h+'px';g.setTransform(d,0,0,d,0,0);
    const R=Math.min(w,h)/2-28,cx=w/2,cy=h/2,az=-.5,el=.35;
    const P=([x,y,z])=>{const u=x*Math.cos(az)-y*Math.sin(az),v=x*Math.sin(az)+y*Math.cos(az);/* view from the front, slightly above */const X=v,Y=z*Math.cos(el)-u*Math.sin(el);return [cx+R*X,cy-R*Y]};
    const path=(pts,col,wd=1.2,dash=[])=>{g.strokeStyle=css(col);g.lineWidth=wd;g.setLineDash(dash);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...P(p)):g.moveTo(...P(p)));g.stroke();g.setLineDash([])};
    const ring=f=>Array.from({length:73},(_,i)=>f(i*Math.PI/36));
    g.strokeStyle=css('--line');g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
    path(ring(t=>[Math.cos(t),Math.sin(t),0]),'--line');path(ring(t=>[Math.cos(t),0,Math.sin(t)]),'--line');
    g.font='14px Assistant,sans-serif';g.textAlign='center';g.direction='ltr';
    for(const [k,v] of Object.entries(AX)){path([v.map(q=>-q),v],'--mute',1,[3,4]);const p=P(v.map(q=>q*1.17));g.fillStyle=css('--mute');g.fillText(k,p[0],p[1]+4)}
    const n=vec(),th=+$('th').value*Math.PI/180;path(ring(t=>[Math.sin(th)*Math.cos(t),Math.sin(th)*Math.sin(t),Math.cos(th)]),'--time',1.2,[4,4]);
    path([[0,0,0],n],'--freq',3.4);const p=P(n);g.fillStyle=css('--freq');g.beginPath();g.arc(p[0],p[1],6,0,7);g.fill();
    $('tho').textContent=$('th').value+'°';$('pho').textContent=$('ph').value+'°';$('to').textContent=$('t').value+'°';
    $('st').innerHTML=block(`|\\psi\\rangle=\\cos\\tfrac{\\theta}{2}|0\\rangle+e^{i\\varphi}\\sin\\tfrac{\\theta}{2}|1\\rangle`)+block(`\\langle\\vec\\sigma\\rangle=(${n.map(q=>fx(q,2).replace('−','-')).join(',\\ ')})`);
    $('pr').innerHTML=`<table class="keep"><tr><th>מדידה</th><th>${inline('P(+1)')}</th><th>${inline('P(-1)')}</th></tr>${['x','y','z'].map((k,i)=>`<tr><td>${inline('\\sigma_'+k)}</td><td dir="ltr">${fx((1+n[i])/2,2)}</td><td dir="ltr">${fx((1-n[i])/2,2)}</td></tr>`).join('')}</table>`;
    fitMath(root)};
  const set=(th,ph)=>{$('th').value=th;$('ph').value=ph;$('t').value=0;draw()};
  for(const b of root.querySelectorAll('[data-m]'))b.onclick=()=>{const k=b.dataset.m,i='xyz'.indexOf(k),p=(1+vec()[i])/2,up=Math.random()<p;
    set(k==='z'?(up?0:180):90,k==='x'?(up?0:180):k==='y'?(up?90:270):0);
    $('res').innerHTML=`התקבל ${inline(up?'+1':'-1')} (ההסתברות הייתה ${inline(fx(up?p:1-p,2))}). המצב עכשיו הוא המצב העצמי המתאים, ומדידה חוזרת באותו ציר תיתן את אותה תוצאה.`;fitMath($('res'))};
  for(const i of ['th','ph','t'])$(i).oninput=()=>{$('res').innerHTML='';draw()};
  $('rv').onclick=()=>{$('a').innerHTML=`<div class="say">${inline('1/2')}. המדידה של ${inline('\\sigma_x')} הקריסה את המצב לקו המשווה, והמידע על ${inline('z')} אבד. זה מפני ש־${inline('\\sigma_x')} ו־${inline('\\sigma_z')} לא מתחלפים.</div>`;fitMath($('a'))};
  draw();return draw}};
