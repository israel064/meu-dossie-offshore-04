(()=>{
'use strict'
const privateSite=false
const $=id=>document.getElementById(id), head=$('head'),main=$('main'),bar=$('bar'),sheet=$('sheet'),notice=$('notice')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const uid=()=>crypto.randomUUID(), day=86400000, date=s=>s?s.split('-').reverse().join('/'):'',today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const oldKey=privateSite?'offshore1':'dossie:'+location.pathname.replace(/index[.]html$/,'')
const roles=['Operações Offshore','Homem de Área / Roustabout','Movimentação de Cargas','Almoxarifado e Logística','Montagem de Estruturas','Segurança do Trabalho']
const focuses=['rotinas de plataforma e apoio às operações de convés','organização de área, apoio à equipe de convés e rotinas de plataforma','amarração, sinalização e movimentação segura de cargas','controle de materiais, organização de estoque e apoio logístico','montagem industrial e posicionamento de estruturas','prevenção de riscos e apoio às práticas de SMS']
const titles=['Auxiliar de Plataforma','Homem de Área','Auxiliar de Movimentação de Cargas','Almoxarife Offshore','Montador de Estruturas','Técnico em Segurança do Trabalho']
const templates=[
 ['WhatsApp','Olá, {recrutador}! Sou {nome}. Tenho interesse na vaga de {cargo} na {empresa}. Posso enviar meu currículo por aqui?'],
 ['LinkedIn','Olá, {recrutador}! Tenho interesse nas oportunidades de {cargo} na {empresa}. Gostaria de me conectar e conhecer melhor os processos seletivos da equipe. Obrigado!'],
 ['E-mail','Candidatura para {cargo} | {nome}\n\nOlá, {recrutador}!\n\nEncaminho meu currículo para a vaga de {cargo} na {empresa}. {resumo}\n\nFico à disposição para uma conversa.\n\n{nome}\n{telefone}'],
 ['Carta de apresentação','À equipe de recrutamento da {empresa},\n\nGostaria de me candidatar à vaga de {cargo}. {resumo}\n\n{objetivo} Agradeço pela atenção e fico à disposição para uma entrevista.\n\nAtenciosamente,\n{nome}'],
 ['Acompanhamento','Olá, {recrutador}! Gostaria de saber se há novidades sobre o processo para {cargo} na {empresa}. Continuo interessado e à disposição. Obrigado!'],
 ['Após a entrevista','Olá, {recrutador}! Obrigado pela conversa sobre a vaga de {cargo} na {empresa}. Foi muito bom conhecer as atividades da equipe e reforço meu interesse em participar.'],
 ['Fale sobre você','Sou {nome}. {resumo} {objetivo}'],
 ['Por que esta vaga?','A posição de {cargo} na {empresa} está alinhada ao meu objetivo profissional. {objetivo}']
]
const makeItem=(t,v='',f=false)=>({id:uid(),t,key:t,v,f:!!f}),makeGroup=(n,a=[])=>({id:uid(),n,key:n,a})
function migrate(raw){
 if(!Array.isArray(raw)||!raw.every(g=>Array.isArray(g)&&typeof g[0]==='string'&&Array.isArray(g[1])&&g[1].every(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string')))throw Error('JSON incompatível.')
 const groups=raw.map(([n,a])=>makeGroup(n,a.map(([t,v,f])=>makeItem(t,v,f))))
 const get=(n,t)=>groups.find(g=>g.key===n)?.a.find(x=>x.key===t)?.v||''
 const profiles=roles.map((n,i)=>({id:uid(),n,role:titles[i],headline:i===0&&get('LinkedIn','Título • Perfil híbrido')||titles[i]+' | '+focuses[i],goal:'Atuar como '+titles[i]+', com foco em '+focuses[i]+'.',about:i===0&&get('LinkedIn','Sobre mim')||'Meu foco profissional é '+focuses[i]+'. Valorizo a segurança operacional, a organização e o trabalho em equipe.',skills:focuses[i],ats:get('Palavras-chave ATS',i===3?'Logística e sistemas':i===5?'SMS e normas':'Operações e convés')||focuses[i],salary:'',availability:''}))
 return {v:4,groups,profiles,active:profiles[0].id,jobs:[],trash:[],recent:[],theme:'auto',mask:true,messages:templates.map(([t,v])=>makeItem(t,v)),backup:'',compact:false}
}
function validate(d){
 const str=v=>typeof v==='string',item=x=>x&&str(x.id)&&str(x.t)&&str(x.v)&&(!x.file||/^data:application\/pdf;base64,JVBER/.test(x.file))
 if(d?.v!==4||!Array.isArray(d.groups)||!d.groups.every(g=>str(g.n)&&str(g.id)&&Array.isArray(g.a)&&g.a.every(item))||!Array.isArray(d.profiles)||!d.profiles.length||!d.profiles.every(p=>str(p.n)&&str(p.role)&&str(p.id))||!Array.isArray(d.jobs)||!d.jobs.every(j=>str(j.company)&&str(j.role))||!Array.isArray(d.messages)||!d.messages.every(item)||!Array.isArray(d.trash)||!Array.isArray(d.recent))throw Error('Formato de backup inválido.')
 return d
}
let db,D,record,key,view='home',tab='',filter='',query='',messageVars={},compactView,saveQueue=Promise.resolve(),fatal=false,lockTimer
const groups=()=>D.groups,group=n=>groups().find(g=>g.key===n),all=()=>groups().flatMap(g=>g.a),field=(n,t)=>group(n)?.a.find(x=>x.key===t)?.v||'',basic=t=>field('Dados básicos',t),addr=t=>field('Endereço',t),profile=()=>D.profiles.find(p=>p.id===D.active)||D.profiles[0]
const sensitive=g=>['Dados básicos','Endereço','CIN'].includes(g.key)
const encoder=new TextEncoder(), rnd=(len=16)=>crypto.getRandomValues(new Uint8Array(len)), subtle=crypto.subtle
function b64(buf){let a=new Uint8Array(buf),s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const aes=raw=>subtle.importKey('raw',raw,'AES-GCM',true,['encrypt','decrypt'])
async function derive(p,salt){
 const base=await subtle.importKey('raw',encoder.encode(p),'PBKDF2',false,['deriveKey'])
 return subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un64(salt),iterations:600000},base,{name:'AES-GCM',length:256},true,['encrypt','decrypt'])
}
async function seal(k,obj){
 const iv=rnd(12)
 return {iv:b64(iv),cipher:b64(await subtle.encrypt({name:'AES-GCM',iv},k,encoder.encode(JSON.stringify(obj))))}
}
async function openBox(k,obj){
 try{return JSON.parse(new TextDecoder().decode(await subtle.decrypt({name:'AES-GCM',iv:un64(obj.iv)},k,un64(obj.cipher))))}
 catch{throw Error('Senha incorreta ou arquivo danificado.')}
}
function connect(){return new Promise((resolve,reject)=>{
 let req=indexedDB.open('offshore-v4-'+oldKey,1)
 req.onupgradeneeded=()=>req.result.createObjectStore('records')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{db=req.result;let r=db.transaction('records').objectStore('records').get('vault');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}
})}
function write(body){return new Promise((resolve,reject)=>{
 const tx=db.transaction('records','readwrite'),table=tx.objectStore('records'),r=table.get('vault')
 let stale=false
 r.onsuccess=()=>{if(r.result?.rev!==record?.rev){stale=true;tx.abort()}else table.put(body,'vault')}
 tx.oncomplete=resolve;tx.onabort=()=>reject(Error(stale?'Alterações em outra aba. Reabra o app.':'Falha ao salvar. Verifique o espaço disponível.'))
})}
async function commit(k=key,salt=record?.salt,bio=record?.bio){
 if(fatal)throw Error('Reabra o aplicativo.')
 let body={rev:uid()}
 if(k)Object.assign(body,{salt,bio,...await seal(k,D)})
 else body.data=structuredClone(D)
 await write(body);record=body;key=k
}
function save(text='Salvo neste aparelho'){
 saveQueue=saveQueue.then(()=>commit()).then(()=>{if(text)toast(text)}).catch(err=>{if(!fatal)alert(err.message+' A última alteração não foi salva.');fatal=true})
 return saveQueue
}
function cleanup(){D.trash=D.trash.filter(x=>x.time>Date.now()-30*day);D.recent=D.recent.filter(i=>all().some(x=>x.id===i)).slice(0,10)}
let actions={},counter=0,timer
function act(fn){actions[++counter]=fn;return ' data-a="'+counter+'"'}
function attempt(fn){Promise.resolve().then(fn).catch(e=>{if(e.name!=='AbortError')alert(e.message||'Não foi possível concluir.')})}
function paint(){
 document.querySelectorAll('[data-a]').forEach(el=>{let fn=actions[el.dataset.a];el.removeAttribute('data-a');el.onclick=e=>attempt(()=>fn(e))})
 actions={}
 lucide.createIcons()
}
const ico=n=>n?'<i data-lucide="'+n+'"></i>':''
function btn(label,fn,icon='',cl='',aria=''){return `<button type="button" class="${cl}"${aria?' aria-label="'+esc(aria)+'"':''}${act(fn)}>${ico(icon)}${esc(label)}</button>`}
const big=(l,fn,i='',c='primary')=>btn(l,fn,i,'wide '+c)
const line=(l,fn,i='',sub='')=>`<button type="button" class="line"${act(fn)}>${ico(i)}<span>${esc(l)}${sub?'<small>'+esc(sub)+'</small>':''}</span>${ico('chevron-right')}</button>`
const title=(l,more='')=>`<div class="spread title"><h2>${esc(l)}</h2>${more}</div>`
const panel=s=>'<div class="panel">'+s+'</div>'
function toast(s,undo){
 clearTimeout(timer);notice.innerHTML=esc(s)+(undo?btn('Desfazer',undo):'');if(undo)paint()
 timer=setTimeout(()=>notice.replaceChildren(),undo?10000:2300)
}
function close(){if(sheet.open)sheet.close();sheet.replaceChildren()}
function modal(t,body,back){
 sheet.innerHTML=`<div class="spread sheetHead">${back?btn('',back,'chevron-left','','Voltar'):''}<h2>${esc(t)}</h2>${btn('',close,'x','','Fechar')}</div><div class="inner">${body}</div>`
 paint();if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
const input=(n,l,v='',type='text',required=false)=>`<label>${esc(l)}<input name="${n}" type="${type}" value="${esc(v)}" ${required?'required':''}></label>`
const area=(n,l,v='',req=false)=>`<label>${esc(l)}<textarea name="${n}" ${req?'required':''}>${esc(v)}</textarea></label>`
const select=(n,l,opts,val)=>`<label>${esc(l)}<select name="${n}">${opts.map(o=>{let [v,t]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(v)+'" '+(val===v?'selected':'')+'>'+esc(t)+'</option>'}).join('')}</select></label>`
function form(t,html,handler,submit='Salvar',bottom='',back){
 modal(t,'<form id="editForm">'+html+'<button class="wide primary">'+esc(submit)+'</button></form>'+bottom,back)
 const f=$('editForm')
 f.onsubmit=e=>{e.preventDefault();if(f.querySelector('button.primary').disabled)return
 const data=Object.fromEntries(new FormData(f))
 for(const el of f.querySelectorAll('[required]'))if(!el.value.trim()){el.focus();return}
 f.querySelector('button.primary').disabled=true
 attempt(async()=>{try{await handler(data,f)}finally{f.querySelector('button.primary').disabled=false}})}
 return f
}
function download(blob,name){let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000)}
function deliver(blob,name,back){
 const f=new File([blob],name,{type:blob.type}),url=URL.createObjectURL(blob)
 modal('Arquivo pronto','<p>'+esc(name)+'</p>'+(navigator.canShare?.({files:[f]})?big('Compartilhar ou salvar',()=>navigator.share({files:[f]}),'share'):'')+big('Baixar arquivo',()=>download(blob,name),'download','outline')+(blob.type==='application/pdf'?'<a href="'+url+'" target="_blank" rel="noopener" class="wide soft">Visualizar PDF</a>':''),back)
 setTimeout(()=>URL.revokeObjectURL(url),300000)
}


const passFields=input('p','Senha de pelo menos 10 caracteres','','password',true)+input('repeat','Confirme a senha','','password',true)
function checkPass(d){if(d.p.length<10||d.p!==d.repeat)throw Error('Use ao menos 10 caracteres e repita a mesma senha.')}
function password(){
 form(key?'Alterar senha':'Criar senha','<p>A senha criptografa os dados locais, inclusive anexos. Guarde-a bem. Não há recuperação de senha.</p>'+(key?input('old','Senha atual','','password',true):'')+passFields,async d=>{
 checkPass(d);await saveQueue
 if(key)await openBox(await derive(d.old,record.salt),record)
 const s=b64(rnd());await commit(await derive(d.p,s),s,null);close();render();toast('Proteção ativada')
 },'Salvar senha','',security)
}
function backup(){
 form('Gerar backup','<p>Inclui textos, perfis, lixeira e anexos. Guarde esta senha com o arquivo em local seguro. Você precisará dela para restaurar os dados.</p>'+passFields,async d=>{
 checkPass(d);const salt=b64(rnd()),data=JSON.stringify({type:'offshore-v4',salt,...await seal(await derive(d.p,salt),D)})
 const file=new Blob([data],{type:'application/json'})
 deliver(file,'Dossie-'+today()+'.json',security)
 sheet.querySelector('.inner').insertAdjacentHTML('beforeend',big('Já salvei meu backup',()=>{D.backup=today();close();save();render()},'check','soft'));paint()
 },'Gerar cópia criptografada','',security)
}
function restore(){
 form('Restaurar dados','<p>Selecione um backup protegido ou o JSON privado da versão anterior. Os dados atuais serão substituídos. Salve uma cópia antes de continuar.</p><label>Arquivo JSON<input type="file" accept=".json,application/json" name="file" required></label>'+input('p','Senha do backup, se houver','','password'),async d=>{
 let raw;try{raw=JSON.parse(await d.file.text())}catch{throw Error('Selecione um arquivo JSON válido.')}
 if(!Array.isArray(raw)&&raw?.type!=='offshore-v4')throw Error('Escolha o JSON privado ou o backup protegido do Meu Dossiê.')
 if(!Array.isArray(raw)&&!d.p)throw Error('Informe a senha usada para gerar o backup.')
 let incoming=Array.isArray(raw)?migrate(raw):validate(await openBox(await derive(d.p,raw.salt),raw))
 if(D&&!confirm('Substituir os dados atuais pelos deste backup?'))return
 const previous=D;await saveQueue;D=incoming
 try{cleanup();if(!key&&raw.type==='offshore-v4'){const salt=b64(rnd());await commit(await derive(d.p,salt),salt,null)}else await commit()}
 catch(e){D=previous;throw e}
 messageVars={};start();toast('Dados restaurados')
 },'Restaurar')
}
async function lock(){if(!key)return;await saveQueue;close();head.replaceChildren();bar.replaceChildren();notice.replaceChildren();main.textContent='Dossiê bloqueado';D=key=null;messageVars={};location.reload()}
function security(){
 modal('Segurança e backup','<p>Os dados ficam neste navegador. A instalação da Tela de Início pode ter armazenamento separado do Safari.</p>'+
 (privateSite?'<p>A senha protege a cópia local. O dossiê de origem permanece no site privado da sua conta.</p>':'')+
 panel(line(key?'Alterar senha':'Ativar senha',password,'key-round',key?'Criptografia ativa • bloqueio após 5 min sem uso':'Dados locais sem criptografia')+
 (key?line('Bloquear agora',lock,'lock')+(window.PublicKeyCredential&&navigator.credentials&&passkeyAvailable?line(record.bio?'Desativar chave de acesso':'Configurar chave de acesso',passkey,'fingerprint','Requer suporte a PRF. O aparelho escolhe Face ID, digital ou código.'):''):'')+
 line(D.mask?'Mostrar dados pessoais':'Ocultar dados pessoais',()=>{D.mask=!D.mask;render();save(false);security()},D.mask?'eye':'eye-off'))+
 title('Cópias de segurança')+'<p>Última cópia confirmada · '+(date(D.backup)||'Nenhuma')+'</p>'+big('Gerar backup protegido',backup,'shield-check')+big('Restaurar arquivo',restore,'upload','outline')+'<small>O app lembra de fazer uma cópia a cada 30 dias. Se perder o aparelho, você precisará do arquivo e da senha.</small>')
}
let passkeyAvailable=false
if(window.PublicKeyCredential?.getClientCapabilities)PublicKeyCredential.getClientCapabilities().then(c=>passkeyAvailable=!!c['extension:prf']).catch(()=>{})
async function useCredential(info){
 let c=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{id:un64(info.id),type:'public-key'}],userVerification:'required',extensions:{prf:{eval:{first:un64(info.s)}}}}})
 const prf=c?.getClientExtensionResults().prf?.results?.first
 if(!prf)throw Error('Este dispositivo não oferece PRF. Use a senha.')
 return aes(prf)
}
async function passkey(){
 if(record.bio){if(confirm('Desativar o desbloqueio por chave de acesso?')){await saveQueue;await commit(key,record.salt,null);security()}return}
 if(PublicKeyCredential.getClientCapabilities&&!(await PublicKeyCredential.getClientCapabilities())['extension:prf'])throw Error('Este navegador não informou suporte a PRF. Use a senha.')
 let cred=await navigator.credentials.create({publicKey:{rp:{name:'Meu Dossiê'},user:{id:rnd(),name:'Dossiê local',displayName:'Meu Dossiê'},challenge:rnd(32),pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},extensions:{prf:{}}}})
 if(!cred.getClientExtensionResults().prf?.enabled)throw Error('Chave sem suporte a PRF. Use a senha.')
 const info={id:b64(cred.rawId),s:b64(rnd(32))}
 modal('Confirmar chave',big('Verificar e ativar',async()=>{
 const k=await useCredential(info);Object.assign(info,await seal(k,b64(await subtle.exportKey('raw',key))))
 await saveQueue;await commit(key,record.salt,info);security()
 },'fingerprint'))
}
async function unlock(k){const obj=validate(await openBox(k,record));key=k;D=obj;start()}
function intro(){
 head.innerHTML='<strong class="row"><span class="logo">'+ico('anchor')+'</span>Meu Dossiê</strong>'
 main.innerHTML='<div class="hero"><span class="tag">Perfil offshore</span><h1>Seu dossiê profissional</h1></div>'+title('Primeiro acesso')+'<p>No iPhone, use Compartilhar → Adicionar à Tela de Início. Abra pelo ícone antes de importar.</p>'+big('Importar meu backup',restore,'upload')+big('Criar dossiê vazio',async()=>{
 D=migrate(['LinkedIn','Dados básicos','Endereço','CIN','Experiências','Formação','Certificações','Palavras-chave ATS'].map(n=>[n,[]]));await commit();start()
 },'plus','outline')+'<p class="muted">Os dados ficam neste aparelho. Não publique o arquivo de backup.</p>'
 paint()
}
async function init(){
 record=await connect()
 if(record?.cipher){
 main.innerHTML='<div class="hero"><span class="tag">Meu Dossiê</span><h1>Acesso protegido</h1></div><article><form id="unlock">'+input('p','Senha do dossiê','','password',true)+'<button class="wide primary">Desbloquear</button></form>'+(record.bio?big('Usar chave de acesso',async()=>unlock(await aes(un64(await openBox(await useCredential(record.bio),record.bio)))),'fingerprint','soft'):'')+'</article>'
 $('unlock').onsubmit=e=>{e.preventDefault();attempt(async()=>unlock(await derive(new FormData(e.target).get('p'),record.salt)))};paint();return
 }
 if(record)D=validate(record.data)
 else{
 const raw=localStorage.getItem(oldKey)
 if(raw)D=migrate(JSON.parse(raw))
 else if(privateSite){
 const res=await fetch('./data.js',{cache:'no-store'})
 if(!res.ok)throw Error('Conecte-se para carregar o dossiê pela primeira vez.')
 D=migrate(JSON.parse((await res.text()).replace(/^const seed=/,'')))
 }else return intro()
 await commit()
 if(raw&&localStorage.getItem(oldKey)===raw)localStorage.removeItem(oldKey)
 }
 start()
}
function start(){
 close();const before=D.trash.length;cleanup();if(before!==D.trash.length)save(false)
 go('home');if(privateSite&&location.hash==='#arquivos')downloads()
}
function downloads(){modal('Arquivos do GitHub','<p>Descompacte o ZIP e publique todos os arquivos na mesma pasta. O pacote não inclui seus dados.</p><a class="wide primary" href="./Dossie-GitHub.zip?v=4" download>Baixar ZIP do GitHub</a><p>No app instalado, importe o backup protegido. Guarde o JSON fora do GitHub.</p>'+big('Gerar backup protegido',backup,'shield','outline'))}
function resetLock(){if(key){clearTimeout(lockTimer);lockTimer=setTimeout(lock,300000)}}
let hiddenAt=0
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(key&&Date.now()-hiddenAt>=300000&&hiddenAt)lock()})
for(const e of ['pointerdown','keydown','input'])document.addEventListener(e,resetLock)
window.addEventListener('hashchange',()=>{if(privateSite&&D&&location.hash==='#arquivos')downloads()})


