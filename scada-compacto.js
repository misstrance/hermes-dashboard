/* HERMES 2.3 | Diagrama SCADA compacto; usa el control y los informes existentes. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const page = $('page-scada'), diagram = $('diagram');
  if (!page || !diagram || !window.hermes || typeof window.hermes.diagram !== 'function') return;
  if (page.classList.contains('scada-compact')) return;
  const original = window.hermes.diagram.bind(window.hermes);
  const wrap = diagram.closest('.diagram-scroll'), card = wrap?.parentElement, limits = $('limits');
  if (!wrap || !card || !limits || !$('fan-level') || !$('foco-level') || !$('apply') || !$('discard')) return;

  // Mímico vectorial propio, completado a partir del estilo de referencia.
  diagram.setAttribute('viewBox','0 0 1120 570');
  diagram.setAttribute('preserveAspectRatio','xMidYMid meet');
  diagram.classList.add('hermes-mimic-vector');
  diagram.innerHTML = `<defs>
  <pattern id="hv-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#dbe5ec" stroke-width="1"/></pattern>
  <linearGradient id="hv-bg" x2="0" y2="1"><stop stop-color="#f8fafc"/><stop offset="1" stop-color="#edf3f7"/></linearGradient>
  <linearGradient id="hv-outer" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#415569"/><stop offset=".52" stop-color="#26374a"/><stop offset="1" stop-color="#182635"/></linearGradient>
  <linearGradient id="hv-plate" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#dce5ed"/></linearGradient>
  <linearGradient id="hv-pcb" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2480ac"/><stop offset=".6" stop-color="#14638c"/><stop offset="1" stop-color="#0e425e"/></linearGradient>
  <linearGradient id="hv-chip" x2="1" y2="1"><stop stop-color="#e8eef3"/><stop offset=".4" stop-color="#b9c7d5"/><stop offset="1" stop-color="#8191a3"/></linearGradient>
  <linearGradient id="hv-red" x2="0" y2="1"><stop stop-color="#f06b69"/><stop offset=".5" stop-color="#d92e3e"/><stop offset="1" stop-color="#a8152c"/></linearGradient>
  <linearGradient id="hv-knob" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5c7187"/><stop offset=".7" stop-color="#28384d"/><stop offset="1" stop-color="#172332"/></linearGradient>
  <linearGradient id="hv-blade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c3d0dc"/><stop offset=".5" stop-color="#8194a8"/><stop offset="1" stop-color="#475b70"/></linearGradient>
  <radialGradient id="hv-lamp-on"><stop offset="0" stop-color="#fff7aa"/><stop offset=".48" stop-color="#ffd878" stop-opacity=".85"/><stop offset="1" stop-color="#ffc74e" stop-opacity="0"/></radialGradient>
  <radialGradient id="hv-pilot-on"><stop stop-color="#78f4a9"/><stop offset=".7" stop-color="#2abf69"/><stop offset="1" stop-color="#11934c"/></radialGradient>
  <radialGradient id="hv-pilot-halo"><stop stop-color="#39d98a" stop-opacity=".65"/><stop offset="1" stop-color="#39d98a" stop-opacity="0"/></radialGradient>
  <filter id="hv-shadow" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#243247" flood-opacity=".2"/></filter>
</defs>
<rect width="1120" height="570" fill="url(#hv-bg)"/>
<rect width="1120" height="570" fill="url(#hv-grid)" opacity=".8"/>
<rect x=".5" y=".5" width="1119" height="569" rx="8" fill="none" stroke="#e0e8ee"/>
<g class="mimic-wires" aria-hidden="true">
<path d="M925 146H258V273H218V282" fill="none" stroke="#dc4b42" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round" class="hv-ac-wire"/>
<path d="M925 166H242V267H200V282" fill="none" stroke="#356fdb" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round" class="hv-ac-wire"/>
<path d="M925 146H258V273H218V282" fill="none" stroke="#ffe7a0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" class="hv-live-pulse"/>
<path d="M560 72V104" fill="none" stroke="#2baf72" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="hv-pilot-wire"/>
<path d="M270 185V257H283V282" fill="none" stroke="#354353" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" class=""/>
<path d="M281 185V248H296V282" fill="none" stroke="#6a7887" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" class=""/>
<path d="M345 303H500" fill="none" stroke="#df554e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="hv-data-wire"/>
<path d="M345 319H500" fill="none" stroke="#e5ab25" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="hv-data-wire"/>
<path d="M345 335H500" fill="none" stroke="#1fae87" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="hv-data-wire"/>
<path d="M345 351H500" fill="none" stroke="#576b83" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" class="hv-data-wire"/>
<path d="M601 325H785" fill="none" stroke="#149dd0" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" class="hv-fan-wire"/>
<path d="M601 351H680V473H813" fill="none" stroke="#eba22e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" class="hv-lamp-wire"/>
<path d="M245 459V415H488V370H500" fill="none" stroke="#218bb4" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" class="hv-pot-wire"/>
<path d="M385 459V433H475V386H500" fill="none" stroke="#8964d8" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" class="hv-pot-wire"/>
</g>
<g id="art-tc" class="mimic-component" transform="translate(258 150)"><rect x="-38" y="-32" width="76" height="65" rx="14" fill="url(#hv-outer)" stroke="#172635" stroke-width="2.5" filter="url(#hv-shadow)"/>
<rect x="-26" y="-24" width="52" height="47" rx="8" fill="#243345" stroke="#364c61"/>
<rect x="-17" y="-12" width="34" height="34" rx="5" fill="#edf1f6" stroke="#b2c0cd" stroke-width="1.4"/>
<path d="M-15-4H15" stroke="#dd4a48" stroke-width="5"/><path d="M-15 16H15" stroke="#376fd0" stroke-width="5"/>
<rect x="24" y="-18" width="13" height="26" rx="3" fill="#277cca" stroke="#164d91"/>
<circle cx="-28" cy="22" r="2.6" fill="#8294aa"/><circle cx="27" cy="22" r="2.6" fill="#8294aa"/>
<text x="0" y="-43" class="mimic-label">TC</text></g>
<g id="art-toma" class="mimic-component" transform="translate(560 151)"><rect x="-34" y="-49" width="68" height="102" rx="9" fill="url(#hv-plate)" stroke="#879bad" stroke-width="2" filter="url(#hv-shadow)"/>
<rect x="-28" y="-43" width="56" height="90" rx="6" fill="#f1f4f7" stroke="#c2ccd7"/><rect x="-23" y="-41" width="46" height="39" rx="10" fill="#fdfefe" stroke="#c4ced9" stroke-width="1.4"/><rect x="-10" y="-30" width="4" height="13" rx="1.8" fill="#243446"/><rect x="6" y="-30" width="4" height="13" rx="1.8" fill="#243446"/><circle cx="0" cy="-11" r="3.7" fill="#243446"/><rect x="-23" y="4" width="46" height="39" rx="10" fill="#fdfefe" stroke="#c4ced9" stroke-width="1.4"/><rect x="-10" y="15" width="4" height="13" rx="1.8" fill="#243446"/><rect x="6" y="15" width="4" height="13" rx="1.8" fill="#243446"/><circle cx="0" cy="34" r="3.7" fill="#243446"/><text x="0" y="73" class="mimic-label">Tomacorriente</text></g>
<g id="art-piloto" class="mimic-component" transform="translate(560 47)"><circle r="36" fill="url(#hv-pilot-halo)" class="hv-pilot-halo"/>
<circle r="23" fill="#283b47" stroke="#1c323b" stroke-width="2.4" filter="url(#hv-shadow)"/>
<circle r="18" class="hv-pilot-lens" fill="#82969e" stroke="#b3c5c8" stroke-width="1.1"/>
<ellipse cx="-5.5" cy="-6.5" rx="5" ry="4" fill="#fff" opacity=".64"/><text x="0" y="-28" class="mimic-label">Piloto</text></g>
<g id="art-sw" class="mimic-component" transform="translate(772 169)"><rect x="-43" y="-48" width="86" height="96" rx="10" fill="url(#hv-outer)" stroke="#1d2d3e" stroke-width="2.5" filter="url(#hv-shadow)"/>
<rect x="-29" y="-35" width="58" height="70" rx="7" fill="#172534" stroke="#566c80" stroke-width="1.2"/>
<path d="M-23-31H23L26 28Q26 33 21 33H-21Q-26 33-26 28Z" fill="url(#hv-red)" stroke="#851e2b" stroke-width="1.6"/>
<path d="M-23-30H23L24-11H-24Z" fill="#f68b80" opacity=".22"/>
<path d="M0-22V-10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<circle cx="0" cy="16" r="7" fill="none" stroke="#fff" stroke-width="2.6"/>
<text x="0" y="-58" class="mimic-label">Interruptor</text></g>
<g id="art-red" class="mimic-component" transform="translate(974 155)"><rect x="-49" y="-47" width="98" height="93" rx="11" fill="url(#hv-plate)" stroke="#b7c5d0" stroke-width="1.8" filter="url(#hv-shadow)"/>
<g stroke="#263c50" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
<path d="M-26 27L-6-30H6L26 27M-16-2H16M-28-15H28M-32 1H32M-19 7L16 20M19 7L-16 20"/>
<path d="M-28-15v6M28-15v6M-32 1v7M32 1v7" stroke-width="2.2"/>
</g><text x="0" y="65" class="mimic-label">Red eléctrica</text></g>
<g id="art-pzem" class="mimic-component" transform="translate(255 335)"><rect x="-90" y="-53" width="180" height="106" rx="9" fill="url(#hv-pcb)" stroke="#1e475b" stroke-width="2.4" filter="url(#hv-shadow)"/>
<rect x="-84" y="-47" width="168" height="94" rx="6" fill="none" stroke="#57a3c5" stroke-width="1" opacity=".6"/>
<g fill="none" stroke="#60a8c1" stroke-width="1.1" opacity=".5"><path d="M-54-24H-28V-37H12V-8H45M-54-2H-20V13H-3M-54 20H-34V36H12M30-35V-12H71M31 30H49V8H74"/></g>
<rect x="-79" y="-37" width="25" height="74" rx="4" fill="#297e53" stroke="#15503b" stroke-width="1.4"/>
<rect x="-74" y="-33" width="15" height="66" rx="2" fill="#63b07a"/>
<rect x="-20" y="-25" width="29" height="28" rx="3" fill="#173149" stroke="#11293b"/>
<rect x="18" y="-17" width="36" height="36" rx="3" fill="#152c41" stroke="#0b2333"/>
<rect x="-22" y="16" width="26" height="18" rx="2" fill="#18354b"/>
<circle cx="32" cy="-34" r="4" class="hv-pzem-led" fill="#78919c"/>
<rect x="68" y="-37" width="12" height="73" rx="3" fill="#183347" stroke="#0b283c"/>
<circle cx="-66" cy="-25" r="5" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M-69.1 -25h6.2" stroke="#53677a" stroke-width=".7"/><rect x="71" y="-28" width="6" height="6" rx="1" fill="#e8bf61"/><circle cx="-66" cy="-8" r="5" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M-69.1 -8h6.2" stroke="#53677a" stroke-width=".7"/><rect x="71" y="-11" width="6" height="6" rx="1" fill="#e8bf61"/><circle cx="-66" cy="9" r="5" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M-69.1 9h6.2" stroke="#53677a" stroke-width=".7"/><rect x="71" y="6" width="6" height="6" rx="1" fill="#e8bf61"/><circle cx="-66" cy="26" r="5" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M-69.1 26h6.2" stroke="#53677a" stroke-width=".7"/><rect x="71" y="23" width="6" height="6" rx="1" fill="#e8bf61"/><circle cx="-81" cy="-44" r="3.8" fill="#f6d775" stroke="#c89837" stroke-width=".8"/><circle cx="-81" cy="44" r="3.8" fill="#f6d775" stroke="#c89837" stroke-width=".8"/><circle cx="81" cy="-44" r="3.8" fill="#f6d775" stroke="#c89837" stroke-width=".8"/><circle cx="81" cy="44" r="3.8" fill="#f6d775" stroke="#c89837" stroke-width=".8"/><text x="0" y="77" class="mimic-label">PZEM-004T</text></g>
<g id="art-esp" class="mimic-component" transform="translate(550 343)"><rect x="-51" y="-83" width="102" height="166" rx="9" fill="url(#hv-outer)" stroke="#151f2b" stroke-width="2.4" filter="url(#hv-shadow)"/>
<rect x="-44" y="-77" width="88" height="154" rx="5" fill="#20303d" stroke="#405569" stroke-width=".8"/>
<rect x="-32" y="-58" width="64" height="79" rx="4" fill="url(#hv-chip)" stroke="#75899c" stroke-width="1.5"/>
<rect x="-28" y="-53" width="56" height="66" rx="2" fill="#dce4eb" stroke="#aebdca" stroke-width=".8"/>
<path d="M-28-68H-18V-75H-6V-68H7V-75H20V-68H31" fill="none" stroke="#cc9b39" stroke-width="2.6" stroke-linejoin="round"/>
<rect x="-18" y="37" width="29" height="20" rx="3" fill="#111f2b" stroke="#465969"/>
<rect x="-27" y="64" width="12" height="13" rx="2" fill="#bdcbd5"/><rect x="15" y="64" width="12" height="13" rx="2" fill="#bdcbd5"/>
<rect x="-16" y="75" width="32" height="12" rx="3" fill="#a8b7c5" stroke="#607589" stroke-width="1"/>
<rect x="-11" y="80" width="22" height="4.5" rx="1" fill="#415367"/>
<circle cx="20" cy="39" r="4.8" class="hv-esp-led" fill="#647889"/>
<circle cx="-41" cy="-65" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="-65" r="1.1" fill="#1f2b38"/><circle cx="41" cy="-65" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="-65" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="-52" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="-52" r="1.1" fill="#1f2b38"/><circle cx="41" cy="-52" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="-52" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="-39" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="-39" r="1.1" fill="#1f2b38"/><circle cx="41" cy="-39" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="-39" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="-26" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="-26" r="1.1" fill="#1f2b38"/><circle cx="41" cy="-26" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="-26" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="-13" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="-13" r="1.1" fill="#1f2b38"/><circle cx="41" cy="-13" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="-13" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="0" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="0" r="1.1" fill="#1f2b38"/><circle cx="41" cy="0" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="0" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="13" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="13" r="1.1" fill="#1f2b38"/><circle cx="41" cy="13" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="13" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="26" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="26" r="1.1" fill="#1f2b38"/><circle cx="41" cy="26" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="26" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="39" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="39" r="1.1" fill="#1f2b38"/><circle cx="41" cy="39" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="39" r="1.1" fill="#1f2b38"/><circle cx="-41" cy="52" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="-41" cy="52" r="1.1" fill="#1f2b38"/><circle cx="41" cy="52" r="3.3" fill="#e8ba47" stroke="#ac7827" stroke-width=".7"/><circle cx="41" cy="52" r="1.1" fill="#1f2b38"/><text x="0" y="103" class="mimic-label">ESP32</text><text x="0" y="121" class="mimic-value" id="w-esp">Sin datos</text></g>
<g id="art-fan" class="mimic-component" transform="translate(850 325)"><rect x="-65" y="-65" width="130" height="130" rx="11" fill="url(#hv-outer)" stroke="#1c394b" stroke-width="2.6" filter="url(#hv-shadow)"/>
<rect x="-59" y="-59" width="118" height="118" rx="8" fill="#46596c" stroke="#8198ab" stroke-width="1.2"/>
<circle r="53" fill="#eaf1f5" stroke="#182c3e" stroke-width="2"/>
<circle r="49" fill="#f8fafb" stroke="#bac9d6" stroke-width="1"/>
<g class="hv-rotor"><path d="M-1-10C-22-25-23-48-7-52C9-56 20-34 11-13L6-5Z" fill="url(#hv-blade)" stroke="#485d70" stroke-width="1.4" transform="rotate(0)"/><path d="M-1-10C-22-25-23-48-7-52C9-56 20-34 11-13L6-5Z" fill="url(#hv-blade)" stroke="#485d70" stroke-width="1.4" transform="rotate(72)"/><path d="M-1-10C-22-25-23-48-7-52C9-56 20-34 11-13L6-5Z" fill="url(#hv-blade)" stroke="#485d70" stroke-width="1.4" transform="rotate(144)"/><path d="M-1-10C-22-25-23-48-7-52C9-56 20-34 11-13L6-5Z" fill="url(#hv-blade)" stroke="#485d70" stroke-width="1.4" transform="rotate(216)"/><path d="M-1-10C-22-25-23-48-7-52C9-56 20-34 11-13L6-5Z" fill="url(#hv-blade)" stroke="#485d70" stroke-width="1.4" transform="rotate(288)"/><circle r="13" fill="#32475c" stroke="#aabdce" stroke-width="2"/><circle r="6" fill="#8ba3b7" stroke="#223b4f" stroke-width="1.5"/></g>
<rect x="-65" y="-65" width="130" height="130" rx="11" class="hv-fan-border" fill="none" stroke="#6a7f91" stroke-width="2.5"/><circle cx="-50" cy="-50" r="3.6" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M-52.232 -50h4.464" stroke="#53677a" stroke-width=".7"/><circle cx="-50" cy="50" r="3.6" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M-52.232 50h4.464" stroke="#53677a" stroke-width=".7"/><circle cx="50" cy="-50" r="3.6" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M47.768 -50h4.464" stroke="#53677a" stroke-width=".7"/><circle cx="50" cy="50" r="3.6" fill="#a4b3c3" stroke="#293b4c" stroke-width=".9"/><path d="M47.768 50h4.464" stroke="#53677a" stroke-width=".7"/><text x="0" y="-79" class="mimic-label">Ventilador</text><text x="0" y="86" class="mimic-value" id="w-fan">—</text></g>
<g id="art-foco" class="mimic-component" transform="translate(850 473)"><circle r="79" fill="url(#hv-lamp-on)" class="hv-bulb-halo"/>
<path d="M-31-2C-44-19-35-49-12-56C10-63 37-48 38-24C39-8 29 5 19 17L17 29H-17L-19 16C-23 8-28 4-31-2Z" class="hv-bulb-glass" fill="#f6f8fa" stroke="#738c9e" stroke-width="2.2" filter="url(#hv-shadow)"/>
<path d="M-22-40C-30-29-29-20-26-14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
<path d="M-9 29L-13-6L-5-20L0-13L6-20L12-6L9 29" fill="none" class="hv-filament" stroke="#b08a49" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="-18" y="28" width="36" height="10" rx="3" fill="#9aabba" stroke="#526678" stroke-width="1.5"/>
<path d="M-16 39H16V47L9 54H-9L-16 47Z" fill="url(#hv-chip)" stroke="#53697b" stroke-width="1.5"/>
<path d="M-15 41H15M-14 46H14" stroke="#5c7589" stroke-width="2.5"/>
<path d="M-8 54H8L5 58H-5Z" fill="#3e5365"/>
<text x="0" y="77" class="mimic-label">Foco</text><text x="65" y="31" class="mimic-value" id="w-foco">—</text></g>
<g id="art-potV" class="mimic-component" transform="translate(245 489)"><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(0)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(45)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(90)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(135)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(180)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(225)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(270)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(315)"/><circle r="29" fill="#293a4c" stroke="#152636" stroke-width="2.2" filter="url(#hv-shadow)"/>
<circle r="22" fill="url(#hv-knob)" stroke="#61768d" stroke-width="1.2"/>
<g class="hv-knob-needle"><path d="M0 0L0-19" stroke="#f1f5f8" stroke-width="3.4" stroke-linecap="round"/></g>
<circle r="8" fill="#edf3f7" stroke="#25394c" stroke-width="1.8"/><circle r="4" fill="#4b637a"/>
<text x="0" y="47" class="mimic-label mimic-pot-label">Pot. ventilador</text><text x="0" y="66" class="mimic-value" id="w-potV">—</text></g>
<g id="art-potF" class="mimic-component" transform="translate(385 489)"><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(0)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(45)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(90)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(135)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(180)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(225)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(270)"/><path d="M0 -36V-31" stroke="#8394a3" stroke-width="1.7" stroke-linecap="round" transform="rotate(315)"/><circle r="29" fill="#293a4c" stroke="#152636" stroke-width="2.2" filter="url(#hv-shadow)"/>
<circle r="22" fill="url(#hv-knob)" stroke="#61768d" stroke-width="1.2"/>
<g class="hv-knob-needle"><path d="M0 0L0-19" stroke="#f1f5f8" stroke-width="3.4" stroke-linecap="round"/></g>
<circle r="8" fill="#edf3f7" stroke="#25394c" stroke-width="1.8"/><circle r="4" fill="#4b637a"/>
<text x="0" y="47" class="mimic-label mimic-pot-label">Pot. foco</text><text x="0" y="66" class="mimic-value" id="w-potF">—</text></g>
<text x="420" y="286" class="mimic-wire-label">UART</text>
<text x="690" y="315" class="mimic-wire-label">PWM</text>
<text x="735" y="464" class="mimic-wire-label">Mando dimmer</text>
<g id="n-red" class="node mimic-hit" data-c="red" tabindex="0" role="button" aria-label="Red eléctrica"><rect x="919" y="103" width="110" height="122" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-sw" class="node mimic-hit" data-c="sw" tabindex="0" role="button" aria-label="Interruptor"><rect x="723" y="115" width="98" height="129" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-piloto" class="node mimic-hit" data-c="piloto" tabindex="0" role="button" aria-label="Piloto"><rect x="523" y="10" width="74" height="79" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-toma" class="node mimic-hit" data-c="toma" tabindex="0" role="button" aria-label="Tomacorriente"><rect x="507" y="95" width="106" height="134" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-tc" class="node mimic-hit" data-c="tc" tabindex="0" role="button" aria-label="TC"><rect x="214" y="98" width="89" height="88" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-pzem" class="node mimic-hit" data-c="pzem" tabindex="0" role="button" aria-label="PZEM-004T"><rect x="158" y="275" width="194" height="143" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-esp" class="node mimic-hit" data-c="esp" tabindex="0" role="button" aria-label="ESP32"><rect x="492" y="254" width="116" height="218" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-potV" class="node mimic-hit" data-c="potV" tabindex="0" role="button" aria-label="Potenciómetro del ventilador"><rect x="190" y="447" width="110" height="114" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-potF" class="node mimic-hit" data-c="potF" tabindex="0" role="button" aria-label="Potenciómetro del foco"><rect x="330" y="447" width="110" height="114" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-fan" class="node mimic-hit" data-c="fan" tabindex="0" role="button" aria-label="Ventilador"><rect x="777" y="238" width="146" height="181" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>
<g id="n-foco" class="node mimic-hit" data-c="foco" tabindex="0" role="button" aria-label="Foco"><rect x="800" y="412" width="125" height="143" rx="11" class="mimic-hitbox" fill="transparent" stroke="none"/></g>`;

  const names = {red:'Red eléctrica', sw:'Interruptor', piloto:'Piloto', toma:'Tomacorriente',
    tc:'TC', pzem:'PZEM-004T', esp:'ESP32', potV:'Potenciómetro · ventilador',
    potF:'Potenciómetro · foco', fan:'Control ventilador', foco:'Control foco'};
  const modes = {auto:'Automático', pots:'Manual Placa', web:'Manual · Panel', stop:'Parado'};
  let report = null, current = null, localDraft = false, previousFocus = null;
  // Reordenar sin destruir nodos ni listeners del SCADA original.
  page.classList.add('scada-compact');
  card.classList.add('scada-diagram-card');
  card.querySelector('.scada-title')?.classList.add('scada-legacy-hidden');
  card.querySelector('.helper')?.classList.add('scada-legacy-hidden');
  for (const node of [ $('mode-banner'), page.querySelector('.device-grid'), $('web-box'),
    ...Array.from(page.children).filter(e => e.tagName === 'P' && e.classList.contains('helper')) ]) {
    node?.classList.add('scada-legacy-hidden');
  }
  page.insertBefore(card, limits);
  $('stop')?.setAttribute('title','Parada remota: depende de la comunicación. No sustituye una desconexión física.');
  diagram.setAttribute('aria-label','Diagrama del SCADA; seleccione un componente para ver información y controles.');
  const pop = document.createElement('section');
  pop.className = 'scada-popover';
  pop.hidden = true;
  pop.setAttribute('role','dialog');
  pop.setAttribute('aria-modal','false');
  pop.setAttribute('aria-labelledby','scada-pop-title');
  pop.innerHTML = '<header><h3 id="scada-pop-title"></h3><button type="button" class="scada-close" aria-label="Cerrar">×</button></header><div class="scada-content"></div>';
  card.append(pop);
  const manualTime = document.createElement('span');
  manualTime.className = 'scada-manual-time';
  manualTime.hidden = true;
  $('ack')?.before(manualTime);
  const content = pop.querySelector('.scada-content');
  const title = pop.querySelector('h3');
  const closeButton = pop.querySelector('.scada-close');
  const modeButton = mode => page.querySelector('.modes [data-mode="'+mode+'"]');
  const actuator = () => ['fan','foco','potV','potF'].includes(current);
  const side = () => current === 'fan' || current === 'potV' ? 'fan' : 'foco';
  const input = () => $(side() + '-level');
  const fmt = (v,d,u='') => Number.isFinite(v) ? v.toFixed(d)+(u?' '+u:'') : '—';
  const good = () => !!report?.sensor;

  function build() {
    title.textContent = names[current];
    if (actuator()) {
      content.innerHTML = '<div class="scada-row"><span>Estado</span><strong class="scada-state" data-v="status"></strong></div>'+
        '<div class="scada-row"><span data-v="label"></span><strong data-v="value"></strong></div>'+
        '<input type="range" min="0" max="100" step="1" aria-label="Consigna de mando" data-v="slider">'+
        '<div class="scada-modes"><button type="button" data-choice="web">Manual</button><button type="button" data-choice="auto">Automático</button></div>'+
        '<div class="scada-actions" hidden><button type="button" data-action="discard">Descartar</button><button type="button" class="scada-send" data-action="send">Enviar nivel</button></div>'+
        '<p class="scada-note">Modo general del ESP32. Estado y porcentaje corresponden a la señal de mando, no a una medición física.</p>'+
        '<p class="scada-status" role="status"></p>';
      content.querySelector('[data-v="slider"]').addEventListener('input', e => {
        const originalInput = input();
        if (!actuator() || originalInput.disabled) return;
        localDraft = true;
        originalInput.value = e.target.value;
        originalInput.dispatchEvent(new Event('input', {bubbles:true}));
      });
      for (const b of content.querySelectorAll('[data-choice]')) b.onclick = () => {
        const originalButton = modeButton(b.dataset.choice);
        if (originalButton && !originalButton.disabled) originalButton.click();
        render();
      };
      content.querySelector('[data-action="discard"]').onclick = () => {
        localDraft = false;
        $('discard').click();
        render();
      };
      content.querySelector('[data-action="send"]').onclick = () => {
        if (!$('apply').disabled) $('apply').click();
        render();
      };
    } else {
      content.replaceChildren();
    }
  }

  function row(label, val, state) {
    const line=document.createElement('div'); line.className='scada-row';
    const l=document.createElement('span'), v=document.createElement('strong');
    l.textContent=label; v.textContent=val;
    if(state) v.className='scada-state '+state;
    line.append(l,v); content.append(line);
  }

  function render() {
    if (!current || pop.hidden) return;
    const r=report;
    if (actuator()) {
      const k=side()==='fan'?'fan':'light', atPot=current.startsWith('pot'), placa=r?.mode==='pots',
        potPct=r?.[k==='fan'?'potFan':'potLight'], pin=r?.[k+'Pin'], ok=r?.[k+'OK'];
      const s=content.querySelector('[data-v="status"]');
      let label='Sin datos', state='warn';
      if(r) {
        if(!r.sensor) label='Sin lectura válida';
        else if(!ok) label='Deshabilitado';
        else if(k==='light'&&!r.zc) label='Sin cruce por cero';
        else if(r.fault) label='Bloqueo local';
        else if((r[k]??0)>0 && pin===0) label='Salida bloqueada';
        else {label=pin>0?'Encendido':'Apagado'; state=pin>0?'live':'';}
      }
      s.textContent=label; s.className='scada-state '+state;
      const slider=content.querySelector('[data-v="slider"]'), originalInput=input();
      const editable=!originalInput.disabled && !!r?.sensor && !!ok && (k!=='light'||r.zc) && !r.fault;
      slider.disabled=!editable;
      // Mostrar los ajustes pendientes en modo web sin falsear la señal confirmada.
      const pending=!!r && r.mode==='web' && !originalInput.disabled && Number(originalInput.value)!==r[k];
      slider.value=(r?.mode==='web'&&editable)?originalInput.value:(placa?potPct:Number.isFinite(pin)?pin:0);
      // En Manual Panel la barra vive en el potenciómetro, no en la carga.
      slider.hidden=r?.mode==='web'&&!atPot;
      slider.style.display=slider.hidden?'none':'';
      content.querySelector('.scada-note').textContent=placa?'Ajustado por el operador':'Porcentaje de la señal de mando, no una medición física.';
      content.querySelector('[data-v="label"]').textContent=placa?'Potenciómetro':pending?'Consigna a enviar':k==='fan'?'Velocidad de mando':'Nivel de mando';
      content.querySelector('[data-v="value"]').textContent=r?(placa?fmt(potPct,0,'%'):pending?originalInput.value+' %':fmt(pin,0,'%')):'—';
      for (const b of content.querySelectorAll('[data-choice]')) {
        const ob=modeButton(b.dataset.choice);
        b.disabled=!ob || ob.disabled;
        b.classList.toggle('selected',r?.mode===b.dataset.choice);
        b.setAttribute('aria-pressed',String(r?.mode===b.dataset.choice));
      }
      const actions=content.querySelector('.scada-actions');
      actions.hidden=r?.mode!=='web'||!atPot;
      actions.style.display=actions.hidden?'none':'flex';
      content.querySelector('[data-action="send"]').disabled=$('apply').disabled||!editable;
      content.querySelector('[data-action="discard"]').disabled=$('apply').disabled;
      const status=content.querySelector('.scada-status');
      // El estado real de envío, validación o rechazo sigue viniendo del controlador.
      status.textContent=($('ack')?.textContent.includes('pendiente')||$('ack')?.textContent==='Enviando…')
        ? $('ack').textContent : ($('params-msg')?.textContent || '');
      if (r?.mode !== 'web' || (!pending && Number(originalInput.value)===r[k])) localDraft=false;
    } else {
      content.replaceChildren();
      switch(current) {
        case 'tc': row('Corriente RMS',good()?fmt(r.corriente,3,'A'):'—'); break;
        case 'pzem':
          row('Voltaje RMS',good()?fmt(r.voltaje,2,'V'):'—');
          row('Potencia activa',good()?fmt(r.potencia,1,'W'):'—');
          row('Energía',good()?fmt(r.energia,3,'kWh'):'—');
          row('Factor de potencia',good()?fmt(r.factor_potencia,2):'—');
          row('Frecuencia',good()?fmt(r.frecuencia,2,'Hz'):'—'); break;
        case 'esp': row('Modo',r?modes[r.mode]||'—':'Sin enlace'); break;
        case 'red': row('Voltaje de red',good()?fmt(r.voltaje,2,'V'):'—'); break;
        case 'piloto':
          row('Estado',good()?'Encendido (inferido)':'No confirmado',good()?'live':'warn');
          break;
        case 'toma':
          row('Voltaje RMS',good()?fmt(r.voltaje,2,'V'):'—');
          row('Frecuencia',good()?fmt(r.frecuencia,2,'Hz'):'—'); break;
        case 'sw': row('Estado',good()?'Alimentación detectada':'No confirmado',good()?'live':'warn'); break;
        case 'potV': case 'potF':
          row('Posición',r?fmt(r[current==='potV'?'potFan':'potLight'],0,'%'):'—');
          row('Mando',r?(r.mode==='pots'?'Manual local':'Ignorado'):'Sin enlace'); break;
      }
    }
    position();
  }

  function position() {
    if (!current || pop.hidden || !page.classList.contains('active')) return;
    const n=$('n-'+current);
    if(!n)return;
    const base=card.getBoundingClientRect(), target=n.getBoundingClientRect();
    const w=pop.offsetWidth, h=pop.offsetHeight;
    const pad=6, clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,Math.max(lo,hi)));
    let x=target.right-base.left+9;
    if(x+w>base.width-pad) x=target.left-base.left-w-9;
    x=clamp(x,pad,base.width-w-pad);
    const y=clamp(target.top-base.top+(target.height-h)/2,pad,base.height-h-pad);
    pop.style.left=x+'px'; pop.style.top=y+'px';
  }

  function close(restore=true) {
    if (!current) return;
    // Los borradores no enviados no deben quedar ocultos al cerrar la tarjeta.
    if (localDraft) {localDraft=false; $('discard').click();}
    $('n-'+current)?.classList.remove('scada-selected');
    pop.hidden=true; current=null;
    if(restore && previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    previousFocus=null;
  }
  function open(n) {
    const id=n.dataset.c;
    if(!Object.hasOwn(names,id)) return;
    if(current===id && !pop.hidden){close();return;}
    close(false);
    current=id; previousFocus=n; n.classList.add('scada-selected');
    build(); pop.hidden=false; render(); closeButton.focus({preventScroll:true});
  }
  diagram.onclick=diagram.onkeydown=e=>{
    const n=e.target.closest('.node');
    if (!n || (e.type==='keydown'&&!['Enter',' '].includes(e.key))) return;
    e.preventDefault();open(n);
  };
  closeButton.onclick=()=>close();
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){e.preventDefault();close();}});
  card.addEventListener('pointerdown',e=>{if(current&&!pop.contains(e.target)&&!e.target.closest('.node'))close(false);});
  document.addEventListener('click',e=>{if(current&&!page.contains(e.target))close(false);});

  // Mantener las actualizaciones de ondas, informes, potenciómetros y etiquetas.
  window.hermes.diagram = r => {
    original(r); report=r;
    const auto=diagram.dataset.view==='auto';
    diagram.classList.toggle('hv-auto',auto);
    if(auto&&current?.startsWith('pot'))close(false);
    manualTime.hidden=!(r?.mode==='web'||r?.mode==='pots');
    manualTime.textContent=manualTime.hidden?'':('Prueba: '+Math.max(0, Number(r.seconds)||0)+' s restantes'+(r.mode==='pots'&&(!r.readyFan||!r.readyLight)?' · Llevar mandos a cero':''));

    paintMimic(r);
    render();
  };
  // Solo se animan estados recibidos de un informe vigente. Sin datos, no hay simulación.
  function paintMimic(r) {
    const sensor=!!r?.sensor;
    const fanOn=!!(r?.fanOK && !r?.fault && sensor && r.fanPin>0);
    const lampOn=!!(r?.lightOK && r.zc && !r?.fault && sensor && r.lightPin>0);
    diagram.classList.toggle('hv-sensor-live',sensor);
    diagram.classList.toggle('hv-linked',!!r);
    diagram.classList.toggle('hv-pots-local',r?.mode==='pots');
    diagram.classList.toggle('hv-fan-on',fanOn);
    diagram.classList.toggle('hv-lamp-on',lampOn);
    const pct=v=>Number.isFinite(v)?Math.max(0,Math.min(100,v)):0;
    diagram.style.setProperty('--hv-fan-period', (3.1-2.8*pct(r?.fanPin)/100).toFixed(2)+'s');
    diagram.style.setProperty('--hv-bulb-intensity',(pct(r?.lightPin)/100).toFixed(2));
    $('w-fan').textContent=r?fmt(r.fanPin,0,'%'):'—';
    $('w-foco').textContent=r?fmt(r.lightPin,0,'%'):'—';
    $('w-esp').textContent=r?'En línea':'Sin datos';
    for(const [id,k] of [['potV','potFan'],['potF','potLight']]){
      const needle=$('art-'+id)?.querySelector('.hv-knob-needle');
      if(needle)needle.setAttribute('transform','rotate('+(-135+2.7*pct(r?.mode==='web'?r[id==='potV'?'fan':'light']:r?.[k]))+')');
      $('w-'+id).textContent=r?(r.mode==='pots'?fmt(r[k],0,'%'):r.mode==='web'?'Panel '+fmt(r[id==='potV'?'fan':'light'],0,'%'):'Ignorado'):'—';
    }
  }
  paintMimic(null);
  // El modo de mando y los mensajes de validación se actualizan también al enviar órdenes.
  new MutationObserver(()=>{if(current)render();}).observe($('params-msg'),{childList:true,characterData:true,subtree:true});

  function fit() {
    if(!page.classList.contains('active')) {if(current)close(false);return;}
    const y=page.getBoundingClientRect().top+window.scrollY;
    const bottom=parseFloat(getComputedStyle(page.closest('main')).paddingBottom)||0;
    const room=Math.max(460,Math.floor(window.innerHeight-y-bottom-2));
    if(page.style.getPropertyValue('--scada-h')!==room+'px')page.style.setProperty('--scada-h',room+'px');
    position();
  }
  let raf=0;
  function fitSoon(){cancelAnimationFrame(raf);raf=requestAnimationFrame(fit);}
  window.addEventListener('resize',fitSoon);
  new MutationObserver(fitSoon).observe(page,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(fitSoon).observe(card);
  fitSoon();
})();
