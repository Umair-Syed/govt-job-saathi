(()=>{
  const root=new URL('.',document.currentScript.src)
  if('serviceWorker' in navigator && window.isSecureContext)
    navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname}).catch(()=>{})
  const install=document.querySelector('#install')
  const info=document.querySelector('#install-help')
  document.getElementById('settings-link')?.addEventListener('click',()=>{
    const settings=document.getElementById('settings')
    settings.open=true
    settings.querySelector('summary').focus()
  })
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone
  if(standalone&&install)install.hidden=true
  let prompt
  window.addEventListener('beforeinstallprompt',e=>{if(install){e.preventDefault();prompt=e}})
  window.addEventListener('appinstalled',()=>{if(install)install.hidden=true;if(info)info.hidden=true})
  install?.addEventListener('click',async()=>{
    if(prompt){await prompt.prompt();prompt=null}
    else info.hidden=!info.hidden
  })
  const saved=()=>{if(window.saathiAccount)return window.saathiAccount.saved();try{return JSON.parse(localStorage.getItem('saathi.saved')||'{}')}catch{return {}}}
  const shortlist=document.getElementById('shortlist')
  for(const save of document.querySelectorAll('[data-save-guide]')){
    const key=save.dataset.saveGuide
    const render=()=>{
      const items=saved(),active=!!items[key]
      if(save.dataset.title)save.setAttribute('aria-label',(window.saathiHindi?(active?'हटाएँ ':'सेव करें '):(active?'Remove from saved: ':'Save '))+save.dataset.title)
      else {
        const text=active?'✓ Saved · Remove':'Save for reminders'
        save.textContent=window.saathiHindi?.word(text)||text
      }
      save.setAttribute('aria-pressed',active)
      if(shortlist)shortlist.hidden=!Object.keys(items).length
    }
    addEventListener('pageshow',render)
    addEventListener('saathi-saved',render)
    save.onclick=()=>{
      if(window.saathiAccount)return window.saathiAccount.toggle(key)
      const items=saved()
      if(items[key])delete items[key]
      else items[key]={title:save.dataset.title||document.querySelector('h1').textContent,deadline:save.dataset.date}
      try{localStorage.setItem('saathi.saved',JSON.stringify(items));if(items[key])window.saathiCount?.('save');dispatchEvent(new Event('saathi-saved'))}catch{save.textContent='Enable browser storage to save'}
    }
    render()
  }
  if(!navigator.onLine)document.getElementById('offline-note').hidden=false
  for(const event of ['online','offline'])window.addEventListener(event,()=>document.getElementById('offline-note').hidden=navigator.onLine)
})()