const dark=matchMedia('(prefers-color-scheme: dark)')
function theme(){document.documentElement.classList.toggle('dark',D.theme==='dark'||D.theme==='auto'&&dark.matches)}
dark.onchange=()=>{if(D)theme()}
function go(next,id=''){close();view=next;query='';filter='';tab=id;render();window.scrollTo(0,0)}
function render(){
 theme();resetLock()
 head.innerHTML='<strong class="row"><span class="logo">'+ico('anchor')+'</span>Meu Dossiê</strong><div class="row">'+btn('Gerar PDF',()=>documents(false),'file-down','outline')+'</div>'
 bar.innerHTML=[['home','Início','house'],['library','Dossiê','book-open'],['new','','plus'],['jobs','Vagas','briefcase-business'],['more','Mais','menu']].map(([id,n,i])=>btn(n,()=>id==='new'?createMenu():go(id),i,id==='new'?'primary':view===id?'active':'',n||'Adicionar')).join('')
 main.innerHTML=({home,library,jobs,more,quick,courses,messages})[view]()
 paint()
 if($('search'))$('search').oninput=e=>{query=e.target.value;refreshResults()}
 if($('sectionTabs')){let s=$('sectionTabs'),el=s.querySelector('.primary');if(el)s.scrollLeft=el.offsetLeft-s.firstChild.offsetLeft}
}
function createMenu(){
 modal('Adicionar',panel(line('Texto ou informação',()=>editItem(),'file-plus')+line('Seção',()=>editGroup(),'folder-plus')+line('Candidatura',()=>editJob(),'briefcase')+line('Certificado',()=>editCert(),'award')+line('Perfil profissional',()=>editProfile(),'user-plus')+line('Mensagem',()=>editMessage(),'message-circle')))
}
function searchBox(){return '<label class="search">'+ico('search')+'<input placeholder="Buscar no dossiê" aria-label="Buscar no dossiê" type="search" id="search" value="'+esc(query)+'"></label>'}
function home(){
 let name=basic('Nome completo').split(' ').slice(0,2).join(' ')||'Meu perfil',loc=[addr('Cidade'),addr('UF')].filter(Boolean).join(' • ')
 return `<section class="hero"><span class="tag">Perfil offshore</span><h1>${esc(name)}</h1><span class="sub">${esc([loc,basic('CNH')&&'CNH '+basic('CNH')].filter(Boolean).join('  |  '))}</span><button ${act(profiles)}>${esc(profile().n)}${ico('chevron-down')}</button></section>`+searchBox()+'<div id="results">'+homeContent()+'</div>'
}
function homeContent(){
 const tiles=[['Dados',()=>go('library',group('Dados básicos')?.id),'contact'],['Currículos',()=>documents(true),'file-text'],['Certificados',()=>go('courses'),'award'],['Mensagens',()=>go('messages'),'messages-square'],['Favoritos',()=>go('library','fav'),'star'],['Perfis',profiles,'users']]
 let alerts=certs().filter(x=>days(x.expiry)<=60).map(x=>line(x.t,()=>editCert(x),'calendar-clock',validity(x))).join('')
 alerts+=D.jobs.filter(j=>j.follow&&days(j.follow)<=7&&!finalJob(j)).map(j=>line(j.company,()=>jobInfo(j),'calendar-days','Retorno em '+date(j.follow))).join('')
 if(!D.backup||days(D.backup)<=-30)alerts+=line('Proteja seus dados',security,'shield-check','Faça um backup antes de trocar de aparelho')
 const pinned=all().filter(x=>x.pin),recent=D.recent.map(id=>all().find(x=>x.id===id)).filter(Boolean)
 return '<button class="primary quick wide"'+act(()=>go('quick'))+'>'+ico('zap')+'Candidatura rápida'+ico('arrow-right')+'</button>'+title('Atalhos')+'<div class="grid">'+tiles.map(([n,fn,i],k)=>`<button class="outline tile"${act(fn)}><span class="badge c${k}">${ico(i)}</span>${n}</button>`).join('')+'</div>'+
 (pinned.length?title('Fixados')+panel(pinned.map(x=>mini(x.t,x.v,x)).join('')):'')+
 (recent.length?title('Copiados recentemente',btn('Limpar',()=>{D.recent=[];save(false);render()},'','muted'))+panel(recent.map(x=>mini(x.t,x.v,x)).join('')):'')+
 (alerts?title('Lembretes')+panel(alerts):'')
}
function more(){
 return '<h1>Mais</h1>'+panel(line('Perfis profissionais',profiles,'users',profile().n)+line('Currículos',()=>documents(true),'file-text')+line('Mensagens',()=>go('messages'),'messages-square')+line('Certificados',()=>go('courses'),'award')+line('Organizar seções',()=>sorter(),'list-ordered')+line('Lixeira',trash,'trash-2',D.trash.length+' excluídos · 30 dias'))+
 title('Preferências')+panel(line('Segurança e backup',security,'shield-check',key?'Protegido por senha':'Ativar proteção ou restaurar dados')+line('Aparência',()=>modal('Aparência',panel([['auto','Seguir o sistema'],['light','Claro'],['dark','Escuro']].map(([id,n])=>line(n,()=>{D.theme=id;close();save(false);render()},id===D.theme?'check':'circle')).join(''))),'sun-moon',{auto:'Automática',light:'Clara',dark:'Escura'}[D.theme])+
 (privateSite?line('Arquivos do GitHub',downloads,'download'):'')+line('Verificar atualização',updateApp,'refresh-cw',offlineStatus))+
 '<p class="muted">Meu Dossiê Offshore · 4.0<br>As alterações são locais. O Safari e o app instalado podem manter cópias diferentes.</p>'
}
async function copy(v,x){
 try{await navigator.clipboard.writeText(v)}catch{modal('Copiar texto',area('manual','Selecione e copie',v));sheet.querySelector('textarea').select();return}
 if(x){D.recent=[x.id,...D.recent.filter(id=>id!==x.id)].slice(0,10);save(false);if(view==='home'&&!query)refreshResults()}
 if(sheet.open){let b=sheet.querySelector('.sheetHead h2'),prior=b.textContent;b.textContent='Copiado!';setTimeout(()=>{b.textContent=prior},1200)}
 else toast('Copiado!')
}
const owner=x=>groups().find(g=>g.a.includes(x))
function mini(t,v,x,hide=false,format=false){
 if(!v)return ''
 let hidden=D.mask&&(hide||!!(x&&owner(x)&&sensitive(owner(x))))
 return `<div class="row"><button class="textbtn"${act(()=>modal(t,'<p>'+esc(v)+'</p>'+big('Copiar',()=>copy(v,x),'copy')+(x?big('Editar',()=>editItem(x),'pencil','outline'):'')))}><span>${esc(t)}<small>${hidden?'••••••••':esc(v.length>80?v.slice(0,76)+'…':v)}</small></span></button>${format?btn('123',()=>copy(v.replace(/\D/g,''),x),'','outline','Copiar só números'):''}${btn('',()=>copy(v,x),'copy','soft','Copiar '+t)}</div>`
}
function quick(){
 const p=profile(),full=[addr('Logradouro'),addr('Número'),addr('Complemento'),addr('Bairro'),addr('Cidade'),addr('UF'),addr('CEP')].filter(Boolean).join(', ')
 const personal=groups().filter(sensitive).flatMap(g=>g.a)
 return title('Candidatura rápida',btn('',()=>{D.mask=!D.mask;render();save(false)},D.mask?'eye':'eye-off','outline','Alternar privacidade'))+
 panel(line(p.n,profiles,'user-round','Trocar perfil'))+'<p class="muted">Toque no texto para conferir. Use 123 para copiar só os números.</p>'+
 title('Dados pessoais')+panel(personal.map(x=>mini(x.t,x.v,x,true,/cpf|celular|telefone|cep/i.test(x.key))).join('')+mini('Endereço completo',full,null,true)+line('Adicionar dado',()=>editItem(null,group('Dados básicos')),'plus'))+
 title('Vida profissional',btn('',()=>editProfile(p),'pencil','outline','Editar perfil'))+panel(profileFields.map(([k,t])=>mini(t,p[k])).join('')+mini('Última empresa',group('Experiências')?.a[0]?.t)+line('Editar salário e disponibilidade',()=>editProfile(p),'pencil'))
}
const profileFields=[['role','Cargo pretendido'],['headline','Título profissional'],['goal','Objetivo'],['about','Resumo profissional'],['skills','Competências'],['ats','Palavras-chave ATS'],['salary','Pretensão salarial'],['availability','Disponibilidade']]
function profiles(){
 modal('Perfis profissionais','<p>Revise as sugestões de texto antes de enviar. Cada perfil tem seus próprios campos.</p>'+panel(D.profiles.map(p=>'<div class="row">'+btn(p.n,()=>{D.active=p.id;messageVars={};close();render();save('Perfil escolhido')},p===profile()?'check-circle':'circle','textbtn')+btn('',()=>editProfile(p),'pencil','','Editar perfil')+'</div>').join(''))+big('Novo perfil',()=>editProfile(),'plus'))
}
function editProfile(p){
 form('Perfil profissional',input('n','Nome do perfil',p?.n,'text',true)+profileFields.map(([k,t],i)=>i>=2&&i<6?area(k,t,p?.[k]):input(k,t,p?.[k],'text',!i)).join(''),d=>{
 if(p)Object.assign(p,d);else D.profiles.push(p={id:uid(),...d});D.active=p.id;messageVars={};done()
 },'Salvar e usar',p&&D.profiles.length>1?delBtn('profiles',p):'',profiles)
}
function done(){close();render();save()}
function library(){
 if(!groups().some(g=>g.id===tab)&&tab!=='fav')tab=groups()[0]?.id||''
 return searchBox()+'<div class="tabs"><div class="strip" id="sectionTabs">'+[...groups(),{id:'fav',n:'Favoritos'}].map(g=>btn(g.n,()=>go('library',g.id),'',tab===g.id?'primary':'outline')).join('')+'</div>'+btn('',sectionMenu,'chevron-down','outline','Ver seções')+'</div><div id="results">'+results()+'</div>'
}
function refreshResults(){$('results').innerHTML=view==='home'&&!query?homeContent():results();paint()}
function results(){
 const g=groups().find(g=>g.id===tab)
 const found=query?all().filter(x=>norm([owner(x).n,x.t,x.v].join(' ')).includes(norm(query))):tab==='fav'?all().filter(x=>x.f):[...g?.a||[]]
 const list=found.sort((a,b)=>Number(!!b.pin)-Number(!!a.pin))
 return title(query?'Resultados':g?.n||(!tab?'Dossiê':'Favoritos'),'<div class="row"><small>'+list.length+'</small>'+btn('',()=>{D.compact=!D.compact;save(false);refreshResults()},D.compact?'list':'list-collapse','','Alternar cartões')+(g&&!query?btn('',()=>sectionOptions(g),'ellipsis','outline','Opções da seção'):'')+'</div>')+(list.map(x=>card(x)).join('')||'<p class="muted">'+(query?'Tente outra busca.':tab==='fav'?'Toque na estrela do cartão para guardar um texto.':'Use + para adicionar um item.')+'</p>')
}
function card(x){
 let g=owner(x),hidden=D.mask&&sensitive(g)
 return `<article>${query||tab==='fav'?'<small>'+esc(g.n)+'</small>':''}<div class="spread"><button class="textbtn"${act(e=>{let p=e.currentTarget.closest('article').querySelector('p');p.hidden=!p.hidden;p.classList.remove('cut')})}>${ico(x.pin?'pin':'')}${esc(x.t)}</button>${btn('',()=>{x.f=!x.f;save(false);refreshResults()},x.f?'star-off':'star',x.f?'star':'muted','Alternar favorito')}</div>
 <p class="cut" ${D.compact?'hidden':''}>${hidden?'••••••••':esc(x.v)}</p>
 ${hidden||x.v.length>125||x.v.split('\n').length>3||D.compact?btn(hidden?'Revelar':'Ver texto',e=>{let el=e.currentTarget,p=el.previousElementSibling,open=el.textContent==='Recolher';p.textContent=open&&hidden?'••••••••':x.v;p.hidden=open;el.textContent=open?'Ver texto':'Recolher';p.classList.remove('cut')},'','good'):''}
 <div class="actions"><small>${x.v.length} caracteres</small>${btn('',()=>itemMenu(x),'ellipsis','','Opções do item')}${btn('',()=>editItem(x),'pencil','','Editar')}${btn('Copiar',()=>copy(x.v,x),'copy','soft')}</div></article>`
}
function sectionMenu(){modal('Seções',panel(groups().map(g=>'<div class="row">'+line(g.n,()=>go('library',g.id))+btn('',()=>sectionOptions(g),'ellipsis','','Opções')+'</div>').join(''))+big('Nova seção',()=>editGroup(),'plus')+big('Reordenar',()=>sorter(),'list-ordered','outline'))}
function sectionOptions(g){modal(g.n,panel(line('Adicionar item',()=>editItem(null,g),'plus')+line('Renomear',()=>editGroup(g),'pencil')+line('Ordenar itens',()=>sorter(g),'list-ordered')+line('Organizar seções',()=>sorter(),'layers'))+delBtn('groups',g),sectionMenu)}
function editGroup(g){form(g?'Renomear seção':'Nova seção',input('n','Nome',g?.n,'text',true),d=>{
 if(g)g.n=d.n;else{g=makeGroup(d.n);groups().push(g)}go('library',g.id);save()
 },'Salvar',g?delBtn('groups',g):'')}
