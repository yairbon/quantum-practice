import {COURSE} from './course.js';
// Reads a typed answer, shows how it was understood, and compares it with the known answer. No eval.
const C=(re,im=0)=>({re,im}),add=(a,b)=>C(a.re+b.re,a.im+b.im),neg=a=>C(-a.re,-a.im),mul=(a,b)=>C(a.re*b.re-a.im*b.im,a.re*b.im+a.im*b.re),
 abs=a=>Math.hypot(a.re,a.im),div=(a,b)=>{const d=b.re*b.re+b.im*b.im;return C((a.re*b.re+a.im*b.im)/d,(a.im*b.re-a.re*b.im)/d)},
 exp=a=>C(Math.exp(a.re)*Math.cos(a.im),Math.exp(a.re)*Math.sin(a.im)),ln=a=>C(Math.log(abs(a)),Math.atan2(a.im,a.re)),half=a=>C(a.re/2,a.im/2),I=C(0,1);
function pow(a,b){
  if(Math.abs(b.im)<1e-12&&Math.abs(b.re-Math.round(b.re))<1e-9&&Math.abs(b.re)<=64){let n=Math.abs(Math.round(b.re)),r=C(1);while(n--)r=mul(r,a);return b.re<0?div(C(1),r):r}
  return abs(a)===0?C(0):exp(mul(b,ln(a)));
}
const cosh=a=>half(add(exp(a),exp(neg(a)))),sinh=a=>half(add(exp(a),neg(exp(neg(a)))));
const cos=a=>cosh(mul(I,a)),sin=a=>neg(mul(I,sinh(mul(I,a))));
const IM=COURSE.imaginary||'i';
const FN={sinh,cosh,sin,cos,tan:a=>div(sin(a),cos(a)),cot:a=>div(cos(a),sin(a)),tanh:a=>div(sinh(a),cosh(a)),coth:a=>div(cosh(a),sinh(a)),arctan:a=>C(Math.atan(a.re)),exp,ln,log:ln,sqrt:a=>a.im===0&&a.re>=0?C(Math.sqrt(a.re)):exp(half(ln(a))),abs:a=>C(abs(a)),sign:a=>C(Math.sign(a.re)),sgn:a=>C(Math.sign(a.re))};
const NAMES=[...Object.keys(FN),'pi'].sort((a,b)=>b.length-a.length);
export class Bad extends Error{}
const FR={'½':'(1/2)','⅓':'(1/3)','⅔':'(2/3)','¼':'(1/4)','¾':'(3/4)','⅛':'(1/8)','⅜':'(3/8)','⅝':'(5/8)','⅞':'(7/8)','⅕':'(1/5)','⅖':'(2/5)','⅗':'(3/5)','⅘':'(4/5)','⅙':'(1/6)','⅚':'(5/6)','⅐':'(1/7)','⅑':'(1/9)','⅒':'(1/10)'},FRS=Object.keys(FR).join(''),SUP={'⁻':'-','⁺':'+','ⁿ':'n','⁰':0,'¹':1,'²':2,'³':3,'⁴':4,'⁵':5,'⁶':6,'⁷':7,'⁸':8,'⁹':9};
function lex(s,vars){
  s=s.replace(/k_?\s*\{?B\}?\s*T/g,vars.includes('kT')?'kT':'kBT').replace(/_/g,'').replace(/[₀₁₂₃₄₅₆₇₈₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ]+/g,m=>'^('+[...m].map(c=>SUP[c]).join('')+')').replace(new RegExp(`(\\d+)([${FRS}])`,'g'),(_,n,c)=>`(${n}+${FR[c]})`).replace(new RegExp(`[${FRS}]`,'g'),c=>FR[c]).replace(/[−–—‐‑]/g,'-').replace(/[·×∙⋅•]/g,'*').replace(/[÷:⁄∕]/g,'/').replace(/π/g,'pi').replace(/√/g,'sqrt').replace(/ħ|ℏ/g,'hbar').replace(/ω/g,'w').replace(/Ω/g,vars.includes('Om')?'Om':'w').replace(/α/g,vars.includes('al')?'al':'a').replace(/β/g,'be').replace(/θ/g,'th').replace(/[φϕ]/g,'ph').replace(/λ/g,vars.includes('lam')?'lam':'la').replace(/[εϵ]/g,'eps').replace(/μ/g,'mu').replace(/δ/g,'d').replace(/Δ|∆/g,vars.includes('De')?'De':'Δ').replace(/ψ/g,'psi').replace(/σ/g,vars.includes('s')?'s':'σ').replace(/I(?!0)/g,vars.includes('I0')?'I0':'I').replace(/\*\*/g,'^').replace(/[[{]/g,'(').replace(/[\]}]/g,')');
  // Named symbols of a question (hbar, w, k0 ...) may be typed by name or with the Greek letter.
  const named=vars.filter(v=>v.length>1).sort((a,b)=>b.length-a.length);
  const out=[],push=x=>out.push({...x,sp:i>0&&/\s/.test(s[i-1])});let i=0;
  while(i<s.length){
    const r=s.slice(i);let m;
    if(/^\s/.test(r)){i++;continue}
    if(m=r.match(/^(\d+([.,]\d+)?|[.]\d+)/)){push({k:'n',v:m[0].replace(',','.')});i+=m[0].length;continue}
    if(/^[-+*/^()|]/.test(r)){push({k:r[0]});i++;continue}
    const nv=named.find(n=>r.startsWith(n));
    if(nv){push({k:'v',v:nv});i+=nv.length;continue}
    const w=NAMES.find(n=>r.toLowerCase().startsWith(n));
    if(w){push(w==='pi'?{k:'c',v:'pi'}:{k:'f',v:w});i+=w.length;continue}
    if(vars.includes(r[0])){push({k:'v',v:r[0]});i++;continue}
    const c=r[0].toLowerCase();
    if(vars.includes(c))push({k:'v',v:c});else if(c==='e'||c===IM)push({k:'c',v:c==='e'?c:'i'});
    else throw new Bad(/[a-z]/.test(c)?`האות ${r[0]} לא מוכרת בשאלה הזו.${vars.length?` ${vars.length>1?'המשתנים כאן הם':'המשתנה כאן הוא'} ${vars.map(v=>({w:'ω',hbar:'ħ',al:'α',be:'β',th:'θ',ph:'φ',lam:'λ',la:'λ',eps:'ε',mu:'μ',Om:'Ω',De:'Δ',psi:'ψ'})[v]||v).join(', ')}.`:' התשובה היא מספר.'}`:`התו ${r[0]} לא מובן לי.`);
    i++;
  }
  return out;
}
/** tight: 1/2π is 1/(2π), while 1/2 e^x stays a half of e^x. wide: e^-2x is e^(-2x). check() tries every reading, and the preview shows the one that is used. */
export function parse(src,vars=[],tight=true,wide=false,open=true){
  const t=lex(src,vars);let p=0,bars=0;const at=k=>t[p]?.k===k,starts=()=>t[p]&&('ncvf('.includes(t[p].k)||t[p].k==='|'&&!bars);
  const need=(k,m)=>{if(!at(k))throw new Bad(m);p++};
  const sum=()=>{let a=prod();while(at('+')||at('-')){const o=t[p++].k;a={o,a,b:prod()}}return a};
  const sticks=()=>{const x=t[p];return x&&(x.k==='n'||x.k==='v'||x.k==='c'&&x.v!=='e'||x.k==='f'&&x.v==='sqrt'||open&&x.k==='('&&!x.sp)};
  const below=()=>{let a=unary();if(tight)while(sticks())a={o:'.',a,b:power()};return a};
  const prod=()=>{let a=unary();for(;;){if(at('*')||at('/')){const o=t[p++].k;a={o,a,b:o==='/'?below():unary()}}else if(starts())a={o:'.',a,b:power()};else return a}};
  const unary=()=>{if(at('-')){p++;return{o:'neg',a:unary()}}if(at('+')){p++;return unary()}return power()};
  const expo=()=>{if(at('-')){p++;return{o:'neg',a:expo()}}if(at('+'))p++;let a=power();if(wide)while(starts()&&!at('(')&&t[p].v!=='e')a={o:'.',a,b:power()};return a};
  const power=()=>{const a=atom();if(at('^')){p++;return{o:'^',a,b:expo()}}return a};
  // sin 2x takes the whole product, sqrt 2 takes one factor.
  const arg=f=>{if(at('(')||at('|')&&!bars)return atom();if(at('-')){p++;return{o:'neg',a:arg(f)}}let a=power();if(f!=='sqrt')while(t[p]&&'ncv'.includes(t[p].k)&&t[p].v!=='e')a={o:'.',a,b:power()};return a};
  const atom=()=>{const x=t[p++];if(!x)throw new Bad('הביטוי נקטע באמצע.');
    if(x.k==='n')return{o:'n',v:x.v};if(x.k==='c'||x.k==='v')return{o:x.k,v:x.v};
    if(x.k==='('){const b=bars;bars=0;const a=sum();bars=b;need(')','חסר סוגר סוגר.');return{o:'()',a}}
    if(x.k==='|'){bars++;const a=sum();need('|','חסר קו שני לערך המוחלט.');bars--;return{o:'f',f:'abs',a}}
    if(x.k==='f'){let e=null;if(at('^')&&x.v!=='sqrt'){p++;e=at('(')?atom():{o:'n',v:t[p]?.k==='n'?t[p++].v:(()=>{throw new Bad('אחרי ^ צריך מספר.')})()}}const a=arg(x.v),f={o:'f',f:x.v,a:a.o==='()'?a.a:a};return e?{o:'^',a:f,b:e}:f}
    throw new Bad(x.k===')'?'יש סוגר מיותר.':`הסימן ${x.k} במקום לא צפוי.`)};
  if(!t.length)throw new Bad('עוד לא נכתבה תשובה.');
  const a=sum();if(p<t.length)throw new Bad(t[p].k===')'?'יש סוגר מיותר.':'הביטוי לא מובן לי עד הסוף.');return a;
}
export function evaluate(n,env={}){
  const g=x=>evaluate(x,env);
  switch(n.o){case 'n':return C(+n.v);case 'c':return n.v==='pi'?C(Math.PI):n.v==='e'?C(Math.E):I;case 'v':return C(env[n.v]);
    case '()':return g(n.a);case 'neg':return neg(g(n.a));case '+':return add(g(n.a),g(n.b));case '-':return add(g(n.a),neg(g(n.b)));
    case '*':case '.':return mul(g(n.a),g(n.b));case '/':return div(g(n.a),g(n.b));
    case '^':return n.a.o==='c'&&n.a.v==='e'?exp(g(n.b)):pow(g(n.a),g(n.b));case 'f':return FN[n.f](g(n.a))}
}
export const GREEK={w:'\\omega',hbar:'\\hbar',al:'\\alpha',be:'\\beta',th:'\\theta',ph:'\\varphi',lam:'\\lambda',la:'\\lambda',eps:'\\varepsilon',mu:'\\mu',Om:'\\Omega',k0:'k_0',k1:'k_1',k2:'k_2',nx:'n_x',ny:'n_y',nz:'n_z',E0:'E_0',I0:'I',V0:'V_0',a0:'a_0',x0:'x_0',t0:'t_0',fL:'f_L',EF:'E_F',kT:'k_BT',me:'m_e',De:'\\Delta',psi:'\\psi',ai:'a_i',ar:'a_r'},bare=n=>n.o==='()'?n.a:n;
export function toTex(n){
  switch(n.o){case 'n':return n.v;case 'c':return n.v==='pi'?'\\pi':n.v==='i'?IM:n.v;case 'v':return GREEK[n.v]||n.v;case '()':return `\\left(${toTex(n.a)}\\right)`;case 'neg':return '-'+toTex(n.a);
    case '+':case '-':return toTex(n.a)+n.o+toTex(n.b);case '*':return toTex(n.a)+'\\cdot '+toTex(n.b);case '.':return toTex(n.a)+(n.b.o==='n'?'\\cdot ':'\\,')+toTex(n.b);
    case '/':return `\\frac{${toTex(bare(n.a))}}{${toTex(bare(n.b))}}`;case '^':return `{${toTex(n.a)}}^{${toTex(bare(n.b))}}`;
    case 'f':return n.f==='sqrt'?`\\sqrt{${toTex(n.a)}}`:n.f==='abs'?`\\left|${toTex(n.a)}\\right|`:n.f==='exp'?`e^{${toTex(n.a)}}`:`\\${{sign:'operatorname{sign}',sgn:'operatorname{sign}',log:'ln'}[n.f]||n.f}\\left(${toTex(n.a)}\\right)`}
}
const envs=f=>f.v?f.p.map(r=>Object.fromEntries(f.v.map((k,i)=>[k,r[i]]))):[{}];
const vals=(n,f)=>envs(f).map(e=>evaluate(n,e)),fine=u=>u.every(z=>isFinite(z.re)&&isFinite(z.im));
const same=(u,c,t=5e-4)=>u.every((z,i)=>abs(add(z,neg(c[i])))<=Math.max(1e-12,t*Math.max(abs(c[i]),c.every(y=>abs(y)<1e-9)?1e-3:1e-6)));
// Common constant factors. The course adds its own in ratio_hints of the config, and those are tried first.
const RATIO=[...(COURSE.ratioHints||[]).map(([e,h])=>[evaluate(parse(e)).re,h]),[-1,'הגודל נכון, אבל הסימן הפוך. בדקו איפה התהפך מינוס.'],[2,'יצא גדול פי $2$. בדקו גורם $2$ שנוסף או סימטריה שנספרה פעמיים.'],[.5,'יצא קטן פי $2$. בדקו אם נשכח גורם $2$.'],[Math.PI,'יצא גדול פי $\\pi$. בדקו את הקבוע שלפני הביטוי.'],[1/Math.PI,'יצא קטן פי $\\pi$. בדקו את הקבוע שלפני הביטוי.'],[2*Math.PI,'יצא גדול פי $2\\pi$. בדקו את הקבוע שלפני הביטוי.'],[1/(2*Math.PI),'יצא קטן פי $2\\pi$. בדקו את הקבוע שלפני הביטוי.'],[4,'יצא גדול פי $4$. לרוב זה גורם $2$ שהועלה בריבוע.'],[.25,'יצא קטן פי $4$. לרוב זה גורם $2$ שהועלה בריבוע.'],[Math.SQRT2,'יצא גדול פי $\\sqrt2$. בדקו את הנרמול.'],[Math.SQRT1_2,'יצא קטן פי $\\sqrt2$. בדקו את הנרמול.']];
/** Returns {ok,tex,hint}. Throws Bad when the text is not an expression. */
export function check(src,f){
  if(f.mult4){const n=parse(src,[]),z=evaluate(n,{}),k=z.re/4;return Math.abs(z.im)<1e-9&&k>.5&&Math.abs(k-Math.round(k))<1e-9?{ok:true,tex:toTex(n),val:Math.round(z.re)}:{ok:false,tex:toTex(n),hint:'בדקו עבור אילו $n$ הפונקציה מתאפסת ב־$x=3L/4$.'}}
  if(f.eq&&src.includes('=')){const s=src.split('=');if(s.length!==2||!s[0].trim()||!s[1].trim())throw new Bad('משוואה צריכה ביטוי בכל אחד משני הצדדים.');src=`(${s[0]})-(${s[1]})`}
  if(f.alt){const {alt,...one}=f,first=check(src,{...one,pm:one.pm||one.eq});if(first.ok)return first;for(const e of alt){const r=check(src,{...one,e,pm:one.pm||one.eq});if(r.ok)return r}return first}
  if(f.tol){const n=parse(src,[]),u=vals(n,{}),want=vals(parse(f.e,[],false),{});return fine(u)&&same(u,want,f.tol)?{ok:true,tex:toTex(n)}:{ok:false,tex:toTex(n),hint:same(u,want.map(neg),f.tol)?'הגודל נכון, אבל הסימן הפוך.':null}}
  const V=f.v||[],c=vals(parse(f.e,V,false),f),reads=[],dec=/[.,]\d/.test(src),t=/[.,]\d{3}/.test(src)?5e-4:1e-11;
  for(const [tight,wide,open] of [[true,false],[false,false],[true,false,false],[true,true],[false,true],[true,true,false]]){
    const n=parse(src,V,tight,wide,open),u=vals(n,f);
    if(fine(u)&&(same(u,c,t)||f.pm&&same(u,c.map(neg),t)))return{ok:true,tex:toTex(n)};
    reads.push({n,u});
  }
  const {n,u}=reads[0],say=(h,m=n)=>({ok:false,tex:toTex(m),hint:h});
  if(!fine(u))return say('הביטוי לא מוגדר באחת הנקודות שבדקתי. בדקו חלוקה באפס.');
  for(const [e,h] of f.h||[]){const w=vals(parse(e,V,false),f),m=reads.find(x=>fine(x.u)&&same(x.u,w));if(m)return say(h,m.n)}
  if((!f.v||dec)&&same(u,c,1e-2))return {...say('קרוב מאוד, אבל לא מדויק. כתבו ביטוי מדויק או יותר ספרות.'),near:dec};
  if(c.some(z=>abs(z)<1e-9))return say(null);
  for(const [k,h] of RATIO)if(same(u,c.map(z=>mul(C(k),z))))return say(h);
  if(f.v&&c.some(z=>Math.abs(z.im)>1e-6)&&same(u,c.map(z=>C(z.re,-z.im))))return say('הסימן של $'+IM+'$ הפוך. בדקו צמוד מרוכב או סימן במעריך.');
  if(same(u,c.map(z=>mul(z,z))))return say('נראה שזה הריבוע של התשובה. נשאר להוציא שורש.');
  if(same(mulAll(u),c))return say('נראה שהוצאתם שורש אחד מיותר.');
  if(f.v?.length===1){const o={...f,p:f.p.map(q=>q.map(y=>-y))};const m=vals(n,o);if(fine(m)&&same(m,c))return say('זו התשובה אחרי החלפת $'+(GREEK[f.v[0]]||f.v[0])+'$ בנגדי שלו. בדקו את סימן ההזזה או השיקוף.')}
  if(f.v&&!c.every(z=>abs(add(z,neg(c[0])))<1e-6)){const d=add(u[0],neg(c[0]));if(u.every((z,i)=>abs(add(add(z,neg(c[i])),neg(d)))<1e-6))return say('ההבדל הוא קבוע. בדקו את האיבר הקבוע.');const q=div(u[0],c[0]);if(same(u,c.map(z=>mul(q,z))))return say('התלות במשתנה נכונה, אבל הגורם הקבוע שגוי.')}
  return say(null);
}
const mulAll=u=>u.map(z=>mul(z,z));
