// Keep Google credentials in memory. Only the server's HttpOnly session persists.
(()=>{
 if(location.origin!=='https://govtjobsaathi.com')return
 const byId=id=>document.getElementById(id)
 const button=byId('account-button'),dialog=byId('account-dialog'),go=byId('account-google')
 const status=byId('account-status'),cancel=byId('account-cancel')
 const t=(en,hi)=>window.saathiHindi?hi:en
 const message=(en,hi)=>{status.textContent=t(en,hi)}
 let current={},sdk,signing=false,pending,requested
 const api=async(route,body={})=>{
   const response=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(body)})
   if(!response.ok)throw Error('Account request failed')
   return response.json()
 }
 function legacy(){
   try{return JSON.parse(localStorage.getItem('saathi.saved'))||{}}catch{return {}}
 }
 function paint(user){
   current=user
   button.textContent=user.account?t('Sign out','साइन आउट'):t('Sign in','साइन इन')
   button.hidden=false
   if(user.account){
     const intro=document.querySelector('.introblock p')
     if(intro)intro.textContent=user.until>Date.now()/1000?t('Your pass is active. Open your jobs or update your preferences.','आपका पास चालू है। नौकरियाँ देखें या अपनी पसंद बदलें।'):t('Your saved jobs are available on every device where you sign in.','इसी खाते से साइन इन करने पर आपकी सेव की गई नौकरियाँ हर डिवाइस पर दिखेंगी।')
     if(user.until>Date.now()/1000&&byId('browse-now'))byId('browse-now').textContent=t('Open my jobs →','मेरी नौकरियाँ देखें →')
   }
   window.dispatchEvent(new Event('saathi-saved'))
 }
 const ready=api('session').then(paint).catch(()=>{})
 const sync='BroadcastChannel' in window?new BroadcastChannel('saathi-account'):null
 if(sync)sync.onmessage=e=>{
   if(e.data==='session')location.reload()
   else if(e.data==='saved')api('session').then(paint).catch(()=>{})
 }
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 async function load(){
   const [config,app,auth]=await Promise.all([
     fetch('/__/firebase/init.json').then(r=>r.json()),
     import('https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js'),
     import('https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js')
   ])
   if(config.projectId!=='govt-job-saathi')throw Error()
   const firebase=app.initializeApp({...config,authDomain:location.hostname})
   const instance=auth.initializeAuth(firebase,{persistence:auth.inMemoryPersistence,popupRedirectResolver:auth.browserPopupRedirectResolver})
   instance.useDeviceLanguage()
   const provider=new auth.GoogleAuthProvider()
   provider.setCustomParameters({prompt:'select_account'})
   return {popup:()=>auth.signInWithPopup(instance,provider),clear:()=>auth.signOut(instance)}
 }
 function finish(ok){
   if(dialog.open)dialog.close()
   const done=pending
   pending=null
   done?.(ok)
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(!signing)finish(false)})
 cancel.onclick=()=>finish(false)
 async function ensure(reason,job){
   await ready
   if(current.account)return true
   if(pending)return false
   requested=job
   byId('account-heading').textContent=reason==='buy'?t('Sign in for your 90-day pass','90 दिन के पास के लिए साइन इन करें'):reason==='save'?t('Save this job','यह नौकरी सेव करें'):t('Open your saved jobs and pass','सेव की गई नौकरियाँ और पास खोलें')
   byId('account-info').textContent=t('Use the same Google account on any device. We’ll link your saved jobs and pass to it. Signing in is free.','हर डिवाइस पर उसी Google खाते का इस्तेमाल करें। सेव की गई नौकरियाँ और पास इससे जुड़ेंगे। साइन इन मुफ़्त है।')
   go.textContent=t('Continue with Google','Google से जारी रखें')
   cancel.textContent=t('Keep browsing','अभी नौकरियाँ देखें')
   go.disabled=true
   message('Loading Google sign-in…','Google साइन इन लोड हो रहा है…')
   dialog.showModal()
   if(!sdk)load().then(value=>{sdk=value;go.disabled=false;status.textContent=''}).catch(()=>message('Could not load Google. Check your connection and try again.','Google लोड नहीं हुआ। इंटरनेट जाँचें और फिर कोशिश करें।'))
   else{go.disabled=false;status.textContent=''}
   return new Promise(resolve=>{pending=resolve})
 }
 go.onclick=async()=>{
   if(signing||!sdk)return
   signing=true
   go.disabled=cancel.disabled=true
   message('Choose a Google account…','Google खाता चुनें…')
   try{
     const result=await sdk.popup()
     const token=await result.user.getIdToken()
     const user=await api('login',{token,saved:[...new Set([requested,...Object.keys(legacy())].filter(Boolean))].slice(0,500)})
     if(!user.account)throw Error()
     try{
       const remaining=legacy()
       for(const key of Object.keys(user.saved))delete remaining[key]
       localStorage.setItem('saathi.saved',JSON.stringify(remaining))
     }catch{}
     paint(user)
     sync?.postMessage('session')
     finish(true)
     dispatchEvent(new Event('saathi-login'))
   }catch(e){
     message(e.code==='auth/popup-blocked'?'Allow pop-ups for this site, then try again.':'Sign-in didn’t finish. Try again or keep browsing.','साइन इन नहीं हुआ। पॉप-अप की अनुमति देकर फिर कोशिश करें।')
   }finally{
     signing=false
     go.disabled=cancel.disabled=false
     sdk.clear().catch(()=>{})
   }
 }
 button.onclick=async()=>{
   if(!current.account){await ensure('open');return}
   button.disabled=true
   try{
     if('serviceWorker' in navigator){
       const reg=await navigator.serviceWorker.getRegistration().catch(()=>null)
       const sub=await reg?.pushManager?.getSubscription().catch(()=>null)
       if(sub)await sub.unsubscribe().catch(()=>{})
     }
     await api('logout')
     try{sessionStorage.removeItem('saathi.dodo.session')}catch{}
     sync?.postMessage('session')
     location.reload()
   }catch{button.disabled=false;button.textContent=t('Retry sign out','फिर साइन आउट करें')}
 }
 let changing=false
 window.saathiAccount={
   ready,ensure,
   signed:()=>!!current.account,
   active:()=>current.until>Date.now()/1000,
   saved:()=>current.account?current.saved:legacy(),
   async toggle(slug,focus=''){
     if(changing)return
     changing=true
     try{
       const save=!this.saved()[slug]
       if(!await ensure('save',save?slug:null))return
       const result=await api('saved',{slug,save,focus})
       paint({...current,saved:result.saved})
       if(save)window.saathiCount?.('save')
       sync?.postMessage('saved')
     }catch{
       window.alert(t('Could not update saved jobs. Refresh and try again.','नौकरी सेव नहीं हुई। रीफ़्रेश करके फिर कोशिश करें।'))
     }finally{changing=false}
   }
 }
})()
