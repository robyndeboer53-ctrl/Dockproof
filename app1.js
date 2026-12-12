/* ===== INSTELLINGEN: vul hier de gegevens van je Supabase-project in (Project settings, API) ===== */
// Gebruik uitsluitend de publieke anon/publishable key. Nooit service_role of secret keys.
const CFG=window.DOCKPROOF_CONFIG||{url:'',key:''};
const isHttpsUrl=v=>/^https:\/\//i.test(v||'');
const isPublicSupabaseKey=v=>{
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(v||''))return true;
 try{const p=(v||'').split('.')[1];if(!p)return false;
  const b=p.replace(/-/g,'+').replace(/_/g,'/');
  const j=JSON.parse(atob(b+'='.repeat((4-b.length%4)%4)));
  return j.role==='anon';
 }catch{return false}
};
const CONFIG_OK=isHttpsUrl(CFG.url)&&isPublicSupabaseKey(CFG.key);
const ONLINE=CONFIG_OK;
const RATE=85;
const eur=n=>'€ '+Math.round(n).toLocaleString('nl-NL');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cls=s=>s.replace(/ /g,'-');
const fmt=d=>new Date(d).toLocaleString('nl-NL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const STATUS=['Gepland','In uitvoering','Gereed'];
// Lege startstatus: er staan geen voorbeeldpersonen, projecten of bedrijfsgegevens in de broncode.
let S={role:'werf',sub:false,lang:'nl',tab:'home',pid:null,me:'',showOrderForm:false,showExtraForm:false,open:{},orders:[],extras:[],log:[],projects:[],staff:[],hours:[],absence:[],invoices:[]};
function save(){if(!ONLINE||!sb||!ME){status('Opslaan geblokkeerd: geen geldige beveiligde sessie.');return}persist()}
const who=()=>S.role==='wn'?S.me:'Werkgever';
function log(t,w){S.log.unshift({d:new Date().toISOString(),w:w||who(),t,pid:S.pid,id:nid()});save()}
const exCost=e=>e.hours*RATE+e.mat;

const day=d=>new Date(d).toLocaleDateString('nl-NL',{day:'numeric',month:'short'});
const sum=(a,f)=>a.reduce((x,y)=>x+f(y),0);
const today=()=>new Date().toISOString().slice(0,10);
const absent=(n,d)=>S.absence.find(a=>a.who===n&&a.from<=d&&d<=a.to);
const conflict=o=>{const s=S.staff.find(s=>o.resp.includes(s.name));return s&&absent(s.name,o.date)};
const hrs=o=>sum(S.hours.filter(h=>h.orderId===o.id),h=>h.h);
const quoteLines=()=>OS().map(o=>({o,v:(o.est||0)*RATE+(o.mc||0)}));
const quoteTotal=()=>sum(quoteLines(),l=>l.v);
const unbilled=()=>{const hh=HSP().filter(h=>!h.inv),ee=ES().filter(e=>e.status==='Goedgekeurd'&&!e.inv);return{hh,ee,v:sum(hh,h=>h.h)*RATE+sum(ee,e=>e.mat)}};
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let sealing=false;
async function seal(){if(ONLINE||sealing)return;sealing=true;let ch=false;const L=[...S.log];try{let prev='0';for(let i=L.length-1;i>=0;i--){const l=L[i];if(!l.h){l.h=await sha(prev+l.d+l.w+l.t);ch=true}prev=l.h}if(ch)save()}catch(e){ch=false}sealing=false;if(ch&&S.log.length>L.length)seal();else if(ch&&S.tab==='log')render()}
async function verify(){let prev='0';for(let i=S.log.length-1;i>=0;i--){const l=S.log[i];if(!l.h)break;if(l.h!==await sha(prev+(ONLINE?l.n:'')+l.d+l.w+l.t))return i;prev=l.h}return -1}
function hoursView(){
 const ws=S.staff.filter(s=>S.role==='wn'?s.name===S.me:s.side!=='Werkgever');
 let h='<div class="bar"><h2>Urenregistratie</h2></div>';
 h+=S.role!=='klant'?`<div class="form"><div class="grid"><div><label for="hW">Medewerker</label><select id="hW">${ws.map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></div><div><label for="hP">Project</label><select id="hP">${projOpts(hp0())}</select></div><div><label for="hO">Werkorder</label><select id="hO">${hOpts(hp0())}</select></div><div><label for="hD">Datum</label><input id="hD" type="date" value="${today()}"></div><div><label for="hH">Uren</label><input id="hH" type="number" min="0.5" step="0.5"></div></div><label for="hN">Wat is gedaan?</label><div class="row" style="margin-top:0"><input id="hN"><button class="btn ghost" data-mic="hN">Dicteer</button></div><div class="row"><button class="btn" id="saveHours">Uren opslaan</button></div></div>`:'<p class="hint">Gewerkte uren per werkorder, ter controle van de factuur.</p>';
 h+=hoursGrid();h+=S.role==='wn'?`${hsum()}<h3>Mijn boekingen</h3>`:`<h3>Geschat en geboekt</h3><div class="tw"><table><tr><th>Werkorder</th><th class="n">Geschat</th><th class="n">Geboekt</th><th class="n">Verschil</th></tr>${OS().map(o=>{const g=hrs(o),d=g-(o.est||0);return `<tr><td>${esc(o.title)}</td><td class="n">${o.est||0} u</td><td class="n">${g} u</td><td class="n ${d>0?'warn':''}">${d>0?'+':''}${d} u</td></tr>`}).join('')}</table></div>${hsum()}<h3>Boekingen</h3>`;
 return h+(HS().length?`<div class="tw"><table><tr><th>Datum</th><th>Medewerker</th><th>Werkorder</th><th class="n">Uren</th><th>Notitie</th></tr>${HS().map(x=>{const o=S.orders.find(o=>o.id===x.orderId);return `<tr><td>${day(x.date)}</td><td>${esc(x.who)}</td><td>${o?esc(o.title):''}</td><td class="n">${x.h}</td><td>${esc(x.note)}${absent(x.who,x.date)?' <span class="warn">afwezig volgens planning</span>':''}</td></tr>`}).join('')}</table></div>`:'<div class="empty">Nog geen uren geboekt.</div>')}
function finView(){
 const qt=quoteTotal(),ap=sum(S.extras.filter(e=>e.status==='Goedgekeurd'),exCost),u=unbilled();
 let h=`<div class="bar"><h2>Offerte en facturen</h2></div><h3>Offerte</h3><div class="tw"><table><tr><th>Werkorder</th><th class="n">Uren</th><th class="n">Materiaal</th><th class="n">Bedrag</th></tr>${quoteLines().map(({o,v})=>`<tr><td>${esc(o.title)}</td><td class="n">${o.est||0} u</td><td class="n">${eur(o.mc||0)}</td><td class="n">${eur(v)}</td></tr>`).join('')}<tr><th colspan="3">Totaal excl. btw</th><th class="n">${eur(qt)}</th></tr></table></div>`;
 h+=`<div class="row"><span class="tag ${QS()==='Akkoord'?'Goedgekeurd':QS()==='Verstuurd'?'Wacht-op-akkoord':''}">${QS()}</span>${S.role==='werf'&&QS()==='Concept'?'<button class="btn" id="sendQuote">Offerte versturen</button>':''}${S.role==='werf'&&QS()==='Verstuurd'?'<button class="btn ok" id="acceptQuote">Offerte accepteren</button>':''}</div>`;
 h+=`<h3>Verwacht eindtotaal</h3><dl><dt>Offerte</dt><dd>${eur(qt)}</dd><dt>Goedgekeurd meerwerk</dt><dd>${eur(ap)}</dd><dt>Totaal</dt><dd class="cost">${eur(qt+ap)}</dd></dl><h3>Facturen</h3>`;
 if(S.role==='werf')h+=`<p class="hint">Nog niet gefactureerd: ${eur(u.v)} (${sum(u.hh,x=>x.h)} geboekte uren en materiaal van goedgekeurd meerwerk).${S.pid?'':' Kies eerst één project om te factureren.'}</p><div class="row"><button class="btn" id="makeInv" ${u.v&&S.pid?'':'disabled'}>Factuur aanmaken</button></div>`;
 return h+(IV().length?`<div class="tw" style="margin-top:12px"><table><tr><th>Nummer</th><th>Datum</th><th class="n">Bedrag</th><th>Status</th></tr>${IV().map(f=>`<tr><td>${f.nr}</td><td>${day(f.d)}</td><td class="n">${eur(f.v)}</td><td>${f.status}${S.role==='werf'&&f.status==='Open'?` <button class="btn ghost" data-paid="${f.id}">Betaald</button>`:''}</td></tr>`).join('')}</table></div>`:'<div class="empty" style="margin-top:12px">Nog geen facturen.</div>')}
function teamView(){
 let h=`<div class="bar"><h2>Absentie</h2></div><div class="form"><div class="grid"><div><label for="aW">Wie</label><select id="aW">${S.staff.filter(s=>S.role!=='wn'||s.name===S.me).map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></div><div><label for="aK">Soort</label><select id="aK"><option>Verlof</option><option>Ziek</option><option>Vrije dag</option><option>Training</option></select></div><div><label for="aF">Van</label><input id="aF" type="date"></div><div><label for="aT">Tot en met</label><input id="aT" type="date"></div></div><div class="row"><button class="btn" id="saveAbs">Afwezigheid opslaan</button></div></div>`;
 h+=`<div class="tw"><table><tr><th>Naam</th><th>Partij</th><th>Vandaag</th></tr>${S.staff.map(s=>{const a=absent(s.name,today());return `<tr><td>${esc(s.name)}</td><td>${s.side}</td><td>${a?`<span class="warn">${S.role==='wn'&&s.name!==S.me?'Afwezig':a.kind}</span>`:'Beschikbaar'}</td></tr>`}).join('')}</table></div>`;
 const c=S.role==='werf'?S.orders.filter(conflict):[];
 if(c.length)h+='<h3>Planningsconflicten</h3>'+c.map(o=>`<div class="banner">${esc(o.title)}: ${esc(o.resp)} is afwezig op ${day(o.date)}.</div>`).join('');
 h+='<h3>Geplande afwezigheid</h3>';
 return h+(S.absence.length?`<div class="tw"><table><tr><th>Naam</th><th>Soort</th><th>Periode</th><th></th></tr>${[...S.absence].sort((a,b)=>a.from<b.from?-1:1).map(a=>`<tr><td>${esc(a.who)}</td><td>${S.role==='wn'&&a.who!==S.me?'Afwezig':a.kind}</td><td>${day(a.from)} t/m ${day(a.to)}</td><td>${S.role==='wn'&&a.who!==S.me?'':`<button class="btn ghost" data-delabs="${a.id}">Verwijderen</button>`}</td></tr>`).join('')}</table></div>`:'<div class="empty">Geen afwezigheid geregistreerd.</div>')}
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function route(){const m=location.hash.match(/^#loc-([a-z0-9-]+)$/);S.loc=m?m[1]:null;if(m)S.tab='orders';const e=location.hash.match(/^#extra-(\d+)$/);if(e){S.tab='extras';S.open['e'+e[1]]=true}const iv=location.hash.match(/^#inv-([a-z0-9-]+)$/),st=iv&&S.staff.find(x=>x.side==='Onderaannemer'&&slug(x.name)===iv[1]);if(st&&!ONLINE){S.role='wn';S.sub=true;S.me=st.name;S.tab='home'}const sh=location.hash.match(/^#schip-(\d+)$/);if(sh){S.shipId=+sh[1];S.tab='ship'}}
addEventListener('hashchange',()=>{route();render()});
function drawQR(){if(typeof QRCode==='undefined')return;const b=location.href.split('#')[0];document.querySelectorAll('[data-qr]').forEach(el=>{el.innerHTML='';new QRCode(el,{text:b+'#loc-'+el.dataset.qr,width:120,height:120})})}
function dictate(btn,key){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 const el=key.startsWith('note-')?document.querySelector(`[data-note="${key.slice(5)}"]`):document.getElementById(key);
 if(!SR){btn.textContent='Niet beschikbaar';btn.disabled=true;return}
 const rc=new SR();rc.lang='nl-NL';btn.textContent='Luisteren…';
 rc.onresult=e=>{el.value=(el.value+' '+e.results[0][0].transcript).trim()};
 rc.onerror=()=>{btn.textContent='Microfoon geblokkeerd'};
 rc.onend=()=>{if(btn.textContent==='Luisteren…')btn.textContent='Dicteer'};
 try{rc.start()}catch(e){btn.textContent='Dicteer'}}
function moveOrder(id,d){const o=S.orders.find(x=>x.id==id);if(!o||o.date===d)return;const old=o.date;o.date=d;S.sel=null;log(`Werkorder ${id} verplaatst van ${day(old)} naar ${day(d)}${conflict(o)?' (let op: verantwoordelijke afwezig)':''}.`);render()}
function planView(){
 const b=new Date(today()+'T12:00:00'),st=b.getTime()-((b.getDay()+6)%7)*864e5,wd=['zo','ma','di','wo','do','vr','za'];
 const days=Array.from({length:14},(_,i)=>new Date(st+i*864e5).toISOString().slice(0,10)),dw=d=>new Date(d+'T12:00:00').getDay();
 return `<div class="bar"><h2>Planbord alle projecten</h2></div><p class="hint">${S.role==='werf'?'Sleep een werkorder naar een andere dag, of tik de werkorder aan en daarna de dag.':'Overzicht van de geplande werkzaamheden.'} Rood: verantwoordelijke afwezig. Geel: dubbel ingepland of onveilige combinatie, zoals heetwerk naast verf of olie.</p><div class="tw"><table class="plan"><tr><th>Werkorder</th>${days.map(d=>`<th class="n${d===today()?' now':''}">${wd[dw(d)]}<br>${+d.slice(8)}</th>`).join('')}</tr>${[...S.orders].filter(mineO).filter(o=>!closedP(o.pid)).sort((a,b)=>a.pid-b.pid).map(o=>{const q=S.staff.find(q=>o.resp.includes(q.name));return `<tr><td>${esc(o.title)}<br><small class="hint" style="margin:0">${esc(pn(o))}</small></td>${days.map(d=>`<td data-cell="${d}|${o.id}" class="${[0,6].includes(dw(d))?'wk':''} ${q&&absent(q.name,d)?'ab':''} ${S.orders.some(x=>x.id!==o.id&&x.date===d&&x.resp===o.resp)||(o.date===d&&clashes(o).length)?'dbl':''}">${o.date===d?`<div class="chip c-${cls(o.status)} ${S.sel===o.id?'sel':''}" data-chip="${o.id}" ${S.role==='werf'?'draggable="true"':''} title="${esc(o.status)}"></div>`:''}</td>`).join('')}</tr>`}).join('')}${absRows(days)}</table></div>`}
function score(){const E=ES();if(!E.length)return '';const dec=E.filter(e=>e.decided),ap=E.filter(e=>e.status==='Goedgekeurd'),wa=ap.filter(e=>e.actual>0);
 const rt=dec.length?sum(dec,e=>new Date(e.decided)-new Date(e.d))/dec.length/36e5:0,dev=wa.length?Math.round(sum(wa,e=>(e.actual-e.hours)/e.hours*100)/wa.length):null,qt=quoteTotal();
 const c=(b,l)=>`<div class="kpi"><b>${b}</b><span>${l}</span></div>`;
 return `<div class="form" style="padding-top:14px"><div class="kpis" style="margin:0">${c(E.length,'verzoeken')}${c(dec.length?Math.round(ap.length/dec.length*100)+'%':'-','goedgekeurd')}${c(dec.length?(rt<1?'< 1':Math.round(rt))+' uur':'-','gem. reactietijd')}${c(dev==null?'-':(dev>0?'+':'')+dev+'%','afwijking inschatting')}${c(qt?Math.round(sum(ap,exCost)/qt*100)+'%':'-','meerwerk t.o.v. offerte')}</div></div>`}
const par=id=>(S.projects.find(p=>p.id===id)||{}).parent;
const within=(id,a)=>{while(id){if(id===a)return true;id=par(id)}return false};
const inScopeP=id=>S.pid==null?!closedP(id):within(id,S.pid);
const mineO=o=>S.role!=='wn'||o.resp.includes(S.me);
const OS=()=>S.orders.filter(o=>inScopeP(o.pid)&&mineO(o));
const ordOf=id=>S.orders.find(o=>o.id===id);
const ES=()=>S.extras.filter(e=>{const o=ordOf(e.orderId);return o&&inScopeP(o.pid)&&mineO(o)});
const HSP=()=>S.hours.filter(h=>{const o=ordOf(h.orderId);return o&&inScopeP(o.pid)});
const HS=()=>HSP().filter(h=>S.role!=='wn'||h.who===S.me);
const IV=()=>S.invoices.filter(f=>inScopeP(f.pid));
const P=()=>S.projects.find(p=>p.id===S.pid);
const QS=()=>S.pid?(P().quote||'Concept'):'Gemengd';
const pname=p=>{if(!p)return '';const q=p.parent&&S.projects.find(x=>x.id===p.parent);return q?pname(q)+' › '+p.name:p.name};
const pn=o=>pname(S.projects.find(p=>p.id===o.pid)||{name:'?'});
const showP=()=>S.pid==null||S.projects.some(p=>p.parent===S.pid);
const ptree=(a=null)=>S.projects.filter(p=>(p.parent||null)===a).flatMap(p=>[p,...ptree(p.id)]);
const depth=p=>{let d=0;while(p&&p.parent){p=S.projects.find(x=>x.id===p.parent);d++}return d};
const projOpts=sel=>ptree().filter(p=>!closedP(p.id)).map(p=>`<option value="${p.id}" ${p.id===sel?'selected':''}>${esc(pname(p))}</option>`).join('');
function head(){
 const p=P();document.getElementById('ptitle').textContent=p?(p.nr?p.nr+' · ':'')+pname(p):'Alle projecten';
 document.getElementById('psub').textContent=p?(p.sub||''):S.projects.filter(x=>!x.parent).length+' hoofdprojecten op de werf';
 document.getElementById('proj').innerHTML='<option value="">Alle projecten</option>'+[ptree().filter(x=>!closedP(x.id)),ptree().filter(x=>closedP(x.id))].map((g,i)=>(i&&g.length?'<optgroup label="Archief">':'')+g.map(x=>`<option value="${x.id}" ${x.id===S.pid?'selected':''}>${'– '.repeat(depth(x))}${x.nr?esc(x.nr)+' ':''}${esc(x.name)}</option>`).join('')+(i&&g.length?'</optgroup>':'')).join('');
 const me=document.getElementById('me');me.hidden=S.role!=='wn'||ONLINE;me.innerHTML=S.staff.filter(x=>x.side===(S.sub?'Onderaannemer':'Werf')).map(x=>`<option ${x.name===S.me?'selected':''}>${esc(x.name)}</option>`).join('');
 document.querySelector('.role').hidden=true;document.querySelectorAll('[data-tab]').forEach(b=>{b.hidden=hid(b.dataset.tab)})}
function hsum(){const m={};HS().forEach(x=>{const o=ordOf(x.orderId),k=x.who+'|'+o.pid;m[k]=(m[k]||0)+x.h});const ks=Object.keys(m);if(!ks.length)return '';
 return `<h3>Per medewerker en project</h3><div class="tw"><table><tr><th>Medewerker</th><th>Project</th><th class="n">Uren</th></tr>${ks.map(k=>{const [w,pid]=k.split('|');return `<tr><td>${esc(w)}</td><td>${esc(pname(S.projects.find(x=>x.id==pid)))}</td><td class="n">${m[k]}</td></tr>`}).join('')}</table></div>`}
function projView(){
 const st=p=>{const os=S.orders.filter(o=>within(o.pid,p.id)),ids=os.map(o=>o.id);return{n:os.length,d:os.filter(o=>o.status==='Gereed').length,h:sum(S.hours.filter(x=>ids.includes(x.orderId)),x=>x.h),x:S.extras.filter(e=>ids.includes(e.orderId)&&e.status==='Wacht op akkoord').length}};
 let h='<div class="bar"><h2>Projecten op de werf</h2>'+(S.role==='werf'?'<button class="btn" id="toggleProj">'+(S.showProj?'Sluiten':'Nieuw project of subproject')+'</button>':'')+'</div>';
 if(S.role==='werf'&&S.showProj)h+=`<div class="form"><div class="grid"><div><label for="pN">Naam</label><input id="pN" placeholder="Bijv. MS Aurora of Romp"></div><div><label for="pS">Omschrijving</label><input id="pS" placeholder="Type, lengte, dok"></div><div><label for="pNr">Projectnummer</label><input id="pNr" value="${nextNr(null)}"></div><div><label for="pC">Opdrachtgever</label><input id="pC" placeholder="Rederij of bedrijf"></div><div><label for="pP">Onderdeel van</label><select id="pP"><option value="">Nieuw hoofdproject</option>${projOpts(null)}</select></div></div><div class="row"><button class="btn" id="saveProj">Project aanmaken</button></div></div>`;
 if(S.role!=='werf')h+='<p class="hint">Kies een project om te openen. Subprojecten maakt de werkgever aan.'+(S.role==='wn'?' Bedragen, tarieven en gegevens van collega’s zijn voor werknemers niet zichtbaar.':'')+'</p>';
 return h+closePanel()+`<input id="pq" type="search" placeholder="Zoek op project, nummer of werkorder" value="${esc(S.pq||'')}" aria-label="Zoeken" style="margin-bottom:12px">`+`<div class="tw"><table><tr><th>Project</th><th class="n">Werkorders</th><th class="n">Gereed</th><th class="n">Uren</th><th class="n">Meerwerk open</th><th></th></tr>${ptree().filter(p=>!closedP(p.id)&&pm(p)).map(p=>{const t=st(p);return `<tr><td style="padding-left:${10+depth(p)*18}px"><b>${esc(p.name)}</b> <small class="hint" style="margin:0">${esc(p.nr||'')}</small><br><small class="hint" style="margin:0">${esc(p.sub||'')}</small></td><td class="n">${t.n}</td><td class="n">${t.d}</td><td class="n">${S.role==='wn'?'–':t.h}</td><td class="n ${t.x?'warn':''}">${t.x}</td><td><button class="btn ghost" data-open="${p.id}">Openen</button>${p.parent?'':` <button class="btn ghost" data-ship="${p.id}">Logboek</button>`}${S.role==='werf'?` <button class="btn ghost" data-close="${p.id}">Afronden</button>`:''}</td></tr>`}).join('')}</table></div>`+(S.role==='werf'?archView():'')+(S.role==='werf'?inviteBox():'')}
const hid=t=>(S.role==='wn'&&['fin','log'].includes(t))||(t==='proj'&&S.pid==null);
const shrink=f=>new Promise(res=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72))};im.onerror=()=>res(null);im.src=fr.result};fr.onerror=()=>res(null);fr.readAsDataURL(f)});
function homeView(){
 const card=(n,l,tab)=>`<div class="att ${n?'on':''}"><b>${n}</b><span>${l}</span>${n?`<button class="btn ghost" data-tab="${tab}">Bekijken</button>`:''}</div>`;
 const bx='<div class="body" style="border:0;padding:14px">';
 if(S.role==='wn'){
  const mine=OS().filter(o=>o.resp.includes(S.me)&&o.status!=='Gereed').sort((a,b)=>a.date<b.date?-1:1);
  const k=o=>o.status==='Gepland'?'voor':'na';
  return `<div class="bar"><h2>Mijn werk</h2></div><p class="hint">Hallo ${esc(S.me)}. Dit staat voor u klaar.</p>`+(mine.length?mine.map(o=>`<div class="item big s-${cls(o.status)}">${bx}<div class="row" style="margin:0;justify-content:space-between"><b>${esc(o.title)}</b><span class="tag ${cls(o.status)}">${o.status}</span></div><div class="hint" style="margin:4px 0 0">${showP()?esc(pn(o))+' · ':''}${esc(o.loc)} · ${day(o.date)}${conflict(o)?' · <span class="warn">afwezig gepland</span>':''}${clashes(o).length?' · <span class="warn">botst met ander werk</span>':''}</div><div class="row">${o.status==='Gepland'?`<button class="btn" data-start="${o.id}">Starten</button>`:`<button class="btn ok" data-done="${o.id}">Klaarmelden</button>`}<label class="btn ghost">Foto ${k(o)}<input type="file" accept="image/*" capture="environment" data-pic="${o.id}|${k(o)}" style="display:none"></label><button class="btn ghost" data-extra="${o.id}">Meerwerk melden</button></div></div></div>`).join(''):'<div class="empty">Geen openstaande werkorders voor u.</div>')+'<div class="row"><button class="btn" data-tab="hours">Uren boeken</button><button class="btn ghost" data-tab="orders">Al mijn werkorders</button></div>'}
 if(S.role==='klant'){
  const pend=ES().filter(e=>e.status==='Wacht op akkoord'),sg=OS().filter(o=>o.status==='Gereed'&&!o.sign);
  return `<div class="bar"><h2>Wacht op uw besluit</h2></div>${reviewer().for?`<div class="banner">${esc(reviewer().for)} is afwezig tot ${day(reviewer().until)}. Verzoeken gaan naar vervanger ${esc(reviewer().name)}.</div>`:''}`+(pend.length?pend.map(e=>`<div class="item s-Wacht-op-akkoord">${bx}<b>${esc(e.title)}</b><div class="hint" style="margin:4px 0">${esc(e.problem)}</div><div class="cost">${eur(exCost(e))} · +${e.days} dag${e.days===1?'':'en'}</div><div class="row"><button class="btn ok" data-dec="${e.id}|Goedgekeurd">Goedkeuren</button><button class="btn bad" data-dec="${e.id}|Afgewezen">Afwijzen</button><button class="btn ghost" data-tab="extras">Alle details</button></div></div></div>`).join(''):'<div class="empty">Geen meerwerk dat op uw akkoord wacht.</div>')+'<h3>Op te leveren</h3>'+(sg.length?sg.map(o=>`<div class="item s-Gereed">${bx}<b>${esc(o.title)}</b><div class="hint" style="margin:4px 0">${esc(o.loc)}</div><div class="row"><input data-sign="${o.id}" placeholder="Uw volledige naam" aria-label="Naam voor handtekening"><button class="btn ok" data-dosign="${o.id}">Opleveren en tekenen</button></div></div></div>`).join(''):'<div class="empty">Niets wacht op oplevering.</div>')}
 const od=OS().filter(o=>o.status!=='Gereed'&&o.date<today()).length,pend=ES().filter(e=>e.status==='Wacht op akkoord').length,prijs=ES().filter(e=>e.status==='Wacht op prijs').length,u=unbilled();
 const cf=OS().filter(o=>o.status!=='Gereed'&&(conflict(o)||S.orders.some(x=>x.id!==o.id&&x.date===o.date&&x.resp===o.resp))).length,sg=OS().filter(o=>o.status==='Gereed'&&!o.sign).length;
 return `<div class="bar"><h2>Vraagt aandacht</h2></div><div class="atts">${card(prijs,'meerwerk wacht op uw prijs','extras')}${card(pend,'meerwerk wacht op akkoord','extras')}${card(ES().filter(e=>e.status==='Wacht op akkoord'&&new Date(e.d).getTime()+2*864e5<Date.now()).length,'verzoeken zonder reactie na 2 dagen','extras')}${card(cf,'planningsconflicten','plan')}${card(OS().filter(o=>o.status!=='Gereed'&&clashes(o).length).length,'onveilige combinaties van werk','plan')}${card(od,'werkorders lopen achter','orders')}${card(sg,'gereed, wacht op handtekening','orders')}${card(u.hh.length+u.ee.length,'nog te factureren: '+eur(u.v),'fin')}</div>`+decisions()}