function itemMenu(x){const g=owner(x);modal(x.t,panel(line(x.pin?'Desafixar':'Fixar no topo',()=>{x.pin=!x.pin;done()},'pin')+line('Duplicar',()=>editItem(x,g,true),'copy-plus')+line('Ordenar itens',()=>sorter(g),'list-ordered'))+delBtn('item',x,g))}
function editItem(x,g,dup=false){
 g=g||x&&owner(x)||groups().find(y=>y.id===tab)||groups()[0]
 if(!g)return editGroup()
 if(g.key==='Certificações')return editCert(x,dup)
 form(dup?'Duplicar':x?'Editar item':'Adicionar item',select('group','Seção',groups().map(y=>[y.id,y.n]),g.id)+input('t','Título',(x?.t||'')+(dup?' (cópia)':''),'text',true)+area('v','Conteúdo',x?.v,true),d=>{
 const target=groups().find(y=>y.id===d.group)
 if(x&&!dup){x.t=d.t;x.v=d.v;if(g!==target){g.a.splice(g.a.indexOf(x),1);target.a.push(x)}}
 else target.a.push(makeItem(d.t,d.v))
 if(!x||dup||target!==g)go('library',target.id)
 done()
 },'Salvar',x&&!dup?delBtn('item',x,g):'')
}


