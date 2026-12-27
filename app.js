const $=s=>document.querySelector(s), q=new URLSearchParams(location.search), page=document.body.dataset.page;
const C=q.get('c'), D=q.get('d'), L=q.get('l'), Y=new Date().getFullYear();
const h=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
let S, dept, lab, edit=true, dirty=false;

async function api(body){
  if(!C) return COLLEGES;
  const c=COLLEGES.find(c=>c.id==C); if(!c) throw Error('College not found');
  const empty={data:{depts:[]},ver:0};
  if(!SUPABASE_URL){ 
    const key='jayalab-'+c.id, old=JSON.parse(localStorage.getItem(key))||empty;
    if(!body) return {...c,...old};
    if(body.ver!==old.ver) throw Error('Data changed in another tab. Reload the page.');
    localStorage.setItem(key,JSON.stringify({data:body.data,ver:old.ver+1}));
    return {ver:old.ver+1};
  }
  const r=await fetch(SUPABASE_URL+'/rest/v1/college?id=eq.'+c.id+(body?'&ver=eq.'+body.ver:'&select=data,ver'),{
    method:body?'PATCH':'GET', cache:'no-store',
    headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json',Prefer:'return=representation'},
    body:body?JSON.stringify({data:body.data,ver:body.ver+1}):undefined});
  if(!r.ok) throw Error('Database error. Check config.js and setup.sql');
  const row=(await r.json())[0];
  if(!row) throw Error(body?'Someone else saved first. Reload the page.':'College row missing. Run setup.sql');
  return body?{ver:row.ver}:{...c,data:row.data,ver:row.ver};
}
async function save(){
  try{ S.ver=(await api({data:S.data,ver:S.ver})).ver; dirty=false; render(); toast('Saved'); }
  catch(e){ toast(e.message); }
}
function toast(t){const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),3000);}
function ask(title,fields,done,ok='Save'){
  const d=$('dialog');
  d.innerHTML=`<form method="dialog"><h3>${h(title)}</h3>${fields.map(([k,label,val,type])=>`<label>${h(label)}<input name="${k}" value="${h(val)}" type="${type||'text'}" required></label>`).join('')}<div class="row"><button value="no" formnovalidate>Cancel</button><button class="primary" value="ok">${ok}</button></div></form>`;
  d.returnValue='';
  d.onclose=()=>{if(d.returnValue==='ok')done(Object.fromEntries(new FormData(d.firstChild)));};
  d.showModal();
}
const del=(name,fn)=>ask('Delete '+name+'? This cannot be undone.',[],fn,'Delete');
const link=(p,extra='')=>`${p}.html?c=${encodeURIComponent(C)}${extra}`;
const btn=(a,t,i='',cls='')=>`<button type="button" class="${cls}" data-a="${a}" data-i="${h(i)}">${t}</button>`;
const card=(href,title,sub,id,tools)=>`<div class="card"><a href="${href}"><b>${h(title)}</b><small>${h(sub)}</small></a>${tools?`<div class="row">${btn('edit',' Edit',id)}${btn('del','Delete',id,'danger')}</div>`:''}</div>`;

