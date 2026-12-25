'use strict';
const $=id=>document.getElementById(id);
const state={docs:[],notes:{},rows:[],events:[],group:'',busy:false,changed:false};
const pack=JSON.parse($('resources').textContent);
$('resources').remove();
const read64=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function unpack(key){
  const stream=new Blob([read64(pack[key])]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function count(n,word,plural=word+'s'){return n+' '+(n===1?word:plural)}
function button(text,run,cls){
  const b=el('button',text,cls);b.type='button';b.onclick=run;return b
}
function status(text){$('status').textContent=text||'';$('status').hidden=!text}
function warn(text){$('error').textContent=text||'';$('error').hidden=!text}
function lock(flag){
  state.busy=flag;
  for(const node of document.querySelectorAll('header,#setup,#results,#modalBody'))node.inert=flag;
  $('close').disabled=flag;
}
async function busy(text,action){
  if(state.busy)return;
  lock(true);warn('');status(text);
  try{await action()}catch(e){warn(e.message||'Unable to complete this step. Check the original file.')}
  finally{lock(false);status('')}
}
let worker,ocrEngine,serial=0;
const pending=new Map();
async function recognise(image){
  if(!ocrEngine){
    const src=URL.createObjectURL(new Blob([await unpack('ocr')],{type:'text/javascript'}));
    await import(src);
    const workerPath=URL.createObjectURL(new Blob([await unpack('core'),'\n;',await unpack('ocrworker')],{type:'text/javascript'}));
    ocrEngine=await Tesseract.createWorker([{code:'eng',data:await unpack('eng')}],1,
      {workerPath,workerBlobURL:false,cacheMethod:'none',gzip:true,errorHandler:()=>{}});
  }
  const r=await ocrEngine.recognize(image);
  return {text:r.data.text,confidence:r.data.confidence};
}
function abortWorker(){
  for(const item of pending.values()){clearTimeout(item.timer);item.reject(new Error('Screening stopped. Reopen this file or ask IT for the team service.'))}
  pending.clear();worker?.terminate();worker=null;
}
function call(op,args={}){
  return new Promise((resolve,reject)=>{
    if(!worker){reject(new Error('Local screening is unavailable. Reopen the file in a supported browser.'));return}
    const id=++serial;
    const timer=setTimeout(abortWorker,op==='add'?240000:60000);
    pending.set(id,{resolve,reject,timer});
    worker.postMessage({id,op,...args});
  })
}
async function startup(){
  const url=URL.createObjectURL(new Blob([await unpack('worker')],{type:'text/javascript'}));
  worker=new Worker(url);
  worker.onerror=abortWorker;
  worker.onmessage=async({data:d})=>{
    if(d.progress){status(d.progress);return}
    if(d.scan){
      try{worker?.postMessage({ocr:await recognise(d.scan)})}catch(e){worker?.postMessage({ocr:true,error:'The scan could not be read.'})}
      return
    }
    const p=pending.get(d.id);if(!p)return;
    pending.delete(d.id);clearTimeout(p.timer);
    if(d.error)p.reject(new Error(d.error));else p.resolve(d.result)
  };
  const assets=Object.fromEntries(['pdf','pdfwasm','py','pyasm','pywasm','stdlib','lock','app'].map(k=>[k,pack[k]]));
  await call('init',{assets});
  for(const key in assets)delete pack[key]
}

let previewUrl='',previewSerial=0;
const dialog=$('dialog'), body=$('modalBody');
function resetImage(){
  ++previewSerial;
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  previewUrl='';
}
function modal(title,wide=false){
  resetImage();
  body.replaceChildren();$('modalTitle').textContent=title;
  dialog.classList.toggle('wide',wide);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
dialog.onclose=()=>{if(!dialog.open){resetImage();body.replaceChildren()}};
dialog.oncancel=e=>{if(state.busy)e.preventDefault()};
$('close').onclick=()=>dialog.close();
const who={full_name:'Full legal name',dob:'Date of birth',nationalities:'Nationality',father_name:'Father’s name',mother_name:'Mother’s name',number:'Document number',numberType:'Document type',aliases:'Aliases',place_of_birth:'Birthplace',birth_country:'Country of birth',residence_country:'Residence',occupation:'Occupation',gender:'Gender',address:'Address'};
const company={full_name:'Company name',jurisdiction:'Jurisdiction',registration_number:'Registration number',incorporation_date:'Incorporation date',lei:'Legal Entity Identifier',aliases:'Trading names',residence_country:'Registered country',occupation:'Business activity'};
const schema=()=>$('type').value==='corporate'?company:who;
function input(label,name,placeholder){
  const field=el('label',label), control=el('input');
  control.type='text';control.name=name;control.id='input-'+name;control.spellcheck=false;control.autocomplete='off';
  control.maxLength=220;control.placeholder=placeholder||'';
  field.append(control);return field
}
function form(profile={}){
  const individual=$('type').value==='individual';
  $('idscan').hidden=!individual;
  const root=$('details');root.replaceChildren();
  const extra=el('details'),grid=el('div',null,'grid'),more=el('div',null,'grid');
  extra.append(el('summary','More details'),more);
  Object.entries(schema()).forEach(([key,label],i)=>{
    const date=['dob','incorporation_date'].includes(key);
    const title=individual&&key==='residence_country'?'Country of residence':label;
    const field=input(title+(key==='full_name'?' *':''),key,date?'DD/MM/YYYY or YYYY':key==='numberType'?'National ID or passport':key==='nationalities'?'Separate countries with ;':'');
    if(i===0)field.className='full';
    if(individual&&key==='residence_country')grid.insertBefore(field,grid.children[3]);
    else (i<7?grid:more).append(field);
    field.querySelector('input').value=profile[key]||'';
  });
  root.append(grid,extra);
  if(individual&&profile.id_numbers?.length){
    $('input-number').value=profile.id_numbers[0].number||'';
    $('input-numberType').value=profile.id_numbers[0].type||'';
  }
  root.oninput=()=>{state.changed=true};
  root.onsubmit=e=>{e.preventDefault();$('compare').click()}
}
function profile(){
  const p={subject_type:$('type').value};
  for(const key of Object.keys(schema()))p[key]=$('input-'+key).value.trim();
  if(p.number)p.id_numbers=[{type:p.numberType||'ID',number:p.number}];
  delete p.number;delete p.numberType;
  return p;
}
let lastType='individual';
$('type').onchange=()=>{
  if(state.changed&&!confirm('Changing customer type clears the customer fields. Keep the uploaded reports?')){
    $('type').value=lastType;return
  }
  lastType=$('type').value;form();files();state.changed=true
};
function imageView(image,parent,caption){
  resetImage();previewUrl=URL.createObjectURL(image);
  const img=el('img');img.src=previewUrl;img.alt=caption;
  parent.replaceChildren(img);
}
function viewer(d,page,parent){
  const bar=el('div',null,'bar pagebar'),view=el('div',null,'original'),label=el('span');
  let n=page;
  const show=async num=>{
    n=num;resetImage();const ticket=previewSerial;
    prev.disabled=n<=1;next.disabled=n>=d.pages;
    label.textContent='Page '+n+' of '+d.pages;view.textContent='Opening original page…';
    try{
      const data=d.previews?d.previews[n-1]:await call('page',{doc:d.id,page:n});
      if(ticket===previewSerial)imageView(data,view,d.file.name+' page '+n)
    }catch(e){if(ticket===previewSerial)view.textContent=e.message}
  };
  const prev=button('←',()=>show(n-1)),next=button('→',()=>show(n+1));
  prev.setAttribute('aria-label','Previous page');next.setAttribute('aria-label','Next page');
  bar.append(prev,label,next,button('Zoom',()=>view.classList.toggle('zoom')));
  parent.append(el('strong',d.file.name),bar,view);show(page);
  return show;
}
function original(d,n=1){modal('Original report',true);viewer(d,n,body)}
function verified(data,title,source){
  modal(title,true);
  const grid=el('div',null,'split'),left=el('div'),right=el('div',null,'paper');
  grid.append(left,right);body.append(grid);
  left.append(el('p','Check every letter against the original. Correct any errors before ticking the fields to use. Only selected fields will change.'));
  if(data.incomplete)left.append(el('p','Some pages could not be read. Check the original and enter missing fields manually.','alert'));
  const picks=[];
  for(const [key,items] of Object.entries(data.fields||{})){
    if(!schema()[key]||!items.length)continue;
    const label=el('label',null,'tick'),tick=el('input');tick.type='checkbox';
    label.append(tick,el('b',schema()[key]));
    const control=el('input');control.type='text';control.value=items[0].value;
    control.setAttribute('aria-label',schema()[key]);control.autocomplete='off';control.spellcheck=false;
    const line=el('div',null,'verify');line.append(label,control);
    if(items.length>1)for(const item of items)line.append(button(item.value,()=>{control.value=item.value;tick.checked=false;update()},'plain'));
    control.oninput=()=>{tick.checked=false;update()};
    tick.onchange=()=>update();left.append(line);picks.push([key,tick,control]);
  }
  if(!picks.length)left.append(el('p','No labelled details recognised. Enter verified values manually.','alert'));
  const save=button('Use verified details',()=>{
    for(const [key,tick,control] of picks)if(tick.checked&&control.value.trim())$('input-'+key).value=control.value.trim();
    state.changed=true;dialog.close();warn('');
  },'primary');
  function update(){save.disabled=!picks.some(([,t,c])=>t.checked&&c.value.trim())}
  update();if(picks.length)left.append(save);
  if(source.id)viewer(source,1,right);
  else {
    const previews=data.previews||[source];
    viewer({file:source,pages:previews.length,previews},1,right);
  }
}
function submitted(d){
  const client={...d.customer}, fields={};
  if(client.id_numbers?.length){
    client.number=client.id_numbers[0].number;client.numberType=client.id_numbers[0].type
  }
  for(const [k,v] of Object.entries(client))if(schema()[k]&&v)fields[k]=[{value:v}];
  verified({fields},'Check submitted customer details',d)
}
$('idscan').onclick=()=>$('identity').click();
$('identity').onchange=e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  busy('Reading identity evidence…',async()=>{
    if(file.size>12*1024*1024||!file.size)throw new Error('Choose a non-empty ID file up to 12 MB.');
    let data=file;
    if(file.type.startsWith('image/')){
      if(!['image/png','image/jpeg'].includes(file.type))throw new Error('Choose a JPEG, PNG or PDF.');
      const bmp=await createImageBitmap(file);
      try{
        if(bmp.width*bmp.height>18000000)throw new Error('Choose a scan up to 18 megapixels.');
        // Give short letters and dots more separation in small ID scans.
        if(Math.max(bmp.width,bmp.height)<2000){
          const c=document.createElement('canvas');
          c.width=Math.floor(1.5*bmp.width);c.height=Math.floor(1.5*bmp.height);
          const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
          ctx.drawImage(bmp,0,0,c.width,c.height);
          data=(await new Promise(r=>c.toBlob(r)))||file;
        }
      }finally{bmp.close()}
    }
    const result=await call('add',{identity:true,data,recognise:true});
    verified(result,'Check ID details',file)
  })
};
function files(){
  const root=$('files');root.replaceChildren();$('supported').hidden=!!state.docs.length;
  for(const d of state.docs){
    const block=el('section',null,'file'),bar=el('div',null,'bar');
    const remove=button('Remove',()=>busy('Removing report…',async()=>{
      if(!confirm('Remove this report and its working notes?'))return;
      await call('remove',{doc:d.id});
      for(const key in state.notes)if(key.startsWith(d.hash+'/'))delete state.notes[key];
      state.docs=state.docs.filter(x=>x!==d);state.changed=true;files()
    }),'plain');
    bar.append(el('strong',d.provider),el('span',null,'push'),remove);
    block.append(bar,el('small',d.file.name),el('p',count(d.pages,'page')+' · '+count(d.count,'record')+(d.scanned?' · '+d.scanned+' scanned':'')));
    for(const w of d.warnings)block.append(el('p',w,'alert'));
    const controls=el('div',null,'bar');
    controls.append(button('View report',()=>original(d)));
    if(d.customer?.full_name&&$('type').value==='individual')controls.append(button('Use submitted details',()=>submitted(d)));
    block.append(controls);root.append(block);
  }
  $('compare').disabled=!state.docs.some(d=>d.count)
}
function hex(bytes){return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('')}
async function readFile(file,docs,recognise){
  if(!file.size||file.size>40*1024*1024||!file.name.toLowerCase().endsWith('.pdf'))throw new Error('Choose a valid PDF up to 40 MB.');
  if(docs.length>=20||file.size+docs.reduce((s,d)=>s+d.file.size,0)>80*1024*1024)throw new Error('For one case use up to 20 files and 80 MB total.');
  const hash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())));
  if(docs.some(d=>d.hash===hash))throw new Error('That PDF is already in this case.');
  const r=await call('add',{data:file,recognise});
  return {...r,file,hash,recognise}
}
async function add(list){
  const issues=[];
  for(const f of list){
    try{
      const d=await readFile(f,state.docs,$('ocr').checked);
      state.docs.push(d);state.changed=true;files()
    }catch(e){issues.push(f.name+' — '+e.message)}
  }
  if(issues.length)warn(issues.join('\n'));
}
$('drop').onclick=()=>$('pdf').click();
$('pdf').onchange=e=>{const list=Array.from(e.target.files);e.target.value='';busy('Reading reports…',()=>add(list))};
for(const name of ['dragenter','dragover','drop'])window.addEventListener(name,e=>e.preventDefault());
$('drop').ondragover=()=>$('drop').classList.add('over');
$('drop').ondragleave=()=>$('drop').classList.remove('over');
$('drop').ondrop=e=>{$('drop').classList.remove('over');const list=Array.from(e.dataTransfer.files);busy('Reading reports…',()=>add(list))};
$('sample').onclick=()=>busy('Opening fictional examples…',async()=>{
  if(state.docs.length||state.changed||profile().full_name)throw new Error('Start a new case to keep fictional and customer records separate.');
  $('type').value=lastType='individual';
  const list=[];
  for(const [key,name] of [['sampleBR','Bridger'],['sampleWC','World-Check'],['sampleWCO','WorldCompliance']]){
    list.push(new File([await unpack(key)],'Fictional '+name+'.pdf',{type:'application/pdf'}))
  }
  await add(list);
  if(state.docs.length===3){
    form(state.docs[1].customer);
    state.changed=false;await compare()
  }
});