function sorter(g){
 let a=g?g.a:groups(),draft=[...a]
 function draw(){
 modal('Reordenar','<p>Arraste pela alça ou use as setas. Os fixados continuam no topo.</p><div id="order">'+draft.map((x,i)=>'<div class="row sortrow"><button class="drag" aria-label="Arrastar">'+ico('grip-vertical')+'</button><span>'+esc(x.n||x.t)+'</span>'+btn('',()=>move(i,i-1),'arrow-up','','Subir')+btn('',()=>move(i,i+1),'arrow-down','','Descer')+'</div>').join('')+'</div>'+big('Salvar ordem',()=>{a.splice(0,a.length,...draft);done()},'check'))
 let rows=[...$('order').children]
 rows.forEach((r,i)=>{
 const handle=r.firstElementChild
 handle.onpointerdown=e=>{
 handle.setPointerCapture(e.pointerId);r.classList.add('moving')
 handle.onpointermove=ev=>{
 const other=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.sortrow')
 if(other&&other!==r){const list=[...$('order').children];other[list.indexOf(other)>list.indexOf(r)?'after':'before'](r);if(!handle.hasPointerCapture(e.pointerId))handle.setPointerCapture(e.pointerId)}
 if(ev.clientY>innerHeight-80)sheet.scrollTop+=14;if(ev.clientY<150)sheet.scrollTop-=14
 }
 handle.onpointercancel=handle.onpointerup=()=>{handle.onpointermove=null;move(i,[...$('order').children].indexOf(r))}
 }
 })
 }
 function move(i,j){if(j<0||j>=a.length)return;let pos=sheet.scrollTop;draft.splice(j,0,draft.splice(i,1)[0]);draw();sheet.scrollTop=pos}
 draw()
}
function delBtn(kind,x,g){return big('Excluir'+(kind==='groups'?' seção':kind==='item'?' item':''),()=>{
 if(!confirm('Mover “'+(x.n||x.t||x.company)+'”'+(kind==='groups'?' e seus '+x.a.length+' itens':'')+' para a lixeira por 30 dias?'))return
 let arr=g?g.a:D[kind],index=arr.indexOf(x)
 if(index<0)return
 let entry={kind,x,index,parent:g?.id,label:g?.key,time:Date.now()}
 arr.splice(index,1);D.trash.unshift(entry)
 if(kind==='profiles')D.active=profile().id
 cleanup();close();render();save(false);toast('Movido para a lixeira',()=>recover(entry))
 },'trash-2','danger')}