const I18N=[["Meerwerk melden in drie stappen", "Report extra work in three steps", "Zgłoś prace dodatkowe w trzech krokach"], ["1. Maak een foto.", "1. Take a photo.", "1. Zrób zdjęcie."], ["2. Vertel wat u ziet.", "2. Describe what you see.", "2. Opisz, co widzisz."], ["3. Versturen", "3. Send", "3. Wyślij"], ["Dit staat voor u klaar.", "This is ready for you.", "To czeka na Ciebie."], ["Geen openstaande werkorders voor u.", "You have no open work orders.", "Nie masz otwartych zleceń."], ["Al mijn werkorders", "All my work orders", "Wszystkie moje zlecenia"], ["Meerwerk melden", "Report extra work", "Zgłoś prace dodatkowe"], ["Uren boeken", "Log hours", "Zapisz godziny"], ["Mijn werk", "My work", "Moja praca"], ["Hallo", "Hello", "Cześć"], ["Klaarmelden", "Mark as done", "Zgłoś zakończenie"], ["Starten", "Start", "Rozpocznij"], ["Foto voor", "Photo before", "Zdjęcie przed"], ["Foto na", "Photo after", "Zdjęcie po"], ["Dicteer", "Dictate", "Dyktuj"], ["Wat ziet u?", "What do you see?", "Co widzisz?"], ["Werkorders", "Work orders", "Zlecenia"], ["Werkorder", "Work order", "Zlecenie"], ["Projecten", "Projects", "Projekty"], ["Meerwerk", "Extra work", "Prace dodatkowe"], ["Uren", "Hours", "Godziny"], ["Planbord", "Planning", "Planowanie"], ["Absentie", "Absence", "Nieobecności"], ["Dossier", "File", "Dokumentacja"], ["Offerte en facturen", "Quotes and invoices", "Oferty i faktury"], ["Werknemer", "Employee", "Pracownik"], ["Onderaannemer", "Subcontractor", "Podwykonawca"], ["Werkgever", "Employer", "Pracodawca"], ["Opdrachtgever", "Client", "Zleceniodawca"], ["Wacht op akkoord", "Awaiting approval", "Czeka na akceptację"], ["Wacht op prijs", "Awaiting price", "Czeka na wycenę"], ["In uitvoering", "In progress", "W toku"], ["Gepland", "Planned", "Zaplanowane"], ["Gereed", "Done", "Gotowe"], ["Goedgekeurd", "Approved", "Zatwierdzone"], ["Afgewezen", "Rejected", "Odrzucone"], ["Versturen", "Send", "Wyślij"]];
function tr(){if(typeof document.createTreeWalker!=='function')return;const L=S.lang==='en'?1:S.lang==='pl'?2:0,d=[...I18N].sort((a,b)=>b[0].length-a[0].length),f=v=>{if(L)for(const x of d)if(v.includes(x[0]))v=v.split(x[0]).join(x[L]);return v};
 document.documentElement.lang=S.lang;const w=document.createTreeWalker(document.body,4);let n;
 while(n=w.nextNode()){if(/SCRIPT|STYLE/.test(n.parentNode.nodeName))continue;if(n._o===undefined)n._o=n.nodeValue;const v=f(n._o);if(n.nodeValue!==v)n.nodeValue=v}
 document.querySelectorAll('[placeholder]').forEach(e=>{if(e._p===undefined)e._p=e.getAttribute('placeholder');e.setAttribute('placeholder',f(e._p))})}
