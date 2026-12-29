// Las órdenes y los informes son independientes. El navegador nunca decide la histéresis.
(()=>{
const defaults={low:1080,returnFan:1100,returnLight:1100,high:1270,fan:65,light:50};
const modes={stop:'Parado',auto:'Automático',web:'Manual · Panel',pots:'Manual Placa'};
const sliders=[$('fan-level'),$('foco-level')];
const manual=r=>r && ['pots','web'].includes(r.mode);
const text=(id,value)=>$(id).textContent=value;
const sessionDefault='https://hermes-scada.gmarquina292.workers.dev';
let host='',secret='',session=0,timer,remote=null,received=0,connected=false,busy=false,dirty=false,edit=false,waiting=false;
let next='auto';
let history=[],cursor=0,version=0,loading=false,epoch=0,lastRev=-1;
$('api-url').value=sessionDefault;
try{localStorage.removeItem('ctl-key');}catch{}
const fresh=()=>connected && remote?.rep && remote.age+Date.now()-received<10000 ? remote.rep:null;
const msg=s=>text('params-msg',s);
const warn=s=>{text('limits-alert',s);$('limits-alert').hidden=!s;};
// 8 · Avisos según los umbrales guardados en la placa.
function alarms(r){
  const v=r?.sensor?r.voltaje:null;
  const pico=v!==null&&v>r.cfg.high/10, caida=v!==null&&v<=r.cfg.low/10;
  $('alarms').hidden=!(pico||caida);
  if($('alarms').hidden){$('alarms').innerHTML='';return;}
  const html=`<strong>¡${pico?'Pico':'Caída'} de voltaje detectad${pico?'o':'a'}!</strong><p>Medido: ${v.toFixed(1)} V · Umbral ${pico?'máximo':'mínimo'}: ${((pico?r.cfg.high:r.cfg.low)/10).toFixed(1)} V</p><div class="inner-box">Es necesario ajustar ${pico?'el foco al '+r.cfg.light:'la velocidad al '+r.cfg.fan} %</div>`;
  if($('alarms').innerHTML!==html)$('alarms').innerHTML=html;
}
const interval=()=>Number($('refresh-rate').value);
// Vinculación directa desde GitHub Pages. El acceso USB es temporal y requiere
// que el operador seleccione el puerto. No se guarda ni se presenta el código.
const usbDisponible=!!(window.isSecureContext && navigator.serial?.requestPort);
let tareaUSB=null, fallo=false;
function mensajeUSB(m,err=false){
  fallo=err;
  text('pair-feedback',m);
  $('pair-feedback').style.color=err?'#ffbc70':'';
}
function estadoUSB(){
  const activo=fresh(), v21=connected&&remote?.version==='2.1';
  const reciente=remote?.rep&&remote.age+Date.now()-received<15000;
  const listo=v21&&usbDisponible&&!reciente&&!tareaUSB;
  $('new-pair').disabled=!listo;
  $('cancel-usb').hidden=!tareaUSB;
  $('new-pair').hidden=!!activo&&v21;
  $('new-pair').textContent=tareaUSB?'Conectando…':'Vincular por USB';
  $('usb-help').hidden=!!activo&&v21;
  $('usb-live').hidden=!activo||!v21;
  const label=!secret?'SIN SESIÓN':!connected?'SIN CONEXIÓN':!v21?'REVISAR WORKER':
    activo?'VINCULADO':tareaUSB?'EN PROCESO':remote.paired?'SIN REPORTE':'SIN VINCULAR';
  text('bind-state',label);
  $('bind-state').className='pill '+(activo&&v21?'online':'warning');
  if(activo&&v21){
    text('usb-voltage',activo.sensor?activo.voltaje.toFixed(1)+' V':'Sin lectura');
    mensajeUSB(activo.sensor?'El ESP32 transmite por WiFi. Puedes cerrar el navegador y retirar el USB si la placa tiene alimentación independiente.':'Enlace confirmado. Revisa el PZEM antes de operar.');
    return;
  }
  if(!secret)mensajeUSB('Inicia sesión como operador para conectar el equipo.');
  else if(!connected&&!tareaUSB)mensajeUSB('Esperando al servidor HERMES…');
  else if(connected&&!v21)mensajeUSB('El servidor debe ejecutar HERMES 2.1.',true);
  else if(!usbDisponible)mensajeUSB('Para el primer enlace, abre HERMES en Chrome o Edge en la computadora conectada por USB.',true);
  else if(!tareaUSB&&!fallo)mensajeUSB(reciente?'Esperando un reporte reciente…':remote?.paired?
    'Vínculo guardado. Revisa la alimentación, el WiFi y el acceso a Internet. Si es la misma placa, espera que se reconecte.':
    'Todo listo. Selecciona el puerto del ESP32 para comenzar.');
}
function cancelarUSB(){
  const t=tareaUSB;
  if(!t)return;
  t.abortada=true;
  if(t.reader)t.reader.cancel().catch(()=>{});
}
function cerrarUSB(){
  cancelarUSB();tareaUSB=null;fallo=false;
}
window.addEventListener('pagehide',cancelarUSB);
function comprobar(t){
  if(t.abortada||tareaUSB!==t||!secret||t.sesion!==session)throw Error('Conexión USB cancelada.');
}
async function leerUSB(t){
  const reader=t.puerto.readable.getReader();
  t.reader=reader;
  const decoder=new TextDecoder();
  let bloque='', permitido=false, reposo=false, ultimo='Sin mensajes del ESP32';
  const reloj=setTimeout(()=>{t.limite=true;reader.cancel().catch(()=>{});},120000);
  try{
    while(true){
      comprobar(t);
      if(fresh())return false;
      const {done,value}=await reader.read();
      comprobar(t);
      if(done)break;
      bloque=(bloque+decoder.decode(value,{stream:true})).slice(-4096);
      const lines=bloque.split(/\r?\n/);
      bloque=lines.pop();
      for(const line of lines){
        const l=line.trim();
        if(l)ultimo=l;
        if(l.includes('Portal HERMES-Setup disponible'))throw Error('La placa abrió HERMES-Setup. Conéctate desde tu celular y guarda tu red en 192.168.4.1. Luego vuelve a pulsar Vincular por USB.');
        if(l.startsWith('WiFi motivo ')){permitido=false;reposo=false;}
        if(l.startsWith('Fallo de red o TLS:')||/^HTTP [45]\d\d:/.test(l))mensajeUSB(l,true);
        if(l.startsWith('WiFi motivo '))mensajeUSB('La placa intenta conectarse al WiFi. Si aparece HERMES-Setup, configura tu red de 2,4 GHz desde el celular.');
        if(l.startsWith('WiFi conectado. IP obtenida')||l.startsWith('WiFi configurado. IP obtenida'))mensajeUSB('WiFi conectado. Esperando que la placa contacte con el servidor…');
        if(l.startsWith('Sincronizando hora'))mensajeUSB('El ESP32 está sincronizando su reloj. Si se demora, comprueba Internet y NTP.');
        if(l.startsWith('HTTP 201 / Medicion guardada')||l.startsWith('HTTP 200 / En linea'))return false;
        if(l.startsWith('WiFi conectado. Pendiente el comando de HERMES 2.1.')||
           l.startsWith('WiFi conectado. Falta vincular. En HERMES > Configuracion'))permitido=true;
        if(/^V=\S+ modo=(auto|web|pots) /.test(l))throw Error('La placa está en funcionamiento. Detén las salidas antes de vincular.');
        if(/^V=\S+ modo=stop consigna=0\/0 pines=0\/0 ZC=[01] enlace=0$/.test(l))reposo=true;
      }
      if(permitido&&reposo)return true;
    }
    if(t.limite)throw Error('Tiempo agotado (120 s). '+(permitido?'Autorización pendiente: falta confirmar reposo. ':reposo?'Placa en reposo: falta respuesta de autorización del Worker. ':'Falta detectar la placa. ')+'Último mensaje: '+ultimo);
    throw Error('Se cerró el puerto. Comprueba el cable USB.');
  }finally{
    clearTimeout(reloj);
    reader.releaseLock();t.reader=null;
  }
}
async function soltar(t){
  if(t.abierto){
    t.abierto=false;
    try{await t.puerto.close();}catch{}
  }
}
async function conectarUSB(){
  if(tareaUSB||!connected||!usbDisponible||!secret||fresh()||remote?.version!=='2.1')return;
  if(remote.paired&&!confirm('Hay una placa vinculada sin datos recientes. Si conectas otra, la anterior perderá el acceso. ¿Continuar?'))return;
  const t={sesion:session,abortada:false,abierto:false};
  tareaUSB=t;estadoUSB();
  try{
    mensajeUSB('Selecciona el puerto del ESP32 en la ventana del navegador.');
    t.puerto=await navigator.serial.requestPort();
    comprobar(t);
    await t.puerto.open({baudRate:115200});
    t.abierto=true;comprobar(t);
    mensajeUSB('Puerto abierto. Comprobando que la placa tenga WiFi y esté en reposo…');
    const falta=await leerUSB(t);
    comprobar(t);
    if(falta&&!fresh()){
      mensajeUSB('Placa detectada. Autorizando la conexión…');
      const resp=await request('/api/codigo',{confirmar:true});
      comprobar(t);
      if(!/^[a-f0-9]{32}$/.test(resp.codigo)||resp.segundos!==300)throw Error('El Worker no devolvió una autorización válida.');
      if(!fresh()){
        const w=t.puerto.writable.getWriter();
        try{
          await w.write(new TextEncoder().encode('VINCULAR '+resp.codigo+'\n'));
        }finally{w.releaseLock();}
      }
    }
    comprobar(t);
    mensajeUSB('Verificando la llegada de datos por WiFi…');
    // Mantener el puerto abierto hasta que el Worker confirme el reporte.
    // Así no se reinicia una placa con DTR justo después de enviar.
    for(let n=0;n<45;n++){
      comprobar(t);
      if(fresh())break;
      await new Promise(resolve=>setTimeout(resolve,1400));
      comprobar(t);
      if(!fresh()&&!document.hidden)await poll();
    }
    comprobar(t);
    if(!fresh())throw Error('Sin reporte confirmado. Comprueba Internet en la placa y espera unos segundos antes de reintentar.');
    mensajeUSB('Vínculo confirmado por HERMES.');
  }catch(e){
    if(tareaUSB===t&&session===t.sesion){
      const msg=t.abortada||e.name==='NotFoundError'?'Selección cancelada. Puedes volver a intentar.':
        e.name==='NetworkError'||e.name==='InvalidStateError'?'Puerto no disponible. Cierra Arduino IDE y cualquier otra aplicación que use el puerto USB.':
        e.name==='SecurityError'?'El navegador denegó el acceso USB. Revisa los permisos del sitio.':
        e.name==='TypeError'?'Revisa el cable USB y el acceso a Internet del panel.':e.message;
      mensajeUSB(msg,true);
    }
  }finally{
    await soltar(t);
    if(tareaUSB===t){tareaUSB=null;estadoUSB();}
  }
}
$('new-pair').onclick=conectarUSB;
$('cancel-usb').onclick=cancelarUSB;
setInterval(estadoUSB,1000);
function populate(cfg){
  for(const k of Object.keys(defaults))$(k).value=cfg[k]/(['fan','light'].includes(k)?1:10);
  dirty=false;
}
function config(){
  const cfg={};
  for(const k of Object.keys(defaults))cfg[k]=Math.round($(k).valueAsNumber*(['fan','light'].includes(k)?1:10));
  if(!$('limits').reportValidity())throw Error('Revisa los campos marcados.');
  const bad=!(cfg.low<cfg.returnFan)?'«Apaga» del ventilador debe ser mayor que su «Enciende».':
    !(cfg.returnFan<=cfg.returnLight)?'«Apaga» del foco no puede ser menor que «Apaga» del ventilador.':
    !(cfg.returnLight<cfg.high)?'«Enciende» del foco debe ser mayor que su «Apaga».':'';
  if(bad)throw Error(bad);
  return cfg;
}
async function request(path,data){
  const prior=session;
  const headers={'x-control-key':secret};
  if(data)headers['Content-Type']='application/json';
  const r=await fetch(host+path,{method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,headers,
    cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(8000)});
  const result=await r.json().catch(()=>({error:'Revisa la URL del Worker HERMES 2'}));
  if(prior!==session)throw Error('Sesión finalizada');
  if(!r.ok||result.error)throw Error(result.error||'HTTP '+r.status);
  return result;
}
function draw(){
  const r=fresh(), c=remote?.cmd, same=!!(r&&c&&c.boot===r.boot);
  waiting=!!(same && r.rev<c.rev && (c.mode==='stop'||remote.elapsed+Date.now()-received<15000));
  const locked=!r||!r.sensor||r.fault||waiting||busy;
  const view=r&&r.mode!=='stop'?r.mode:next;
  const running=!!remote?.rep&&remote.rep.mode!=='stop';
  $('diagram').dataset.view=view;
  text('actual',!r?'Sin enlace':r.mode==='stop'?'Salidas apagadas · '+modes[next]:modes[r.mode]);
  text('clock',shortStamp(Date.now()));
  text('scada-v',r?.sensor?r.voltaje.toFixed(2)+' V':'—');
  text('scada-event',!r?'Sin informe':r.fault?'Bloqueo local':!r.sensor?'Error de PZEM':r.mode==='stop'?'En reposo':
    r.event===-1?'Subtensión':r.event===1?'Sobretensión':'Dentro de banda');
  $('scada-event').className='pill '+(r?.sensor&&!r.fault&&!r.event?'online':'warning');
  text('ack',busy?'Enviando…':!r?'Sin confirmación':waiting?'Orden '+c.rev+' pendiente':
    same&&r.rev<c.rev?'Orden vencida':same&&r.rev===c.rev&&c.mode!==r.mode?'Modo anterior finalizado o rechazado':
    'ESP32 · revisión '+r.rev+' confirmada');
  document.querySelectorAll('[data-mode]').forEach(b=>{
    b.disabled=locked; b.classList.toggle('selected',view===b.dataset.mode);
    b.setAttribute('aria-pressed',String(view===b.dataset.mode));
  });
  text('stop',running?'■ Parar salidas':'▶ Encender salidas');
  $('stop').classList.toggle('power-on',!running);
  $('stop').disabled=running?!secret||busy:locked;
  const placa=view==='pots';
  if(placa&&dirty&&r){populate(r.cfg);msg('Cambios no guardados descartados.');}
  $('limits').querySelectorAll('input,#reset').forEach(e=>e.disabled=placa);
  $('save').disabled=locked||placa;
  $('placa-info').hidden=!placa;
  text('placa-info','Ajustado por el operador · Ventilador '+(r?r.potFan+' %':'—')+' · Foco '+(r?r.potLight+' %':'—'));
  alarms(r);
  $('apply').disabled=locked||r?.mode!=='web';
  $('web-box').hidden=r?.mode!=='web';
  text('mode-banner',!secret?'Abre Configuración e inicia sesión con tu clave de operador.':
    !r?'Sin reporte reciente. Revisa el WiFi y el vínculo de la placa en Configuración.':
    r.fault?'Bloqueo local. Revisa la placa antes de reiniciar.':!r.sensor?'PZEM sin lectura válida. Salidas en cero. Selecciona el modo tras recuperar la lectura.':
    r.mode==='stop'?'Selecciona un modo. Para probar los umbrales sin carga, deja deshabilitadas las salidas físicas.':
    r.mode==='auto'?'Potenciómetros ignorados. Ante una caída se solicita '+r.cfg.fan+' % y ante una subida '+r.cfg.light+' %.':
    (r.mode==='pots'?'Lleva cada mando a cero y después gíralo.':'Ajusta los deslizadores y pulsa Enviar niveles.')+
    ' Prueba restante ≈ '+r.seconds+' s.');
  for(const [id,k,i] of [['fan','fan',0],['foco','light',1]]){
    const s=sliders[i],p=r?.[k],pin=r?.[k+'Pin'],pot=i?r?.potLight:r?.potFan,ready=i?r?.readyLight:r?.readyFan;
    s.disabled=locked||r?.mode!=='web';
    if(!edit||r?.mode!=='web')s.value=p??0;
    s.style.setProperty('--p',s.value+'%');
    text(id+'-pct',r?p+' %':'—');
    $('dev-'+id).classList.toggle('on',pin>0);
    const io=!r?'Sin informe':!r[k+'OK']?'Salida deshabilitada o no disponible':i&&!r.zc?'Sin sincronismo ZC':p>0&&!pin?'Bloqueado por límite de la salida':'Señal de mando · '+pin+' %';
    text(id+'-label',io);
    text(id+'-io',r?'Consigna '+p+' %  ·  Potenciómetro '+pot+' %  ·  '+(r.mode==='pots'?ready?'Habilitado':'Gira a cero':'Ignorado'):'Esperando al ESP32');
  }
  $('dev-fan').style.setProperty('--speed',70/Math.max(1,r?.fanPin||0)+'s');
  text('draft','A enviar · ventilador '+sliders[0].value+' % · foco '+sliders[1].value+' %');
  window.hermes.diagram(r);
}
function dashboard(){
  const r=fresh(),d=r?.sensor?normalize({...r,fecha_hora:remote.seen}):null;
  setMetrics(d);window.hermes.update(d,'real');
  text('esp-status',!r?'Sin datos recientes':r.sensor?'Con datos':'Error de PZEM');
  $('esp-status').className=d?'green':'state-demo';
  text('api-status',connected?'Conectada':'Sin enlace');
  text('connection-pill',!secret?'SIN SESIÓN':!connected?'SIN CONEXIÓN':!r?'ESP32 AUSENTE':r.sensor?'● EN LÍNEA':'FALLO PZEM');
  $('connection-pill').className='pill '+(d?'online':'warning');
  text('footer-mode',connected?'HERMES 2.3 · Cloudflare D1':'Sin enlace');
  draw();estadoUSB();
}
const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const SPAN={'5m':5,'10m':10,'30m':30,'1h':60,'24h':1440};
const cal={y:null,m:null,d:null};
let live=[],liveSeeded=false;
function resetHistory(){
  version++;history=[];cursor=0;loading=false;refreshChart(state.history,[],true);text('hist-count','Sin lecturas');
}
function drawCal(){
  const now=new Date(), {y,m,d}=cal;
  document.querySelectorAll('[data-year]').forEach(b=>b.classList.toggle('selected',+b.dataset.year===y));
  $('cal-months').hidden=y===null;
  $('cal-months').innerHTML=y===null?'':MESES.map((n,i)=>`<button data-month="${i}" class="${i===m?'selected':''}" ${new Date(y,i,1)>now?'disabled':''}>${n}</button>`).join('');
  $('cal-days').hidden=m===null;
  if(m!==null){
    const first=(new Date(y,m,1).getDay()+6)%7, total=new Date(y,m+1,0).getDate();
    $('cal-days').innerHTML=['Lu','Ma','Mi','Ju','Vi','Sá','Do'].map(n=>`<span>${n}</span>`).join('')+'<i></i>'.repeat(first)+
      Array.from({length:total},(_,i)=>`<button data-day="${i+1}" class="${i+1===d?'selected':''}" ${new Date(y,m,i+1)>now?'disabled':''}>${i+1}</button>`).join('');
  }
  $('cal-ranges').hidden=d===null;
  document.querySelectorAll('[data-range]').forEach(b=>b.classList.toggle('selected',b.dataset.range===state.range));
  text('cal-msg',y===null?'Selecciona un año.':new Date(y,0,1)>now?'Ese año aún no comienza: no hay mediciones.':
    m===null?'Selecciona un mes.':d===null?'Selecciona un día.':`${d} de ${MESES[m].toLowerCase()} de ${y}: se muestra el último tramo registrado del día.`);
}
$('cal').onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const k=b.dataset;
  if(k.year){cal.y=+k.year;cal.m=cal.d=null;}
  else if(k.month){cal.m=+k.month;cal.d=null;}
  else if(k.day){cal.d=+k.day;state.range='10m';}
  else state.range=k.range;
  resetHistory();drawCal();updateHistory();
};
async function readRows(from,to,stopAt){
  const all=[];
  for(let page=0;page<24 && to>=from;page++){
    const qs=new URLSearchParams({desde:new Date(from).toISOString(),hasta:new Date(to).toISOString()});
    const rows=(await request('/api/mediciones?'+qs)).mediciones;
    all.push(...rows);
    if(rows.length<4000||(stopAt&&stopAt(all)))break;
    to=Date.parse(rows.at(-1).fecha_hora)-1;
  }
  return all.filter(r=>Number.isFinite(r.voltaje)&&Number.isFinite(r.corriente));
}
// Histórico: día elegido en el calendario. La ventana termina en el último registro de ese día.
async function updateHistory(){
  if(!connected||loading||cal.d===null)return;
  const dayStart=new Date(cal.y,cal.m,cal.d).getTime(), dayEnd=new Date(cal.y,cal.m,cal.d+1).getTime()-1;
  const span=SPAN[state.range]*60000, end=Math.min(dayEnd,Math.max(Date.now(),remote?.seen||0));
  if(cursor>=end)return;
  const v=version;loading=true;
  try{
    const from=cursor?cursor+1:dayStart;
    const rows=await readRows(from,end,all=>Date.parse(all.at(-1).fecha_hora)<Date.parse(all[0].fecha_hora)-span);
    if(v!==version)return;
    history=history.concat(rows.reverse().map(normalize));
    if(history.length){
      const last=Date.parse(history.at(-1).timestamp);
      history=history.filter(r=>Date.parse(r.timestamp)>=last-span);
    }
    cursor=history.length||end===dayEnd?end:0;refreshChart(state.history,history,true);
    text('hist-count',history.length?history.length+' registros · hasta '+stamp(history.at(-1).timestamp):'Sin registros ese día');
  }catch(e){if(v===version)text('hist-count','Histórico sin actualizar · '+e.message);}
  finally{if(v===version)loading=false;}
}
// La gráfica de Inicio sigue en vivo (10 min), sin importar la fecha consultada.
async function updateOverview(){
  if(!connected||!remote?.seen)return;
  const id=session, start=remote.seen-600000;
  try{
    const from=liveSeeded?Math.max(start,Date.parse(live.at(-1)?.timestamp||0)+1):start;
    const rows=await readRows(from,remote.seen);
    if(id!==session)return;
    liveSeeded=true;
    live=live.filter(r=>Date.parse(r.timestamp)>=start).concat(rows.reverse().map(normalize));
    refreshChart(state.overview,live,false);
  }catch{}
}
async function poll(){
  clearTimeout(timer);
  if(!secret||document.hidden)return;
  const id=session,n=++epoch;
  try{
    const st=await request('/api/estado');
    if(session!==id||epoch!==n)return;
    if(!Number.isInteger(st.rev)||!('rep' in st))throw Error('Esta API no corresponde a HERMES 2.');
    const changed=remote?.rep?.boot!==st.rep?.boot;
    remote=st;received=Date.now();connected=true;
    const r=fresh();
    if(r&&(changed||lastRev!==r.rev)){
      if(!dirty)populate(r.cfg);
      edit=false;lastRev=r.rev;
      if(!dirty)msg('Ajustes leídos de la placa · revisión '+r.rev);
    }
    $('notice').hidden=true;
    text('settings-result','Worker conectado. '+(r?'Reporte del ESP32 recibido.':'A la espera del ESP32.'));
    dashboard();updateHistory();updateOverview();
  }catch(e){
    if(id!==session||n!==epoch)return;
    connected=false;dashboard();
    $('notice').hidden=false;text('notice','No se pudo consultar el equipo. '+e.message);
    text('settings-result',e.message);
  }finally{if(id===session&&n===epoch)timer=setTimeout(poll,interval());}
}
async function send(mode,kind){
  const r=mode==='stop'?remote?.rep:fresh(),id=session;
  if(!r||busy)return;
  try{
    if(kind==='save'&&r.mode==='web'&&edit)throw Error('Pulsa Descartar niveles antes de guardar umbrales.');
    if(kind!=='save'&&mode!=='stop'&&dirty)throw Error('Guarda los umbrales antes de cambiar de modo.');
    if(mode==='auto'&&manual(r)&&edit)throw Error('Envía primero los niveles manuales y espera la confirmación.');
    const cfg=kind==='save'?config():r.cfg;
    const b={mode,cfg,base:remote.rev,boot:r.boot,fan:0,light:0};
    if(mode==='web'&&r.mode==='web'){
      b.fan=kind==='levels'?+sliders[0].value:r.fan;
      b.light=kind==='levels'?+sliders[1].value:r.light;
    }
    warn('');busy=true;draw();
    const answer=await request('/api/orden',b);
    if(id!==session)return;
    if(kind==='save')dirty=false;
    edit=false;remote.cmd={...b,rev:answer.rev};remote.rev=answer.rev;remote.elapsed=0;
    msg('Orden '+answer.rev+' registrada. Esperando confirmación de la placa.');
    epoch++;clearTimeout(timer);timer=setTimeout(poll,900);
  }catch(e){if(id===session){msg('No se envió.');warn('No se envió: '+e.message);}}
  finally{if(id===session){busy=false;draw();}}
}
function closeSession(){
  cerrarUSB();
  session++;epoch++;secret='';remote=null;connected=busy=edit=dirty=waiting=false;lastRev=-1;
  clearTimeout(timer);$('key').value='';populate(defaults);resetHistory();live=[];liveSeeded=false;refreshChart(state.overview,[],false);window.hermes.clear();dashboard();
  $('notice').hidden=false;text('notice','Abre Configuración para iniciar sesión.');
  text('settings-result','Sesión cerrada. Cerrar sesión no detiene el control automático.');
}
$('connect').onsubmit=e=>{
  e.preventDefault();
  try{
    const url=new URL($('api-url').value.trim()),pass=$('key').value.trim();
    if(url.origin!==sessionDefault||url.protocol!=='https:'||url.pathname!=='/'||url.username||url.password||url.search||url.hash||pass.length<32)throw Error('Revisa la dirección HTTPS sin ruta y la clave.');
    closeSession();secret=pass;host=url.origin;

    text('settings-result','Verificando enlace…');poll();
  }catch(e){text('settings-result',e.message);}
};
$('logout').onclick=closeSession;
$('refresh-rate').onchange=poll;
$('limits').oninput=()=>{warn('');dirty=true;msg('Cambios sin guardar');};
$('reset').onclick=()=>{populate(defaults);dirty=true;msg('Valores iniciales cargados. Pulsa Guardar para aplicarlos.');};
$('limits').onsubmit=e=>{e.preventDefault();if(fresh())send(fresh().mode,'save');};
$('discard').onclick=()=>{edit=false;draw();};
$('apply').onclick=()=>send('web','levels');
$('stop').onclick=()=>send(remote?.rep&&remote.rep.mode!=='stop'?'stop':next);
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
  // Elegir un modo nunca energiza: si hay salidas activas, primero se paran.
  const running=remote?.rep&&remote.rep.mode!=='stop';
  if(busy||(running&&remote.rep.mode===b.dataset.mode))return;
  next=b.dataset.mode;
  if(running)send('stop');else draw();
};
for(const s of sliders)s.oninput=()=>{edit=true;draw();};
drawCal();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){dashboard();poll();}});
setInterval(()=>{text('clock',shortStamp(Date.now()));if(!fresh()&&$('actual').textContent!=='Sin enlace')dashboard();},1000);
dashboard();
})();