function years(){const last=Math.max(lab.format==1?2028:2027,Y);return Array.from({length:last-2025},(_,i)=>2026+i);}
function count(e){ 
  if(!e.sys)return;
  const m=lab.systems.map(s=>s.s[e.id]);
  e.nos=m.length; e.v[Y]=[m.filter(x=>x===1).length,m.filter(x=>x===0).length];
}
function summary(print){
  const list=lab.format==1?lab.equip:lab.items, ys=years();
  return `<div class="scroll"><table><thead><tr><th rowspan="2">S.No</th><th rowspan="2">Name of equipment</th><th rowspan="2">Nos</th>${ys.map(y=>`<th colspan="2">Verified ${y}</th>`).join('')}${edit&&!print?'<th rowspan="2">Actions</th>':''}</tr>
  <tr>${ys.map(()=>'<th>Working</th><th>Not working</th>').join('')}</tr></thead><tbody>${list.map((e,n)=>`<tr><td>${n+1}</td><td>${h(e.name)}</td><td>${e.nos}</td>${ys.map(y=>(e.v[y]||['~','~']).map((x,k)=>`<td class="${k?'bad':'good'}">${x}</td>`).join('')).join('')}${edit&&!print?`<td>${btn('eq','Edit',e.id)} ${btn('eqdel','Delete',e.id,'danger')}</td>`:''}</tr>`).join('')}</tbody></table></div>`;
}
function systems(print){
  return `<div class="scroll"><table><thead><tr><th>S.No</th><th>System ID</th>${lab.equip.filter(e=>e.sys).map(e=>`<th>${h(e.name)}</th>`).join('')}${edit&&!print?'<th>Actions</th>':''}</tr></thead><tbody>${lab.systems.map((s,n)=>`<tr><td>${n+1}</td><td>${h(s.name)}</td>${lab.equip.filter(e=>e.sys).map(e=>{const v=s.s[e.id];
    if(print||!edit)return `<td>${v===1?'✔':v===0?'✘':'~'}</td>`;
    const t=(x,c)=>`<button type="button" class="tick ${v===x?c:''}" aria-pressed="${v===x}" aria-label="${x?'Working':'Not working'}" data-a="tick" data-i="${s.id}|${e.id}|${x}">${c=='good'?'✔':'✘'}</button>`;
    return `<td>${t(1,'good')}${t(0,'bad')}</td>`;}).join('')}${edit&&!print?`<td>${btn('sys','Rename',s.id)} ${btn('sysdel','Delete',s.id,'danger')}</td>`:''}</tr>`).join('')}</tbody></table></div>`;
}
function printReport(parts){
  if(dirty)return toast('Save your changes before printing');
  const sheet=body=>`<table class="sheet"><thead><tr><td><h1>${h(S.name)}</h1><div class="meta"><span>Department: ${h(dept.name)}</span><span>Date: ${today}</span></div><h2>${h(lab.room)} – ${h(lab.name)}</h2></td></tr></thead><tbody><tr><td>${body}</td></tr></tbody><tfoot><tr><td><div class="sign"><span>Lab in-charge</span><span>Verifying officer name</span><span>Signature</span></div></td></tr></tfoot></table>`;
  $('#print').innerHTML=parts.map(p=>sheet(p=='sum'?summary(true):systems(true))).join('');
  window.print();
}