function drawQRU(){if(typeof QRCode==='undefined')return;document.querySelectorAll('[data-qru]').forEach(el=>{el.innerHTML='';new QRCode(el,{text:el.dataset.qru,width:110,height:110})})}
function shareRow(e){const u=location.href.split('#')[0]+'#extra-'+e.id,t=`Meerwerk ter goedkeuring: ${e.title} (${eur(exCost(e))}, +${e.days} dagen). Bekijk en keur goed: ${u}`;return `<div class="row"><a class="btn ghost" href="mailto:?subject=${encodeURIComponent('Meerwerk ter goedkeuring: '+e.title)}&body=${encodeURIComponent(t)}">Stuur per e-mail</a><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">Stuur via WhatsApp</a></div>`}
function inviteBox(){if(ONLINE)return '<h3>Collega’s uitnodigen</h3><p class="hint">Nieuwe collega’s nodig je uit in Supabase (Authentication, Invite user). De rol stel je daarna in bij de tabel profiles. Zie het stappenplan.</p>';const b=location.href.split('#')[0];
 return `<h3>Onderaannemers uitnodigen</h3><p class="hint">Stuur de link of laat de QR-code scannen. De onderaannemer komt direct op zijn eigen werkscherm.</p><div class="form"><div class="row" style="margin-top:6px"><input id="invN" placeholder="Naam van het bedrijf" aria-label="Naam onderaannemer"><button class="btn" id="saveInv">Uitnodigen</button></div></div><div class="qrs">${S.staff.filter(x=>x.side==='Onderaannemer').map(x=>`<div class="qr"><div data-qru="${b}#inv-${slug(x.name)}"></div><b>${esc(x.name)}</b></div>`).join('')}</div>`}
function quickForm(){const os=OS().filter(o=>o.status!=='Gereed');
 return `<div class="form"><p class="hint" style="margin-top:12px"><b>Meerwerk melden in drie stappen</b>: 1. Maak een foto. 2. Vertel wat u ziet. 3. Versturen</p><label for="qO">Werkorder</label><select id="qO">${os.map(o=>`<option value="${o.id}" ${o.id===S.extraFor?'selected':''}>${esc(pn(o)+' › '+o.title)}</option>`).join('')}</select><label for="qF">1. Foto</label><input id="qF" type="file" accept="image/*" capture="environment"><label for="qP">2. Wat ziet u?</label><textarea id="qP" rows="3"></textarea><label>Materiaal (indien bekend)</label>${matInput('qg')}<div class="row"><button class="btn ghost" data-mic="qP">Dicteer</button><button class="btn" id="saveQuick">3. Versturen</button><button class="btn ghost" id="cancelExtra">Annuleren</button></div></div>`}