const groups=[
  ['review','Review first','Start with matching details and report warnings. A score of 100 does not confirm identity.'],
  ['sensitive','Risk flags','Verify each listing and the role of the person. Check whether a position belongs to a relative.'],
  ['differences','Differences','Check contradictions against the original. A family name or an age discrepancy alone cannot clear someone.'],
  ['evidence','Name only','No corroborating identifier was established. Request additional evidence for these records.'],
  ['excluded','False positives','Locally excluded after checking conflicting birth dates and permanent IDs. Open a comparison to reopen the record.'],
  ['all','All records','Every original record, including local exclusions.'],
  ['clues','Names & dates','Open records with an extra name or an age alert. They also appear in the groups above. To record a local exclusion, verify conflicting full birth dates and permanent national IDs. Escalate PEP, sanctions and uncertain records through the team service.']
];
const docOf=r=>state.docs.find(d=>d.id===r.doc);
const countryGroups=[
  ['main','Review first','Records linked to your customer’s countries, plus worldwide priority alerts, supporting identity evidence and cases requiring closer review.'],
  ['unclear','Country unclear','No reliable country comparison. Check the original or complete the customer profile. These records remain open.'],
  ['other','Other countries','Different reported countries. These records are still open. Check for additional citizenships, past addresses and cross-border activity.']
];
const alertsGroup=['alerts','Priority alerts','Worldwide priority alerts, including sanctions and terrorism, regardless of reported country.'];
const currentGroups=()=>state.countryMode?[...countryGroups,...groups.slice(4)]:groups;
const noteKey=r=>docOf(r).hash+'/'+r.seq+'/'+r.name+'/'+r.references.join(',');
const label=r=>r.closed?'False Positive':r.focus.priority?'Priority alert':r.status==='potential'?'Possible match':r.focus.chronology?'Check dates':r.focus.parent?'Check parent':r.status==='likely'?'Conflicting details':r.focus.extra_name?'Check name':r.focus.bucket==='sensitive'?'Check role':'Needs evidence';
const ref=r=>docOf(r).file.name+' · #'+r.seq+' · p. '+r.pages.join(', ')+(r.references.length?' · Ref '+r.references.join(', '):'');
const tone=r=>r.focus.priority?'danger':r.status==='potential'?'amber':'';
const byGroup=g=>g==='all'?state.rows:state.rows.filter(r=>r.closed?g==='excluded':
  g==='alerts'?r.focus.priority:g==='clues'?(r.focus.extra_name||r.uncertain_age):
  state.countryMode?r.focus.country.route===g:r.focus.bucket===g);
