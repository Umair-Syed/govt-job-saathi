export const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
export const days=(date,base=today())=>Math.round((Date.parse(date)-Date.parse(base))/86400000)
export const display=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
export function calendar(item,link,now=Date.now()){
  const clean=s=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1')
  const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Govt Job Saathi//Alerts//EN','CALSCALE:GREGORIAN']
  for(const n of [7,3,1]){
    const start=Date.parse(item.deadline+'T09:00:00+05:30')-n*86400000
    if(start<=now)continue
    lines.push('BEGIN:VEVENT','UID:'+item.slug+'-'+n+'-'+item.deadline+'@govtjobsaathi',
      'DTSTAMP:'+stamp(now),'DTSTART:'+stamp(start),'DTEND:'+stamp(start+900000),
      'SUMMARY:'+clean(item.title+' · Apply by '+display(item.deadline)),
      'DESCRIPTION:'+clean('Check the exact closing time and any corrections. '+link),
      'URL:'+link,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:Application reminder','END:VALARM','END:VEVENT')
  }
  if(lines.length===4)return ''
  lines.push('END:VCALENDAR')
  return lines.map(line=>{
    let row='',length=0
    for(const char of line){
      const bytes=new TextEncoder().encode(char).length
      if(length+bytes>75){row+='\r\n ';length=1}
      row+=char;length+=bytes
    }
    return row
  }).join('\r\n')+'\r\n'
}
export function matches(j,f){
  if(f.home&&j.region!=='India'&&!(j.regions||[j.region]).includes(f.home))return false
  if(f.home&&j.regions&&!j.regions.includes(f.home))return false
  const pats={Banking:/SBI|IBPS|NABARD|bank/i,Railways:/railway|rrb/i,Technical:/trade|chemistry|engineer|technical|ITI|railway|iit/i,Health:/medical|doctor|nurs/i,Teaching:/professor|lecturer|teacher/i,PSC:/psc|commission/i}
  if(f.focus&&!(pats[f.focus]||new RegExp(f.focus,'i')).test([j.source,j.topic,j.title].join(' ')))return false
  if(f.profileAge&&(f.profileAge<j.minAge||f.profileAge>j.maxAge))return false
  return !f.studies.length||!j.education?.length||j.education.some(k=>f.studies.includes(k))
}
