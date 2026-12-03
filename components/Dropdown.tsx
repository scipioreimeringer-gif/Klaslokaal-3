'use client';
// v98: drop-in replacement for a controlled native <select> — same props (value, onChange with e.target.value, disabled,
// aria-label, className, autoFocus) and the same <option> children, rendered as the one Lingavio dropdown (./Select).
// The native browser popup looked different on every system; this one has the house style, keyboard support and works on touch.
import {Children,Fragment,isValidElement,type ReactNode} from 'react';
import {Select,type SelectOption} from './Select';

type OptEl={value?:string|number;children?:ReactNode;disabled?:boolean};
const textOf=(n:ReactNode):string=>Children.toArray(n).map(c=>typeof c==='string'||typeof c==='number'?String(c):isValidElement(c)?textOf((c.props as {children?:ReactNode}).children):'').join('');
function optionsOf(n:ReactNode,out:SelectOption<string>[]=[]){
 Children.forEach(n,c=>{if(!isValidElement(c))return;const p=c.props as OptEl;
  if(c.type===Fragment){optionsOf(p.children,out);return}
  if(c.type==='option'){const label=textOf(p.children).trim();out.push({value:String(p.value??label),label,disabled:!!p.disabled})}});
 return out;
}
type Change={target:{value:string};currentTarget:{value:string}};
const SMALL=/\b(cell|compact|inline|small)\b/;
export function Sel({value,onChange,children,className='',disabled,autoFocus,title,...rest}:{value:string|number|null|undefined;onChange:(e:Change)=>void;children:ReactNode;
 className?:string;disabled?:boolean;autoFocus?:boolean;title?:string;'aria-label'?:string}){
 const options=optionsOf(children);
 // 'field'/'cell' styled the native element; here they become sel-field/sel-cell on the wrapper (the button has its own style)
 const cls='sel '+className.split(/\s+/).filter(Boolean).map(c=>c==='field'||c==='cell'?'sel-'+c:c).join(' ');
 return <Select<string> value={value==null?null:String(value)} options={options} label={rest['aria-label']||title||''} className={cls.trim()} disabled={disabled} autoFocus={autoFocus}
  size={SMALL.test(className)?'sm':'md'} onChange={v=>onChange({target:{value:v},currentTarget:{value:v}})}/>;
}