const digest=async data=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(JSON.stringify(data)))));
const scopeFor=p=>digest([p,state.docs.map(d=>[d.hash,d.recognise])]);
const proofFields=r=>r.fields.filter(f=>['dob','id_number'].includes(f.key));
function reopen(entry,reason){
  state.events.push({...entry,action:'Reopened',at:new Date().toISOString(),reason});
  state.changed=true;
}
async function checkExclusions(p){
  state.scope=await scopeFor(p);
  const active=new Map();
  for(const entry of state.events){
    if(entry.action==='False Positive')active.set(entry.key,entry);
    else active.delete(entry.key)
  }
  const incomplete=state.alerts.length||state.docs.some(d=>d.scanned||d.flagged||!d.count||
    d.warnings.some(w=>!w.startsWith('General layout.')));
  const used=new Set();
  for(const r of state.rows){
    const key=noteKey(r);
    if(incomplete||used.has(key))r.reviewable=false;
    used.add(key);
    if(!r.reviewable)continue;
    r.snapshot=await digest([state.scope,key,r.rule,r.pages,r.focus.reason,proofFields(r).map(f=>[f.customer_value,f.candidate_values])]);
    const previous=active.get(key);
    if(previous&&previous.snapshot===r.snapshot&&previous.scope===state.scope&&previous.reviewer&&previous.source){
      r.closed=previous;active.delete(key)
    }
  }
  for(const entry of active.values())reopen(entry,'Profile, documents, eligibility or rules changed. Verify again.');
  state.reopened=active.size
}
function historyText(entry){
  return [entry.action,entry.at,entry.reviewer,entry.source,entry.reason,entry.rule].join(' · ')
}
function refreshResults(preferred){
  const open=state.rows.filter(r=>!r.closed),closed=state.rows.length-open.length;
  $('totals').textContent=count(state.docs.length,'report')+' · '+count(state.rows.length,'record')+' · '+
    open.length+' open · '+count(open.filter(k=>k.status==='potential').length,'possible match','possible matches')+
    ' · '+closed+' excluded locally';
  const panel=$('resolution');panel.replaceChildren();
  const country=state.rows[0]?.focus.country;
  if(country?.customer){
    const toggle=el('label',null,'tick country-switch'),check=el('input');check.type='checkbox';check.checked=state.countryMode;
    check.onchange=()=>{state.countryMode=check.checked;refreshResults()};
    toggle.append(check,'Country focus · '+country.customer);
    panel.append(toggle)
  }else if(profile().nationalities||profile().residence_country||profile().jurisdiction){
    panel.append(el('small','Customer country not recognised. Showing all review groups. Check the country name or ISO code.'))
  }
  const priority=byGroup('alerts').length;
  if(priority)panel.append(button('Check '+count(priority,'priority alert'),()=>tab('alerts'),'priority'));
  const batch=open.filter(r=>r.reviewable);
  if(batch.length)panel.append(button('Review exclusions ('+batch.length+')',()=>verifyExclusions(batch),'primary'));
  if(state.reopened)panel.append(el('strong',state.reopened+' reopened after a change. Check the evidence again.'));
  if(state.events.length){
    panel.append(button('Decision history',()=>{
      modal('Local decision history');
      for(const entry of [...state.events].reverse()){
        body.append(el('strong',entry.record),el('p',historyText(entry)))
      }
    }));
    if(state.changed)panel.append(button('Save updated case',()=>password()))
  }
  const first=state.countryMode&&open.length?'main':currentGroups().find(([g])=>byGroup(g).length)?.[0]||'all';
  tab(preferred&&currentGroups().some(([g])=>g===preferred)&&byGroup(preferred).length?preferred:first)
}
function verifyExclusions(items){
  modal('Review exclusions',true);
  const layout=el('div',null,'split'),left=el('section'),right=el('section',null,'paper');
  layout.append(left,right);body.append(layout);
  left.append(el('h3',profile().full_name),el('p','Both the full date of birth and the national ID differ. Check the original documents, the issuing scheme and the identity of each person. Select only verified records.'));
  const checks=[];
  function preview(r,page){
    right.replaceChildren();viewer(docOf(r),page,right);
    if(innerWidth<980)right.scrollIntoView()
  }
  for(const r of items){
    const box=el('div',null,'verify-record');
    const check=el('input');check.type='checkbox';
    const tick=el('label',null,'tick');tick.append(check,'I verified both discrepancies for this record');
    box.append(el('strong',r.name),el('small',ref(r)),el('p',r.focus.reason));
    const pages=new Set();
    for(const f of proofFields(r)){
      box.append(el('p',f.label+' · Customer '+f.customer_value+' / Listed '+f.candidate_values.join(', ')));
      for(const e of f.evidence)if(e.page)pages.add(e.page)
    }
    for(const n of pages)box.append(button('View original p. '+n,()=>preview(r,n)));
    check.onchange=()=>{box.classList.toggle('active',check.checked);update()};
    box.append(tick);left.append(box);checks.push([r,check])
  }
  preview(items[0],items[0].pages[0]);
  const reviewer=input('Reviewed by','reviewer','Your name');
  const source=input('Customer evidence and ID scheme','proof','Document reference and issuing scheme, no ID number');
  const author=reviewer.querySelector('input'),proof=source.querySelector('input');
  const attest=el('label',null,'tick'),approval=el('input');approval.type='checkbox';
  attest.append(approval,'I am authorised to record these local exclusions. I checked the customer original, report boundaries and permanent IDs from the same scheme.');
  const submit=button('Record false positives',()=>{
    if(submit.disabled)return;
    const at=new Date().toISOString();
    for(const [r,check] of checks){
      if(!check.checked||!r.reviewable||r.closed)continue;
      r.closed={key:noteKey(r),scope:state.scope,snapshot:r.snapshot,rule:r.rule,action:'False Positive',
        at,reviewer:author.value.trim(),source:proof.value.trim(),record:r.name+' · '+ref(r),
        reason:'Verified conflicting full birth dates and permanent national IDs. '+r.focus.reason};
      state.events.push(r.closed)
    }
    state.changed=true;state.reopened=0;dialog.close();refreshResults();
    warn('Local exclusions recorded. Save the updated case to keep them. The team database has not changed.')
  },'primary');
  function update(){
    const n=checks.filter(([,c])=>c.checked).length;
    submit.textContent='Record '+count(n,'false positive');
    submit.disabled=!n||author.value.trim().length<2||proof.value.trim().length<8||!approval.checked
  }
  author.oninput=proof.oninput=approval.onchange=update;update();
  left.append(reviewer,source,attest,el('p','This affects the local case only. Use the team service for required approvals and final closure.'),submit)
}
function record(r){
  const line=el('div',null,'record'),title=el('div'),why=el('div');
  title.append(el('strong',r.name),el('small',ref(r)));
  why.append(el('span',label(r),'tag '+tone(r)),el('p',r.focus.reason));
  if(r.focus.country.summary)why.append(el('small',r.focus.country.summary,'country-line'));
  const noted=el('small','Working note added');
  noted.hidden=!state.notes[noteKey(r)];why.append(noted);
  line.append(title,why,button('Compare →',()=>review(r,noted)));return line
}
function showRows(){
  const q=$('filter').value.trim().toLowerCase();
  const map=new Map();
  for(const r of byGroup(state.group)){
    if(q&&![ref(r),r.name,r.focus.reason,r.focus.country.summary,...r.listing].join(' ').toLowerCase().includes(q))continue;
    const key=['sensitive','differences','evidence','clues','main','unclear','other'].includes(state.group)&&!r.warnings.length&&!r.reviewable&&!r.focus.priority&&r.status!=='potential'?
      JSON.stringify([r.doc,r.name.toLowerCase(),r.listing,r.focus.reason,r.focus.country.summary,
        r.focus.country.sources.map(s=>[s.label,s.value]),label(r)]):r.doc+'/'+r.seq;
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(r)
  }
  const lines=Array.from(map.values()),root=$('rows');
  root.replaceChildren();
  if(!lines.length)root.append(el('p',q?'Nothing matches this filter.':state.group==='main'?'No records in this view. Check Other countries and Country unclear before completing the review.':'No records in this group. Check the other open groups.'));
  function next(parent,items,index,render){
    const end=Math.min(items.length,index+30);
    for(let i=index;i<end;i++)parent.append(render(items[i]));
    if(end<items.length){
      const more=button('Show more ('+(items.length-end)+')',()=>{more.remove();next(parent,items,end,render)});
      parent.append(more)
    }
  }
  next(root,lines,0,items=>{
    if(items.length===1)return record(items[0]);
    const d=el('details',null,'cluster'),s=el('summary'),r=items[0];
    s.append(el('strong',r.name+' · '+items.length+' records '),el('span',label(r),'tag '+tone(r)),el('p',r.focus.reason),el('small',docOf(r).file.name+' · Expand to check individuals'));
    if(r.focus.country.summary)s.append(el('small',r.focus.country.summary,'country-line'));
    d.append(s);d.ontoggle=()=>{if(d.open&&d.childElementCount===1)next(d,items,0,record)};
    return d
  });
}
function tab(key){
  state.group=key;$('tabs').replaceChildren();$('filter').value='';
  for(const [g,title,advice] of [...currentGroups(),...(key==='alerts'?[alertsGroup]:[])]){
    if(['clues','excluded'].includes(g)&&!byGroup(g).length)continue;
    const b=button(title,()=>tab(g));b.append(el('b',String(byGroup(g).length)));b.setAttribute('aria-pressed',String(g===key));$('tabs').append(b);
    if(g===key){$('bucket').textContent=title;$('advice').textContent=advice}
  }
  showRows()
}
async function compare(){
  const p=profile();
  if(!p.full_name)throw new Error('Enter the customer’s full legal name before comparing.');
  if(!state.docs.some(d=>d.count))throw new Error('Choose a report with readable records first.');
  status('Comparing the report with verified customer details…');
  const r=await call('compare',{profile:p});
  state.rows=r.rows.sort((a,b)=>Number(b.focus.priority)-Number(a.focus.priority)||b.grade-a.grade||a.seq-b.seq);
  state.alerts=r.alerts;
  state.countryMode=!!state.rows[0]?.focus.country.customer;
  for(const row of state.rows){
    const d=docOf(row),geo=row.focus.country;
    if(['other','unclear'].includes(geo.route)&&(d.scanned||d.flagged||r.alerts.some(([id])=>id===d.id)||
      d.warnings.some(w=>/missing|states |unreadable|not checked|differ|boundaries|no text|multiple profile|not be separated/i.test(w)))){
      geo.route='main';geo.summary+=' · Verify report coverage'
    }
  }
  $('setup').hidden=true;$('results').hidden=false;
  $('subject').textContent=p.full_name;
  await checkExclusions(p);
  const w=$('warnings');w.replaceChildren();
  for(const [id,message] of r.alerts){
    const d=state.docs.find(v=>v.id===id);w.append(el('p',d.file.name+' — '+message,'alert'))
  }
  const all=state.docs.flatMap(d=>d.warnings.map(t=>d.file.name+' — '+t));
  if(all.length){
    const block=el('details',null,'alert');block.append(el('summary',count(all.length,'report check')+' · Review coverage before making decisions'));
    for(const text of all)block.append(el('p',text));
    if(state.docs.some(d=>d.flagged||!d.count||d.warnings.some(t=>/missing|states |unreadable|not checked|differ|boundaries|no text|multiple profile/i.test(t))))block.open=true;
    w.append(block)
  }
  refreshResults();scrollTo(0,0)
}
$('compare').onclick=()=>busy('Checking reports…',compare);
$('filter').oninput=showRows;
$('edit').onclick=()=>{$('setup').hidden=false;$('results').hidden=true;warn('');scrollTo(0,0)};
function review(r,noted){
  modal(r.name+' · Record '+r.seq,true);
  const split=el('div',null,'split'),left=el('section'),right=el('section',null,'paper');
  split.append(left,right);body.append(split);
  const show=viewer(docOf(r),r.focus.page||r.pages[0],right);
  const page=n=>button('p. '+n,()=>{show(n);if(innerWidth<900)right.scrollIntoView()},'cite');
  left.append(el('span',label(r),'tag '+tone(r)),el('p',r.focus.reason));
  const geo=r.focus.country;
  if(geo.summary){
    const box=el('div',null,'callout');box.append(el('strong',geo.summary));
    for(const s of geo.sources){
      const line=el('div',s.label+' · '+s.value);if(s.page)line.append(page(s.page));box.append(line)
    }
    left.append(box)
  }
  if(r.closed){
    left.append(el('p',historyText(r.closed),'callout'),button('Reopen record',()=>{
      reopen(r.closed,'Reopened for another review.');delete r.closed;
      state.reopened=0;dialog.close();refreshResults(r.focus.bucket);warn('Reopened. Save the updated case to keep this change.')
    }))
  }else if(r.reviewable){
    left.append(button('Review exclusion',()=>verifyExclusions([r]),'primary'))
  }else{
    left.append(el('p',r.suggested,'callout'));
    if(r.focus.extra_name||r.uncertain_age)left.append(el('p','This record stays open. Check aliases, the exact event and the person’s role. Local exclusion requires conflicting full birth dates and permanent national IDs without blocking alerts. Use the team workflow for additional evidence or elevated risk.','alert'))
  }
  if(r.listing.length)left.append(el('p','Listed for · '+r.listing.join(' • ')));
  for(const warning of r.warnings)left.append(el('p',warning,'alert'));
  for(const t of r.timeline){
    const box=el('div',null,t.concern?'alert':'callout');
    box.append(el('strong',t.date+' · '+(t.age==='Before birth'?t.age:'Age '+t.age)),el('p',t.basis+' · '+t.description));
    if(t.quote)box.append(el('small',t.quote));
    if(t.page)box.append(page(t.page));left.append(box)
  }
  const table=el('table'),head=el('tr');
  for(const h of ['Detail','Customer','Listed person','Comparison'])head.append(el('th',h));
  table.append(head);
  function field(key,label,customer,listed,result,why,evidence){
    const row=el('tr'),value=el('td',listed||'Not reported'),status=el('td');
    for(const n of new Set(evidence.map(e=>e.page).filter(Boolean)))value.append(page(n));
    status.append(el('strong',result,key),el('small',why));
    row.append(el('th',label),el('td',customer||'Not entered'),value,status);table.append(row)
  }
  for(const f of r.fields)if(f.customer_value||f.candidate_values.length||['dob','id_number','registration_number'].includes(f.key))
    field(f.status_key,f.label,f.customer_value,f.candidate_values.join(' / '),f.status,f.explanation,f.evidence);
  for(const f of r.family)field(f.status,f.label,f.customer,f.listed,f.status,f.why,f.evidence);
  left.append(table);
  const evidence=el('details',null,'extra');
  evidence.append(el('summary','Provider checks and supporting evidence'));
  if(r.score)evidence.append(el('p','Provider score '+r.score+' · This is not a probability of identity.'));
  for(const item of r.provider_check?.items||[]){
    const p=el('p');p.append(el('strong',item.field+' · '+item.label),el('small',item.provider_says),el('span',item.finding));
    if(item.page)p.append(page(item.page));evidence.append(p)
  }
  for(const [field,items] of Object.entries(r.details))for(const item of items){
    const p=el('p');p.append(el('strong',field.replaceAll('_',' ')+' · '),el('span',item.value));if(item.page)p.append(page(item.page));evidence.append(p)
  }
  left.append(evidence);
  const note=el('textarea');note.placeholder='Evidence to check and next action';note.maxLength=5000;note.spellcheck=false;note.autocomplete='off';
  note.value=state.notes[noteKey(r)]||'';
  note.oninput=()=>{state.notes[noteKey(r)]=note.value;noted.hidden=!note.value.trim();state.changed=true};
  const caption=el('label','Working note · Save case to keep it');caption.append(note);
  left.append(caption,button('Back to results',()=>dialog.close(),'primary'));
}
$('print').onclick=()=>{
  const root=$('printview');root.replaceChildren(el('h1','Screening review · '+profile().full_name),
    el('p',new Date().toISOString()+' · Local screening record. Team approval and case closure are separate.'),
    el('p',$('totals').textContent));
  for(const d of state.docs)root.append(el('h2',d.file.name),el('p',d.provider+' · '+d.count+' records · '+d.pages+' pages'),el('small','SHA-256 '+d.hash),...d.warnings.map(t=>el('p',t)));
  for(const [id,msg] of state.alerts)root.append(el('p',state.docs.find(d=>d.id===id).file.name+' · '+msg));
  for(const r of state.rows){
    const node=el('article');
    node.append(el('h3',r.name+' · '+label(r)),el('small',ref(r)),el('p',r.closed?historyText(r.closed):r.focus.reason+' '+r.suggested));
    if(r.listing.length)node.append(el('p',r.listing.join(' / ')));
    if(r.focus.country.summary)node.append(el('small',r.focus.country.summary));
    for(const f of [...r.fields,...r.family]){
      const listed=f.candidate_values?.join(' / ')||f.listed;
      if(!listed)continue;
      const pages=Array.from(new Set((f.evidence||[]).map(e=>e.page).filter(Boolean)));
      node.append(el('small',[f.label,f.status,'Customer '+(f.customer_value||f.customer||'not entered'),
        'Listed '+listed,pages.length?'p. '+pages.join(', '):''].filter(Boolean).join(' · ')))
    }
    for(const t of r.timeline)node.append(el('small',[t.date,t.age,t.description,t.page?'p. '+t.page:''].filter(Boolean).join(' · ')));
    for(const w of r.warnings)node.append(el('p',w));
    if(state.notes[noteKey(r)])node.append(el('p','Working note · '+state.notes[noteKey(r)]));
    root.append(node)
  }
  if(state.events.length)root.append(el('h2','Local decision history'));
  for(const entry of state.events)root.append(el('p',entry.record+' · '+historyText(entry)));
  window.print()
};
window.onafterprint=()=>$('printview').replaceChildren();

