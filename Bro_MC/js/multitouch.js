// WebView may only synthesize a click for the primary touch. Capture each
// other finger on its button, even if the weapon icon changes mid-press.
;(()=>{
 const presses=new Map()
 document.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||e.isPrimary)return
  const button=e.target.closest('button:not(.cell)')
  if(!button||button.disabled)return
  e.preventDefault()
  button.setPointerCapture(e.pointerId)
  presses.set(e.pointerId,button)
 },true)
 document.addEventListener('pointerup',e=>{
  const button=presses.get(e.pointerId)
  if(!button)return
  presses.delete(e.pointerId)
  if(button.contains(document.elementFromPoint(e.clientX,e.clientY)))button.click()
 },true)
 for(const type of ['pointercancel','lostpointercapture']){
  document.addEventListener(type,e=>{
   if(presses.get(e.pointerId)===e.target)presses.delete(e.pointerId)
  },true)
 }
 window.addEventListener('blur',()=>presses.clear())
})()