const RISK=['Geen','Heetwerk','Verfwerk','Oliewerk','Tankwerk'];
const rootP=id=>{let q=S.projects.find(x=>x.id===id);while(q&&q.parent)q=S.projects.find(x=>x.id===q.parent);return q?q.id:0};
const bad=(a,b)=>(a==='Heetwerk'&&['Verfwerk','Oliewerk','Tankwerk'].includes(b))||(b==='Heetwerk'&&['Verfwerk','Oliewerk','Tankwerk'].includes(a));
const clashes=o=>S.orders.filter(x=>x.id!==o.id&&x.status!=='Gereed'&&o.status!=='Gereed'&&x.date===o.date&&x.loc===o.loc&&rootP(x.pid)===rootP(o.pid)&&bad(o.risk,x.risk));
const cl=()=>S.staff.find(x=>x.side==='Werkgever'&&!x.deputyFor);
function reviewer(){const c=cl(),d=c&&S.staff.find(x=>x.deputyFor===c.name),a=c&&absent(c.name,today());return a&&d?{name:d.name,for:c.name,until:a.to}:{name:c?c.name:'Werkgever'}}
function rvRow(e){if(e.status!=='Wacht op akkoord')return '';const rv=reviewer(),due=new Date(new Date(e.d).getTime()+2*864e5),late=due<new Date();
 return `<dt>Beoordeelt</dt><dd>${esc(rv.name)}${rv.for?' (vervanger van '+esc(rv.for)+', afwezig tot '+day(rv.until)+')':''}</dd><dt>Reactie voor</dt><dd class="${late?'warn':''}">${day(due)}${late?' (termijn verstreken)':''}</dd>`}
const words=t=>t.toLowerCase().match(/[a-zà-ÿ]{4,}/g)||[];
function suggest(e){const w=new Set(words(e.title+' '+e.problem)),m=S.extras.filter(x=>x.id!==e.id&&x.hours>0&&['Goedgekeurd','Wacht op akkoord'].includes(x.status)).map(x=>({x,c:words(x.title+' '+x.problem).filter(y=>w.has(y)).length})).filter(y=>y.c>0).sort((a,b)=>b.c-a.c).slice(0,3);
 if(!m.length)return null;const a=f=>sum(m,y=>f(y.x))/m.length;return{n:m.length,h:Math.round(a(x=>x.actual||x.hours)*2)/2,m:Math.round(a(x=>x.mat)),d:Math.round(a(x=>x.days))}}
function sugHtml(e){const g=suggest(e);return g?`<p class="hint">Voorstel op basis van ${g.n} eerder${g.n>1?'e':''} meerwerk: ${g.h} uur, ${eur(g.m)} materiaal, ${g.d} dag${g.d===1?'':'en'}. <button class="btn ghost" data-take="${e.id}">Overnemen</button></p>`:'<p class="hint">Nog geen vergelijkbaar meerwerk om op te baseren.</p>'}
I18N.push(['Vertaling','Translation','Tłumaczenie'],['Vertalen','Translate','Tłumacz']);
function shipView(){const rp=S.projects.find(p=>p.id===S.shipId);if(!rp)return '<div class="empty">Schip niet gevonden.</div>';
 const os=S.orders.filter(o=>within(o.pid,rp.id)).sort((a,b)=>a.date<b.date?-1:1),url=location.href.split('#')[0]+'#schip-'+rp.id;
 return `<div class="bar"><h2>Logboek ${esc(rp.name)}</h2><button class="btn ghost" data-tab="projects">Terug</button></div><p class="hint">${esc(rp.sub||'')}. Alle werkzaamheden aan dit schip met bewijs, bedoeld voor eigenaar, verzekeraar en volgende werf.</p><div class="qrs" style="margin-bottom:14px"><div class="qr"><div data-qru="${url}"></div><b>QR aan boord</b></div></div>`+(os.length?os.map(o=>{const ex=S.extras.filter(e=>e.orderId===o.id);
  return `<div class="item s-${cls(o.status)}"><div class="body" style="border:0;padding:14px"><div class="row" style="margin:0;justify-content:space-between"><b>${esc(o.title)}</b><span class="tag ${cls(o.status)}">${o.status}</span></div><div class="hint" style="margin:4px 0">${day(o.date)} · ${esc(o.loc)} · ${esc(o.resp)}${o.risk&&o.risk!=='Geen'?' · '+o.risk:''}</div>${o.sign?`<div class="hint" style="margin:0">Opgeleverd en getekend door ${esc(o.sign.name)}, ${fmt(o.sign.d)}</div>`:''}${ex.map(e=>`<div class="note"><small>Meerwerk · ${e.status}${e.decided?' op '+fmt(e.decided):''}</small>${esc(e.title)}</div>`).join('')}${o.pics&&(o.pics.voor||o.pics.na)?`<div class="ba">${['voor','na'].map(k=>o.pics[k]?`<div><small>${k==='voor'?'Voor':'Na'}</small><img class="photo" src="${o.pics[k]}" alt="Foto ${k}"></div>`:'').join('')}</div>`:''}</div></div>`}).join(''):'<div class="empty">Nog geen werk vastgelegd.</div>')}
const closedP=id=>{while(id){const q=S.projects.find(x=>x.id===id);if(!q)return false;if(q.closed)return true;id=q.parent}return false};
function chk(id){const os=S.orders.filter(o=>within(o.pid,id)),ids=os.map(o=>o.id),ex=S.extras.filter(e=>ids.includes(e.orderId)),ap=ex.filter(e=>e.status==='Goedgekeurd'),hh=S.hours.filter(h=>ids.includes(h.orderId));
 return{n:os.length,open:os.filter(o=>o.status!=='Gereed').length,pend:ex.filter(e=>['Wacht op akkoord','Wacht op prijs'].includes(e.status)).length,unb:sum(hh.filter(h=>!h.inv),h=>h.h)*RATE+sum(ap.filter(e=>!e.inv),e=>e.mat),inv:S.invoices.filter(f=>within(f.pid,id)&&f.status==='Open').length,h:sum(hh,h=>h.h),ex:ap.length,exv:sum(ap,exCost),billed:sum(S.invoices.filter(f=>within(f.pid,id)),f=>f.v)}}
function closePanel(){const p=S.projects.find(x=>x.id===S.closing);if(!p||S.role!=='werf')return '';const c=chk(p.id),blk=c.open||c.pend;
 return `<div class="form"><h3 style="margin-top:12px">${esc(pname(p))} afronden</h3><dl><dt>Open werkorders</dt><dd class="${c.open?'warn':''}">${c.open}</dd><dt>Meerwerk zonder besluit</dt><dd class="${c.pend?'warn':''}">${c.pend}</dd><dt>Nog niet gefactureerd</dt><dd class="${c.unb?'warn':''}">${eur(c.unb)}</dd><dt>Openstaande facturen</dt><dd class="${c.inv?'warn':''}">${c.inv}</dd></dl>${blk?'<p class="hint warn">Rond eerst de open werkorders en het meerwerk af voordat je het project sluit.</p>':c.unb||c.inv?'<p class="hint">Afronden kan, maar er staat nog geld open. Dat blijft zichtbaar in het archief.</p>':''}<label for="cN">Afsluitnotitie</label><textarea id="cN" rows="2" placeholder="Bijv. oplevering akkoord, garantie tot 2028"></textarea><div class="row"><button class="btn" data-doclose="${p.id}" ${blk?'disabled':''}>Project afronden</button><button class="btn ghost" data-cancelclose="1">Annuleren</button></div></div>`}
function archView(){const L=S.projects.filter(p=>p.closed&&!(p.parent&&closedP(p.parent))&&pm(p)).sort((a,b)=>(a.nr||'').localeCompare(b.nr||'',undefined,{numeric:true})),w=S.role==='wn';
 return '<h3>Archief</h3>'+(L.length?L.map(p=>{const c=p.closed;return `<div class="item s-Gereed"><div class="body" style="border:0;padding:14px"><div class="row" style="margin:0;justify-content:space-between"><b>${p.nr?esc(p.nr)+' · ':''}${esc(pname(p))}</b><span class="tag Gereed">Afgerond ${day(c.d)}</span></div><div class="hint" style="margin:4px 0">${esc(p.sub||'')}</div><dl><dt>Werkorders</dt><dd>${c.n}</dd><dt>Uren</dt><dd>${c.h}</dd><dt>Meerwerk goedgekeurd</dt><dd>${c.ex}${w?'':' ('+eur(c.exv)+')'}</dd>${w?'':`<dt>Gefactureerd</dt><dd>${eur(c.billed)}</dd>`}<dt>Afgerond door</dt><dd>${esc(c.by)}</dd>${c.note?`<dt>Notitie</dt><dd>${esc(c.note)}</dd>`:''}</dl><div class="row"><button class="btn ghost" data-open="${p.id}">Bekijken</button><button class="btn ghost" data-ship="${p.id}">Logboek</button>${S.role==='werf'?`<button class="btn ghost" data-export="${p.id}">Opslaan als bestand</button><button class="btn ghost" data-reopen="${p.id}">Heropenen</button>`:''}</div></div></div>`}).join(''):'<div class="empty">Nog geen afgeronde projecten.</div>')}
function exportP(id){const p=S.projects.find(x=>x.id===id),c=p.closed,L=['DOCKPROOF AFRONDINGSDOSSIER','Project: '+pname(p),p.sub||'',c?'Afgerond: '+fmt(c.d)+' door '+c.by+(c.note?' | '+c.note:''):'Nog niet afgerond',''];
 S.orders.filter(o=>within(o.pid,id)).forEach(o=>{L.push('WERKORDER '+o.id+': '+o.title,' Ruimte: '+o.loc+' | Soort: '+(o.risk||'Geen')+' | Uitvoerder: '+o.resp+' | Datum: '+o.date+' | Status: '+o.status);if(o.sign)L.push(' Getekend door '+o.sign.name+' ('+fmt(o.sign.d)+')');
  S.hours.filter(h=>h.orderId===o.id).forEach(h=>L.push('  Uren: '+h.date+' '+h.who+' '+h.h+' u. '+h.note));S.extras.filter(e=>e.orderId===o.id).forEach(e=>L.push('  Meerwerk: '+e.title+' ['+e.status+']'+(e.decided?' besluit '+fmt(e.decided):'')+' '+eur(exCost(e))));L.push('')});
 L.push('DOSSIERREGELS');S.log.filter(l=>l.pid==null||within(l.pid,id)).slice().reverse().forEach(l=>L.push(fmt(l.d)+' | '+l.w+' | '+l.t+' | #'+(l.h||'').slice(0,10)));return L.join('\n')}
function decisions(){const bx='<div class="body" style="border:0;padding:14px">',pend=ES().filter(e=>e.status==='Wacht op akkoord'),sg=OS().filter(o=>o.status==='Gereed'&&!o.sign),rv=reviewer();
 return `<h3>Wacht op uw besluit</h3>${rv.for?`<div class="banner">${esc(rv.for)} is afwezig tot ${day(rv.until)}. Besluiten gaan naar vervanger ${esc(rv.name)}.</div>`:''}`+(pend.length?pend.map(e=>`<div class="item s-Wacht-op-akkoord">${bx}<b>${esc(e.title)}</b><div class="hint" style="margin:4px 0">${esc(e.problem)}</div><div class="cost">${eur(exCost(e))} · +${e.days} dag${e.days===1?'':'en'}</div><div class="row"><button class="btn ok" data-dec="${e.id}|Goedgekeurd">Goedkeuren</button><button class="btn bad" data-dec="${e.id}|Afgewezen">Afwijzen</button><button class="btn ghost" data-tab="extras">Alle details</button></div></div></div>`).join(''):'<div class="empty">Geen meerwerk dat op uw akkoord wacht.</div>')+'<h3>Op te leveren</h3>'+(sg.length?sg.map(o=>`<div class="item s-Gereed">${bx}<b>${esc(o.title)}</b><div class="hint" style="margin:4px 0">${esc(o.loc)}</div><div class="row"><input data-sign="${o.id}" placeholder="Naam bij oplevering" aria-label="Naam voor handtekening"><button class="btn ok" data-dosign="${o.id}">Opleveren en tekenen</button></div></div></div>`).join(''):'<div class="empty">Niets wacht op oplevering.</div>')}