const utf8=new TextEncoder();
const marker=utf8.encode('AMLDESK1');
async function caseKey(pass,salt){
  const k=await crypto.subtle.importKey('raw',utf8.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function exportCase(pass){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  if(state.events.length&&state.scope!==await scopeFor(profile())){
    const active=new Map(state.events.map(entry=>[entry.key,entry]));
    for(const entry of active.values())if(entry.action==='False Positive')reopen(entry,'Customer or reports changed before saving.')
  }
  const meta=utf8.encode(JSON.stringify({profile:profile(),notes:state.notes,events:state.events,docs:state.docs.map(d=>({name:d.file.name,size:d.file.size,recognise:d.recognise}))}));
  const size=new Uint8Array(4);new DataView(size.buffer).setUint32(0,meta.length);
  const bytes=await new Blob([size,meta,...state.docs.map(d=>d.file)]).arrayBuffer();
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:marker},await caseKey(pass,salt),bytes);
  const url=URL.createObjectURL(new Blob([marker,salt,iv,data],{type:'application/octet-stream'}));
  const a=el('a');a.href=url;a.download='AML-Screening-'+new Date().toISOString().slice(0,10)+'.amlcase';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  state.changed=false;dialog.close();status('');warn('Save requested. Check that the encrypted .amlcase file is in your approved storage before closing this tab.')
}
async function restore(file,pass){
  if(file.size<56||file.size>96*1024*1024)throw new Error('Choose a valid .amlcase file.');
  const bytes=new Uint8Array(await file.arrayBuffer());let plain;
  try{
    if(!marker.every((v,i)=>bytes[i]===v))throw Error();
    const key=await caseKey(pass,bytes.slice(8,24));
    plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(24,36),additionalData:marker},key,bytes.slice(36))
  }catch{throw new Error('Could not open this case. Check the password and file.')}
  const size=new DataView(plain).getUint32(0),saved=JSON.parse(new TextDecoder().decode(new Uint8Array(plain,4,size)));
  if(!saved.profile||!['individual','corporate'].includes(saved.profile.subject_type)||!Array.isArray(saved.docs)||saved.docs.length>20)
    throw new Error('Unsupported case format.');
  let offset=4+size;const loaded=[];
  try{
    for(const d of saved.docs){
      if(!Number.isSafeInteger(d.size)||d.size<=0||offset+d.size>plain.byteLength)throw new Error('Incomplete file.');
      const pdf=new File([plain.slice(offset,offset+d.size)],d.name,{type:'application/pdf'});
      loaded.push(await readFile(pdf,loaded,d.recognise===true));offset+=d.size
    }
    if(offset!==plain.byteLength)throw new Error('Unexpected case contents.');
  }catch(e){for(const d of loaded)await call('remove',{doc:d.id});throw e}
  for(const d of state.docs)await call('remove',{doc:d.id});
  state.docs=loaded;state.notes=saved.notes||{};state.events=Array.isArray(saved.events)?saved.events:[];state.changed=false;
  $('type').value=lastType=saved.profile.subject_type;form(saved.profile);files();dialog.close();
  $('setup').hidden=false;$('results').hidden=true;
  if(profile().full_name&&loaded.some(d=>d.count))await compare()
}
function password(file){
  modal(file?'Open an encrypted case':'Save an encrypted case');
  body.append(el('p',file?'Reopen the original reports and recheck them with the current screening rules.':'The file includes customer details, screening PDFs and working notes. ID scans are excluded. Save it only in approved storage. A forgotten password cannot be recovered.'));
  const first=input('Case password','pass','At least 12 characters'),a=first.querySelector('input');a.type='password';
  const second=input('Confirm password','pass2'),b=second.querySelector('input');b.type='password';
  a.autocomplete=b.autocomplete='new-password';body.append(first);if(!file)body.append(second);
  const issue=el('p','','alert');issue.hidden=true;
  const submit=button(file?'Open and recheck':'Download encrypted case',()=>busy('Working on the encrypted case…',async()=>{
    issue.hidden=false;issue.textContent=file?'Opening and comparing reports…':'Preparing encrypted file…';
    if(a.value.length<12||(!file&&a.value!==b.value)){issue.textContent='Enter at least 12 characters and check both passwords.';return}
    try{if(file)await restore(file,a.value);else await exportCase(a.value)}
    catch(e){issue.textContent=e.message}
  }),'primary');
  body.append(issue,submit);a.focus()
}
$('save').onclick=()=>password();
$('resume').onclick=()=>{if(!state.changed||confirm('Replace the current workspace? Save any changes first.'))$('casefile').click()};
$('casefile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)password(file)};
$('clear').onclick=()=>{
  if((state.docs.length||state.changed)&&!confirm('Start over? Any changes not saved to an encrypted case file will be lost.'))return;
  state.changed=false;location.reload()
};
window.addEventListener('beforeunload',event=>{if(state.changed){event.preventDefault();event.returnValue=''}});
$('licenses').onclick=()=>{modal('Software components');body.append($('notices').content.cloneNode(true))};
$('help').onclick=()=>{
  modal('Review a screening report');
  for(const [heading,detail] of [
    ['1. Add reports','Select PDFs belonging to one customer. Compare extracted counts with the originals. If records or pages are missing, do not rely on the result.'],
    ['2. Check customer details','Use submitted details or read an ID. Verify all selected values. Use DD/MM/YYYY, YYYY-MM-DD or a year. A WorldCompliance profile describes the listed person only.'],
    ['3. Compare records','Country focus uses declared citizenship and residence or registered country and jurisdiction. Worldwide priority alerts stay at the top. Review Other countries and Country unclear separately. Uncheck Country focus for the original groups. Open Compare for evidence and source pages.'],
    ['Exclusions','Names & dates collects additional names and age concerns. Review exclusions appears only for documented, conflicting birth dates and national IDs with no blocking alerts. Check the originals, select verified records and save your case. Open False positives to reopen any record.'],
    ['4. Save your progress','Save case downloads an encrypted working file. Use Open case to restore it. Nothing is automatically saved. Printing produces a readable summary of all records.'],
    ['Team service','Use your approved team service for access roles, evidence retention, live research, sanctions lists, decisions, approval and audit history. This offline file has no connection to your case database.']
  ])body.append(el('h3',heading),el('p',detail))
};
form();files();
busy('Starting local screening…',async()=>{
  if(!window.Worker||!window.WebAssembly||!window.DecompressionStream||!window.crypto?.subtle)
    throw new Error('Local browser features are unavailable. Ask IT for the web version.');
  await startup();document.body.dataset.ready='true'
});
