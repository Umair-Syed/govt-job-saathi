// Language choices live on this device. Usage totals never contain job or profile data.
(()=>{
 const byId=id=>document.getElementById(id)
 const get=k=>{try{return localStorage.getItem('saathi.'+k)}catch{return null}}
 const set=(k,v)=>{try{localStorage.setItem('saathi.'+k,v);return true}catch{return false}}
 const lang=get('language')||(navigator.language?.startsWith('hi')?'hi':'en')
 const hi=lang==='hi'
 const noStats=navigator.globalPrivacyControl||navigator.doNotTrack==='1'
 const counted=new Set()
 window.saathiCount=action=>{
   if(location.hostname!=='govtjobsaathi.com'||noStats||get('stats')==='off'||!navigator.onLine||typeof fetch!=='function')return
   const day=new Date(Date.now()+19800000).toISOString().slice(0,10)
   const key='count.'+action
   if(counted.has(key+day)||get(key)===day)return
   if(!set(key,day))return
   counted.add(key+day)
   fetch('/api/count',{method:'POST',body:JSON.stringify({action}),headers:{'Content-Type':'application/json'},
     credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,cache:'no-store'}).catch(()=>{})
 }
 const toggle=byId('usage-counts')
 if(toggle){
   toggle.checked=!noStats&&get('stats')!=='off'
   toggle.disabled=!!noStats
   toggle.onchange=()=>set('stats',toggle.checked?'on':'off')
 }
 for(const input of document.querySelectorAll('[data-language]')){
   input.value=lang
   input.onchange=()=>{
     if(!set('language',input.value)){input.value=lang;return}
     const form=byId('first-picks')
     if(form&&!byId('quick').hidden)try{
       sessionStorage.setItem('saathi.draft',JSON.stringify([form.elements.study.value,byId('first-state').value,byId('first-age').value,byId('first-focus').value]))
     }catch{}
     location.reload()
   }
 }
 const first=byId('quick')
 if(first){
   const choice=byId('first-language')
   if(choice){choice.hidden=!!get('filter');if(hi)choice.querySelector('span').textContent='Language'}
   try{
     const draft=JSON.parse(sessionStorage.getItem('saathi.draft'))
     sessionStorage.removeItem('saathi.draft')
     if(draft&&!first.hidden){
       byId('first-state').value=draft[1]
       byId('first-age').value=draft[2]
       byId('first-focus').value=draft[3]||''
       const study=Array.from(first.querySelectorAll('[name=study]')).find(x=>x.value===draft[0])
       if(study)study.click()
       byId('first-state').dispatchEvent(new Event('change',{bubbles:true}))
     }
   }catch{}
 }
 const record=()=>{
   if(document.visibilityState==='hidden')return
   saathiCount('visit')
   // Only fixed sections. Never send a URL, guide slug, or query string.
   const section=location.pathname.replace(/index\.html$/,'').split('/')[1]
   if(!section)saathiCount('page_home')
   else if(section==='alerts')saathiCount(new URLSearchParams(location.search).get('view')==='saved'?'page_saved':'page_jobs')
   else if(['guides','support','deadlines','updates','about','pricing','contact'].includes(section))saathiCount('page_'+section)
   else if(['privacy-policy','terms-and-conditions','shipping-delivery','cancellation-refund-policy'].includes(section))saathiCount('page_policies')
   if(first&&!first.hidden)saathiCount('starter')
   if(hi)saathiCount('hindi')
 }
 record()
 document.addEventListener('visibilitychange',record)
 window.addEventListener('appinstalled',()=>saathiCount('install'))
 document.addEventListener('click',e=>{
   if(e.target.closest('.alertrow .actions a[href^="https://"],.story aside a.button'))saathiCount('official')
 })
 if(!hi)return
 if(byId('keyword')){
   byId('keyword').placeholder='पद, विभाग या राज्य'
   byId('keyword').setAttribute('aria-label','नौकरियाँ खोजें')
 }
 const labels={
 'Filters and sort':'फ़िल्टर और क्रम',
 'My preferences':'मेरी पसंद','Find your match':'अपनी पसंद की नौकरी खोजें','Personalise':'अपनी पसंद चुनें','Search':'खोजें',
 'Highest basic pay':'सबसे अधिक मूल वेतन','Most vacancies':'सबसे अधिक पद','Recommended':'सुझाए गए','Closing first':'नज़दीकी अंतिम तारीख','National only':'केवल राष्ट्रीय',
 'Explore deadlines, qualifications and official notices. No sign-up needed.':'अंतिम तारीख, योग्यता और आधिकारिक सूचना देखें। साइन अप ज़रूरी नहीं।',
 'Dates show application deadlines. Check the official notice for eligibility.':'ये आवेदन की अंतिम तारीखें हैं। पात्रता आधिकारिक सूचना में जाँचें।',
 'Browse government jobs':'सरकारी नौकरियाँ देखें','Sector':'क्षेत्र','Location':'स्थान','More guides':'और गाइड',
 'See matching jobs →':'मेल खाती नौकरियाँ देखें →',
 'Job target':'नौकरी का क्षेत्र','Filter jobs':'नौकरियाँ फ़िल्टर करें','Show matching jobs':'मेल खाती नौकरियाँ दिखाएँ',
 'Find government jobs':'सरकारी नौकरियाँ खोजें','Only jobs matching your target appear. State, age and qualifications change the order. Check eligibility in the official notice.':'केवल चुने गए क्षेत्र की नौकरियाँ दिखेंगी। राज्य, उम्र और योग्यता से क्रम बदलता है। पात्रता आधिकारिक सूचना में जाँचें।',
 'No jobs for this target right now. Try another target or choose All subjects.':'इस क्षेत्र में अभी नौकरियाँ नहीं हैं। कोई दूसरा क्षेत्र या सभी विषय चुनें।',
 'See 10 free jobs →':'10 नौकरियाँ मुफ़्त देखें →','Open my jobs →':'मेरी नौकरियाँ देखें →',
 'No sign-up needed. Choose your preferences below to rank your free jobs.':'साइन अप की ज़रूरत नहीं। अपनी पसंद की नौकरियाँ पहले देखने के लिए नीचे विकल्प चुनें।',
 'Unlock all jobs and alerts':'सभी नौकरियाँ और अलर्ट पाएँ','Open Govt Job Saathi':'Govt Job Saathi खोलें',
 'Checking your payment…':'भुगतान की जाँच हो रही है…',
 'Payment verified. Your 90-day pass is linked to your Google account.':'भुगतान की पुष्टि हो गई। आपका 90 दिन का पास आपके Google खाते से जुड़ा है।',
 'View pricing':'कीमत देखें','Restore a pass':'पास वापस पाएँ','Protect your pass':'पास सुरक्षित रखें',
 'Save a private code before changing phones or clearing browser data. Anyone with it can move your pass. Creating a new code cancels the previous one.':'फ़ोन बदलने या ब्राउज़र डेटा मिटाने से पहले निजी कोड सेव करें। इस कोड से कोई भी आपका पास ट्रांसफ़र कर सकता है। नया कोड बनाने पर पुराना कोड रद्द हो जाएगा।',
 'Create recovery code':'रिकवरी कोड बनाएँ','Save this code now. It is shown only once.':'कोड अभी सेव करें। यह सिर्फ़ एक बार दिखेगा।','Copy code':'कोड कॉपी करें','Hide code':'कोड छिपाएँ',
 'Move the remaining days to this browser. Your previous browser loses full access. Saved jobs and settings stay on each device.':'बचे हुए दिन इस ब्राउज़र में ट्रांसफ़र करें। पुराने ब्राउज़र में पूरी सूची बंद हो जाएगी। सेव की गई नौकरियाँ और सेटिंग्स उसी डिवाइस पर रहेंगी।',
 'Private recovery code':'निजी रिकवरी कोड','Move pass here':'पास यहाँ ट्रांसफ़र करें','Lost your code?':'कोड खो गया?','Contact support':'सहायता लें',
 'Checking your code…':'कोड जाँच रहे हैं…','Could not create a code. Refresh and check your pass.':'कोड नहीं बन सका। पेज रीफ़्रेश करके पास जाँचें।',
 'Copied. Save it somewhere private.':'कॉपी हो गया। सुरक्षित जगह पर सेव करें।','Select and copy the code manually.':'कोड चुनकर कॉपी करें।',
 'Pass restored. Save a new recovery code for next time.':'पास वापस मिल गया। अगली बार के लिए नया रिकवरी कोड सेव करें।',
 'Invalid, expired or already used code.':'कोड गलत है, पुराना है या इस्तेमाल हो चुका है।','Too many attempts. Try again in a minute.':'एक मिनट बाद फिर कोशिश करें।',
 'Could not move the pass. Refresh to check access before retrying.':'पास ट्रांसफ़र नहीं हुआ। फिर कोशिश करने से पहले पेज रीफ़्रेश करके जाँचें।',
 'Test checkout with Dodo · ₹99':'Dodo पर टेस्ट भुगतान · ₹99',
 'One payment · 90 days in this browser · GST included · No auto-renewal. Official applications remain separate.':'एक बार भुगतान · इस ब्राउज़र में 90 दिन · जीएसटी शामिल · अपने आप नवीनीकरण नहीं होगा। भर्ती के लिए अलग से आवेदन करें।',
 'Test mode · No real charge. Use only test payment details.':'टेस्ट मोड · असली पैसे नहीं कटेंगे। केवल टेस्ट भुगतान विवरण का उपयोग करें।',
 'Checking your test payment…':'टेस्ट भुगतान की जाँच हो रही है…',
 'Test payment verified. Your 90-day pass is active in this browser. No real charge.':'टेस्ट भुगतान की पुष्टि हो गई। इस ब्राउज़र में आपका 90 दिन का पास चालू है। असली पैसे नहीं कटे।',
 'Checkout cancelled.':'भुगतान रद्द कर दिया गया।',
 'Payment unconfirmed. If you completed checkout, refresh before trying again.':'भुगतान की पुष्टि नहीं हुई। अगर आपने भुगतान कर दिया है, तो दोबारा कोशिश करने से पहले पेज रीफ़्रेश करें।',
 'Checkout is unavailable. Please try again later.':'अभी भुगतान उपलब्ध नहीं है। कृपया बाद में कोशिश करें।',
 'My alerts':'मेरे अलर्ट','Job guides':'भर्ती की जानकारी','Deadlines':'अंतिम तारीखें','Deadlines →':'अंतिम तारीखें →',
 'Govt jobs':'सरकारी नौकरियाँ','for you.':'आपके लिए','Get 10 free listings ranked for you. No sign-up needed.':'अपनी पसंद के हिसाब से 10 भर्तियाँ मुफ़्त देखें। अकाउंट बनाने की ज़रूरत नहीं है।',
 'Featured notices':'प्रमुख भर्तियाँ','View saved jobs →':'सेव की हुई नौकरियाँ →','Skip for now':'अभी छोड़ें','Show my jobs':'मेरी नौकरियाँ दिखाएँ','Open my jobs':'मेरी नौकरियाँ देखें',
 'Update your ranking or pick up where you left off. Sign in to access saved jobs and your pass.':'अपनी पसंद बदलें या पिछली सूची देखें। सेव की गई नौकरियाँ और पास देखने के लिए साइन इन करें।','Browse all India':'पूरे भारत में देखें',
 'Selected guides across India. Check each notice for full criteria.':'देश भर की चुनी हुई भर्तियाँ। सभी शर्तें आधिकारिक सूचना में जाँचें।',
 'See the latest notices in the jobs feed.':'नई भर्तियाँ नौकरियों की सूची में देखें।',
 'Exam or sector':'परीक्षा या क्षेत्र','Qualification':'योग्यता','Preferred state':'पसंदीदा राज्य','All India':'पूरा भारत','Age':'उम्र','optional':'वैकल्पिक','Any':'कोई भी','10th':'10वीं','12th':'12वीं','ITI':'आईटीआई','Diploma':'डिप्लोमा','Graduate':'स्नातक','PG':'स्नातकोत्तर','Postgraduate':'स्नातकोत्तर',
 'Enable storage to remember your settings.':'पसंद याद रखने के लिए ब्राउज़र स्टोरेज चालू करें।',
 'Allow site storage to remember your choices.':'पसंद याद रखने के लिए ब्राउज़र स्टोरेज चालू करें।',
 'Could not load the latest edition. Reconnect and refresh.':'नई सूची लोड नहीं हुई। इंटरनेट से जुड़कर फिर कोशिश करें।',
 'Showing public notices only. Reconnect to refresh your personal feed.':'अभी केवल सार्वजनिक सूचनाएँ दिख रही हैं। अपनी सूची देखने के लिए इंटरनेट से जुड़ें।',
 'Personal feed unavailable. Public guides are still available.':'आपकी सूची अभी उपलब्ध नहीं है। सार्वजनिक जानकारी पढ़ सकते हैं।',
 'Could not update notifications. Check connectivity and browser permissions.':'सूचनाएँ अपडेट नहीं हुईं। इंटरनेट और ब्राउज़र की अनुमति जाँचें।',
 'Could not sync notification settings.':'सूचना सेटिंग्स अपडेट नहीं हुईं।',
 'Saved here. Could not sync notifications.':'यहाँ सेव हो गया है। सूचनाएँ अपडेट नहीं हुईं।',
 'In Chrome, open the browser menu and choose Install app or Add to Home screen. On iPhone, open this site in Safari, tap Share and choose Add to Home Screen. If it’s already installed, open it from your home screen.':'Chrome मेन्यू में Install app या Add to Home screen चुनें। iPhone पर Safari में Share दबाकर Add to Home Screen चुनें। पहले से इंस्टॉल है तो होम स्क्रीन से खोलें।',
 'Settings':'सेटिंग्स','Language':'भाषा','Share anonymous usage counts':'बिना पहचान के उपयोग की गिनती साझा करें',
 'Govt Job Saathi · My alerts':'Govt Job Saathi · मेरे अलर्ट','Your jobs & deadlines':'नौकरियाँ और अंतिम तारीखें','Save a job to track its deadline. Check the official notice before applying.':'तारीख याद रखने के लिए नौकरी सेव करें। आवेदन से पहले आधिकारिक सूचना पढ़ें।',
 'Install app':'ऐप इंस्टॉल करें','Personalise alerts':'अलर्ट की पसंद बदलें','All states + national':'सभी राज्य और राष्ट्रीय भर्तियाँ','Target':'लक्ष्य','All subjects':'सभी विषय','Any age':'कोई भी उम्र',
 'Completed qualifications':'पूरी की गई पढ़ाई','Follow updates':'किनकी सूचना चाहिए?','New jobs':'नई नौकरियाँ','Admit cards':'प्रवेश पत्र','Exam dates':'परीक्षा की तारीखें','Results':'परिणाम','Extensions':'बढ़ी हुई तारीखें','Corrections':'सुधार',
 'Age and education are optional. Some notices have incomplete criteria. Always confirm eligibility and relaxations with the recruiting body.':'उम्र और पढ़ाई बताना वैकल्पिक है। कुछ सूचनाएँ अधूरी हो सकती हैं। पात्रता और छूट की पुष्टि भर्ती संस्था से करें।',
 'Apply preferences':'पसंद लागू करें','Reset':'रीसेट करें','Get deadline reminders':'अंतिम तारीख के रिमाइंडर पाएँ','Enable notifications':'सूचनाएँ चालू करें','Turn off notifications':'सूचनाएँ बंद करें',
 'Optional alerts send your filters, saved IDs and push subscription to the service. Messages may show on your lock screen. Turn off here to delete the subscription.':'अलर्ट चालू करने पर आपके फ़िल्टर, सेव की हुई नौकरियों के आईडी और पुश सब्सक्रिप्शन सेवा को भेजे जाते हैं। संदेश लॉक स्क्रीन पर दिख सकते हैं। सब्सक्रिप्शन हटाने के लिए यहाँ बंद करें।',
 'For you':'आपके लिए','Saved':'सेव की हुई','Jobs':'नौकरियाँ','Changes':'बदलाव','Your alerts':'आपके अलर्ट','Saved jobs':'सेव की हुई नौकरियाँ','Your jobs':'आपकी नौकरियाँ','Mark as read':'पढ़ा हुआ मानें','Loading the latest edition…':'नई सूची लोड हो रही है…','Finding your jobs…':'नौकरियाँ खोज रहे हैं…',
 'Special conditions':'विशेष शर्तें','Check experience':'अनुभव की शर्त जाँचें','Deadline unconfirmed':'अंतिम तारीख की पुष्टि बाकी है','Qualification details':'योग्यता की जानकारी',
 'Official source ↗':'आधिकारिक सूचना ↗','Read guide →':'जानकारी पढ़ें →','Save job':'नौकरी सेव करें','✓ Saved · Remove':'✓ सेव है · हटाएँ','Calendar reminders':'कैलेंडर रिमाइंडर','Alert settings':'अलर्ट सेटिंग्स',
 'Save a job from the Jobs tab to see it here.':'यहाँ देखने के लिए नौकरियाँ टैब से नौकरी सेव करें।','No matching notices in this edition. Try a broader preference or check official portals.':'कोई सूचना नहीं मिली। अपनी पसंद बदलें या आधिकारिक पोर्टल देखें।',
 'Terms':'शर्तें','Privacy':'गोपनीयता','Refunds':'रिफ़ंड','Full access is coming soon. ₹99 for 90 days, paid once. Free guides and reminders remain available.':'पूरी सूची जल्द आएगी। 90 दिन के लिए एक बार ₹99 दें। गाइड और रिमाइंडर मुफ़्त रहेंगे।','Explore free guides →':'भर्ती की जानकारी मुफ़्त पढ़ें →',
 'Selected notices':'चुनी हुई भर्तियाँ','Application guides':'आवेदन की जानकारी','Upcoming deadlines':'आगामी अंतिम तारीखें','All states':'सभी राज्य','All qualifications':'सभी योग्यताएँ','Closing in 7 days':'7 दिन में अंतिम तारीख','Pay range listed':'वेतन की जानकारी','Vacancy count listed':'पदों की संख्या','Clear filters':'फ़िल्टर हटाएँ',
 'A selection from the notices we track. Check all qualifications in the official PDF.':'चुनी हुई भर्तियाँ। सभी योग्यताएँ आधिकारिक सूचना में जाँचें।',
 'Save for reminders':'रिमाइंडर के लिए सेव करें','Official notice':'आधिकारिक सूचना','My saved jobs →':'मेरी सेव की हुई नौकरियाँ →','Railways':'रेलवे','Banking':'बैंकिंग','Teaching':'शिक्षण','Health':'स्वास्थ्य','Technical':'तकनीकी','Police':'पुलिस','Defence':'रक्षा',
 'Andhra Pradesh':'आंध्र प्रदेश','Arunachal Pradesh':'अरुणाचल प्रदेश',Assam:'असम',Bihar:'बिहार',Chhattisgarh:'छत्तीसगढ़',Goa:'गोवा',Gujarat:'गुजरात',Haryana:'हरियाणा','Himachal Pradesh':'हिमाचल प्रदेश',Jharkhand:'झारखंड',Karnataka:'कर्नाटक',Kerala:'केरल','Madhya Pradesh':'मध्य प्रदेश',Maharashtra:'महाराष्ट्र',Manipur:'मणिपुर',Meghalaya:'मेघालय',Mizoram:'मिज़ोरम',Nagaland:'नागालैंड',Odisha:'ओडिशा',Punjab:'पंजाब',Rajasthan:'राजस्थान',Sikkim:'सिक्किम','Tamil Nadu':'तमिलनाडु',Telangana:'तेलंगाना',Tripura:'त्रिपुरा','Uttar Pradesh':'उत्तर प्रदेश',Uttarakhand:'उत्तराखंड','West Bengal':'पश्चिम बंगाल','Andaman and Nicobar Islands':'अंडमान और निकोबार द्वीपसमूह',Chandigarh:'चंडीगढ़','Dadra and Nagar Haveli and Daman and Diu':'दादरा और नगर हवेली और दमन और दीव',Delhi:'दिल्ली','Jammu and Kashmir':'जम्मू और कश्मीर',Ladakh:'लद्दाख',Lakshadweep:'लक्षद्वीप',Puducherry:'पुदुच्चेरी',India:'भारत',
 'Recruitment':'भर्ती','Call letter':'बुलावा पत्र','Schedule':'समय सारणी','Result':'परिणाम','Correction':'सुधार','Deadline extended':'अंतिम तारीख बढ़ी','New to you':'नया','degree':'स्नातक','postgrad':'स्नातकोत्तर','diploma':'डिप्लोमा',
 'Notifications turned off.':'सूचनाएँ बंद हैं।','Alerts enabled for new updates. Save jobs for deadline reminders.':'अलर्ट चालू हैं। अंतिम तारीख याद रखने के लिए नौकरियाँ सेव करें।','Notifications are off. You can change this in browser settings.':'सूचनाएँ बंद हैं। आप ब्राउज़र की सेटिंग्स में इसे बदल सकते हैं।'
 }
 const word=s=>Object.hasOwn(labels,s)?labels[s]:s
 const ui=s=>word(s).split(' · ').map(part=>part.split(' / ').map(word).join(' / ')).join(' · ')
   .replace(/job listings · ([\d,]+) notices/,'नौकरियाँ · $1 सूचनाएँ')
   .replace(/Test pass active until (.+?) \(IST\)/,'टेस्ट पास $1 (IST) तक चालू है')
   .replace(/Pass active until (.+?) \(IST\)/,'पास $1 (IST) तक चालू है')
   .replace('listings have a deadline. Check dates and eligibility in each notice.','विकल्पों की अंतिम तारीख उपलब्ध है। सूचना में तारीख और पात्रता जाँचें।')
   .replace(/\bvacanc(?:y|ies)\b/g,'पद').replace(/training slots?/g,'प्रशिक्षण स्थान')
   .replace(/^Age /,'उम्र ').replace(/^Up to age (\d+)/,'अधिकतम उम्र $1 वर्ष').replace('check relaxations','छूट जाँचें').replace('your level','आपकी योग्यता').replace('Pay scale','वेतनमान')
   .replace('Report by ','उपस्थित हों ').replace('Pre-register by ','पूर्व पंजीकरण की अंतिम तारीख ').replace('Apply by ','आवेदन की अंतिम तारीख ').replace('Register by ','पंजीकरण की अंतिम तारीख ').replace('Closing today','आज अंतिम दिन').replace('Closing tomorrow','कल अंतिम दिन').replace('Closed','बंद')
   .replace(/(\d+) more roles across (\d+) notices/,'$2 सूचनाओं में $1 और विकल्प').replace('possible profile matches','संभावित मेल').replace('closing in 7 days','की अंतिम तारीख 7 दिन में').replace('in your state','आपके राज्य में')
   .replace(/(\d+) of (\d+) listings/,'$2 में से $1 विकल्प').replace('Ranked by your preferences','आपकी पसंद के अनुसार').replace('Across India','पूरे भारत में').replace('Confirm eligibility with the recruiting body.','भर्ती संस्था से पात्रता की पुष्टि करें।')
   .replace(' shown · ',' दिखाए गए · ').replace(' unread · Edition ',' अपठित · संस्करण ').replace(/^(\d+) guides?$/,'$1 गाइड')
 window.saathiHindi={word,ui}
 document.documentElement.lang='hi-IN'
 // Keep English option values stable for API requests and saved preferences.
 for(const o of document.querySelectorAll('option:not([value])'))o.value=o.textContent
 function translate(node){
   if(node.nodeType===3){
     const raw=node.data.trim()
     if(!raw||node.parentElement?.closest('script,style,svg,h3,.story p,.card p,.alertrow:not(.pass)>p:not(.date),.example strong,[data-language]'))return
     const out=ui(raw)
     if(out!==raw)node.data=node.data.replace(raw,()=>out)
   }else for(const child of node.childNodes)translate(child)
 }
 translate(document.body)
 if(byId('search'))byId('search').placeholder='नौकरी या विभाग खोजें'
 const observer=new MutationObserver(entries=>{
   for(const change of entries)for(const node of change.addedNodes)translate(node)
 })
 for(const id of ['recovery','summary','status','action','heading','push-note','push','count','sample-note','list'])
   if(byId(id))observer.observe(byId(id),{childList:true,subtree:true})
 byId('first-state')?.dispatchEvent(new Event('change',{bubbles:true}))
})()
