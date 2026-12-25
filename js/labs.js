// Registry of the interactive labs. The build writes js/labs/index.js from "labs" in the config; a course without labs gets an empty list and no labs tab.
import LIST from './labs/index.js';
export const LABS=LIST;
let redraw=null;
/** open(root) builds the lab inside root and may return a function that redraws it after a resize or a change of theme. */
export function openLab(id,root){redraw=LABS.find(l=>l.id===id).open(root)||null}
export const closeLab=()=>{redraw=null};
export const refreshLab=()=>redraw?.();
