import {today,days,display,calendar,matches} from './reminders.js'
const root=new URL('.',import.meta.url), $=id=>document.getElementById(id)
const load=(k,v)=>{try{return JSON.parse(localStorage.getItem('saathi.'+k))??v}catch{return v}}
const put=(k,v)=>{try{localStorage.setItem('saathi.'+k,JSON.stringify(v));return true}catch{$('action').textContent='Enable storage to remember your settings.'}}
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
const category={job:'Recruitment'}
const defaults={home:'',focus:'',profileAge:0,studies:[],kinds:Object.keys(category)}
const account=window.saathiAccount
const readSaved=()=>account?account.saved():load('saved',{})
let f=load('filter',defaults),saved=readSaved(),seen=new Set(load('seen',[]))
f.kinds=['job']
const views=[...document.querySelectorAll('[data-view]')]
const query=new URLSearchParams(location.search)
let view=views.find(b=>b.dataset.view===query.get('view'))?.dataset.view||'job'
let edition,privateApp,serverFeed,rows=[],request=0
const link=(label,url)=>{
  const e=tag('a',label),u=new URL(url,root)
  if(u.protocol==='https:'||u.origin===location.origin)e.href=u
  return e
}
function resetForm(){
  $('home').value=f.home;$('focus').value=f.focus;$('age').value=f.profileAge||''
  for(const e of $('profile').querySelectorAll('input'))e.checked=f[e.name].includes(e.value)
  const names={10:'10th',12:'12th',degree:'Graduate',postgrad:'PG'}
  $('summary').textContent=[f.home||'All states',f.focus||'All subjects',...f.studies.map(k=>names[k]||k)].join(' · ')
}
function notice(message){$('action').textContent=message}
function save(j){
  if(account)return account.toggle(j.slug,f.focus).then(()=>privateApp?.update(f,readSaved()).catch(()=>notice('Could not sync notification settings.')))
  if(saved[j.slug])delete saved[j.slug]
  else saved[j.slug]={title:j.title,deadline:j.deadline,url:j.url,private:j.private}
  if(put('saved',saved)&&saved[j.slug])window.saathiCount?.('save')
  dispatchEvent(new Event('saathi-saved'))
  privateApp?.update(f,saved).catch(()=>notice('Saved here. Could not sync notifications.'))
  render()
}
addEventListener('saathi-saved',()=>{
  saved=readSaved()
  render()
})
function reminders(j,url){
  const cal=calendar(j,url)
  if(!cal){notice('No future 9 am reminders remain. Check the official closing time now.');return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([cal],{type:'text/calendar;charset=utf-8'}))
  a.download=j.slug+'-reminders.ics'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  notice('Import the calendar file once. It contains upcoming 7, 3 and 1 day reminders at 9 am IST. Check your calendar’s notification settings. Re-import if dates change.')
}
function facts(j){
  const box=tag('div','','evidence')
  const badge=(label,style='')=>box.append(tag('span',label,style))
  const rupees=n=>'₹'+Number(n).toLocaleString('en-IN')
  if(f.home&&j.region===f.home)badge('Preferred state','match')
  if(j.vacancies)badge(j.vacancies.toLocaleString('en-IN')+' '+(/apprentice/i.test(j.title)?(j.vacancies===1?'training slot':'training slots'):(j.vacancies===1?'vacancy':'vacancies')))
  if(j.noticeOnly){
    badge(window.saathiHindi?'पीडीएफ में पात्रता जाँचें':'Check eligibility in the PDF','check')
    if(!j.vacancies)badge(window.saathiHindi?'पदों की संख्या की पुष्टि नहीं':'Vacancy count unconfirmed','check')
  }
  if(j.low)badge('Pay scale '+rupees(j.low)+(j.high?' – '+rupees(j.high):''))
  else if(j.scale)badge(j.scale)
  const levels=j.levels||(j.edu?[j.edu]:[])
  const names={10:'10th',12:'12th',degree:'Graduate',postgrad:'PG'}
  const overlap=levels.some(v=>f.studies.includes(v))
  if(levels.length)badge(levels.map(v=>names[v]||v).join(' / ')+(overlap?' · your level':''),overlap?'match':f.studies.length?'check':'')
  const max=j.maxAge||j.upperAge
  if(max){
    const outside=f.profileAge&&(f.profileAge>max||f.profileAge<(j.minAge||0))
    badge((j.minAge?'Age '+j.minAge+'–':'Up to age ')+max+(outside?' · check relaxations':''),outside?'check':'')
  }
  if(j.restricted)badge('Special conditions','check')
  if(j.checkExperience)badge('Check experience','check')
  if(!j.deadline)badge('Deadline unconfirmed','check')
  if(j.reference?.startsWith('LSB'))badge(j.reference)
  return box
}
function card(j){
  const c=tag('article','','alertrow'),actions=tag('div','','actions')
  const n=j.deadline?days(j.deadline):null
  const src=[j.source,j.region,j.topic].filter(Boolean).join(' · ')
  const title=tag('h3',j.title)
  c.append(tag('div',[!seen.has(j.id)&&!j.old?'New to you':'',src].filter(Boolean).join(' · '),'tag'),title)
  if(n!==null)c.append(tag('p',(n<0?'Closed · ':n===0?'Closing today · ':n===1?'Closing tomorrow · ':(j.registrationDeadline||['WB Health','Odisha SSC'].includes(j.source))?'Register by ':j.source==='AIIMS Bilaspur'?'Report by ':j.source==='JIPMER'?'Pre-register by ':'Apply by ')+display(j.deadline)+(j.closes?' · '+j.closes.slice(11,16)+' IST':''),'date'))
  if(j.opens&&j.opens>today())c.append(tag('p',(window.saathiHindi?'पंजीकरण शुरू ':'Registration opens ')+display(j.opens)))
  if(j.issued)c.append(tag('p','Notice issued '+display(j.issued)))
  if(j.private&&!j.old){
    const badges=facts(j)
    if(badges.childElementCount)c.append(badges)
    if(j.noticeOnly&&window.saathiHindi){
      const notes=['योग्यता, अनुभव और वेतन आधिकारिक सूचना में जाँचें।']
      if(j.checkFields?.includes('time'))notes.push('आवेदन का अंतिम समय जाँचें।')
      if(j.checkFields?.includes('restrictions'))notes.push('निवास, भाषा और सेवा की शर्तें जाँचें।')
      if(j.registrationDeadline)notes.unshift('यह पंजीकरण की अंतिम तारीख है। आवेदन जमा करने की तारीख अलग हो सकती है।')
      c.append(tag('p',notes.join(' ')))
    }else if(j.qual?.length>230){
      const more=tag('details')
      more.append(tag('summary','Qualification details'),tag('p',j.qual))
      c.append(more)
    }else if(j.qual)c.append(tag('p',j.qual))
    if(j.eligibilityExcerpts?.length){
      const detail=tag('details'), hi=window.saathiHindi
      const names=hi?{education:'शिक्षा',age:'आयु',experience:'अनुभव',domicile:'निवास',language:'भाषा'}:{education:'Education',age:'Age',experience:'Experience',domicile:'Residence',language:'Language'}
      detail.append(tag('summary',hi?'सूचना में पात्रता की शर्तें':'Eligibility excerpts from the PDF'),
        tag('p',hi?'ये अंश अधूरे हो सकते हैं। सभी शर्तें और छूट मूल सूचना में जाँचें।':'These excerpts may be incomplete. Check all conditions, alternatives and relaxations in the original notice.'))
      for(const role of j.eligibilityExcerpts){
        detail.append(tag('strong',role.title))
        const showPart=part=>{
          const p=tag('p')
          p.append(tag('b',names[part.field]+' · '+(hi?'पृष्ठ ':'p. ')+part.page+' '),tag('span',part.quote))
          detail.append(p)
        }
        for(const part of role.parts)showPart(part)
        for(const [i, route] of (role.routes||[]).entries()){
          detail.append(tag('h4',(hi?'योग्यता का विकल्प ':'Qualification route ')+(i+1)))
          for(const part of route)showPart(part)
          if(!route.some(part=>part.field==='experience')){
            detail.append(tag('p',hi?'अनुभव की शर्तें मूल सूचना में जाँचें।':'Check the original notice for experience requirements.'))
          }
        }
      }
      c.append(detail)
    }
  }
  if(j.old)c.append(tag('p','Outside this feed. Check the official source for updates.'))
  const url=j.url||new URL('guides/'+j.slug+'/',root).href
  if(!j.old||j.url)actions.append(link(j.url?'Official source ↗':'Read guide →',url))
  if(j.slug){
    if(saved[j.slug]&&j.deadline!==saved[j.slug].deadline&&!j.old)c.append(tag('p','The closing date has changed. Check the new notice and replace old calendar reminders.'))
    const toggle=btn(saved[j.slug]?'✓ Saved · Remove':'Save job',()=>save(j))
    toggle.setAttribute('aria-pressed',String(!!saved[j.slug]))
    actions.append(toggle)
    if(!j.old&&n>0)actions.append(btn('Calendar reminders',()=>reminders(j,url)))
    if(saved[j.slug]&&!$('delivery').hidden){
      actions.append(btn('Alert settings',()=>{
        $('delivery').open=true
        $('delivery').scrollIntoView({block:'center'})
        $('push').focus({preventScroll:true})
      }))
    }
  }
  c.append(actions)
  return c
}
// Recovery secrets stay in memory only. Never put them in URLs or saved preferences.
const recovery=$('recovery')
const passMessage=value=>{$('pass-message').textContent=value}
function hideCode(){
  $('new-code').value=''
  $('pass-secret').hidden=true
  $('issue-code').hidden=false
}
function clearRecovery(){
  hideCode()
  $('pass-code').value=''
  passMessage('')
}
function showRecovery(feed){
  if(!recovery)return
  if(account||!feed?.dodo||!privateApp?.restorePass){
    recovery.hidden=true
    clearRecovery()
    return
  }
  const paid=!!feed.paid
  if(!recovery.hidden&&$('pass-backup').hidden!==paid)return
  clearRecovery()
  recovery.hidden=false
  recovery.open=paid
  if(paid)$('hub').prepend(recovery)
  else $('list').after(recovery)
  $('recovery-label').textContent=paid?'Protect your pass':'Restore a pass'
  $('pass-backup').hidden=!paid
  $('pass-restore').hidden=paid
}
if(recovery){
  recovery.addEventListener('toggle',()=>{if(!recovery.open)clearRecovery()})
  addEventListener('pagehide',clearRecovery)
  $('hide-code').onclick=()=>{hideCode();passMessage('')}
  $('issue-code').onclick=async e=>{
    const button=e.currentTarget
    button.disabled=true
    passMessage('')
    try{
      const {code}=await privateApp.issueCode()
      if(!recovery.open||recovery.hidden||$('pass-backup').hidden)return
      button.hidden=true
      $('new-code').value=code
      $('pass-secret').hidden=false
      $('new-code').focus()
      $('new-code').select()
    }catch{passMessage('Could not create a code. Refresh and check your pass.')}
    finally{button.disabled=false}
  }
  $('copy-code').onclick=async()=>{
    try{
      await navigator.clipboard.writeText($('new-code').value)
      passMessage('Copied. Save it somewhere private.')
    }catch{
      $('new-code').select()
      passMessage('Select and copy the code manually.')
    }
  }
  $('pass-restore').onsubmit=async e=>{
    e.preventDefault()
    const button=$('pass-restore').querySelector('button')
    if(button.disabled)return
    button.disabled=true
    passMessage('Checking your code…')
    try{
      await privateApp.restorePass($('pass-code').value)
      clearRecovery()
      choose(f)
      await refresh()
      notice('Pass restored. Save a new recovery code for next time.')
    }catch(error){
      passMessage(error.status===400?'Invalid, expired or already used code.':
        error.status===429?'Too many attempts. Try again in a minute.':
        'Could not move the pass. Refresh to check access before retrying.')
    }finally{button.disabled=false}
  }
}
let gateObserver
// Search is transient. Never store the query as an alert preference.
const finder=$('finder')
let filters={}
const narrowToggle=$('narrow-toggle')
narrowToggle.onclick=()=>narrowToggle.setAttribute('aria-expanded',String(narrowToggle.getAttribute('aria-expanded')!=='true'))
function searchJobs(){
  filters={query:$('keyword').value.trim(),state:$('exact-state').value,edu:$('exact-edu').value,
    within:$('week').checked?7:0,published:$('salary').checked,sort:$('order').value}
  const selected=[filters.state,filters.edu,filters.within,filters.published,filters.sort].filter(Boolean).length
  narrowToggle.querySelector('span').textContent=selected?'('+selected+')':''
  serverFeed=null
  $('list').replaceChildren()
  $('status').textContent='Finding your jobs…'
  refresh()
}
finder.onsubmit=e=>{e.preventDefault();searchJobs()}
finder.onchange=e=>{if(e.target!==$('keyword'))searchJobs()}
finder.onreset=e=>{
  e.preventDefault()
  for(const id of ['keyword','exact-state','exact-edu','order'])$(id).value=''
  $('week').checked=$('salary').checked=false
  searchJobs()
}
$('keyword').onsearch=()=>{if(!$('keyword').value&&filters.query)searchJobs()}
function publicMatches(j){
  return matches(j,f)&&(!filters.query||[j.title,j.region,j.source,j.topic].join(' ').toLowerCase().includes(filters.query.toLowerCase()))
    &&(!filters.state||j.region===filters.state)&&(!filters.edu||j.education?.includes(filters.edu))
    &&(!filters.within||days(j.deadline)<=filters.within)
}
function render(){
  if(document.visibilityState!=='hidden')window.saathiCount?.(view==='saved'?'page_saved':'page_jobs')
  gateObserver?.disconnect()
  if(!edition)return
  const jobs=edition.guides.map(j=>({...j,kind:'job',id:j.slug+'-'+j.deadline})).filter(j=>days(j.deadline)>=0)
  const personal=(serverFeed?.items||[]).map(j=>({...j,slug:'job-'+j.id,kind:'job',private:true}))
  const all=[...personal,...jobs]
  const available=new Map(all.map(j=>[j.slug,j]))
  for(const b of views)b.setAttribute('aria-pressed',b.dataset.view===view)
  $('nb').textContent=Object.keys(saved).length
  $('heading').textContent=view==='saved'?'Saved jobs':'Jobs'
  if(view==='saved'){
    rows=Object.keys(saved).map(slug=>available.get(slug)||{...saved[slug],slug,id:slug,kind:'job',old:true}).sort((a,b)=>(a.deadline||'z').localeCompare(b.deadline||'z'))
  }else{
    rows=starter.needsChoice?[]:serverFeed?personal:jobs.filter(publicMatches)
  }
  finder.hidden=view!=='job'
  $('preferences').hidden=view!=='job'
  $('feed-title').textContent=view==='saved'?(window.saathiHindi?'सेव की हुई नौकरियाँ':'Saved jobs'):(window.saathiHindi?'सरकारी नौकरियाँ खोजें':'Find government jobs')
  for (const option of $('order').options)if(['pay','posts'].includes(option.value))option.disabled=!serverFeed
  $('salary').disabled=!serverFeed
  if(!serverFeed&&view==='job'&&filters.sort==='soon')rows.sort((a,b)=>a.deadline.localeCompare(b.deadline))
  const unread=rows.filter(j=>!seen.has(j.id)&&!j.old).length
  $('seen').hidden=!unread
  const showPersonal=serverFeed&&view==='job'
  $('status').textContent=showPersonal?
    (f.focus?f.focus+' · ':'')+rows.length+' of '+serverFeed.total+' listings · '+(f.studies.length||f.home||f.profileAge||f.focus?'Ranked by your preferences':'Across India')+' · Confirm eligibility with the recruiting body.':
    rows.length+' shown · '+unread+' unread · Edition '+display(edition.date)
  if(serverFeed?.dodo&&serverFeed.paid){
    const date=new Date(serverFeed.until*1000).toLocaleDateString('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'})
    $('status').textContent+=(serverFeed.test?' · Test pass active until ':' · Pass active until ')+date+' (IST)'
  }
  const out=$('list')
  out.replaceChildren()
  const paywall=serverFeed?.locked>0&&view==='job'
  if(paywall&&!rows.length&&Object.values(filters).some(Boolean)){
    out.append(tag('p',window.saathiHindi?'ये फ़िल्टर मुफ़्त सूची से मेल नहीं खाते। दूसरे विकल्प देखने के लिए फ़िल्टर हटाएँ।':'No free listings match these filters. Clear filters to see your free selection.','alertrow'))
  }
  if(!rows.length&&view==='saved'&&account&&!account.signed())out.append(btn(window.saathiHindi?'सेव की हुई नौकरियाँ देखने के लिए साइन इन करें':'Sign in to see saved jobs',()=>account.ensure('open')))
  else if(!rows.length&&!paywall&&(!starter.needsChoice||view==='saved'))out.append(tag('p',view==='saved'?'Save a job from the Jobs tab to see it here.':f.focus?'No jobs for this target right now. Try another target or choose All subjects.':'No matching notices in this edition. Try a broader preference or check official portals.','alertrow'))
  for(const j of rows)out.append(card(j))
  if(paywall){
    const gate=tag('section','','alertrow pass')
    const summary=serverFeed.insights
    const title=serverFeed.locked+' more roles across '+summary.notices+' notices'
    gate.append(tag('h3',window.saathiHindi?.ui(title)||title))
    gate.append(tag('p',[summary.possible?summary.possible+' possible profile matches':'',summary.soon?summary.soon+' closing in 7 days':'',summary.local?summary.local+' in your state':''].filter(Boolean).join(' · ')||'See the complete list and detailed job alerts.'))
    if(serverFeed.dodo)gate.append(tag('p',account?(window.saathiHindi?'एक बार भुगतान। Google खाते पर 90 दिन। जीएसटी शामिल। अपने आप नवीनीकरण नहीं होगा। आवेदन अलग से करें।':'Pay once for 90 days on your Google account. GST included. No auto-renewal. Apply separately through official sources.'):'One payment · 90 days in this browser · GST included · No auto-renewal. Official applications remain separate.'))
    else if(serverFeed.checkout)gate.append(tag('p','One payment · 30 days on this device · No auto-renewal. Official applications remain separate.'))
    const policies=tag('div','','policy-links')
    for(const [label,path] of [['Terms','terms-and-conditions'],['Privacy','privacy-policy'],['Refunds','cancellation-refund-policy']])policies.append(link(label,path+'/'))
    gate.append(policies)
    if(serverFeed.test&&serverFeed.checkout)gate.append(tag('p','Test mode · No real charge. Use only test payment details.'))
    if(serverFeed.dodo){
      if(serverFeed.test===true)gate.append(btn('Test checkout with Dodo · ₹99',()=>privateApp.buy(refresh,notice,true)))
      else if(serverFeed.test===false&&location.origin==='https://govtjobsaathi.com'){
        gate.append(btn('Unlock all jobs and alerts · ₹99',async()=>{
          if(account&&!await account.ensure('buy'))return
          if(account?.active())return refresh()
          return privateApp.buy(refresh,notice,true,true)
        }))
      }else gate.append(link('Open Govt Job Saathi','https://govtjobsaathi.com/alerts/?view=job'))
    }
    else if(serverFeed.checkout)gate.append(btn((serverFeed.test?'Test checkout':'Unlock all')+' · ₹29',()=>privateApp.buy(refresh,notice)))
    else {
      gate.append(tag('p','Full access is coming soon. ₹99 for 90 days, paid once. Free guides and reminders remain available.'))
      gate.append(link('View pricing','pricing/index.html'),link('Explore free guides →','index.html#guides'))
    }
    if(serverFeed.test&&serverFeed.dodo&&recovery&&!recovery.hidden){
      gate.append(btn('Restore a pass',()=>{
        recovery.open=true
        $('pass-code').focus()
        recovery.scrollIntoView({block:'center'})
      }))
    }
    out.append(gate)
    if('IntersectionObserver' in window){
      gateObserver??=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting))window.saathiCount?.('gate')
      })
      gateObserver.observe(gate)
    }
    for(let i=0;i<Math.min(5,serverFeed.locked);i++){
      const e=tag('div','','frost');e.setAttribute('aria-hidden','true');out.append(e)
    }
  }
}
let expiryTimer
async function refresh(){
  const seq=++request
  $('list').setAttribute('aria-busy','true')
  try{
    const r=await fetch(new URL('alerts.json',root),{cache:'no-cache'})
    if(!r.ok)throw Error()
    const data=await r.json()
    if(seq!==request)return
    edition=data
    saved=readSaved()
    if(privateApp&&!starter.needsChoice&&((view==='job')||view==='saved'&&Object.values(saved).some(j=>j.private))){
      if(serverFeed)render()
      const feed=await privateApp.feed(view==='job'?{...f,...filters}:f)
      if(seq!==request)return
      serverFeed=feed
      showRecovery(feed)
      clearTimeout(expiryTimer)
      if(feed.paid){
        expiryTimer=setTimeout(()=>{serverFeed=null;render();refresh()}, Math.min(2147483647,Math.max(1000,feed.until*1000-Date.now()+500)))
      }
      if(feed.items.length&&(view==='job'))window.saathiCount?.('feed')
    }
    render()
  }catch{
    if(seq!==request)return
    if(!edition)$('status').textContent='Could not load the latest edition. Reconnect and refresh.'
    else {serverFeed=null;render();notice('Showing public notices only. Reconnect to refresh your personal feed.')}
  }finally{if(seq===request)$('list').removeAttribute('aria-busy')}
}
function apply(settings){
  starter.needsChoice=false;starter.hidden=true
  if(settings.home||settings.focus||settings.profileAge||settings.studies.length)window.saathiCount?.('personalise')
  f=settings;put('filter',f);resetForm();$('preferences').open=false
  privateApp?.update(f,saved).catch(()=>notice('Could not sync notification settings.'))
  view='job';history.replaceState(null,'','?view='+view);serverFeed=null;searchJobs()
}
$('profile').onsubmit=e=>{
  e.preventDefault()
  const form=new FormData(e.target)
  apply({home:$('home').value,focus:$('focus').value,profileAge:Number($('age').value),studies:form.getAll('studies'),kinds:['job']})
}
$('reset').onclick=()=>apply(defaults)
$('seen').onclick=()=>{
  rows.forEach(j=>seen.add(j.id))
  put('seen',[...seen].slice(-2000));render()
}
for(const b of views)b.onclick=()=>{
  if(view!==b.dataset.view)serverFeed=null
  view=b.dataset.view
  if(starter.needsChoice)starter.hidden=!(view==='job')
  history.replaceState(null,'','?view='+view);notice('');render()
  if(['job','saved'].includes(view))refresh()
}
const starter=$('quick')||document.createElement('div')
function choose(settings){
  f=settings
  resetForm()
  view='job'
  history.replaceState(null,'','?view=job')
  $('status').textContent='Finding your jobs…'
  $('list').replaceChildren()
  $('heading').textContent='Your jobs'
  window.scrollTo(0,0)
}
resetForm()
if(!location.hostname.endsWith('.github.io')&&location.protocol!=='file:'){
  try{
    const config=await fetch(new URL('api/config',root),{cache:'no-store'}).then(r=>r.json())
    if(config.saathi===1){
      privateApp=await import(new URL('api/client.js',root))
      await privateApp.start(config,()=>[f,saved],notice)
      saved=readSaved()
      if(!starter.needsChoice)privateApp.update(f,saved).catch(()=>notice('Could not sync notification settings.'))
    }
  }catch{notice('Personal feed unavailable. Public guides are still available.')}
}
addEventListener('saathi-login',()=>{if(starter.needsChoice&&view==='job')choose(f);refresh()})
if(starter.selection)choose(starter.selection)
starter.addEventListener('selected',event=>{
  choose(event.detail)
  privateApp?.update(f,saved).catch(()=>notice('Could not sync notification settings.'))
  refresh()
})
refresh()
addEventListener('pageshow',e=>{if(e.persisted)refresh()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
addEventListener('online',refresh)