const pm=p=>{const q=(S.pq||'').trim().toLowerCase();return !q||[p.name,p.nr,p.sub].join(' ').toLowerCase().includes(q)||S.orders.some(o=>within(o.pid,p.id)&&(o.title+' '+o.loc).toLowerCase().includes(q))};
function nextNr(par){if(par){const q=S.projects.find(x=>x.id===par);return (q.nr||'')+'.'+(S.projects.filter(x=>x.parent===par).length+1)}
 const m=Math.max(0,...S.projects.filter(x=>!x.parent).map(x=>+((x.nr||'').match(/-(\d+)$/)||[0,0])[1]));return new Date().getFullYear()+'-'+String(m+1).padStart(3,'0')}
const gmT=g=>!g?'–':g.type==='plaat'?'Plaatwerk, '+g.dik+' mm':esc(g.txt||'Anders');
function matInput(q,g){g=g||{type:'plaat',dik:'6',txt:''};return `<div class="matw"><div class="row" style="margin-top:4px"><label class="chk"><input type="radio" name="${q}t" value="plaat" data-mt="${q}" ${g.type==='plaat'?'checked':''}> Plaatwerk</label><label class="chk"><input type="radio" name="${q}t" value="anders" data-mt="${q}" ${g.type==='anders'?'checked':''}> Anders</label></div><div data-mp="${q}" ${g.type==='plaat'?'':'hidden'}><select id="${q}d" aria-label="Plaatdikte">${[2,3,4,5,6,7,8,9,10,11,12].map(n=>`<option value="${n}" ${String(n)===String(g.dik)?'selected':''}>${n} mm</option>`).join('')}</select></div><div data-ma="${q}" ${g.type==='anders'?'':'hidden'}><input id="${q}x" value="${esc(g.txt||'')}" placeholder="Welk materiaal?" aria-label="Materiaal"></div></div>`}
function readMat(q){const c=document.querySelector(`input[name="${q}t"]:checked`);return !c||c.value==='plaat'?{type:'plaat',dik:document.getElementById(q+'d').value}:{type:'anders',txt:document.getElementById(q+'x').value.trim()}}
const hp0=()=>S.pid&&!closedP(S.pid)?S.pid:(ptree().find(x=>!closedP(x.id))||{}).id;
const hOpts=pid=>S.orders.filter(o=>o.status!=='Gereed'&&within(o.pid,pid)).map(o=>`<option value="${o.id}">${esc(o.title)}</option>`).join('')||'<option value="">Geen open werkorders</option>';
const absRows=days=>`<tr><th colspan="${days.length+1}">Absentie collega's</th></tr>`+S.staff.map(x=>`<tr><td>${esc(x.name)}</td>${days.map(d=>`<td class="${absent(x.name,d)?'ab':''}">${absent(x.name,d)?'•':''}</td>`).join('')}</tr>`).join('');
function hoursGrid(){const ws=S.staff.filter(x=>S.role==='wn'?x.name===S.me:x.side!=='Werkgever'),days=Array.from({length:14},(_,i)=>new Date(Date.now()-(13-i)*864e5).toISOString().slice(0,10)),dw=d=>new Date(d+'T12:00:00').getDay();
 return `<h3>Boekingen per dag</h3><p class="hint">Cijfer: geboekte uren. Rood streepje: op een werkdag nog niets geboekt. Grijs: weekend of afwezig.</p><div class="tw"><table class="plan"><tr><th>Medewerker</th>${days.map(d=>`<th class="n${d===today()?' now':''}">${+d.slice(8)}</th>`).join('')}</tr>${ws.map(x=>`<tr><td>${esc(x.name)}</td>${days.map(d=>{const h=sum(S.hours.filter(y=>y.who===x.name&&y.date===d),y=>y.h),wk=[0,6].includes(dw(d)),ab=absent(x.name,d),miss=!h&&!wk&&!ab&&d<=today();return `<td class="${wk||ab?'wk':''} ${miss?'ab':''}">${h||(miss?'–':'')}</td>`}).join('')}</tr>`).join('')}</table></div>`}
function projDetail(){const q=P();if(!q)return '';const os=S.orders.filter(o=>within(o.pid,q.id)),open=os.filter(o=>o.status!=='Gereed'),done=os.filter(o=>o.status==='Gereed'),kids=S.projects.filter(x=>x.parent===q.id),
 ex=S.extras.filter(e=>os.some(o=>o.id===e.orderId)&&e.status==='Goedgekeurd'&&(ordOf(e.orderId)||{}).status==='Gereed');
 const row=o=>`<div class="item s-${cls(o.status)}"><div class="body" style="border:0;padding:12px 14px"><div class="row" style="margin:0;justify-content:space-between"><b>${esc(o.title)}</b><span class="tag ${cls(o.status)}">${o.status}</span></div><div class="hint" style="margin:4px 0 0">${showP()?esc(pn(o))+' · ':''}${esc(o.loc)} · ${esc(o.resp)} · ${day(o.date)}${o.gm?' · '+gmT(o.gm):''}${o.sign?' · getekend door '+esc(o.sign.name):''}</div>${o.status==='Gereed'&&!o.sign&&S.role==='werf'?`<div class="row"><input data-sign="${o.id}" placeholder="Naam bij oplevering" aria-label="Naam voor handtekening"><button class="btn ok" data-dosign="${o.id}">Opleveren en tekenen</button></div>`:''}</div></div>`;
 return `<div class="bar"><h2>${esc(pname(q))}</h2></div><p class="hint">${esc((q.nr?q.nr+' · ':'')+(q.sub||''))}</p>`+(kids.length?`<h3>Subprojecten</h3><div class="row" style="margin-top:0">${kids.map(k=>`<button class="btn ghost" data-open="${k.id}">${esc(k.name)}</button>`).join('')}</div>`:'')+`<h3>Openstaande werkorders (${open.length})</h3>`+(open.length?open.map(row).join(''):'<div class="empty">Geen openstaande werkorders.</div>')+`<h3>Afgerond (${done.length})</h3>`+(done.length?done.map(row).join(''):'<div class="empty">Nog niets afgerond.</div>')+'<h3>Goedgekeurd meerwerk, afgerond</h3>'+(ex.length?ex.map(e=>`<div class="note"><small>${esc(ordOf(e.orderId).title)}</small><b>${esc(e.title)}</b>${S.role==='wn'?'':' · '+eur(exCost(e))} · +${e.days} dag${e.days===1?'':'en'}${e.gm?' · '+gmT(e.gm):''}<br>${esc(e.problem)}</div>`).join(''):'<div class="empty">Nog geen afgerond meerwerk.</div>')}
I18N.push(['Plaatwerk','Sheet metal','Blacha'],['Anders','Other','Inne'],['Gebruikt materiaal','Material used','Użyty materiał'],['Boekingen per dag','Hours per day','Godziny dziennie'],['Afgerond','Completed','Zakończone']);
let _n=0;const nid=()=>Date.now()*100+(_n=(_n+1)%100);
const KINDS={project:'projects',order:'orders',extra:'extras',hours:'hours',absence:'absence',invoice:'invoices',log:'log'};
const SECRET={order:['est','mc'],extra:['mat'],absence:['kind']};
let denied=0,chn=null,sb=null,ME=null,SNAP={},busy=false,pend=false,lastW=0,rt=0;
const aEl=id=>document.getElementById(id),aMsg=m=>{aEl('aM').textContent=m||''};
const status=m=>{const e=aEl('st');if(e){e.textContent=m||'';e.hidden=!m}};
const recs=()=>{const m={};Object.entries(KINDS).forEach(([k,c])=>S[c].forEach(o=>{m[k+':'+o.id]=o}));return m};
function dlFile(n,t){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain'}));a.download=n;document.body.appendChild(a);a.click();a.remove()}
const IMG=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/;
function clean(v,k){if(typeof v==='string'){if(k==='photo'||k==='voor'||k==='na')return IMG.test(v)?v:null;return v.replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”')}
 if(Array.isArray(v))return v.map(x=>clean(x,k));if(v&&typeof v==='object'){const o={};for(const q in v)o[q]=clean(v[q],q);return o}return v}
async function loadAll(){
 const [r,sc,pf]=await Promise.all([sb.from('records').select('kind,id,data').limit(20000),sb.from('secrets').select('kind,id,data'),sb.from('profiles').select('id,name,role,deputy_for')]);
 if(r.error)throw r.error;if(sc.error)throw sc.error;if(pf.error)throw pf.error;
 const sec={};(sc.data||[]).forEach(x=>{sec[x.kind+':'+x.id]=x.data});const by={};
 r.data.forEach(x=>{(by[x.kind]=by[x.kind]||[]).push({...clean(x.data),...clean(sec[x.kind+':'+x.id]||{}),id:x.id})});
 Object.entries(KINDS).forEach(([k,c])=>{S[c]=by[k]||[]});
 S.orders.forEach(o=>{if(o.est==null)o.est=0;if(o.mc==null)o.mc=0});S.extras.forEach(e=>{if(e.mat==null)e.mat=0});S.absence.forEach(a=>{if(!a.kind)a.kind='Afwezig'});
 S.log.sort((a,b)=>(b.n||1e18)-(a.n||1e18));
 S.staff=(pf.data||[]).map(p=>({id:p.id,name:clean(p.name),side:p.role==='werkgever'?'Werkgever':p.role==='onderaannemer'?'Onderaannemer':'Werf',deputyFor:p.deputy_for||undefined}));
 SNAP={};const cur=recs();for(const k in cur)SNAP[k]=JSON.stringify(cur[k])}
async function persist(){
 if(!ONLINE||!sb||!ME){status('Opslaan geblokkeerd: geen geldige beveiligde sessie.');return}
 if(busy){pend=true;return}busy=true;
 try{const cur=recs(),ins=[],upd=[],sec=[],del=[],wg=ME.role==='werkgever',ck=x=>{if(x.error)throw x.error};
  for(const key in cur){const j=JSON.stringify(cur[key]);if(SNAP[key]===j)continue;const [k,id]=key.split(':'),o={...cur[key]},sc={};
   (SECRET[k]||[]).forEach(f=>{if(f in o){sc[f]=o[f];delete o[f]}});delete o.id;const isNew=!(key in SNAP);
   (isNew?ins:upd).push({kind:k,id:+id,data:o});if(Object.keys(sc).length&&(wg||(isNew&&k==='absence')))sec.push({kind:k,id:+id,data:sc});SNAP[key]=j}
  for(const key in SNAP)if(!(key in cur)){const [k,id]=key.split(':');del.push([k,+id]);delete SNAP[key]}
  if(ins.length)ck(await sb.from('records').insert(ins));
  for(const u of upd){const x=await sb.from('records').update({data:u.data}).eq('kind',u.kind).eq('id',u.id).select('id');ck(x);if(!x.data||!x.data.length)denied++}
  if(sec.length)ck(await (wg?sb.from('secrets').upsert(sec):sb.from('secrets').insert(sec)));
  for(const [k,id] of del){const x=await sb.from('records').delete().eq('kind',k).eq('id',id).select('id');ck(x);if(!x.data||!x.data.length)denied++}
  lastW=Date.now();if(denied){denied=0;status('Een wijziging is door de server geweigerd: daar heb je geen rechten voor. De gegevens zijn ververst.');await loadAll();render()}else status('')}catch(e){status('Opslaan mislukt: '+(e.message||e)+'. Ververs de pagina.')}
 busy=false;if(pend){pend=false;persist()}}
function later(){clearTimeout(rt);rt=setTimeout(async()=>{const a=document.activeElement;if(busy||Date.now()-lastW<1500||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&aEl('main').contains(a)))return later();try{await loadAll();render()}catch(e){}},700)}
async function start(){
 const {data:userData,error:userError}=await sb.auth.getUser(),u=userData&&userData.user;
 if(userError||!u){await sb.auth.signOut();authShow('login');return}
 const pr=await sb.from('profiles').select('id,name,role,deputy_for').eq('id',u.id).single();
 if(pr.error||!pr.data||!['werkgever','werknemer','onderaannemer'].includes(pr.data.role)){
  await sb.auth.signOut();authShow('login');status('Geen geldig profiel of rol gevonden. Vraag de beheerder om hulp.');return
 }
 ME=pr.data;S.role=ME.role==='werkgever'?'werf':'wn';S.sub=ME.role==='onderaannemer';S.me=ME.name;
 await loadAll();aEl('auth').hidden=true;aEl('who').hidden=false;aEl('whoN').textContent=ME.name+' · '+ME.role;
 if(!chn)chn=sb.channel('dp').on('postgres_changes',{event:'*',schema:'public',table:'records'},later).on('postgres_changes',{event:'*',schema:'public',table:'secrets'},later).on('postgres_changes',{event:'*',schema:'public',table:'profiles'},later).subscribe();
 route();render()}
function authShow(m){aEl('auth').hidden=false;aEl('aLogin').hidden=m!=='login';aEl('aPw').hidden=m!=='pw'}
async function boot(){if(!window.supabase){status('De verbinding met Supabase kon niet worden geladen. Controleer je internet.');return}
 sb=supabase.createClient(CFG.url,CFG.key,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}});const rec=/type=(invite|recovery)/.test(location.hash);
 sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY')authShow('pw')});
 const {data}=await sb.auth.getSession();if(!data.session)return authShow('login');if(rec)return authShow('pw');
 start().catch(e=>status('Laden mislukt: '+(e.message||e)))}