function render(){
  const top=(back,text,right)=>$('header').innerHTML=`${back?`<a href="${back}">← ${text}</a>`:'<span></span>'}<div class="row"><span>${h(right)}</span></div>`;
  const m=$('main');
  if(page=='home'){top('', '', '');
    m.innerHTML=`<div class="hero"><h1>Jaya Group of Institutions</h1>
    <p>Lab equipment inventory. Select your college.</p></div><div class="grid">${S.map(c=>`<div class="card"><a href="college.html?c=${c.id}" ><b>${h(c.name)}</b><small>${h(c.place)}</small></a></div>`).join('')}</div>`;return;}
  document.title=(lab?lab.name+' | ':dept?dept.name+' | ':'')+S.name;
  const add=edit&&page!='lab'?btn('add','+','','fab'):'';
  if(page=='college'){top('index.html','All colleges','Jaya Group of Institutions');
    m.innerHTML=`<div class="hero"><h1>${h(S.name)}</h1><p>${h(S.place)}</p></div><h2>Departments</h2><div class="grid">${S.data.depts.map(d=>card(link('department','&d='+d.id),d.name,d.labs.length+' labs',d.id,edit)).join('')||'<p>No departments yet. Press + to add one.</p>'}</div>${add}`;}
  else if(page=='dept'){top(link('college'),'Back to departments',S.name);
    m.innerHTML=`<h1>${h(dept.name)}</h1><p>Select a laboratory.</p><div class="grid">${dept.labs.map(l=>card(link('lab',`&d=${dept.id}&l=${l.id}`),l.name,'Room '+l.room,l.id,edit)).join('')||'<p>No labs yet. Press + to add one.</p>'}</div>${add}`;}
  else{top(link('department','&d='+dept.id),'Back to labs',S.name);
    const f1=lab.format==1;
    m.innerHTML=`<section class="info"><div><h1>${h(dept.name)}</h1><p><b>${h(lab.name)}</b>, Room ${h(lab.room)}</p></div><div><label>Equipment format<select id="fmt"><option value="1">1: Computer lab systems</option><option value="2" ${f1?'':'selected'}>2: General lab equipment</option></select></label><small>${today}</small></div></section>
    <div class="row between"><h2>Equipment summary</h2><div class="row">${edit?btn('eqadd','Add equipment'):''}${btn('psum','Print summary')}</div></div>${summary()}
    ${f1?`<div class="row between"><h2>System list</h2><div class="row">${edit?btn('sysadd','Add systems'):''}${btn('psys','Print system list')}${btn('pall','Print full report','','primary')}</div></div>${systems()}`:''}
    ${edit?`<div class="savebar">${dirty?'<span>Unsaved changes</span>':''}${btn('save','Save changes','','primary')}</div>`:''}`;
    $('#fmt').onchange=e=>{lab.format=+e.target.value;if(edit)dirty=true;render();};}
}
function changed(){dirty=true;render();}
function eqForm(e){
  const f=[['name','Equipment name',e?.name||'']];
  if(!e?.sys){const v=e?.v[Y]||[0,0];f.push(['nos','Total nos',e?.nos??1,'number'],['w','Working ('+Y+')',v[0],'number'],['nw','Not working ('+Y+')',v[1],'number']);}
  if(!e&&lab.format==1)f.push(['sys','Checked on every system? (yes / no)','yes']);
  ask(e?'Edit equipment':'Add equipment',f,r=>{
    const x=e||{id:uid(),sys:/^y/i.test(r.sys||''),v:{},nos:0};
    if(!x.sys){const n=+r.nos,w=+r.w,nw=+r.nw;
      if(![n,w,nw].every(a=>Number.isInteger(a)&&a>=0)||w+nw>n)return toast('Working + not working cannot exceed total nos');
      x.nos=n;x.v[Y]=[w,nw];}
    x.name=r.name;if(!e)(lab.format==1?lab.equip:lab.items).push(x);
    count(x);changed();
  });
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-a]'); if(!b)return;
  const a=b.dataset.a,i=b.dataset.i;
  const list=page=='college'?S.data.depts:page=='dept'?dept.labs:null;
  const isLab=page=='dept', fields=x=>[['name',isLab?'Lab name':'Department name',x?.name||''],...(isLab?[['room','Room number',x?.room||'']]:[])];
  if(a=='add')ask(isLab?'Add lab':'Add department',fields(),r=>{list.push(isLab?{id:uid(),...r,format:1,systems:[],items:[],equip:['Monitor','CPU','Keyboard','Mouse'].map(n=>({id:uid()+n,name:n,sys:true,nos:0,v:{}}))}:{id:uid(),...r,labs:[]});save();});
  if(a=='edit'){const x=list.find(x=>x.id==i);ask('Edit',fields(x),r=>{Object.assign(x,r);save();});}
  if(a=='del'){const n=list.findIndex(x=>x.id==i);del(list[n].name,()=>{list.splice(n,1);save();});}
  if(page!='lab')return;
  const eq=lab.format==1?lab.equip:lab.items;
  if(a=='save')save();
  if(a=='psum')printReport(['sum']); if(a=='psys')printReport(['sys']); if(a=='pall')printReport(['sum','sys']);
  if(a=='eqadd')eqForm(); if(a=='eq')eqForm(eq.find(e=>e.id==i));
  if(a=='eqdel'){const n=eq.findIndex(e=>e.id==i);del(eq[n].name,()=>{eq.splice(n,1);changed();});}
  if(a=='sysadd')ask('Add systems',[['prefix','System ID prefix','SYS-'],['n','How many systems',1,'number']],r=>{
    const n=Math.min(Math.max(parseInt(r.n)||0,0),200);let k=1;
    for(let j=0;j<n;j++){while(lab.systems.some(s=>s.name==r.prefix+String(k).padStart(2,'0')))k++;lab.systems.push({id:uid(),name:r.prefix+String(k).padStart(2,'0'),s:{}});}
    lab.equip.forEach(count);changed();},'Add');
  const s=lab.systems.find(s=>s.id==i.split('|')[0]);
  if(a=='sys')ask('Rename system',[['name','System ID',s.name]],r=>{s.name=r.name;changed();});
  if(a=='sysdel')del(s.name,()=>{lab.systems.splice(lab.systems.indexOf(s),1);lab.equip.forEach(count);changed();});
  if(a=='tick'){const [,e,x]=i.split('|');s.s[e]=+x;count(lab.equip.find(q=>q.id==e));changed();}
});
onbeforeunload=e=>{if(dirty)e.preventDefault();};
(async()=>{try{
  S=await api();
  if(page=='dept'||page=='lab'){dept=S.data.depts.find(d=>d.id==D);if(!dept)throw Error('Department not found');}
  if(page=='lab'){lab=dept.labs.find(l=>l.id==L);if(!lab)throw Error('Lab not found');}
  render();
}catch(e){$('main').innerHTML=`<p>${h(e.message)}. <a href="index.html">Go to all colleges</a></p>`;}})();
