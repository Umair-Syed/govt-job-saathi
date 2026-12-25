import {today,days,display,calendar,matches} from './reminders.js'
const root=new URL('.',import.meta.url), $=id=>document.getElementById(id)
const load=(k,v)=>{try{return JSON.parse(localStorage.getItem('saathi.'+k))??v}catch{return v}}
const put=(k,v)=>{try{localStorage.setItem('saathi.'+k,JSON.stringify(v))}catch{$('action').textContent='Enable storage to remember your settings.'}}
function tag(type,text,cls){
  const e=document.createElement(type)
  if(text)e.textContent=text
  if(cls)e.className=cls
  return e
}
function btn(text,fn){
  const e=tag('button',text)
  e.type='button'
  e.onclick=fn
  return e
}
const category={job:'Recruitment',admit:'Call letter',exam:'Schedule',result:'Result',extension:'Deadline extended',change:'Correction'}
const defaults={home:'',focus:'',profileAge:0,studies:[],kinds:Object.keys(category)}
let f=load('filter',defaults),saved=load('saved',{}),seen=new Set(load('seen',[]))
const views=[...document.querySelectorAll('[data-view]')]
const query=new URLSearchParams(location.search)
let view=views.find(b=>b.dataset.view===query.get('view'))?.dataset.view||'all'
let edition,privateApp,serverFeed,rows=[],request=0
const link=(label,url)=>{
  const e=tag('a',label),u=new URL(url,root)
  if(u.protocol==='https:'||u.origin===location.origin)e.href=u
  return e
}
function resetForm(){
  $('home').value=f.home;$('focus').value=f.focus;$('age').value=f.profileAge||''
  for(const e of $('profile').querySelectorAll('input'))e.checked=f[e.name].includes(e.value)
  $('summary').textContent=[f.home||'All states',f.focus||'All subjects',...f.studies].join(' · ')
}
function notice(message){$('action').textContent=message}
function save(j){
  if(saved[j.slug])delete saved[j.slug]
  else saved[j.slug]={title:j.title,deadline:j.deadline,url:j.url,private:j.private}
  put('saved',saved)
  privateApp?.update(f,saved).catch(()=>notice('Saved here. Could not sync notifications.'))
  render()
}
function reminders(j,url){
  const cal=calendar(j,url)
  if(!cal){notice('No future 9 am reminders remain. Check the official closing time now.');return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([cal],{type:'text/calendar;charset=utf-8'}))
  a.download=j.slug+'-reminders.ics'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  notice('Import the calendar file once. It contains upcoming 7, 3 and 1 day reminders at 9 am IST. Check your calendar’s notification settings. Re-import if dates change.')
}
function card(j){
  const c=tag('article','','alertrow'),actions=tag('div','','actions')
  const n=j.deadline?days(j.deadline):null
  const src=[j.source,j.region,j.topic].filter(Boolean).join(' · ')
  const title=tag('h3',j.title)
  c.append(tag('div',[!seen.has(j.id)&&!j.old?'New to you':'',category[j.kind],src].filter(Boolean).join(' · '),'tag'),title)
  if(n!==null)c.append(tag('p',(n<0?'Closed · ':n===0?'Closing today · ':n===1?'Closing tomorrow · ':'Apply by ')+display(j.deadline)))
  if(j.issued)c.append(tag('p','Notice issued '+display(j.issued)))
  if(j.private&&j.qual)c.append(tag('p',j.qual))
  if(j.old)c.append(tag('p','No longer in this edition. Check the recruiting body for updates.'))
  const url=j.url||new URL('guides/'+j.slug+'/',root).href
  if(!j.old)actions.append(link(j.url?'Official source ↗':'Read guide →',url))
  if(j.slug){
    if(saved[j.slug]&&j.deadline!==saved[j.slug].deadline&&!j.old)c.append(tag('p','The closing date has changed. Check the new notice and replace old calendar reminders.'))
    actions.append(btn(saved[j.slug]?'✓ Saved · Remove':'Save job',()=>save(j)))
    if(!j.old&&n>0)actions.append(btn('Calendar reminders',()=>reminders(j,url)))
  }
  c.append(actions)
  return c
}
function render(){
  if(!edition)return
  const jobs=edition.guides.map(j=>({...j,kind:'job',id:j.slug+'-'+j.deadline})).filter(j=>days(j.deadline)>=0)
  const personal=(serverFeed?.items||[]).map(j=>({...j,slug:'job-'+j.id,kind:'job',private:true}))
  const all=[...personal,...jobs]
  const available=new Map(all.map(j=>[j.slug,j]))
  for(const b of views)b.setAttribute('aria-pressed',b.dataset.view===view)
  $('nb').textContent=Object.keys(saved).length
  $('heading').textContent=view==='saved'?'Saved jobs':view==='all'?'Your alerts':views.find(b=>b.dataset.view===view).textContent
  if(view==='saved'){
    rows=Object.keys(saved).map(slug=>available.get(slug)||{...saved[slug],slug,id:slug,kind:'job',old:true}).sort((a,b)=>(a.deadline||'z').localeCompare(b.deadline||'z'))
  }else{
    rows=[...(serverFeed?personal:jobs),...edition.events].filter(j=>
      (view==='all'?f.kinds.includes(j.kind):view==='change'?['change','extension'].includes(j.kind):j.kind===view)
      &&(j.private||matches(j,f)))
    if(view==='all')rows.sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id))||Number(days(b.deadline)<=7)-Number(days(a.deadline)<=7))
  }
  const unread=rows.filter(j=>!seen.has(j.id)&&!j.old).length
  $('seen').hidden=!unread
  $('status').textContent=rows.length+' shown · '+unread+' unread · Edition '+display(edition.date)
  const out=$('list')
  out.replaceChildren()
  const paywall=serverFeed?.locked>0&&(view==='job'||(view==='all'&&f.kinds.includes('job')))
  if(!rows.length&&!paywall)out.append(tag('p',view==='saved'?'Save a job from the Jobs tab to see it here.':'No matching notices in this edition. Try a broader preference or check official portals.','alertrow'))
  for(const j of rows)out.append(card(j))
  if(paywall){
    const gate=tag('section','','alertrow pass')
    const summary=serverFeed.insights
    gate.append(tag('h3',serverFeed.locked+' more roles across '+summary.notices+' notices'))
    gate.append(tag('p',[summary.possible?summary.possible+' possible profile matches':'',summary.soon?summary.soon+' closing in 7 days':'',summary.local?summary.local+' in your state':''].filter(Boolean).join(' · ')||'See the complete list and detailed job alerts.'))
    gate.append(tag('p','One payment · 30 days on this device · No auto-renewal. Official applications remain separate.'))
    const policies=tag('div','','policy-links')
    for(const [label,path] of [['Terms','terms-and-conditions'],['Privacy','privacy-policy'],['Refunds','cancellation-refund-policy']])policies.append(link(label,path+'/'))
    gate.append(policies)
    if(serverFeed.test&&serverFeed.checkout)gate.append(tag('p','Test mode · No real charge. Use only test payment details.'))
    if(serverFeed.checkout)gate.append(btn((serverFeed.test?'Test checkout':'Unlock all')+' · ₹29',()=>privateApp.buy(refresh,notice)))
    else gate.append(tag('p','Checkout is not active yet.'))
    out.append(gate)
    for(let i=0;i<Math.min(5,serverFeed.locked);i++){
      const e=tag('div','','frost');e.setAttribute('aria-hidden','true');out.append(e)
    }
  }
}
async function refresh(){
  const seq=++request
  try{
    const r=await fetch(new URL('alerts.json',root),{cache:'no-cache'})
    if(!r.ok)throw Error()
    const data=await r.json()
    if(seq!==request)return
    edition=data
    saved=load('saved',{})
    render()
    if(privateApp){
      const feed=await privateApp.feed(f)
      if(seq!==request)return
      serverFeed=feed;render()
    }
  }catch{
    if(!edition)$('status').textContent='Could not load the latest edition. Reconnect and refresh.'
    else {serverFeed=null;render();notice('Showing public notices only. Reconnect to refresh your personal feed.')}
  }
}
function apply(settings){
  f=settings;put('filter',f);resetForm();$('preferences').open=false
  privateApp?.update(f,saved).catch(()=>notice('Could not sync notification settings.'))
  view='all';serverFeed=null;render();refresh()
}
$('profile').onsubmit=e=>{
  e.preventDefault()
  const form=new FormData(e.target)
  apply({home:$('home').value,focus:$('focus').value,profileAge:Number($('age').value),studies:form.getAll('studies'),kinds:form.getAll('kinds')})
}
$('reset').onclick=()=>apply(defaults)
$('seen').onclick=()=>{
  rows.forEach(j=>seen.add(j.id))
  put('seen',[...seen].slice(-2000));render()
}
for(const b of views)b.onclick=()=>{
  view=b.dataset.view;history.replaceState(null,'','?view='+view);notice('');render()
}
resetForm()
if(!location.hostname.endsWith('.github.io')&&location.protocol!=='file:'){
  try{
    const config=await fetch(new URL('api/config',root),{cache:'no-store'}).then(r=>r.json())
    if(config.saathi===1){
      privateApp=await import(new URL('api/client.js',root))
      await privateApp.start(config,()=>[f,saved],notice)
    }
  }catch{notice('Personal feed unavailable. Public guides are still available.')}
}
refresh()
addEventListener('pageshow',e=>{if(e.persisted)refresh()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
addEventListener('online',refresh)
