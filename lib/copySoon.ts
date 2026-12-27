/** Call this directly in the click, also when the link still has to be made: a browser only lets a page copy while the
 *  click is fresh, so the clipboard gets the promise. '' = there is no link; then nothing on the clipboard changes. */
export async function copySoon(link:Promise<string>):Promise<boolean>{
 const c=typeof navigator==='undefined'?undefined:navigator.clipboard;if(!c)return false;
 const text=link.then(u=>{if(!u)throw new Error('no link');return new Blob([u],{type:'text/plain'})});text.catch(()=>{});
 try{await c.write([new ClipboardItem({'text/plain':text})]);return true}catch{/* an older browser: wait for the link, then copy */}
 const u=await link.catch(()=>'');if(!u)return false;
 try{await c.writeText(u);return true}catch{return false}}