function recover(entry){
 if(!D.trash.includes(entry))return
 const {kind,x,index,parent,label}=entry
 let arr
 if(kind==='item'){
 let target=groups().find(g=>g.id===parent)||group(label)
 if(!target){target=makeGroup(label||'Recuperados');groups().push(target)}
 arr=target.a
 }else arr=D[kind]
 arr.splice(index,0,x);D.trash.splice(D.trash.indexOf(entry),1);done()
}
function trash(){
 cleanup()
 modal('Lixeira','<p>Itens removidos há 30 dias são descartados ao abrir o app. Os backups anteriores mantêm a cópia que você salvou.</p>'+panel(D.trash.map(e=>'<div class="spread"><div>'+esc(e.x.t||e.x.n||e.x.company)+'<small class="sub">'+Math.ceil(30-(Date.now()-e.time)/day)+' dias restantes</small></div>'+btn('',()=>recover(e),'undo-2','good','Restaurar')+btn('',()=>{if(confirm('Excluir definitivamente?')){D.trash.splice(D.trash.indexOf(e),1);save(false);trash()}},'trash-2','danger','Excluir definitivamente')+'</div>').join('')||'<p>Lixeira vazia</p>'))
}
const certs=()=>group('Certificações')?.a||[]
const days=d=>d?Math.round((Date.parse(d)-Date.parse(today()))/day):Infinity
const validity=x=>!x.expiry?'Sem data informada':days(x.expiry)<0?'Vencido em '+date(x.expiry):!days(x.expiry)?'Vence hoje':days(x.expiry)<=60?'Vence em '+days(x.expiry)+' dias':'Válido até '+date(x.expiry)
function courses(){
 return title('Certificados',btn('Novo',()=>editCert(),'plus','soft'))+'<p class="muted">Registre a validade para ver avisos nos 60 dias anteriores ao vencimento.</p>'+([...certs()].sort((a,b)=>days(a.expiry)-days(b.expiry)).map(x=>`<article><div class="spread"><h3>${esc(x.t)}</h3>${btn('',()=>editCert(x),'pencil','','Editar')}</div><p>${esc(x.v)}</p><small class="${!x.expiry?'muted':days(x.expiry)<0?'danger':days(x.expiry)<=60?'warn':'good'}">${validity(x)}</small><div class="actions">${x.expiry?btn('Lembrete',()=>calendar(x.expiry,'Renovar '+x.t,30),'calendar-plus'):''}${x.file?btn('PDF',()=>viewCert(x),'paperclip'):''}${btn('',()=>copy(x.v,x),'copy','push soft','Copiar')}</div></article>`).join('')||big('Cadastrar certificado',()=>editCert(),'award'))
}
function viewCert(x){deliver(new Blob([un64(x.file.split(',')[1])],{type:'application/pdf'}),filename(x.t)+'.pdf',()=>editCert(x))}
function editCert(x,duplicate=false){
 const source=duplicate?x:null;if(duplicate)x={...x,t:x.t+' (cópia)',number:'',file:''}
 form('Certificado',input('t','Nome ou sigla',x?.t,'text',true)+area('v','Descrição para copiar e usar no currículo',x?.v)+input('issuer','Instituição',x?.issuer)+input('number','Número do certificado',x?.number)+input('hours','Carga horária',x?.hours)+input('issued','Realização',x?.issued,'date')+input('expiry','Validade',x?.expiry,'date')+'<label>Anexar PDF de até 8 MB<input type="file" name="file" accept="application/pdf,.pdf"></label>'+(x?.file?'<label class="check"><input type="checkbox" name="remove">Remover PDF atual</label>':''),async d=>{
 if(d.expiry&&d.issued&&d.expiry<d.issued)throw Error('Validade anterior à realização.')
 let file=d.remove?'':x?.file||''
 if(d.file.size){if(d.file.size>8388608)throw Error('Use um PDF de até 8 MB.');let bytes=await d.file.arrayBuffer();if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('PDF inválido.');file='data:application/pdf;base64,'+b64(bytes)}
 delete d.remove;d.file=file;d.v=d.v.trim()||[d.t,d.issuer,d.hours].filter(Boolean).join(' • ')
 let g=group('Certificações');if(!g){g=makeGroup('Certificações');groups().push(g)}
 if(!x||source){x=makeItem(d.t);g.a.push(x)}Object.assign(x,d);if(view!=='library')go('courses');done()
 },'Salvar',(x?.file?big('Ver PDF atual',()=>viewCert(x),'paperclip','soft'):'')+(x&&!source?delBtn('item',x,owner(x)):''))
}
function calendar(d,t,n){
 const start=d.replaceAll('-',''),end=new Date(Date.parse(d)+day).toISOString().slice(0,10).replaceAll('-','')
 const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Meu Dossie//PT-BR','BEGIN:VEVENT','UID:'+uid()+'@dossie','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+start,'DTEND;VALUE=DATE:'+end,'SUMMARY:'+t.replace(/[\r\n,;\\]/g,' '),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Lembrete','TRIGGER:-P'+n+'D','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 deliver(new Blob([ics],{type:'text/calendar'}),'Lembrete.ics')
}
const states=['Interesse','Enviada','Em análise','Entrevista','Proposta','Aprovado','Encerrada']
const finalJob=j=>states.slice(-2).includes(j.status)
function jobs(){
 const rows=D.jobs.filter(j=>!filter||j.status===filter)
 return title('Candidaturas',btn('Nova',()=>editJob(),'plus','soft'))+'<div class="strip">'+['',...states].map(s=>btn(s||'Todas',()=>{filter=s;render()},'',filter===s?'primary':'outline')).join('')+'</div>'+ (rows.map(j=>`<article><div class="spread"><span class="tag">${esc(j.status)}</span><small>${date(j.date)}</small></div><h2>${esc(j.role)}</h2><p>${esc(j.company)}</p>${j.follow&&!finalJob(j)?'<small>Retorno · '+date(j.follow)+'</small>':''}<div class="actions">${btn('Detalhes',()=>jobInfo(j),'briefcase','soft')}${btn('Mensagem',()=>forJob(j),'message-circle','push')}</div></article>`).join('')||'<article><h3>Nenhuma vaga aqui</h3><p>Cadastre a empresa e a função para acompanhar cada etapa e os próximos contatos.</p>'+big('Adicionar candidatura',()=>editJob(),'plus')+'</article>')
}
const jobFields=[['company','Empresa'],['role','Cargo'],['date','Data da candidatura','date'],['link','Link da vaga','url'],['portal','Plataforma'],['person','Recrutador'],['contact','Contato'],['salary','Salário'],['shift','Escala'],['cv','Currículo utilizado'],['follow','Próximo contato','date'],['notes','Observações']]
function editJob(j){
 let defaults={date:today(),role:profile().role,cv:profile().n}
 form('Candidatura',select('status','Etapa',states,j?.status||'Enviada')+jobFields.map(([k,t,type],i)=>k==='notes'?area(k,t,j?.[k]):input(k,t,(j||defaults)[k],type,i<2)).join(''),d=>{
 if(d.link&&!/^https?:\/\//i.test(d.link))throw Error('Use um endereço com https://')
 if(j)Object.assign(j,d);else D.jobs.unshift({id:uid(),...d});go('jobs');save()
 },'Salvar vaga',j?delBtn('jobs',j):'')
}
function jobInfo(j){modal(j.company,'<span class="tag">'+esc(j.status)+'</span>'+panel(jobFields.filter(([k])=>j[k]).map(([k,t,type])=>mini(t,type==='date'?date(j[k]):j[k])).join(''))+
 (/^https?:\/\//i.test(j.link)?'<a target="_blank" rel="noopener noreferrer" class="wide outline" href="'+esc(j.link)+'">Abrir vaga</a>':'')+(j.follow?big('Exportar lembrete',()=>calendar(j.follow,'Contato com '+j.company,1),'calendar-plus','outline'):'')+big('Escrever mensagem',()=>forJob(j),'send','soft')+big('Editar candidatura',()=>editJob(j),'pencil'))}
function forJob(j){messageVars={company:j.company,person:j.person,role:j.role};go('messages')}
function messages(){
 return title('Mensagens',btn('Nova',()=>editMessage(),'plus','soft'))+panel(line([messageVars.company,messageVars.role||profile().role].filter(Boolean).join(' • '),messageContext,'sliders-horizontal','Personalizar empresa, cargo e recrutador'))+
 D.messages.map(x=>'<article><h3>'+esc(x.t)+'</h3><p>'+esc(fillMessage(x.v))+'</p><div class="actions">'+btn('Editar',()=>editMessage(x),'pencil')+btn('Copiar',()=>copy(fillMessage(x.v)),'copy','push soft')+'</div></article>').join('')
}
function messageContext(){form('Personalizar mensagens',input('company','Empresa',messageVars.company)+input('person','Recrutador',messageVars.person)+input('role','Cargo',messageVars.role||profile().role),d=>{messageVars=d;close();render()},'Aplicar')}
function fillMessage(s){const p=profile(),dict={empresa:messageVars.company||'[empresa]',recrutador:messageVars.person||'equipe de recrutamento',cargo:messageVars.role||p.role,nome:basic('Nome completo')||'[nome]',telefone:basic('Celular'),resumo:p.about,objetivo:p.goal}
 return s.replace(/\{([^}]+)\}/g,(m,k)=>Object.hasOwn(dict,k)?dict[k]:m)}
function editMessage(x){form('Modelo de mensagem',input('t','Título',x?.t,'text',true)+area('v','Mensagem',x?.v,true)+'<p class="muted">Use {nome}, {telefone}, {cargo}, {empresa}, {recrutador}, {resumo} e {objetivo}.</p>',d=>{
 if(x)Object.assign(x,d);else D.messages.push(makeItem(d.t,d.v));go('messages');save()
 },'Salvar',x?delBtn('messages',x):'')}


function filename(s){return s.replace(/[^\p{L}\d]+/gu,'_').slice(0,95).replace(/_+$/,'')||'Dossie'}
function documents(cv,previous){
 const p=profile()
 const work=['Experiências','Formação','Certificações']
 const list=previous?.list||[
 ...(cv?[{n:'Perfil • '+p.n,key:'perfil',a:profileFields.map(([k,t])=>({t,v:p[k],key:k})).filter(x=>x.v)}]:[]),
 ...[...groups()].sort((a,b)=>cv?rank(a)-rank(b):0).filter(g=>g.a.length)
 ]
 function rank(g){return g.key==='Dados básicos'?0:work.includes(g.key)?1:2}
 const checked=previous?.checked||new Set()
 if(cv&&!previous)list.forEach((g,i)=>g.a.forEach((x,j)=>{if(work.includes(g.key)||g.key==='perfil'&&['role','about','skills'].includes(x.key)||g.key==='Dados básicos'&&['Nome completo','E-mail','Celular'].includes(x.key))checked.add(i+'-'+j)}))
 const order=previous?.order||list.map(g=>g.a.map((_,i)=>i))
 const model=previous?.model||'Marinho'
 modal(cv?'Criar currículo':'Gerar PDF',btn(cv?'Selecionar seções do dossiê':'Criar currículo por perfil',()=>documents(!cv),'repeat','wide soft')+
 (cv?select('style','Modelo de uma coluna',['Marinho','Clássico'],model)+'<p class="muted">Perfil ativo · '+esc(p.n)+'. Revise o conteúdo. Endereço e CIN ficam de fora por padrão.</p>':'<p>Marque seções ou abra a lista para selecionar itens.</p>')+
 list.map((g,i)=>`<div class="row" style="align-items:flex-start"><input type="checkbox" style="margin-top:13px" aria-label="${esc(g.n)}" id="all${i}"><details><summary>${esc(g.n)} ${sensitive(g)?'· pessoal ':''}<small id="count${i}"></small></summary><div id="set${i}"></div></details></div>`).join('')+
 '<div class="sticky">'+big('Pré-visualizar',preview,'eye')+'</div>')
 function sync(i){let n=order[i].filter(j=>checked.has(i+'-'+j)).length;$('count'+i).textContent=n+' / '+order[i].length;$('all'+i).checked=n===order[i].length;$('all'+i).indeterminate=n>0&&n<order[i].length}
 function draw(i){
 const g=list[i]
 $('set'+i).innerHTML=order[i].map((j,k)=>`<div class="row"><label class="check" style="flex:1"><input type="checkbox" data-key="${i}-${j}" ${checked.has(i+'-'+j)?'checked':''}>${esc(g.a[j].t)}</label>${cv&&g.a.length>1?btn('',()=>swap(i,k,k-1),'arrow-up','','Subir')+btn('',()=>swap(i,k,k+1),'arrow-down','','Descer'):''}</div>`).join('')
 $('set'+i).querySelectorAll('input').forEach(el=>el.onchange=()=>{checked[el.checked?'add':'delete'](el.dataset.key);sync(i)})
 sync(i);paint()
 }
 function swap(i,a,b){let arr=order[i];if(b<0||b>=arr.length)return;[arr[a],arr[b]]=[arr[b],arr[a]];draw(i)}
 list.forEach((g,i)=>{draw(i);$('all'+i).onchange=e=>{order[i].forEach(j=>checked[e.target.checked?'add':'delete'](i+'-'+j));draw(i)}})
 function preview(){
 if(!checked.size)return alert('Escolha pelo menos um item.')
 const style=sheet.querySelector('select')?.value||model,back=()=>documents(cv,{list,order,checked,model:style})
 const parts=[],contacts=[],lead=[];let name='',role=''
 list.forEach((g,i)=>{
 let rows=[]
 order[i].forEach(j=>{
 if(!checked.has(i+'-'+j))return
 const x=g.a[j]
 if(cv&&g.key==='Dados básicos'){if(x.key==='Nome completo')name=x.v;else contacts.push(x.v);return}
 if(cv&&g.key==='perfil'){if(x.key==='role')role=x.v;else lead.push(['h3',x.t],['p',x.v]);return}
 if(!cv||g.key==='Experiências'||!work.includes(g.key))rows.push(['b',x.t])
 rows.push(['p',x.v])
 })
 if(rows.length)parts.push(['h3',g.n],...rows)
 })
 const blocks=[['h2',name||(cv?'Currículo':'Dossiê profissional')],...(role?[['b',role]]:[]),...(contacts.length?[['p',contacts.join('  |  ')]]:[]),...lead,...parts]
 const file=filename(cv?(name+' '+(role||'Currículo')):'Dossiê profissional')
 function showPreview(){
 modal('Revisar conteúdo','<p class="muted">Confira os dados selecionados. A paginação pode variar por formato.</p><div class="paper '+(style==='Clássico'?'classic':'')+'">'+blocks.map(([tag,s])=>'<'+tag+'>'+esc(s)+'</'+tag+'>').join('')+'</div><div class="sticky row">'+big('PDF',()=>deliver(pdf(blocks,style),file+'.pdf',showPreview),'file-down')+big('Word',()=>deliver(word(blocks,style),file+'.docx',showPreview),'file-text','soft')+'</div>',back)
 }
 showPreview()
 }
}
function pdf(blocks,style){
 const doc=new jspdf.jsPDF({unit:'pt',format:'a4'}),classic=style==='Clássico'
 let y=54
 for(const [tag,t] of blocks){
 let size={h2:21,h3:14,b:11,p:11}[tag]
 doc.setFont(classic?'times':'helvetica',tag==='p'?'normal':'bold');doc.setFontSize(size)
 doc.setTextColor(...(classic?[20,20,20]:tag==='h3'?[5,102,97]:[23,45,64]))
 if(tag==='h3')y+=9
 const lines=doc.splitTextToSize(String(t).replace(/[–—]/g,'-').replace(/[\u201C\u201D]/g,'"').replace(/[\u2018\u2019]/g,"'"),491)
 if(y>790-(tag==='h3'?44:tag==='b'?24:0)){doc.addPage();y=54}
 for(const line of lines){if(y>790){doc.addPage();y=54}doc.text(line,52,y);y+=size*1.36}
 y+=tag==='b'?3:6
 }
 return doc.output('blob')
}
function word(blocks,style){
 const classic=style==='Clássico',font=classic?'Times New Roman':'Arial',z={}
 const put=(n,s)=>z[n]=fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s)
 put('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
 put('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
 put('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+blocks.map(([tag,t])=>`<w:p><w:pPr>${tag==='p'?'':'<w:keepNext/>'}<w:spacing w:after="110" w:before="${tag==='h3'?160:0}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>${tag==='p'?'':'<w:b/>'}<w:color w:val="${classic?'171717':tag==='h3'?'07675F':'172E44'}"/><w:sz w:val="${tag==='h2'?42:tag==='h3'?28:22}"/></w:rPr><w:t xml:space="preserve">${esc(t).replace(/[\x00-\x08\x0b-\x1f]/g,'').replace(/\n/g,'</w:t><w:br/><w:t xml:space="preserve">')}</w:t></w:r></w:p>`).join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="990" w:right="1040" w:bottom="990" w:left="1040"/></w:sectPr></w:body></w:document>')
 return new Blob([fflate.zipSync(z)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
let offlineStatus='Preparando o modo offline',registration
async function updateApp(){
 if(!registration){toast(offlineStatus);return}
 await registration.update()
 toast('Verificação concluída. Reabra o app para atualizar.')
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(reg=>{registration=reg;return navigator.serviceWorker.ready}).then(()=>{offlineStatus='Disponível offline';if(D&&view==='more')render()}).catch(()=>offlineStatus='Offline indisponível neste navegador')
}else offlineStatus='Offline indisponível neste navegador'
init().catch(e=>{main.innerHTML='<h2>Não foi possível abrir os dados</h2><p>'+esc(e.message)+'</p><p>Verifique a conexão e o espaço disponível. Não limpe os dados do navegador.</p>'+big('Tentar novamente',()=>location.reload(),'refresh-cw');paint()})
})()