function kpis(){
 const done=OS().filter(o=>o.status==='Gereed').length;
 const open=ES().filter(e=>e.status==='Wacht op akkoord');
 const appr=ES().filter(e=>e.status==='Goedgekeurd').reduce((a,e)=>a+exCost(e),0);
 document.getElementById('kpis').innerHTML=S.role==='wn'?'':`<div class="kpi"><b>${done}/${OS().length}</b><span>werkorders gereed</span></div><div class="kpi"><b>${open.length}</b><span>meerwerk wacht op akkoord</span></div>${S.role==='wn'?`<div class="kpi"><b>${sum(HS(),x=>x.h)}</b><span>mijn geboekte uren</span></div>`:`<div class="kpi"><b>${eur(appr)}</b><span>goedgekeurd meerwerk</span></div>`}`}

function ordersView(){
 let h=`<div class="bar"><h2>Werkorders</h2><div class="row" style="margin:0"><button class="btn ghost" id="toggleQR">QR-codes per ruimte</button>${S.role==='werf'?'<button class="btn" id="newOrder">Werkorder toevoegen</button>':''}</div></div>`;
 if(S.showQR)h+=`<div class="form"><p class="hint">Print een code en plak hem in de ruimte. Scannen opent de werkorders van die ruimte.</p><div class="qrs">${[...new Set(OS().map(o=>o.loc))].map(l=>`<div class="qr"><div data-qr="${slug(l)}"></div><b>${esc(l)}</b></div>`).join('')}</div></div>`;
 if(S.loc)h+=`<div class="banner"><span>Alleen werkorders in: ${esc((S.orders.find(o=>slug(o.loc)===S.loc)||{}).loc||S.loc)}</span><button class="btn" id="clearLoc">Alles tonen</button></div>`;
 if(S.showOrderForm&&S.role==='werf')h+=`<div class="form"><div class="grid"><div><label for="oP">Project</label><select id="oP">${projOpts(S.pid||1)}</select></div><div><label for="oK">Soort werk</label><select id="oK">${RISK.map(k=>`<option>${k}</option>`).join('')}</select></div><div><label for="oT">Omschrijving</label><input id="oT"></div><div><label for="oL">Locatie aan boord</label><input id="oL" placeholder="Bijv. stuurhuis"></div><div><label for="oR">Verantwoordelijke</label><select id="oR"><option value="">Nog niet toegewezen</option>${S.staff.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} (${x.side==='Werf'?'werf':x.side==='Onderaannemer'?'onderaannemer':'werkgever'})</option>`).join('')}</select></div><div><label for="oD">Geplande datum</label><input id="oD" type="date"></div></div><label for="oM">Materialen en onderdelen</label><input id="oM"><div class="grid"><div><label for="oH">Geschatte uren</label><input id="oH" type="number" min="0"></div><div><label for="oC">Materiaalkosten (€)</label><input id="oC" type="number" min="0"></div></div><label>Gebruikt materiaal</label>${matInput('og')}<div class="row"><button class="btn" id="saveOrder">Werkorder opslaan</button><button class="btn ghost" id="cancelOrder">Annuleren</button></div></div>`;
 if(!OS().length)h+='<div class="empty">Nog geen werkorders. Voeg de eerste werkzaamheid toe.</div>';
 OS().filter(o=>o.status!=='Gereed'&&(!S.loc||slug(o.loc)===S.loc)).forEach(o=>{
  const ex=S.extras.filter(e=>e.orderId===o.id).length;
  h+=`<details class="item s-${cls(o.status)}" data-id="${o.id}" ${S.open[o.id]?'open':''}><summary><span class="t">${esc(o.title)}</span><span class="tag ${cls(o.status)}">${o.status}</span><span class="m">${showP()?esc(pn(o))+' · ':''}${esc(o.loc)} · ${new Date(o.date).toLocaleDateString('nl-NL',{day:'numeric',month:'short'})}${ex?` · ${ex} meerwerk`:''}${conflict(o)?' · <span class="warn">verantwoordelijke afwezig</span>':''}${clashes(o).length?' · <span class="warn">botst met ander werk</span>':''}${o.sign?' · getekend':''}</span></summary><div class="body"><dl><dt>Verantwoordelijke</dt><dd>${esc(o.resp)}</dd><dt>Materialen</dt><dd>${esc(o.mat||'-')}</dd><dt>Uren</dt><dd>${S.role==='wn'?sum(S.hours.filter(x=>x.orderId===o.id&&x.who===S.me),x=>x.h)+' (mijn uren)':hrs(o)+' van '+(o.est||0)+' geschat'}</dd>${conflict(o)?`<dt>Let op</dt><dd class="warn">${esc(o.resp)} is op ${day(o.date)} afwezig (${conflict(o).kind.toLowerCase()}). Wijs een vervanger toe.</dd>`:''}<dt>Soort werk</dt><dd>${esc(o.risk||'Geen')}</dd><dt>Gebruikt materiaal</dt><dd>${gmT(o.gm)}</dd>${clashes(o).length?`<dt>Veiligheid</dt><dd class="warn">${esc(o.risk)} op dezelfde plek en dag als: ${clashes(o).map(x=>S.role==='wn'?x.risk+' (werk van collega)':esc(x.title)+' ('+x.risk+')').join(', ')}. Plan een van beide op een andere dag.</dd>`:''}${o.sign?`<dt>Opgeleverd</dt><dd>Getekend door ${esc(o.sign.name)}, ${fmt(o.sign.d)}</dd>`:''}</dl>
  <div class="note"><small>Gebruikt materiaal</small>${matInput('m'+o.id,o.gm)}<div class="row"><button class="btn ghost" data-savemat="${o.id}">Materiaal opslaan</button></div></div><div class="ba">${['voor','na'].map(k=>`<div><small>${k==='voor'?'Voor':'Na'}</small>${(o.pics||{})[k]?`<img class="photo" src="${o.pics[k]}" alt="Foto ${k}">`:'<div class="empty" style="padding:14px">Nog geen foto</div>'}<input type="file" accept="image/*" data-pic="${o.id}|${k}" aria-label="Foto ${k} toevoegen"></div>`).join('')}</div>${o.notes.map(n=>`<div class="note"><small>${esc(n.w)} · ${fmt(n.d)}</small>${esc(n.t)}</div>`).join('')}
  <div class="row"><input data-note="${o.id}" placeholder="Opmerking of meetresultaat" aria-label="Opmerking"><button class="btn ghost" data-mic="note-${o.id}">Dicteer</button><button class="btn ghost" data-addnote="${o.id}">Toevoegen</button>
  ${S.role!=='klant'?`<select data-status="${o.id}" aria-label="Status">${STATUS.map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select><button class="btn ghost" data-extra="${o.id}">Meerwerk melden</button>`:''}</div>${o.status==='Gereed'&&!o.sign?(S.role==='werf'?`<div class="row"><input data-sign="${o.id}" placeholder="Uw volledige naam" aria-label="Naam voor handtekening"><button class="btn ok" data-dosign="${o.id}">Opleveren en tekenen</button></div>`:'<p class="hint">Wacht op handtekening bij oplevering.</p>'):''}</div></details>`});
 return h}

function extrasView(){
 let h=`<div class="bar"><h2>Meerwerk</h2>${S.role!=='klant'?'<button class="btn" id="newExtra">Meerwerkverzoek maken</button>':''}</div>`;
 h+=S.role==='wn'?'':score();if(S.role==='werf')h+='<p class="hint">U beoordeelt meerwerk hier. Uw keuze wordt met tijdstip in het dossier vastgelegd.</p>';
 if(S.showExtraForm&&S.role==='wn')h+=quickForm();else if(S.showExtraForm&&S.role!=='klant')h+=`<div class="form"><label for="eO">Werkorder</label><select id="eO">${OS().map(o=>`<option value="${o.id}" ${o.id===S.extraFor?'selected':''}>${esc(o.title)}</option>`).join('')}</select>
 <label for="eT">Titel</label><input id="eT" placeholder="Bijv. beschadigd spant"><label for="eP">Aangetroffen probleem</label><textarea id="eP" rows="2"></textarea><label for="eS">Voorgestelde oplossing</label><textarea id="eS" rows="2"></textarea>
 <div class="grid"><div><label for="eH">Extra uren${S.role==='wn'?'':` (${eur(RATE)}/uur)`}</label><input id="eH" type="number" min="0" value="0"></div><div><label for="eM">Materiaalkosten (€)</label><input id="eM" type="number" min="0" value="0"></div><div><label for="eD">Extra dagen planning</label><input id="eD" type="number" min="0" value="0"></div></div>
 <label>Gebruikt materiaal</label>${matInput('eg')}<label for="eF">Foto van de situatie</label><input id="eF" type="file" accept="image/*,video/*"><div class="row"><button class="btn" id="saveExtra">Verzoek versturen</button><button class="btn ghost" id="cancelExtra">Annuleren</button></div></div>`;
 if(!ES().length)h+='<div class="empty">Geen meerwerkverzoeken. Wordt er tijdens de uitvoering iets gevonden, meld het dan bij de werkorder.</div>';
 ES().filter(e=>!(e.status==='Goedgekeurd'&&(ordOf(e.orderId)||{}).status==='Gereed')).forEach(e=>{const o=S.orders.find(x=>x.id===e.orderId);
  h+=`<details class="item s-${cls(e.status)}" ${S.open['e'+e.id]!==false&&e.status==='Wacht op akkoord'?'open':''} data-eid="${e.id}"><summary><span class="t">${esc(e.title)}</span><span class="tag ${cls(e.status)}">${e.status}</span><span class="m">${o?esc(o.title):''} · ${S.role==='wn'?'':`<span class="cost">${e.status==='Wacht op prijs'?'prijs volgt':eur(exCost(e))}</span> · `}+${e.days} dag${e.days===1?'':'en'}</span></summary><div class="body"><dl><dt>Probleem</dt><dd>${esc(e.problem)}</dd><dt>Oplossing</dt><dd>${esc(e.solution)}</dd><dt>Extra uren</dt><dd>${e.hours} uur${S.role==='wn'?'':` (${eur(e.hours*RATE)})`}</dd>${S.role==='wn'?'':`<dt>Materiaal</dt><dd>${eur(e.mat)}</dd>`}<dt>Planning</dt><dd>+${e.days} dagen</dd><dt>Ingediend</dt><dd>${esc(e.by)}, ${fmt(e.d)}</dd>${rvRow(e)}<dt>Materiaal</dt><dd>${gmT(e.gm)}</dd>${e.decided?`<dt>Besluit</dt><dd>${e.status} op ${fmt(e.decided)}</dd>`:''}</dl>
  ${e.tr&&e.tr[S.lang]?`<div class="note"><small>Vertaling</small>${esc(e.tr[S.lang])}</div>`:`<div class="row"><button class="btn ghost" data-trans="${e.id}">Vertalen</button></div>`}${e.photo?`<img class="photo" src="${e.photo}" alt="Foto van de situatie">`:''}
  ${S.role==='werf'&&e.status==='Wacht op prijs'?`${sugHtml(e)}<div class="row"><input data-ph="${e.id}" type="number" min="0" step="0.5" placeholder="Uren" aria-label="Uren"><input data-pm="${e.id}" type="number" min="0" placeholder="Materiaal (€)" aria-label="Materiaal"><input data-pd="${e.id}" type="number" min="0" placeholder="Extra dagen" aria-label="Dagen"><button class="btn" data-doprice="${e.id}">Prijs bevestigen en versturen</button></div>`:''}${e.actual!=null?`<p class="hint">Werkelijke uren: ${e.actual} (geschat ${e.hours})</p>`:S.role==='werf'&&e.status==='Goedgekeurd'?`<div class="row"><input data-actual="${e.id}" type="number" min="0" step="0.5" placeholder="Werkelijke uren" aria-label="Werkelijke uren"><button class="btn ghost" data-doactual="${e.id}">Opslaan</button></div>`:''}${S.role==='werf'&&e.status==='Wacht op akkoord'?`<div class="row"><button class="btn ok" data-dec="${e.id}|Goedgekeurd">Goedkeuren</button><button class="btn bad" data-dec="${e.id}|Afgewezen">Afwijzen</button></div>`:''}</div></details>`});
 return h}

function logView(){return `<div class="bar"><h2>Dossier</h2><div class="row"><button class="btn ghost" id="verify">Dossier controleren</button><button class="btn ghost" id="print">Afdrukken of PDF</button></div></div><p class="hint">Alles wat wordt vastgelegd, met tijdstip en afzender. Elke regel is met een vingerafdruk aan de vorige gekoppeld, zodat achteraf wijzigen opvalt.</p>${S.verify?`<div class="banner" style="${S.vok?'background:var(--okbg);color:var(--ok)':''}">${S.verify}</div>`:''}<div class="log">${S.log.filter(l=>(S.pid==null||l.pid==null||within(l.pid,S.pid))&&(S.role!=='wn'||!/offerte|factuur|geregistreerd voor/i.test(l.t))).map(l=>`<div><time>${fmt(l.d)}<br>${esc(l.w)}</time><span>${esc(S.role==='wn'?l.t.replace(/€\s?[\d.,]+/g,'(bedrag verborgen)'):l.t)}<br><span class="hash">${l.h?'#'+l.h.slice(0,10):'wordt verzegeld'}</span></span></div>`).join('')}</div>`}

function render(){
 if(hid(S.tab))S.tab='home';
 head();kpis();
 document.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role==='ond'?S.role==='wn'&&S.sub:b.dataset.role==='wn'?S.role==='wn'&&!S.sub:b.dataset.role===S.role));
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===S.tab));
 const m=document.getElementById('main');
 const V={proj:projDetail,ship:shipView,home:homeView,projects:projView,plan:planView,orders:ordersView,extras:extrasView,hours:hoursView,fin:finView,team:teamView,log:logView};
 const n=ES().filter(e=>e.status==='Wacht op akkoord').length;
 const ban=n&&!['extras','home'].includes(S.tab)?(S.role==='werf'?`<div class="banner"><span>${n} meerwerkverzoek${n>1?'en wachten':' wacht'} op uw akkoord.</span><button class="btn" data-tab="extras">Bekijken</button></div>`:`<div class="banner"><span>${n} meerwerk wacht nog op akkoord van de werkgever.</span></div>`):'';
 m.innerHTML=(typeof navigator!=='undefined'&&navigator.onLine===false?'<div class="banner">Offline: wijzigingen blijven op dit apparaat bewaard.</div>':'')+(S.pid&&closedP(S.pid)?'<div class="banner">Dit project is afgerond en alleen-lezen.</div>':'')+ban+V[S.tab]();drawQR();drawQRU();tr();seal()}

document.addEventListener('click',ev=>{
 const t=ev.target.closest('button');if(!t)return;
 if(S.pid&&closedP(S.pid)&&!(t.dataset.role||t.dataset.tab||t.dataset.open||t.dataset.ship||t.dataset.reopen||t.dataset.mic||t.dataset.export||t.id==='verify'||t.id==='print'||t.id==='toggleQR'||t.id==='clearLoc'||t.id==='logout'||t.id==='chpw'||t.id==='cancelPw'||t.id==='doPw'))return;
 if(t.id==='chpw'){aMsg('');aEl('aN').value='';authShow('pw');aEl('cancelPw').hidden=false;return}
 if(t.id==='cancelPw'){aEl('auth').hidden=true;return}
 if(t.id==='logout'){sb.auth.signOut().then(()=>location.reload());return}
 if(t.id==='doLogin'){aMsg('');sb.auth.signInWithPassword({email:aEl('aE').value.trim(),password:aEl('aP').value}).then(x=>{if(x.error){const m=String(x.error.message||'');return aMsg(/not confirmed/i.test(m)?'Dit account is nog niet bevestigd. Vraag de beheerder om het te bevestigen.':/invalid login/i.test(m)?'Inloggen mislukt: het e-mailadres of wachtwoord klopt niet.':/api key|apikey|jwt/i.test(m)?'Inloggen mislukt: de sleutel in config.js klopt niet.':'Inloggen mislukt: '+m)}start().catch(e=>status('Laden mislukt: '+(e.message||e)))});return}
 if(t.id==='doForgot'){const m=aEl('aE').value.trim();if(!m)return aMsg('Vul eerst je e-mailadres in.');sb.auth.resetPasswordForEmail(m,{redirectTo:location.href.split('#')[0]}).then(()=>aMsg('Is dit adres bekend, dan krijg je een e-mail om een nieuw wachtwoord te kiezen.'));return}
 if(t.id==='doPw'){const w=aEl('aN').value;if(w.length<8)return aMsg('Kies minimaal 8 tekens.');sb.auth.updateUser({password:w}).then(x=>{if(x.error)return aMsg('Opslaan mislukt: '+x.error.message);try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){}aEl('aN').value='';if(ME){aEl('auth').hidden=true;status('Je wachtwoord is gewijzigd.');setTimeout(()=>status(''),4000)}else start().catch(e=>status('Laden mislukt: '+(e.message||e)))});return}
 if(t.dataset.tab){S.tab=t.dataset.tab;return render()}
 if(t.id==='newOrder'){S.showOrderForm=true;return render()}
 if(t.id==='cancelOrder'){S.showOrderForm=false;return render()}
 if(t.id==='saveOrder'){const v=id=>document.getElementById(id).value.trim();if(!v('oT')){document.getElementById('oT').focus();return}
  const id=nid();S.orders.push({id,pid:+v('oP'),risk:v('oK'),title:v('oT'),loc:v('oL')||'Niet opgegeven',resp:((q=>q?q.name+' ('+(q.side==='Werf'?'werf':q.side==='Onderaannemer'?'onderaannemer':'werkgever')+')':'Nog niet toegewezen')(S.staff.find(x=>String(x.id)===v('oR')))),respId:v('oR'),date:v('oD')||new Date().toISOString().slice(0,10),mat:v('oM'),est:+v('oH')||0,mc:+v('oC')||0,gm:readMat('og'),status:'Gepland',notes:[]});
  log(`Werkorder ${id} aangemaakt: ${v('oT')}.`);S.showOrderForm=false;return render()}
 if(t.dataset.addnote){const id=+t.dataset.addnote,i=document.querySelector(`[data-note="${id}"]`);const txt=i.value.trim();if(!txt){i.focus();return}
  const o=S.orders.find(x=>x.id===id);o.notes.push({w:who(),t:txt,d:new Date().toISOString()});log(`Opmerking toegevoegd bij werkorder ${id}.`);S.open[id]=true;return render()}
 if(t.dataset.extra){S.tab='extras';S.showExtraForm=true;S.extraFor=+t.dataset.extra;return render()}
 if(t.id==='newExtra'){S.showExtraForm=true;S.extraFor=null;return render()}
 if(t.id==='cancelExtra'){S.showExtraForm=false;return render()}
 if(t.id==='saveExtra'){const v=id=>document.getElementById(id).value.trim();if(!v('eT')||!v('eP')){(!v('eT')?document.getElementById('eT'):document.getElementById('eP')).focus();return}
  const f=document.getElementById('eF').files[0];const id=nid();
  const e={id,orderId:+v('eO'),title:v('eT'),problem:v('eP'),solution:v('eS')||'Nog te bepalen',gm:readMat('eg'),hours:+v('eH')||0,mat:+v('eM')||0,days:+v('eD')||0,status:'Wacht op akkoord',photo:null,by:who(),d:new Date().toISOString()};
  S.extras.unshift(e);if(f&&f.type.startsWith('image/'))shrink(f).then(u=>{if(u){e.photo=u;save();render()}});log(`Meerwerkverzoek ${id} ingediend: ${e.title} (inschatting ${eur(exCost(e))}, +${e.days} dagen). De werkgever is op de hoogte gesteld.`);S.showExtraForm=false;return render()}
 if(t.id==='verify'){verify().then(b=>{S.vok=b<0;S.verify=b<0?'Dossier intact: alle regels sluiten op elkaar aan.':'Afwijking bij regel '+(S.log.length-b)+': het dossier is na vastlegging gewijzigd.';render()});return}
 if(t.id==='print'){window.print();return}
 if(t.dataset.dosign){const id=+t.dataset.dosign,i=document.querySelector(`[data-sign="${id}"]`),nm=i.value.trim();if(!nm){i.focus();return}
  S.orders.find(x=>x.id===id).sign={name:nm,d:new Date().toISOString()};log(`Werkorder ${id} opgeleverd en digitaal getekend door ${nm}.`);S.open[id]=true;return render()}
 if(t.id==='saveHours'){const v=id=>document.getElementById(id).value,h=parseFloat(v('hH'));if(!(h>0)){document.getElementById('hH').focus();return}
  const o=+v('hO'),w=v('hW'),d=v('hD')||today();if(!o)return;S.hours.unshift({id:nid(),who:w,orderId:o,date:d,h,note:v('hN').trim()});
  log(`${w} boekte ${h} uur op werkorder ${o}${absent(w,d)?' (afwezig volgens planning)':''}.`,w);return render()}
 if(t.id==='saveAbs'){const v=id=>document.getElementById(id).value,f=v('aF');if(!f){document.getElementById('aF').focus();return}
  const to=v('aT')&&v('aT')>=f?v('aT'):f;S.absence.unshift({id:nid(),who:v('aW'),from:f,to,kind:v('aK')});log(`${v('aK')} geregistreerd voor ${v('aW')} (${day(f)} t/m ${day(to)}).`);return render()}
 if(t.dataset.delabs){S.absence=S.absence.filter(a=>a.id!=t.dataset.delabs);save();return render()}
 if(t.id==='sendQuote'){P().quote='Verstuurd';log(`Offerte van ${eur(quoteTotal())} verstuurd naar de klant.`);return render()}
 if(t.id==='acceptQuote'){P().quote='Akkoord';log(`Offerte van ${eur(quoteTotal())} geaccepteerd door de klant, vastgelegd door de werkgever.`);return render()}
 if(t.id==='makeInv'){const u=unbilled();if(!u.v||!S.pid)return;const id=nid(),nr='F2026-'+String(S.invoices.length+1).padStart(3,'0');S.invoices.unshift({id,nr,d:new Date().toISOString(),v:u.v,status:'Open',pid:S.pid});u.hh.forEach(h=>h.inv=id);u.ee.forEach(e=>e.inv=id);log(`Factuur ${nr} aangemaakt (${eur(u.v)}).`);return render()}
 if(t.dataset.paid){const f=S.invoices.find(x=>x.id==t.dataset.paid);f.status='Betaald';log(`Factuur ${f.nr} gemarkeerd als betaald.`);return render()}
 if(t.dataset.mic){dictate(t,t.dataset.mic);return}
 if(t.id==='toggleQR'){S.showQR=!S.showQR;return render()}
 if(t.id==='clearLoc'){S.loc=null;try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){}return render()}
 if(t.dataset.doactual){const e=S.extras.find(x=>x.id==t.dataset.doactual),i=document.querySelector(`[data-actual="${e.id}"]`),a=parseFloat(i.value);if(!(a>0)){i.focus();return}e.actual=a;log(`Meerwerk ${e.id}: werkelijke uren ${a} (geschat ${e.hours}).`);return render()}
 if(t.id==='toggleProj'){S.showProj=!S.showProj;return render()}
 if(t.id==='saveQuick'){const q=document.getElementById('qP'),tx=q.value.trim();if(!tx){q.focus();return}
 const f=document.getElementById('qF').files[0],id=nid(),e={id,orderId:+document.getElementById('qO').value,title:tx.length>48?tx.slice(0,45)+'…':tx,problem:tx,solution:'Volgt van de werkgever',gm:readMat('qg'),hours:0,mat:0,days:0,status:'Wacht op prijs',photo:null,by:who(),d:new Date().toISOString()};
 S.extras.unshift(e);if(f&&f.type.startsWith('image/'))shrink(f).then(u=>{if(u){e.photo=u;save();render()}});
 log(`Meerwerkmelding ${id} ingediend door ${who()}: ${e.title}. De werkgever vult de kosten in.`);S.showExtraForm=false;return render()}
 if(t.dataset.doprice){const e=S.extras.find(x=>x.id==t.dataset.doprice),g=k=>parseFloat(document.querySelector(`[data-${k}="${e.id}"]`).value)||0;
  e.hours=g('ph');e.mat=g('pm');e.days=g('pd');e.status='Wacht op akkoord';e.d=new Date().toISOString();
  log(`Meerwerk ${e.id} geprijsd (${eur(exCost(e))}, +${e.days} dagen) en klaargezet voor akkoord.`);return render()}
 if(t.id==='saveInv'){const i=document.getElementById('invN'),n=i.value.trim();if(!n){i.focus();return}
  S.staff.push({id:nid(),name:n,side:'Onderaannemer'});log(`Onderaannemer ${n} uitgenodigd.`);return render()}
 if(t.dataset.ship){S.shipId=+t.dataset.ship;S.tab='ship';return render()}
 if(t.dataset.close){S.closing=+t.dataset.close;return render()}
 if(t.dataset.cancelclose){S.closing=null;return render()}
 if(t.dataset.doclose){const id=+t.dataset.doclose,p=S.projects.find(x=>x.id===id),c=chk(id);if(c.open||c.pend)return;
  const sn={d:new Date().toISOString(),by:who(),note:(document.getElementById('cN').value||'').trim(),n:c.n,h:c.h,ex:c.ex,exv:c.exv,billed:c.billed,via:id};
  log(`Project ${pname(p)} afgerond en gearchiveerd.${sn.note?' Notitie: '+sn.note:''}`);S.projects.forEach(q=>{if(within(q.id,id))q.closed={...sn}});S.closing=null;S.pid=null;return render()}
 if(t.dataset.reopen){const id=+t.dataset.reopen;S.projects.forEach(q=>{if(within(q.id,id))delete q.closed});S.pid=null;log(`Project ${pname(S.projects.find(x=>x.id===id))} heropend.`);return render()}
 if(t.dataset.export){const id=+t.dataset.export;(async()=>{const dl=window.claude?await window.claude.use('downloads'):null;if(!dl){dlFile('dockproof-'+slug(S.projects.find(x=>x.id===id).name)+'.txt',exportP(id));return}
  try{await dl.save({filename:'dockproof-'+slug(S.projects.find(x=>x.id===id).name)+'.txt',data:new Blob([exportP(id)],{type:'text/plain'})})}catch(e){}})();return}
 if(t.dataset.take){const e=S.extras.find(x=>x.id==t.dataset.take),g=suggest(e);if(!g)return;const q=k=>document.querySelector(`[data-${k}="${e.id}"]`);q('ph').value=g.h;q('pm').value=g.m;q('pd').value=g.d;return}
 if(t.dataset.trans){const e=S.extras.find(x=>x.id==t.dataset.trans),L={nl:'Dutch',en:'English',pl:'Polish'}[S.lang];t.disabled=true;t.textContent='…';
  (async()=>{try{const sm=window.claude?await window.claude.use('sample'):null;if(!sm){t.textContent='Vertalen niet beschikbaar';return}
   const x=await sm('Translate this shipyard work report into '+L+'. Keep technical terms accurate. Return only the translation.\n\n'+e.problem+(e.solution&&e.solution!=='Volgt van de werkgever'?'\n\nProposed solution: '+e.solution:''));
   e.tr=e.tr||{};e.tr[S.lang]=x.text;save();render()}catch(err){t.disabled=false;t.textContent='Vertalen mislukt, probeer opnieuw'}})();return}
 if(t.dataset.start||t.dataset.done){const id=+(t.dataset.start||t.dataset.done),o=S.orders.find(x=>x.id===id);o.status=t.dataset.start?'In uitvoering':'Gereed';log(`Werkorder ${id} ${t.dataset.start?'gestart':'klaargemeld'} door ${who()}.`);return render()}
 if(t.dataset.open){S.pid=+t.dataset.open;S.tab='proj';S.loc=null;return render()}
 if(t.id==='saveProj'){const v=id=>document.getElementById(id).value.trim();if(!v('pN')){document.getElementById('pN').focus();return}
  const id=nid(),par=+v('pP')||null;if(v('pNr')&&S.projects.some(x=>x.nr===v('pNr'))){document.getElementById('pNr').focus();return}S.projects.push({id,nr:v('pNr')||nextNr(par),name:v('pN'),sub:[v('pS'),v('pC')].filter(Boolean).join(' · '),parent:par,quote:'Concept'});
  log(`${par?'Subproject':'Project'} ${id} aangemaakt: ${v('pN')}${par?' (onderdeel van '+pname(S.projects.find(x=>x.id===par))+')':''}.`);S.showProj=false;S.pid=id;S.tab='proj';return render()}
 if(t.dataset.dec){const [id,st]=t.dataset.dec.split('|');const e=S.extras.find(x=>x.id==id);e.status=st;e.decided=new Date().toISOString();
  log(`Meerwerkverzoek ${id} (${e.title}) ${st.toLowerCase()} door werkgever${reviewer().for?' (vervanger '+reviewer().name+' namens '+reviewer().for+')':''}.`);return render()}
});
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.status&&!(S.pid&&closedP(S.pid))){const o=S.orders.find(x=>x.id==t.dataset.status);o.status=t.value;log(`Status werkorder ${o.id} gewijzigd naar ${t.value}.`);S.open[o.id]=true;render()}});
document.addEventListener('toggle',ev=>{const d=ev.target;if(d.dataset&&d.dataset.id)S.open[d.dataset.id]=d.open},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t.dataset.pic||!t.files[0])return;const [id,k]=t.dataset.pic.split('|'),o=S.orders.find(x=>x.id==id);o.pics=o.pics||{};shrink(t.files[0]).then(u=>{if(!u)return;o.pics[k]=u;log(`Foto ${k} toegevoegd bij werkorder ${id}.`);S.open[id]=true;render()})});
document.addEventListener('click',ev=>{const td=ev.target.closest('td[data-cell]');if(!td||S.role!=='werf')return;const ch=ev.target.closest('[data-chip]');if(ch){S.sel=S.sel===+ch.dataset.chip?null:+ch.dataset.chip;return render()}if(S.sel)moveOrder(S.sel,td.dataset.cell.split('|')[0])});
document.addEventListener('dragstart',ev=>{const c=ev.target.closest&&ev.target.closest('[data-chip]');if(c)ev.dataTransfer.setData('text/plain',c.dataset.chip)});
document.addEventListener('dragover',ev=>{if(ev.target.closest&&ev.target.closest('td[data-cell]'))ev.preventDefault()});
document.addEventListener('drop',ev=>{const td=ev.target.closest&&ev.target.closest('td[data-cell]');if(!td||S.role!=='werf')return;ev.preventDefault();moveOrder(+ev.dataTransfer.getData('text/plain'),td.dataset.cell.split('|')[0])});
document.addEventListener('change',ev=>{const t=ev.target;if(t.id==='proj'){S.pid=t.value?+t.value:null;S.loc=null;render()}if(t.id==='me'){S.me=t.value;render()}if(t.id==='lang'){S.lang=t.value;render()}if(t.dataset.mt){const q=t.dataset.mt,pl=t.value==='plaat';document.querySelector(`[data-mp="${q}"]`).hidden=!pl;document.querySelector(`[data-ma="${q}"]`).hidden=pl}if(t.id==='pP'){const q=document.getElementById('pNr');if(q)q.value=nextNr(+t.value||null)}if(t.id==='hP')document.getElementById('hO').innerHTML=hOpts(+t.value);});
document.addEventListener('input',ev=>{if(ev.target.id==='pq'){const v=ev.target.value;S.pq=v;render();const i=document.getElementById('pq');if(i){i.focus();try{i.setSelectionRange(v.length,v.length)}catch(e){}}}});
addEventListener('online',render);addEventListener('offline',render);
if(ONLINE)boot();else{
 document.getElementById('auth').hidden=false;
 document.getElementById('aLogin').hidden=true;
 document.getElementById('aPw').hidden=true;
 aMsg('DockProof is geblokkeerd totdat een geldige HTTPS Supabase-URL en publieke anon/publishable key zijn ingesteld. Gebruik uitsluitend een publieke anon- of publishable key; secret/service_role-sleutels worden geweigerd.');
 status('Niet geconfigureerd: er worden geen lokale demo- of projectgegevens getoond.');
}
