// Small pieces shared by the labs: sliders, switches and number formatting.
import {tex,esc} from './math.js';
export const fx=(v,d=2)=>(Math.abs(v)<.5*10**-d?0:v).toFixed(d).replace('-','−');
/** A display formula that breaks into lines when the screen is too narrow for it. */
export const block=t=>`<span class="md" dir="ltr" tabindex="0" data-t="${esc(t)}">${tex(t,true)}</span>`;
export const inline=t=>`<span class="m" dir="ltr">${tex(t)}</span>`;
export const slider=(id,label,min,max,step,v)=>`<label class="ctl"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"><output id="${id}o"></output></label>`;
export const switcher=(id,items)=>`<div class="seg" id="${id}" role="group">${items.map(([k,n],i)=>`<button data-k="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div>`;
export const onSwitch=(root,id,f)=>root.querySelector('#'+id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x===b);f(b.dataset.k)});
export const by=root=>id=>root.querySelector('#'+id);
