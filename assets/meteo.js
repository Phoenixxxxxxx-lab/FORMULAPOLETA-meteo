/* «Формула полёта. Авиационная метеорология» – общий код всех страниц направления.
   Хранилище: fp-theme (общий с основным сайтом), остальные ключи с префиксом fp-meteo-. */
(function(){
'use strict';
const FP = window.FP = {};
FP.VERSION='3.22';FP.VDATE='21.12.2026';FP.VTIME='19:55'; /* номер выпуска: поднимать при каждой выкладке */
const root = document.documentElement;
root.classList.add('js');

/* ---------- хранилище ---------- */
FP.store = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ try { localStorage.setItem(k,v); } catch(e){} },
  del(k){ try { localStorage.removeItem(k); } catch(e){} },
  json(k,def){ try { return JSON.parse(localStorage.getItem(k)) || def; } catch(e){ return def; } },
  put(k,o){ try { localStorage.setItem(k, JSON.stringify(o)); } catch(e){} }
};
/* ---------- вид боковой панели (светлая тема) и узор фона ---------- */
FP.SIDE_LOOKS=[['graphite','Графит'],['lime','Лайм'],['fog','Туман'],['light','Светлая']];
FP.BGS=[['planes','Самолёты'],['clouds','Облака'],['isobars','Изобары'],['diagram','Диаграмма'],['none','Без узора']];
FP.DIRF=[['tektur','Tektur'],['russo','Russo One'],['exo','Exo 2'],['jura','Jura'],['unb','Unbounded']];
FP.looks=()=>{const sl=FP.store.get('fp-meteo-side'),bg=FP.store.get('fp-meteo-bg');
  root.dataset.sideLook=FP.SIDE_LOOKS.some(x=>x[0]===sl)?sl:'graphite';root.dataset.bg=FP.BGS.some(x=>x[0]===bg)?bg:'planes';const df=FP.store.get('fp-meteo-dirfont');root.dataset.dirf=FP.DIRF.some(x=>x[0]===df)?df:'tektur';root.dataset.dirit=FP.store.get('fp-meteo-dirit')==='0'?'0':'1'};
FP.looks();
/* масштаб поля раздела под большой экран, как в АиДП: z = min(ширина/1700, высота/950), не больше 1,45 */
/* масштаб не растёт: на большом мониторе текст и модели того же размера, что на ноутбуке (потолок ширины задан в meteo.css), лишнее место занимает фон */
FP.fit=()=>{let z=1;FP.mz=Math.round(z*100)/100;root.style.setProperty('--mz',String(FP.mz))};
FP.mz=1;FP.fit();addEventListener('resize',FP.fit);
/* холсты моделей в увеличенном поле рисуются в полном разрешении */
try{const d=Object.getOwnPropertyDescriptor(Window.prototype,'devicePixelRatio')||Object.getOwnPropertyDescriptor(window,'devicePixelRatio');
  if(d&&d.get)Object.defineProperty(window,'devicePixelRatio',{configurable:true,get(){const r=d.get.call(window)||1;return root.classList.contains('fp-topic')&&!root.classList.contains('pane-fs')&&!root.classList.contains('no-pat')&&!root.classList.contains('lecture')?r*FP.mz:r}})}catch(e){}
/* ---------- экономия кадров: без действий 2,5 с и на телефоне – до 30 к/с, окно не в фокусе – около 12, вкладка скрыта – стоп ---------- */
{let act=performance.now(),cap=60;const PH=matchMedia('(max-width: 760px), (pointer: coarse)');
 const poke=()=>{act=performance.now()};['pointermove','pointerdown','keydown','wheel','touchstart','scroll'].forEach(e=>addEventListener(e,poke,{passive:true,capture:true}));
 FP.cap=()=>document.hidden?0:!document.hasFocus()?12:(PH.matches||performance.now()-act>2500)?30:60;
 /* как requestAnimationFrame, но пропускает кадры сверх предела */
 FP.raf=cb=>(cb.__id=requestAnimationFrame(function tick(t){const c=FP.cap();if(c<60&&c>0&&t-(cb.__l||0)<1000/c-3)return void(cb.__id=requestAnimationFrame(tick));cb.__l=t;cb(t)}));
 FP.caf=cb=>{if(cb&&cb.__id)cancelAnimationFrame(cb.__id)};
 const sync=()=>{const c=FP.cap();if(c!==cap){cap=c;if(window.gsap&&gsap.ticker)gsap.ticker.fps(c||12)}};setInterval(sync,500);
 ['blur','focus','visibilitychange'].forEach(e=>addEventListener(e,sync))}

/* тема: тёмная основная, светлая по выбору; ключ общий с основным сайтом */
/* светлой темы нет: оформление только тёмное, сохранённое значение fp-theme не используется и не меняется */
delete root.dataset.theme;

/* ---------- физика МСА (ГОСТ 4401-81) ---------- */
const T0=288.15,P0=101325,L=0.0065,R=287.05287,G=9.80665,K=1.4,H11=11000,T11=216.65;
const N=G/(R*L), P11=P0*Math.pow(T11/T0,N);
FP.ISA = {T0,P0,L,R,G,K,H11,T11,N,P11, RHO0:P0/(R*T0), A0:Math.sqrt(K*R*T0), FT:0.3048, KT:0.514444,
  T:H=>H<=H11?T0-L*H:T11,
  P:H=>H<=H11?P0*Math.pow(1-L*H/T0,N):P11*Math.exp(-G*(H-H11)/(R*T11)),
  Hp:p=>p>=P11?T0/L*(1-Math.pow(p/P0,1/N)):H11+R*T11/G*Math.log(P11/p)};
FP.ISA.RHO = H=>FP.ISA.P(H)/(R*FP.ISA.T(H));
FP.invert = (fn,target,lo,hi)=>{for(let i=0;i<80;i++){const m=(lo+hi)/2;if(fn(m)>target)lo=m;else hi=m}return (lo+hi)/2};
FP.ISA.Hdens = rho=>FP.invert(FP.ISA.RHO,rho,-3000,20000);
FP.ISA.CAS = (M,p)=>{const qc=p*(Math.pow(1+0.2*M*M,3.5)-1);return FP.ISA.A0*Math.sqrt(5*(Math.pow(qc/P0+1,2/7)-1))};

/* ---------- формат чисел ---------- */
const nf={};
FP.f=(x,d=0)=>{nf[d]=nf[d]||new Intl.NumberFormat('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d});return nf[d].format(x).replace('-','−')};
FP.sg=(x,d=0)=>(x>0?'+':'')+FP.f(x,d);
FP.fl=m=>'FL'+String(Math.max(0,Math.round(m/0.3048/100))).padStart(3,'0');
FP.AR='<svg class="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 4l4 4-4 4"/></svg>';FP.AL='<svg class="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3.5M7.5 4l-4 4 4 4"/></svg>';
FP.fr=(a,b)=>`<span class="fr"><span>${a}</span><span>${b}</span></span>`;
FP.ro=(cls,l,v,s='')=>`<div class="ro glass ${cls}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
FP.$=(sel,el=document)=>el.querySelector(sel);

/* ---------- MathJax ---------- */
/* скрытый блок MathJax не измерит (размеры NaN) – набор откладывается до показа вкладки */
const TSQ=new Set();
FP.typeset = el=>{ if(!el)return; if(!el.getClientRects().length){TSQ.add(el);return}
  if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([el]).catch(()=>{}); };
FP.typesetPending=()=>{TSQ.forEach(el=>{if(!el.isConnected)TSQ.delete(el);else if(el.getClientRects().length){TSQ.delete(el);FP.typeset(el)}})};
document.addEventListener('fp-tab',()=>requestAnimationFrame(FP.typesetPending));
/* ---------- оглавление раздела справа, как в АиДП: заголовки открытой вкладки, подсветка текущего ---------- */
FP.toc=(()=>{let nav=null,hs=[],raf=0;
  const spy=()=>{raf=0;if(!nav||!hs.length)return;let k=0;hs.forEach((h,i)=>{if(h.getBoundingClientRect().top<160)k=i});nav.querySelectorAll('a').forEach((a,i)=>a.classList.toggle('on',i===k))};
  const build=()=>{if(!nav){nav=document.createElement('nav');nav.className='fp-toc';nav.setAttribute('aria-label','Содержание раздела');document.body.appendChild(nav);
      nav.addEventListener('click',e=>{const a=e.target.closest('[data-h]');if(!a)return;e.preventDefault();const h=hs[+a.dataset.h];if(h)h.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})});
      addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(spy)},{passive:true})}
    const v=[...document.querySelectorAll('.sec-view')].find(x=>!x.hidden),p=v&&[...v.querySelectorAll('.pane')].find(x=>!x.hidden&&x.offsetParent);
    hs=p&&!(FP.cur&&FP.cur.story)?[...p.querySelectorAll('h3')].filter(h=>h.offsetParent&&!h.closest('.q,.fp-modal,.drag-hint')&&h.textContent.trim()):[];
    root.classList.toggle('fp-has-toc',hs.length>=2);
    nav.innerHTML='<b>На этой странице</b>'+hs.map((h,i)=>`<a href="#" data-h="${i}">${h.textContent.replace(/\s+/g,' ').trim().slice(0,70).replace(/</g,'&lt;')}</a>`).join('');spy()};
  /* пересобирается сразу при смене вкладки или раздела и ещё раз в следующем кадре, когда раскладка уже готова */
  const now=()=>{build();requestAnimationFrame(build)};
  document.addEventListener('fp-tab',now);return {build:now}})();

/* ---------- логотип «Формула полёта» (лаймово-белый вариант) ---------- */
let logoN=0;
FP.logo = ()=>{const id='lg'+(++logoN);return `<svg role="img" aria-label="Логотип «Формула полёта»" xmlns="http://www.w3.org/2000/svg" viewBox="36 70 536 536"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset=".3" stop-color="currentColor"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs><path d="M 495.5 225.0 A 214 214 0 0 1 141.0 455.2" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/><path d="M 96.5 378.1 A 214 214 0 0 1 407.0 126.7" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/><g transform="translate(300 312) scale(.8) translate(-305 -326)"><path d="M 70 500 C 118 352, 250 252, 540 150 C 504 214, 466 256, 378 280 C 244 316, 128 380, 70 500 Z" fill="currentColor"/><path d="M 80 504 C 150 404, 268 330, 474 268 C 440 332, 396 368, 306 386 C 206 406, 124 444, 80 504 Z" fill="var(--lime-line)"/></g><path d="M 60 566 C 150 520, 250 430, 330 346 C 400 272, 470 210, 526 152" fill="none" stroke="url(#${id})" stroke-width="7" stroke-linecap="round"/><path d="M 52 0 C 48 -4, 40 -6, 30 -6 L 6 -6 L -14 -42 L -25 -42 L -12 -6 L -36 -6 L -46 -21 L -54 -21 L -48 -4 L -51 0 L -48 4 L -54 21 L -46 21 L -36 6 L -12 6 L -25 42 L -14 42 L 6 6 L 30 6 C 40 6, 48 4, 52 0 Z" fill="var(--lime-line)" transform="translate(532 146) rotate(-46) scale(0.55)"/></svg>`};

/* логотип с анимацией, как на сайте по аэродинамике: дуги прорисовываются, крыло поднимается, самолётик летит по следу */
FP.logoAnim=()=>{const id='la'+(++logoN);const TR='M 60 566 C 150 520, 250 430, 330 346 C 400 272, 470 210, 526 152';
  return `<svg class="logo-anim" role="img" aria-label="Логотип «Формула полёта»" xmlns="http://www.w3.org/2000/svg" viewBox="36 70 536 536"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset=".3" stop-color="currentColor"/><stop offset="1" stop-color="currentColor"/></linearGradient><radialGradient id="${id}h"><stop offset="0" stop-color="#C6F432" stop-opacity=".32"/><stop offset="1" stop-color="#C6F432" stop-opacity="0"/></radialGradient></defs>
  <circle class="lg-halo" cx="304" cy="338" r="300" fill="url(#${id}h)"/>
  <path class="lg-arc" pathLength="1" d="M 495.5 225.0 A 214 214 0 0 1 141.0 455.2" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/>
  <path class="lg-arc" pathLength="1" d="M 96.5 378.1 A 214 214 0 0 1 407.0 126.7" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/>
  <g class="lg-wing"><g transform="translate(300 312) scale(.8) translate(-305 -326)"><path d="M 70 500 C 118 352, 250 252, 540 150 C 504 214, 466 256, 378 280 C 244 316, 128 380, 70 500 Z" fill="currentColor"/><path d="M 80 504 C 150 404, 268 330, 474 268 C 440 332, 396 368, 306 386 C 206 406, 124 444, 80 504 Z" fill="#C6F432"/></g></g>
  <path class="lg-trail" pathLength="1" d="${TR}" fill="none" stroke="url(#${id})" stroke-width="7" stroke-linecap="round"/>
  <g class="lg-plane"><path d="M 52 0 C 48 -4, 40 -6, 30 -6 L 6 -6 L -14 -42 L -25 -42 L -12 -6 L -36 -6 L -46 -21 L -54 -21 L -48 -4 L -51 0 L -48 4 L -54 21 L -46 21 L -36 6 L -12 6 L -25 42 L -14 42 L 6 6 L 30 6 C 40 6, 48 4, 52 0 Z" fill="#C6F432" transform="scale(0.55)"/><animateMotion dur="1.5s" begin="indefinite" fill="freeze" rotate="auto" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.45 0 0.2 1" path="${TR}"/></g></svg>`};
FP.playLogo=(svg,delay=0)=>{if(!svg||svg.classList.contains('go'))return;setTimeout(()=>{svg.classList.add('go');
  setTimeout(()=>{svg.classList.add('fly');const m=svg.querySelector('animateMotion');try{m.beginElement()}catch(e){}},1250)},delay)};
FP.brand = (href)=>`<a class="logo" href="${href}">${FP.logo()}<span><b>Формула полёта</b><small>Авиационная метеорология</small></span></a>`;

/* ---------- темы по рабочей программе дисциплины (2 и 3 семестры) ---------- */
FP.TOPICS=[
 {sem:'2 семестр',items:[
  {n:1,short:'Состав и строение атмосферы',t:'Введение в дисциплину. Состав и строение атмосферы',href:'t1.html',rpdT:'Введение. Состав и строение атмосферы',rpd:'состав и строение атмосферы, стандартная атмосфера, реальная атмосфера, влияние отклонений от стандартной атмосферы на безопасность полётов',pz:'«Анализ параметров стандартной атмосферы и отклонений от неё реальных условий»',secs:[['1.1','Общие сведения','s11'],['1.2','Газовый состав','s12'],['1.3','Строение атмосферы','s13'],['1.4','Стандартная атмосфера','s14'],['1.5','Реальная атмосфера','s15']]},
  {n:2,short:'Физические характеристики атмосферы',t:'Физические характеристики атмосферы',href:'t2.html',rpdT:'Физические характеристики атмосферы',rpd:'температура, влажность, давление и плотность воздуха, барометрические формулы, барометрическая высота, QFE, QNH, QFF, барическое поле, влияние на взлётно-посадочные характеристики и полёт на эшелоне',pz:'«Влияние параметров атмосферы на полёт и лётно-технические характеристики ВС»',secs:[['2.1','Параметры атмосферы','s21'],['2.2','Практика 01','s22'],['2.3','Измерения','s23'],['2.4','Влияние на полёт','s24'],['2.5','Барометрическая высота','s25'],['2.6','Барическое поле','s26'],['2.7','Практика 02','s27','soon']]},
  {n:3,short:'Ветер и его влияние на полёт',page:'t3.html',t:'Динамика атмосферы. Ветер и его влияние на полёт',plan:['характеристики ветра и его измерение','ветер на картах погоды','ветер в барических системах','изменение ветра с высотой','опасные явления, связанные с ветром']},
  {n:4,short:'Термодинамические процессы',page:'t4.html',t:'Термодинамические процессы в атмосфере',plan:['адиабатические процессы','сухо- и влажноадиабатический градиенты','вертикальные движения воздуха','устойчивость атмосферы','температурно-ветровое зондирование']},
  {n:5,short:'Туманы, облака, осадки, видимость',page:'t5.html',t:'Туманы, облака, осадки. Видимость',plan:['конденсация и сублимация','туманы и дымки','облака и их классификация','осадки','видимость, минимумы погоды']}]},
 {sem:'3 семестр',items:[
  {n:6,short:'Фактическая погода в аэропортах',page:'t6.html',t:'Наблюдения за фактической погодой в аэропортах',plan:['метеорологические органы и наблюдения','MET REPORT и SPECIAL','METAR и SPECI','предупреждения по аэродрому и о сдвиге ветра']},
  {n:7,short:'Синоптические процессы и прогнозы',page:'t7.html',t:'Синоптические процессы. Карты погоды. Прогноз погоды. Авиационные прогнозы',plan:['воздушные массы и фронты','циклоны и антициклоны','приземные и высотные карты','авиационные прогнозы, GAMET']},
  {n:8,short:'Опасные явления погоды',page:'t8.html',t:'Опасные для авиации явления погоды',plan:['турбулентность и болтанка','обледенение','грозы и микропорыв','статическое электричество','сдвиг ветра']},
  {n:9,short:'Метеообеспечение полётов',page:'t9.html',t:'Основы метеорологического обеспечения полётов',plan:['принципы метеообеспечения','виды и источники метеоинформации','сроки и формы предоставления','автоматизированные системы']}]}];

/* боковая панель со всеми темами, как в тренажёре по аэродинамике.
   cur – номер открытой темы (0 – главная). На странице темы её подразделы заполняет FP.topic в #snav */
FP.side = (cur)=>{
  /* плоский список, как в АиДП: над группой – неактивная подпись темы, подразделы видны все сразу */
  const lnk=(href,x,curId)=>`<li><a href="${href}" data-intro${x[3]?' class="is-soon"':''}${curId?' aria-current="page"':''}><span class="num">${x[0]}</span><span>${x[1]}</span>${x[3]?'<span class="soon-b">скоро</span>':`<span class="dot${FP.secDone(x[2])?' ok':''}"></span>`}</a></li>`;
  const grp=tp=>{const on=tp.n===cur;
    if(!tp.href)return `<div class="grp off"><a class="grp-soon" href="${tp.page}"${on?' aria-current="page"':''}><span class="num">${tp.n}</span><span>${tp.short||tp.t}</span><span class="soon-b">скоро</span></a></div>`;
    return `<div class="grp${on?' cur':''}"><div class="grp-h">Раздел ${tp.n}. ${tp.short||tp.t}</div>${on?'<ul class="snav" id="snav"></ul>':`<ul class="snav">${tp.secs.map(x=>lnk(`${tp.href}#${x[2]}`,x)).join('')}</ul>`}</div>`};
  return `<aside class="side glass" id="fpSide" aria-label="Темы дисциплины">
  <div class="side-head"><a class="sbrand" href="index.html">${FP.logo()}<b>Формула полёта<span class="fp-dirs-w">Направления</span></b></a><p class="sbrand-sub">Компьютерная тренировка по авиационной метеорологии</p>
    <a class="side-home" href="index.html"><span class="tn">${FP.AL}</span><span>Главная метеорологии</span></a>
    <button class="side-intro" type="button" onclick="FP.intro()"><span class="pl"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span><span><b>Предисловие</b><small>видео о дисциплине, 3,5 мин</small></span></button>
    <ul class="side-tools" aria-label="Инструменты">${[['search','Поиск','K'],['gloss','Глоссарий'],['prog','Мой прогресс'],['calc','Калькулятор МСА']].map(x=>`<li><button type="button" onclick="FP.tools('${x[0]}')">${FP.ti(x[0])}<span>${x[1]}</span>${x[2]?`<kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd>`:''}</button></li>`).join('')}</ul></div>
  <div class="side-body" id="sideBody">
    ${FP.TOPICS.map(g=>`<div class="sem"><div class="sem-h">${g.sem}</div>${g.items.map(grp).join('')}</div>`).join('')}
    <p class="side-foot side-credits">${FP.CR}</p>
  </div></aside>`;
};

/* раскрытие разделов в боковой панели: плавно, без перехода на другую страницу */
FP.sideInit=()=>{const sd=FP.$('#sideBody');if(!sd)return;
  /* капля-линза на выбранном пункте: переезжает к новому пункту, её можно тянуть мышью */
  const ind=document.createElement('i');ind.className='nav-ind';ind.setAttribute('aria-hidden','true');sd.prepend(ind);if(FP.lens)FP.lens(ind);
  const links=()=>[...sd.querySelectorAll('.snav a,.grp-soon')];
  const pos=a=>{const r=a.getBoundingClientRect(),b=sd.getBoundingClientRect(),z=r.width/(a.offsetWidth||1)||1;return {x:(r.left-b.left)/z+sd.scrollLeft,y:(r.top-b.top)/z+sd.scrollTop,w:a.offsetWidth,h:a.offsetHeight}};
  const place=(a,instant)=>{if(!a){ind.style.opacity=0;return}ind.style.opacity='';if(instant)ind.style.transition='none';const p=pos(a);
    ind.style.width=p.w+'px';ind.style.height=p.h+'px';ind.style.transform=`translate(${p.x}px,${p.y}px)`;if(instant){void ind.offsetWidth;ind.style.transition=''}};
  let first=true;const sync=()=>{const a=sd.querySelector('.snav a[aria-current="page"],.grp-soon[aria-current="page"]');place(a,first);
    if(a&&first){const p=pos(a);if(p.y<sd.scrollTop||p.y+p.h>sd.scrollTop+sd.clientHeight)sd.scrollTop=p.y-sd.clientHeight/3}first=false};
  FP.sideSync=sync;
  new MutationObserver(()=>requestAnimationFrame(sync)).observe(sd,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-current']});
  new ResizeObserver(()=>sync()).observe(sd);(document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>{first=true;sync()});
  let drag=null,skip=0;
  sd.addEventListener('pointerdown',e=>{const a=e.target.closest('.snav a,.grp-soon');if(!a||e.button||e.pointerType!=='mouse'||!a.hasAttribute('aria-current'))return;drag={y:e.clientY,a,moved:0,id:e.pointerId}});
  sd.addEventListener('pointermove',e=>{if(!drag)return;const dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dy)<6)return;
    if(!drag.moved){drag.moved=1;sd.setPointerCapture(drag.id);sd.classList.add('drag')}
    const p0=pos(drag.a),y=p0.y+dy;ind.style.transform=`translate(${p0.x}px,${y}px)`;
    let best=null,bd=1e9;links().forEach(l=>{const p=pos(l),d=Math.abs(p.y+p.h/2-(y+p0.h/2));if(d<bd){bd=d;best=l}});drag.near=best;
    if(best){const p=pos(best);ind.style.width=p.w+'px';ind.style.height=p.h+'px'}});
  const end=()=>{if(!drag)return;const d=drag;drag=null;sd.classList.remove('drag');if(d.moved){if(d.near&&d.near!==d.a)d.near.click();else sync();skip=1;setTimeout(()=>skip=0,0)}};
  sd.addEventListener('pointerup',end);sd.addEventListener('pointercancel',end);
  sd.addEventListener('dragstart',e=>e.preventDefault());
  sd.addEventListener('click',e=>{if(skip){e.preventDefault();e.stopPropagation()}},true)};

/* ---------- плавные переключатели с бегунком ----------
   Бегунок плавно переезжает к выбранному варианту; его можно перетащить пальцем или мышью. */
FP.slide=(box,{item='button',active,pick}={})=>{
  if(!box||box.__sl)return;box.__sl=1;box.classList.add('sl');
  const ind=document.createElement('i');ind.className='sl-ind';ind.setAttribute('aria-hidden','true');box.prepend(ind);if(FP.lens)FP.lens(ind);
  const items=()=>[...box.querySelectorAll(':scope>'+item)];
  const isOn=active||(b=>b.getAttribute('aria-selected')==='true'||b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-current')==='page');
  const place=(b,instant)=>{if(!b)return;if(instant)ind.style.transition='none';ind.style.width=b.offsetWidth+'px';ind.style.height=b.offsetHeight+'px';ind.style.transform=`translate(${b.offsetLeft}px,${b.offsetTop}px)`;
    if(instant){void ind.offsetWidth;ind.style.transition=''}};
  const sync=instant=>place(items().find(isOn),instant);
  let drag=null;
  box.addEventListener('pointerdown',e=>{const b=e.target.closest(item);if(!b||e.button)return;drag={x:e.clientX,moved:false,id:e.pointerId,start:b}});
  box.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(!drag.moved&&Math.abs(dx)<6)return;
    if(!drag.moved){drag.moved=true;box.setPointerCapture(drag.id);box.classList.add('drag')}
    const r=box.getBoundingClientRect(),its=items(),cur=its.find(isOn)||its[0];let x=e.clientX-r.left-cur.offsetWidth/2;
    const row=its.filter(t=>t.offsetTop===cur.offsetTop),minX=Math.min(...row.map(t=>t.offsetLeft)),maxX=Math.max(...row.map(t=>t.offsetLeft+t.offsetWidth))-cur.offsetWidth;
    x=Math.max(minX,Math.min(maxX,x));ind.style.transform=`translate(${x}px,${cur.offsetTop}px)`;
    const near=row.reduce((a,t)=>Math.abs(t.offsetLeft+t.offsetWidth/2-(x+cur.offsetWidth/2))<Math.abs(a.offsetLeft+a.offsetWidth/2-(x+cur.offsetWidth/2))?t:a);
    ind.style.width=near.offsetWidth+'px';drag.near=near});
  const end=()=>{if(!drag)return;const d=drag;drag=null;box.classList.remove('drag');
    if(d.moved){const t=d.near||d.start;if(pick)pick(t);else t.click();box.__skip=1;setTimeout(()=>{box.__skip=0},0)}sync()};
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
  box.addEventListener('click',e=>{if(box.__skip){e.stopPropagation();e.preventDefault();return}setTimeout(()=>sync(),0)},true);
  new MutationObserver(()=>sync()).observe(box,{subtree:true,attributes:true,attributeFilter:['aria-selected','aria-pressed','aria-current','aria-checked']});
  const ro=new ResizeObserver(()=>sync(true));ro.observe(box);
  (document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>sync(true));
  sync(true);return {sync};
};

/* ---------- шапка главной, как в тренажёре по аэродинамике ----------
   Верхний ряд: логотип и переключатель направлений. Нижний ряд: разделы по семестрам в выпадающих списках,
   предисловие и правовая информация. При прокрутке вниз шапка уезжает, при прокрутке вверх возвращается. */
FP.head = ()=>{
  const menu=tp=>{
    const items=tp.href?tp.secs.map(x=>`<li><a href="${tp.href}#${x[2]}" data-intro><b>${x[0]}</b><span>${x[1]}</span></a></li>`).join('')
                       :tp.plan.map(x=>`<li><span class="later"><b></b><span>${x}</span></span></li>`).join('');
    const go=tp.href?`<a class="fh-open" href="${tp.href}" data-intro>Открыть раздел ${tp.n} ${FP.AR}</a>`:`<p class="fh-wip">Раздел готовится</p><a class="fh-open soon" href="${tp.page}">Что здесь будет ${FP.AR}</a>`;
    return `<div class="fh-item"><button class="fh-link${tp.href?'':' wip'}" type="button" aria-haspopup="true"><span>Раздел ${tp.n}</span><i class="car" aria-hidden="true"></i></button>
      <div class="fh-menu${tp.n>6?' right':''}"><p class="fh-mt">${tp.t}</p><ul>${items}</ul>${go}</div></div>`;
  };
  document.body.insertAdjacentHTML('afterbegin',`<header class="fp-head" id="fpHead">
  <div class="fh-row">
    <a class="fh-brand" href="https://formula-poleta.ru/" aria-label="Формула полёта – на главную">${FP.logo()}<b>Формула полёта <span class="fp-dirs-w">– Направления</span></b></a>
    <nav class="fh-dirs" aria-label="Направления">
      <a class="fh-dir" data-dir="aero" href="https://formula-poleta.ru/#home"><i aria-hidden="true"></i><span>Аэродинамика</span></a>
      <a class="fh-dir" data-dir="meteo" href="index.html" aria-current="page"><i aria-hidden="true"></i><span>Метеорология</span></a>
      <a class="fh-dir" data-dir="anav" href="https://formula-poleta.ru/#anav"><i aria-hidden="true"></i><span>Аэронавигация</span></a>
    </nav>
  </div>
  <div class="fh-row fh-sub">
    <nav class="fh-topics" aria-label="Разделы дисциплины">${FP.TOPICS.map(g=>`<span class="fh-sem" data-s="${g.sem.replace(/\s*семестр/i,' сем.')}">${g.sem}</span>${g.items.map(menu).join('')}`).join('<span class="fh-gap"></span>')}
      <button class="fh-link fh-pre" type="button" onclick="FP.intro()"><span class="pl" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span><span>Предисловие</span></button></nav>
  </div>
</header>`);
  root.classList.add('has-head');
  const h=FP.$('#fpHead');let lastY=scrollY;
  addEventListener('scroll',()=>{const y=scrollY,dy=y-lastY;lastY=y;if(h.matches(':focus-within,:hover'))return;
    if(y<160||dy<-6)root.classList.remove('fh-hide');else if(dy>6)root.classList.add('fh-hide')},{passive:true});
  /* выпадающие списки: по наведению и по нажатию (для сенсорных экранов) */
  h.addEventListener('click',e=>{const b=e.target.closest('.fh-item>.fh-link');if(!b)return;const it=b.parentNode,on=!it.classList.contains('open');
    h.querySelectorAll('.fh-item.open').forEach(x=>x.classList.remove('open'));if(on)it.classList.add('open')});
  document.addEventListener('click',e=>{if(!e.target.closest('.fh-item'))h.querySelectorAll('.fh-item.open').forEach(x=>x.classList.remove('open'))});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){h.querySelectorAll('.fh-item.open').forEach(x=>x.classList.remove('open'));if(h.contains(document.activeElement))document.activeElement.blur()}});
};

/* ---------- каркас страницы: фон, верхняя панель, плашка, подвал ----------
   opts.lecture – кнопка «Режим лекции» (на страницах тем); на главной её нет */
FP.metaTheme=()=>{const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=root.dataset.theme==='light'?'#F3F4EF':'#0B0B0C'};
FP.chrome = (opts={})=>{FP.metaTheme();
  const lecture=opts.lecture!==false;
  document.body.insertAdjacentHTML('afterbegin','<div class="fp-bg" aria-hidden="true"><i></i><i></i><i></i><b></b></div>');
  const ic=(p)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  document.body.insertAdjacentHTML('beforeend',`
<div class="topbar" role="toolbar" aria-label="Вид страницы">
  <button class="pill lg to-top" id="toTop" type="button" aria-label="Вернуться в начало страницы" title="Вернуться в начало">${ic('<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>')}<span>В начало</span></button>
  ${opts.side!==false?`<button class="pill lg side-btn" id="sideBtn" type="button" aria-label="Темы дисциплины">${ic('<path d="M4 7h16M4 12h16M4 17h16"/>')}<span>Темы</span></button>`:''}
  <button class="pill lg tb-search" id="tbSearch" type="button" aria-label="Поиск и инструменты" title="Поиск и инструменты" onclick="FP.tools('search')">${ic('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>')}<span>Поиск</span></button>
  <button class="pill lg tb-set" id="tbSet" type="button" aria-label="Настройки" title="Настройки" onclick="FP.settings()">${ic('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>')}<span>Настройки</span></button>
    ${lecture?`<button class="pill lg lec" id="lecBtn" type="button" aria-pressed="false" title="Крупный шрифт, без меню и служебной информации">${ic('<path class="scr" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}<span>Режим лекции</span></button>`:''}
  <div class="theme-sw" id="themeBtn" role="radiogroup" aria-label="Оформление"><button type="button" role="radio" data-th="light" aria-label="Светлое оформление" title="Светлое"><svg class="ts-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><g class="rays"><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/></g></svg></button><button type="button" role="radio" data-th="dark" aria-label="Тёмное оформление" title="Тёмное"><svg class="ts-cloud" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 18.5h9.6a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 6.7 10.6 4 4 0 0 0 7.2 18.5Z"/></svg></button></div>
</div>
<div class="side-veil" id="sideVeil"></div>
<div class="alpha" role="note">АЛЬФА версия ${FP.VERSION}</div>`);
  const tsw=FP.$('#themeBtn'),applyTh=th=>{const l=th==='light';if(l)root.dataset.theme='light';else delete root.dataset.theme;FP.store.set('fp-theme',l?'light':'dark');FP.metaTheme();tsw.querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b.dataset.th===(l?'light':'dark')));document.dispatchEvent(new Event('fp-theme'))};
  /* смена оформления «как в кино»: свет медленно гаснет и медленно разгорается */
  const setTh=th=>{const cur=root.dataset.theme==='light'?'light':'dark';if(th===cur){applyTh(th);return}
    tsw.querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b.dataset.th===th));
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){applyTh(th);return}
    if(document.startViewTransition){root.classList.add('th-vt',th==='light'?'th-up':'th-down');
      const vt=document.startViewTransition(()=>applyTh(th));vt.finished.finally(()=>root.classList.remove('th-vt','th-up','th-down'));return}
    let v=FP.$('#thVeil');if(!v){v=document.createElement('div');v.id='thVeil';document.body.appendChild(v)}
    v.className=th==='light'?'up':'down';requestAnimationFrame(()=>{v.classList.add('on');setTimeout(()=>{applyTh(th);v.classList.remove('on')},900)})};
  tsw.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-checked',b.dataset.th===(root.dataset.theme==='light'?'light':'dark'));b.onclick=()=>setTh(b.dataset.th)});
  FP.slide(tsw,{active:b=>b.getAttribute('aria-checked')==='true',pick:b=>setTh(b.dataset.th)});
  if(lecture){let t; const lb=FP.$('#lecBtn');
    lb.onclick=()=>{const on=root.classList.toggle('lecture');lb.setAttribute('aria-pressed',on);lb.querySelector('span').textContent=on?'Выйти из режима':'Режим лекции';lb.dataset.w='';measure();fold()};}
  /* кнопки панели – кружки со значком; при наведении раскрываются с подписью.
     Вокруг раскрытой кнопки запас 28 px: курсор может чуть выйти за кнопку, и она не сворачивается.
     Если курсор ушёл дальше – кнопка сворачивается через 2 с. */
  const lgs=[...document.querySelectorAll('.topbar .pill.lg')],ZONE=28,WAIT=2000,TB=new Map(lgs.map(b=>[b,{open:false,t:0}]));
  const measure=()=>lgs.forEach(b=>{b.classList.add('nm');b.style.width='';b.dataset.w=b.offsetWidth;b.classList.remove('nm');b.style.width=(b.classList.contains('is-c')?42:b.dataset.w)+'px'});
  const setOpen=(b,o)=>{const s=TB.get(b);clearTimeout(s.t);s.t=0;s.open=o;b.classList.toggle('is-c',!o);b.style.width=(o?b.dataset.w:42)+'px'};
  const fold=()=>lgs.forEach(b=>setOpen(b,TB.get(b).open));
  lgs.forEach(b=>{b.classList.add('is-c');
    b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')setOpen(b,true)});
    b.addEventListener('focus',()=>setOpen(b,true));b.addEventListener('blur',()=>{const s=TB.get(b);clearTimeout(s.t);s.t=setTimeout(()=>setOpen(b,false),WAIT)})});
  addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;lgs.forEach(b=>{const s=TB.get(b);if(!s.open||b===document.activeElement)return;const r=b.getBoundingClientRect();
    const near=e.clientX>r.left-ZONE&&e.clientX<r.right+ZONE&&e.clientY>r.top-ZONE&&e.clientY<r.bottom+ZONE;
    if(near){clearTimeout(s.t);s.t=0}else if(!s.t)s.t=setTimeout(()=>setOpen(b,false),WAIT)})},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>lgs.forEach(b=>{const s=TB.get(b);if(s.open&&!s.t)s.t=setTimeout(()=>setOpen(b,false),WAIT)}));
  (document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>{measure();fold()});addEventListener('resize',measure);
  /* телефон: нижнее меню прячется при прокрутке вниз и возвращается при прокрутке вверх */
  {let ly=scrollY,acc=0;addEventListener('scroll',()=>{const y=scrollY,d=y-ly;ly=y;if(Math.sign(d)!==Math.sign(acc))acc=0;acc+=d;
    if(y<60||acc<-24)root.classList.remove('dock-hide');else if(acc>40)root.classList.add('dock-hide')},{passive:true})}
  /* «В начало» появляется после прокрутки */
  const tt=()=>root.classList.toggle('tt-show',scrollY>innerHeight*.8);
  addEventListener('scroll',tt,{passive:true});tt();
  FP.$('#toTop').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  /* на узком экране боковая панель выезжает по кнопке «Темы» */
  const close=()=>root.classList.remove('side-open');
  if(FP.$('#sideBtn'))FP.$('#sideBtn').onclick=()=>root.classList.toggle('side-open');
  FP.$('#sideVeil').onclick=close;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('side-open'))close()});
  document.addEventListener('click',e=>{if(e.target.closest('#fpSide a'))close()});
  /* плавное появление страницы и плавный уход при переходе между страницами тренажёра */
  root.classList.add('fp-enter');requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('fp-in')));
  addEventListener('pageshow',e=>{if(e.persisted)root.classList.remove('fp-leave')});
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||a.target)return;
    const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;
    if(a.hasAttribute('data-intro')&&FP.introPending()){e.preventDefault();FP.intro({then:u.href});return}
    if(u.pathname===location.pathname&&(u.hash||a.getAttribute('href')==='#'))return;
    e.preventDefault();root.classList.add('fp-leave');setTimeout(()=>{location.href=u.href},380);
  });
  FP.reveal(document);
  FP.news();FP.cookie();
};

/* ---------- видео-предисловие ----------
   Открывается поверх страницы. Звук включается сразу, если переход начат нажатием (так разрешают браузеры).
   Если браузер запретил звук (например, страницу открыли по ссылке), видео идёт без звука и крупная кнопка
   предлагает включить звук. После просмотра – плавный переход к темам. */
const INTRO_KEY='fp-meteo-intro-seen';
FP.introPending=()=>FP.store.get(INTRO_KEY)!=='1';
FP.intro=(o={})=>{
  if(document.getElementById('fpIntro'))return;
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.insertAdjacentHTML('beforeend',`<div class="intro" id="fpIntro" role="dialog" aria-modal="true" aria-label="Предисловие к курсу">
  <div class="intro-box">
    <div class="intro-head"><div><span class="kick">Предисловие к курсу</span><b>Авиационная метеорология</b></div>
      <button class="btn intro-skip" type="button">${o.label||(o.then?'Перейти к темам '+FP.AR:'Закрыть')}</button></div>
    <div class="intro-frame"><video id="fpIntroV" src="assets/video/predislovie.mp4" poster="assets/video/predislovie.jpg" playsinline preload="auto" controls></video>
      <button class="intro-sound" type="button" hidden><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg><span>Включить звук</span></button></div>
  </div></div>`);
  const m=document.getElementById('fpIntro'),v=m.querySelector('video'),snd=m.querySelector('.intro-sound');
  document.body.style.overflow='hidden';
  requestAnimationFrame(()=>requestAnimationFrame(()=>m.classList.add('on')));
  const go=()=>{v.muted=false;v.play().then(()=>{snd.hidden=true}).catch(()=>{v.muted=true;v.play().catch(()=>{});snd.hidden=false})};
  go();
  snd.onclick=()=>{v.muted=false;v.currentTime=v.currentTime<2?0:v.currentTime;v.play();snd.hidden=true};
  const done=()=>{FP.store.set(INTRO_KEY,'1');v.pause();m.classList.remove('on');m.classList.add('off');
    setTimeout(()=>{m.remove();document.body.style.overflow='';
      if(!o.then)return;const u=new URL(o.then,location.href);
      if(u.pathname===location.pathname){const t=u.hash&&document.querySelector(u.hash);if(t)t.scrollIntoView({behavior:RM?'auto':'smooth'});}
      else{root.classList.add('fp-leave');setTimeout(()=>{location.href=u.href},380)}},RM?0:750)};
  v.addEventListener('ended',done);
  m.querySelector('.intro-skip').onclick=done;
  m.addEventListener('click',e=>{if(e.target===m)done()});
  addEventListener('keydown',function k(e){if(e.key==='Escape'&&document.getElementById('fpIntro')){removeEventListener('keydown',k);done()}});
};

FP.reveal = el=>{
  const items=el.querySelectorAll('.rv:not(.in)');
  if(!('IntersectionObserver' in window)){items.forEach(x=>x.classList.add('in'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
  items.forEach(x=>io.observe(x));
};
FP.CR='© 2026 М.&nbsp;Д.&nbsp;Назаркин, В.&nbsp;И.&nbsp;Тимофеев. Все права защищены';
FP.LEGAL = `
<p><b>О назначении тренажёра.</b> Раздел «Метеорология» тренажёра «Формула полёта» – вспомогательное учебное средство. Он создан для самостоятельной работы обучающихся и для методической поддержки преподавателей, ведущих дисциплины метеорологического цикла. Материалы раздела не заменяют аудиторных занятий, учебной литературы, указанной в рабочей программе дисциплины, и указаний преподавателя. Если они расходятся с аудиторными занятиями, рабочей программой или рекомендованной литературой, приоритет принадлежит последним. Раздел находится в стадии открытого бета-тестирования и может содержать неточности; замечания принимаются с благодарностью.</p>
<p>Примеры, метеорологические сводки, карты и расчёты приведены в иллюстративных целях и не являются официальной метеорологической информацией, прогнозом погоды или эксплуатационной документацией. Сведения о самолёте DA&nbsp;40&nbsp;NG, оборудовании Garmin G1000 и воздушных судах с высокой степенью автоматизации (SSJ&nbsp;100) тоже учебные; наименования принадлежат их правообладателям, тренажёр не связан с ними и не одобрен ими. При подготовке и выполнении полётов следует пользоваться официальной метеорологической информацией и действующими нормативными документами.</p>
<p><b>Правовая информация.</b> ${FP.CR.replace(' Все права защищены','')} Правообладатели – Назаркин Максим Дмитриевич и Тимофеев Вадим Иванович. Тексты, интерактивные модели, программный код и оформление тренажёра являются объектами авторских прав (ст.&nbsp;1259 Гражданского кодекса Российской Федерации); программа для ЭВМ охраняется как литературное произведение (ст.&nbsp;1261 ГК&nbsp;РФ). Авторские права возникают в силу создания произведения и не требуют регистрации (п.&nbsp;4 ст.&nbsp;1259 ГК&nbsp;РФ); исключительное право принадлежит М.&nbsp;Д.&nbsp;Назаркину и В.&nbsp;И.&nbsp;Тимофееву (ст.&nbsp;1229, 1270 ГК&nbsp;РФ), знак охраны авторского права проставлен в соответствии со ст.&nbsp;1271 ГК&nbsp;РФ. Все права защищены. Доступ к тренажёру предоставляется правообладателями для самостоятельного обучения. Цитирование допускается в порядке ст.&nbsp;1274 ГК&nbsp;РФ с указанием правообладателя и источника. Копирование, переработка, распространение и иное использование тренажёра, его программного кода, моделей, текстов и оформления, в том числе частично, возможны только с письменного согласия правообладателей.</p>
<p><b>Ответственность.</b> Незаконное использование результатов интеллектуальной деятельности влечёт ответственность, установленную законодательством Российской Федерации: гражданско-правовую, включая взыскание компенсации в размере от 10&nbsp;тыс. до 5&nbsp;млн&nbsp;руб. за каждый случай нарушения (ст.&nbsp;1301 ГК&nbsp;РФ), административную (ст.&nbsp;7.12 КоАП&nbsp;РФ) и уголовную (ст.&nbsp;146 УК&nbsp;РФ). Правообладатели фиксируют факты неправомерного использования и защищают свои права в установленном законом порядке.</p>
<p id="fp-storage"><b>Cookie и данные в браузере.</b> Тренажёр не использует рекламные и аналитические cookie, счётчики посещений и не передаёт сведения о Ваших посещениях третьим лицам. В локальном хранилище Вашего браузера сохраняется только то, без чего сайт не работает: тема оформления, вид боковой панели и фона, уровень эффекта «жидкое стекло», положения ползунков и вкладок, ответы самопроверки, отметки прогресса и просмотренных разделов, последний открытый раздел, признаки того, что Вы уже видели предисловие, окно «Что нового» и это уведомление. Эти данные остаются на Вашем устройстве, их можно удалить в настройках браузера. Сайт размещён на GitHub Pages: при обращении к странице хостинг может обрабатывать технические данные (например, IP-адрес) по своим правилам.</p>
<p><b>Шрифт и сторонние компоненты.</b> Шрифты Unbounded, Cormorant Garamond, Golos Text, JetBrains Mono, Tektur, Russo One, Exo 2 и Jura распространяются по лицензии <a href="https://openfontlicense.org" target="_blank" rel="noopener">SIL Open Font License 1.1</a>. Отображение формул – библиотека MathJax, лицензия <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener">Apache License 2.0</a>. Анимации интерфейса – библиотеки Motion (лицензия MIT) и GSAP с модулями ScrollTrigger и SplitText (стандартная бесплатная лицензия GreenSock). Трёхмерные сцены – библиотека three.js (лицензия MIT). Объёмные облака, графика истории «от парты до кабины», модель высотомера и остальные модели – собственный программный код и графика. Права на эти компоненты принадлежат их правообладателям; в тренажёре они используются на условиях указанных лицензий.</p>
<p><b>Источники данных.</b> Модель Земли в разделе 1.1 – карта NASA Blue Marble (NASA / Goddard Space Flight Center, Visible Earth), общественное достояние; облака и фронты – собственная процедурная графика. Карты в истории 1.1: дневная поверхность Земли, Церера и спутники планет (кроме Луны) – снимки NASA, JPL, USGS и NASA Earth Observatory (Blue Marble), общественное достояние; карты спутников подготовлены в пакете Wakusei Planets (J. Morris, MIT). Солнце, Меркурий, Венера, Луна, Марс, Юпитер, Сатурн и его кольца, Уран, Нептун, облака, ночные огни и рельеф Земли, Млечный Путь – © Solar System Scope (solarsystemscope.com), по лицензии <a href="https://creativecommons.org/licenses/by/4.0" target="_blank" rel="noopener">CC BY 4.0</a>; карты уменьшены и пересжаты, рельеф Луны и Меркурия построен по яркости карт. Формы астероидов (Бенну, Итокава, Эрос, Тоутатис, Географ, Клеопатра, Голевка, Митра) и модели аппаратов «Паркер», МКС и Mars Reconnaissance Orbiter – NASA 3D Resources (NASA), упрощены; использованы как образцы формы, глыбы пояса на схеме условные. Учебные тексты, примеры и задачи тренажёра – собственные материалы авторов.</p>
<p><b>Версия.</b> ${FP.VERSION} – сборка от ${FP.VDATE}, ${FP.VTIME}.</p>
<p><b>Статус тренажёра.</b> «Формула полёта» – инициативная разработка. Тренажёр не является официальным ресурсом какой-либо образовательной организации или метеорологической службы и не размещён ими.</p>
<p><b>Контакты правообладателей.</b> Вопросы, замечания и обращения правообладателей: Назаркин М.&nbsp;Д., <a href="mailto:Milleinelium@yandex.ru">Milleinelium@yandex.ru</a>.</p>`;
/* правовая информация по пунктам: каждый пункт раскрывается, как в АиДП; назначение и права открыты сразу */
FP.LEGAL=FP.LEGAL.trim().split(/\n(?=<p(?: id="[^"]+")?><b>)/).map(c=>{const m=/^<p( id="[^"]+")?><b>([^<]+?)\.<\/b>\s*/.exec(c);if(!m)return c;const t=m[2];return `<details class="lg-s"${m[1]||''}${/^(О назначении|Правовая информация)/.test(t)?' open':''}><summary>${t}</summary><p>${c.slice(m[0].length)}</details>`}).join('\n');
/* окно «Правовая информация» (главная, плашка о хранении данных): текст копируется из подвала, как в АиДП */
FP.legal = (at)=>{let m=document.getElementById('fpLegal');
  if(!m){document.body.insertAdjacentHTML('beforeend',`<div class="legal" id="fpLegal" role="dialog" aria-modal="true" aria-labelledby="fpLegalT" hidden><div class="legal-box glass"><div class="legal-head"><h2 id="fpLegalT">Правовая информация</h2><button class="legal-x" type="button" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="legal-body">${FP.LEGAL.replace('id="fp-storage"','id="fp-storage-w"')}</div></div></div>`);
    m=document.getElementById('fpLegal');const close=()=>{m.classList.remove('on');setTimeout(()=>{m.hidden=true},300);document.body.style.overflow=''};
    m.querySelector('.legal-x').onclick=close;m.addEventListener('click',e=>{if(e.target===m)close()});addEventListener('keydown',e=>{if(e.key==='Escape'&&!m.hidden)close()})}
  m.hidden=false;document.body.style.overflow='hidden';requestAnimationFrame(()=>m.classList.add('on'));m.querySelector('.legal-x').focus();
  if(at==='storage'){const d=m.querySelector('#fp-storage-w');if(d)d.open=true;if(d)setTimeout(()=>d.scrollIntoView({block:'start'}),30)}};
/* ---------- плашка о хранении данных в браузере (один раз, ключ fp-meteo-cookie-ok) ---------- */
FP.cookie=()=>{const K='fp-meteo-cookie-ok';if(FP.store.get(K)==='1'||document.getElementById('fpCookie'))return;
  const busy=()=>root.classList.contains('lecture')||document.querySelector('#fpIntro:not([hidden]),.fp-news-ov,.fp-modal,.fp-dlg.on');
  const show=()=>{if(busy())return void setTimeout(show,1500);
    document.body.insertAdjacentHTML('beforeend',`<div class="fp-cookie" id="fpCookie" role="region" aria-label="Хранение данных"><p><b>Файлы cookie не используются.</b> В браузере на Вашем устройстве хранятся только настройки, тема, ответы самопроверки и прогресс – на сервер они не передаются.</p><div class="ck-b"><button type="button" class="pill" data-more>Подробнее</button><button type="button" class="btn lime" data-ok>Понятно</button></div></div>`);
    const c=document.getElementById('fpCookie');requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('on')));
    const hide=()=>{FP.store.set(K,'1');c.classList.remove('on');setTimeout(()=>c.remove(),400)};
    c.querySelector('[data-ok]').onclick=hide;c.querySelector('[data-more]').onclick=()=>{hide();FP.legal('storage')}};
  setTimeout(show,2500)};
/* ---------- номер версии и окно «Что нового» ----------
   При каждом выпуске: поднять FP.VERSION и заменить пункты FP.NEWS (3–5 пунктов). Окно показывается один раз на версию. */
const NI={glass:'<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M7 10.5c.8-.9 2-1.2 3-1"/>',phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.5h2"/>',
  text:'<path d="M5 6h14M5 10.5h14M5 15h9"/><path d="M17 14l2.5 2.5L17 19"/>',
  tag:'<path d="M4 12.5V5h7.5L20 13.5 13.5 20z"/><circle cx="8.3" cy="8.8" r="1.3"/>',
  star:'<path d="M12 3.5l1.9 5 5.1 1.9-5.1 1.9-1.9 5-1.9-5L5 10.4l5.1-1.9z"/>',
  chart:'<path d="M4 19.5h16"/><path d="M6 16l4-5 3.5 3 4.5-7"/>',
  doc:'<path d="M6 3.5h9l3 3V20.5H6z"/><path d="M15 3.5v3h3M9 11h6M9 14.5h6"/>',
  reset:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>',
  nav:'<path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  prog:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
  back:'<path d="M10 6l-6 6 6 6M4 12h16"/>',
  plan:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'};
FP.NEWS=[
  ['star','Подробные планеты в 1.1','новые карты всех планет и Луны, при подлёте на компьютере – в высоком разрешении.'],
  ['glass','Земля как из космоса','рельеф, блеск океана, настоящие облака и огни городов на ночной стороне.'],
  ['full','Настоящие астероиды','в поясе – формы реальных астероидов по данным NASA, рядом с Землёй и Марсом – модели аппаратов.'],
  ['plan','Млечный Путь','на фоне Солнечной системы.']];
FP.news=()=>{const K='fp-meteo-news-seen';if(FP.store.get(K)===FP.VERSION)return;
  const ov=document.createElement('div');ov.className='fp-news-ov';
  ov.innerHTML=`<div class="fp-news" role="dialog" aria-modal="true" aria-labelledby="fpNewsT"><h4 id="fpNewsT">Что нового</h4><p class="nv-sub">Версия ${FP.VERSION} от ${FP.VDATE}</p><ul>${FP.NEWS.map(x=>`<li><i aria-hidden="true"><svg viewBox="0 0 24 24">${NI[x[0]]}</svg></i><span><b>${x[1]}</b>${x[2]}</span></li>`).join('')}</ul><button type="button" class="nv-ok">Окей</button></div>`;
  const onKey=e=>{if(e.key==='Escape')close()};
  const close=()=>{FP.store.set(K,FP.VERSION);document.removeEventListener('keydown',onKey);ov.classList.remove('on');setTimeout(()=>ov.remove(),400)};
  ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.nv-ok'))close()});
  /* не поверх видео-предисловия и не в режиме лекции */
  const show=()=>{if(root.classList.contains('lecture'))return;if(document.getElementById('fpIntro')){setTimeout(show,1500);return}
    document.body.appendChild(ov);document.addEventListener('keydown',onKey);requestAnimationFrame(()=>requestAnimationFrame(()=>ov.classList.add('on')))};
  setTimeout(show,2200)};
FP.footer = (home)=>`<footer class="foot"><div class="foot-row">
  <a class="foot-brand" href="index.html">${FP.logo()}<span>Формула полёта</span></a>
  ${home?'<button class="home-legal" type="button" onclick="FP.legal()">Правовая информация</button>':'<button class="foot-legal" type="button" aria-expanded="false" aria-controls="footMore" onclick="FP.footMore(this)">Правовая информация<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'}
  <span class="foot-alpha">АЛЬФА версия ${FP.VERSION}</span>
  <span class="foot-c">${FP.CR}</span></div>
  ${home?'':`<div class="foot-more" id="footMore"><div><div class="foot-body">${FP.LEGAL}</div></div></div>`}</footer>`;
FP.footMore=b=>{const m=document.getElementById('footMore'),o=!m.classList.contains('open');m.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.classList.toggle('open',o);
  if(o)setTimeout(()=>m.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'}),350)};

/* ---------- графики ---------- */
FP.plot = (svg,o)=>{
  const W=340,Hh=270,ml=46,mr=14,mt=12,mb=36,pw=W-ml-mr,ph=Hh-mt-mb;
  const X=x=>ml+(x-o.x0)/(o.x1-o.x0)*pw,Y=y=>mt+ph-(y-o.y0)/(o.y1-o.y0)*ph;let s='';
  s+=`<defs><linearGradient id="${svg.id}g" x1="0" x2="1"><stop offset="0" stop-color="var(--lime)" stop-opacity="0"/><stop offset="1" stop-color="var(--lime)" stop-opacity=".2"/></linearGradient></defs>`;
  o.yt.forEach(y=>{s+=`<line x1="${ml}" x2="${ml+pw}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--line)"/><text x="${ml-6}" y="${Y(y)+3}" text-anchor="end">${FP.f(y)}</text>`});
  o.xt.forEach(x=>{s+=`<line y1="${mt}" y2="${mt+ph}" x1="${X(x)}" x2="${X(x)}" stroke="var(--line)" stroke-dasharray="2 3"/><text x="${X(x)}" y="${mt+ph+14}" text-anchor="middle">${FP.f(x)}</text>`});
  if(o.band) s+=`<rect x="${ml}" width="${pw}" y="${Y(o.band[1])}" height="${Y(o.band[0])-Y(o.band[1])}" fill="var(--lime-soft)"/><text x="${ml+pw-4}" y="${Y(o.band[1])-4}" text-anchor="end">${o.bandLabel||''}</text>`;
  if(o.fill){const p=o.series[0].pts;s+=`<path d="M${X(o.x0)} ${Y(p[0][1])}`+p.map(q=>`L${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join('')+`L${X(o.x0)} ${Y(p[p.length-1][1])}Z" fill="url(#${svg.id}g)"/>`}
  o.series.forEach(se=>{s+=`<path d="${se.pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${se.c}" stroke-width="2" ${se.dash?'stroke-dasharray="5 4"':''}/>`});
  if(o.hline!=null) s+=`<line x1="${ml}" x2="${ml+pw}" y1="${Y(o.hline)}" y2="${Y(o.hline)}" stroke="var(--ink)" stroke-opacity=".35"/>`;
  (o.marks||[]).forEach(m=>{s+=`<circle cx="${X(m[0])}" cy="${Y(m[1])}" r="5" fill="${m[2]}" stroke="var(--bg)" stroke-width="2"/>`});
  s+=`<text x="${ml+pw/2}" y="${Hh-4}" text-anchor="middle">${o.xl}</text><text x="12" y="${mt+ph/2}" text-anchor="middle" transform="rotate(-90 12 ${mt+ph/2})">${o.yl||'H, км'}</text>`;
  svg.innerHTML=s;
};

/* ---------- самопроверка: первый вариант в списке – верный ---------- */
FP.quiz = (host,secId,Q)=>{
  const key='fp-meteo-quiz-'+secId, saved=FP.store.json(key,{});
  const order=Q.map(()=>{const a=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a});
  host.innerHTML=`<div class="row" style="justify-content:space-between;max-width:84ch"><span class="note">Выберите один ответ. После выбора появится объяснение.</span><span class="chip" data-score></span></div>`+
    Q.map((q,i)=>`<div class="q glass" data-i="${i}"><p>${i+1}. ${q[0]}</p><div class="opts">${order[i].map(k=>`<button type="button" data-k="${k}">${q[1][k]}</button>`).join('')}</div><div class="fb" hidden></div></div>`).join('');
  const show=(qd,i,k)=>{qd.querySelectorAll('button').forEach(x=>{x.disabled=true;if(+x.dataset.k===0)x.classList.add('ok')});
    if(k!==0)qd.querySelector(`[data-k="${k}"]`).classList.add('bad');const fb=qd.querySelector('.fb');fb.hidden=false;fb.innerHTML=(k===0?'Верно. ':'Неверно. ')+Q[i][2];if(/\\\(/.test(Q[i][2]))FP.typeset(fb)};
  const score=()=>{const v=Object.values(saved);host.querySelector('[data-score]').textContent=`${v.filter(x=>x===0).length} из ${Q.length}`};
  host.querySelectorAll('.q').forEach(qd=>{const i=+qd.dataset.i;if(i in saved)show(qd,i,saved[i])});
  host.addEventListener('click',e=>{const b=e.target.closest('.opts button');if(!b||b.disabled)return;const qd=b.closest('.q'),i=+qd.dataset.i,k=+b.dataset.k;saved[i]=k;FP.store.put(key,saved);show(qd,i,k);score();document.dispatchEvent(new CustomEvent('fp-quiz',{detail:{sec:secId}}))});
  score();
  return ()=>{FP.store.del(key)};
};

/* ---------- страница темы ----------
   cfg = {topic:'t1', n:1, title, sections:[{id,n,title,rpd,f,tabs:{theory,model,flight,quiz},mount:{model(el),flight(el)},quiz:[...]}]} */
const TAB_NAMES={theory:'Теория',model:'Модель',flight:'В полёте',quiz:'Проверь себя'};
const TAB_ORDER=['theory','model','flight','quiz'];
const ICO={rpd:'<path d="M6 3.5h9l3 3V20.5H6z"/><path d="M15 3.5v3h3M9 11h6M9 14.5h6M9 18h4"/>',
  bug:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16v.5"/>',
  reset:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v4h4"/>',
  full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  shrink:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  up:'<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',
  hand:'<path d="M9 11.5V5.2a1.6 1.6 0 0 1 3.2 0v5.3M12.2 10V8.6a1.6 1.6 0 0 1 3.2 0V11M15.4 10.2a1.6 1.6 0 0 1 3.2 0v4.3c0 3.6-2.5 6-6 6h-.7c-2 0-3.4-.9-4.5-2.5L4.6 14a1.6 1.6 0 0 1 2.6-1.9L9 14"/>'};
FP.ico=(k,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;

/* ---------- окно поверх страницы: закрывается крестиком, нажатием мимо и Esc ---------- */
FP.modal=(title,body,o={})=>{
  const m=document.createElement('div');m.className='fp-modal'+(o.cls?' '+o.cls:'');
  m.innerHTML=`<div class="fm-box" role="dialog" aria-modal="true" aria-label="${title.replace(/<[^>]+>/g,'')}"><div class="fm-head"><h2>${title}</h2><button class="fm-x" type="button" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="fm-body">${body}</div></div>`;
  const back=document.activeElement;
  const onKey=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  const close=()=>{document.removeEventListener('keydown',onKey,true);m.classList.remove('on');setTimeout(()=>m.remove(),300);if(back&&back.focus)back.focus({preventScroll:true});if(o.onclose)o.onclose()};
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('.fm-x,[data-close]'))close()});
  document.addEventListener('keydown',onKey,true);document.body.appendChild(m);
  requestAnimationFrame(()=>requestAnimationFrame(()=>m.classList.add('on')));
  FP.typeset(m);return {el:m,close};
};

/* соседние разделы по всей дисциплине: для перехода между страницами тем */
FP.allSecs=()=>FP.TOPICS.flatMap(g=>g.items).flatMap(t=>t.href?t.secs.map(x=>({n:x[0],title:x[1],href:`${t.href}#${x[2]}`,soon:!!x[3]})):[{n:String(t.n),title:t.t,href:`${t.page}#s${t.n}`,soon:true}]);

/* ---------- страница темы ----------
   cfg = {topic:'t1', n:1, title, sections:[{id,n,title,rpd,f,tabs:{theory,model,flight,quiz},mount:{theory(el),model(el),flight(el)},quiz:[...]}]} */
FP.topic = cfg=>{root.classList.add("fp-topic");
  const stKey='fp-meteo-state', state=FP.store.json(stKey,{}), visKey='fp-meteo-visited', visited=new Set(FP.store.json(visKey,[]));
  const app=document.createElement('div');app.className='app';
  app.innerHTML=FP.side(cfg.n)+`
    <main class="work"><div class="whead"><div><div class="kick" id="sKick"></div><h1 id="sTitle"></h1>
      <div class="wh-act"><button class="wh-b" type="button" id="sRpdB">${FP.ico('rpd')}<span>Эта тема в РПД</span></button><button class="wh-b" type="button" id="sErrB">${FP.ico('bug')}<span>Нашли ошибку?</span></button></div></div>
      <div class="fbox" id="sF"></div></div>
    <div id="views"></div><nav class="sec-foot" id="pager" aria-label="Соседние разделы"></nav>${FP.footer()}</main>`;
  const TP=FP.TOPICS.flatMap(g=>g.items).find(t=>t.n===cfg.n)||{};
  document.body.appendChild(app);FP.sideInit();
  const views={}, secs=cfg.sections;let cur=null;FP.cfg=cfg;
  const save=()=>FP.store.put(stKey,state);
  function build(sec){
    const st=state[sec.id]||{}, v=document.createElement('div');v.className='sec-view';
    /* раздел-история: одна длинная страница без вкладок */
    if(sec.story){v.classList.add('is-story');v.innerHTML=`<div class="story">${sec.story}</div>`;FP.$('#views').appendChild(v);
      if(sec.mount&&sec.mount.story)sec.mount.story(v);FP.typeset(v);return v}
    const tabs=[...TAB_ORDER.filter(t=>sec.tabs[t]!=null),...Object.keys(sec.tabs).filter(t=>!TAB_ORDER.includes(t))];
    const one=tabs.length<2;
    v.innerHTML=`<div class="sec-bar"${one?' hidden':''}><div class="tabs glass" role="tablist">${tabs.map(t=>`<button class="tab" role="tab" data-t="${t}" type="button">${TAB_NAMES[t]||sec.tabNames&&sec.tabNames[t]||t}</button>`).join('')}</div><button class="reset" type="button" hidden title="Вернуть все ползунки в начальное положение">${FP.ico('reset')}<span>Сброс</span></button></div>`+
      tabs.map(t=>`<div class="pane" data-p="${t}" role="tabpanel">${t==='model'?`<div class="pane-tools"><button class="pt-b fs-b" type="button">${FP.ico('full')}<span>На весь экран</span></button></div>`:''}${sec.tabs[t]}</div>`).join('');
    // восстановить ползунки до запуска моделей
    v.querySelectorAll('input[type=range]').forEach(r=>{if(st[r.id]!=null)r.value=st[r.id]});
    v.addEventListener('input',e=>{if(e.target.type==='range'){(state[sec.id]=state[sec.id]||{})[e.target.id]=e.target.value;save()}});
    const pick=t=>{v.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));v.querySelectorAll('.pane').forEach(p=>p.hidden=p.dataset.p!==t);
      (state[sec.id]=state[sec.id]||{}).tab=t;save();sec.tab=t;
      if(t==='theory'||t==='flight')FP.terms(v.querySelector(`[data-p="${t}"]`));
      const seen=new Set(FP.store.json('fp-meteo-tabs-'+sec.id,[]));seen.add(t);FP.store.put('fp-meteo-tabs-'+sec.id,[...seen]);
      document.dispatchEvent(new CustomEvent('fp-tab',{detail:{sec:sec.id,tab:t}}));
      FP.hint(v.querySelector(`[data-p="${t}"]`));dispatchEvent(new Event('resize'))};
    v.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(b)pick(b.dataset.t)});
    v.__pick=t=>{if(tabs.includes(t))pick(t)};
    FP.store.set('fp-meteo-quiz-n-'+sec.id,`${sec.quiz?sec.quiz.length:0}/${tabs.length}`);
    if(sec.quiz)FP.store.put('fp-meteo-quiz-q-'+sec.id,sec.quiz.map(q=>String(q[0]).replace(/<[^>]+>/g,'').replace(/\\\(|\\\)/g,'')));
    sec.allTabs=tabs;
    requestAnimationFrame(()=>FP.slide(v.querySelector('.tabs'),{item:'.tab'}));
    if(sec.mount)Object.keys(sec.mount).forEach(t=>{const p=v.querySelector(`[data-p="${t}"]`);if(p)sec.mount[t](p)});
    if(sec.quiz)FP.quiz(v.querySelector('[data-p="quiz"] .quiz-host'),sec.id,sec.quiz);
    /* «Сброс» – только там, где есть ползунки или переключатели */
    const rb=v.querySelector('.reset');
    if(v.querySelector('.pane input[type=range],.pane .seg'))rb.hidden=false;
    rb.onclick=()=>{const tab=(state[sec.id]||{}).tab;state[sec.id]={tab};save();const y=scrollY;v.remove();delete views[sec.id];show(sec.id,{keep:1});scrollTo(0,y)};
    /* модель на весь экран */
    v.querySelectorAll('.fs-b').forEach(b=>b.onclick=()=>FP.fullPane(b.closest('.pane'),b));
    FP.$('#views').appendChild(v);FP.typeset(v);
    pick(st.tab&&tabs.includes(st.tab)?st.tab:tabs[0]);
    return v;
  }
  function nav(cid){
    if(!FP.$('#snav'))return;
    if(cfg.plan){FP.$('#snav').innerHTML=cfg.plan.map(x=>`<li><span class="pl-i">${x}</span></li>`).join('');FP.$('#snav').classList.add('plan');return}
    FP.$('#snav').innerHTML=secs.map(s=>`<li><a href="#${s.id}" ${s.id===cid?'aria-current="page"':''}${s.stub?' class="is-soon"':''}><span class="num">${s.n}</span><span>${s.short||s.title}</span>${s.stub?'<span class="soon-b">скоро</span>':`<span class="dot ${FP.secDone(s.id)?'ok':visited.has(s.id)?'done':''}" ${FP.secDone(s.id)?'title="Раздел пройден полностью"':''}></span>`}</a></li>`).join('');
  }
  function show(id,o={}){
    const sec=secs.find(s=>s.id===id)||secs[0];cur=sec;FP.cur=sec;root.classList.toggle('no-pat',!!sec.story);
    visited.add(sec.id);FP.store.put(visKey,[...visited]);
    FP.store.put('fp-meteo-last',{href:location.pathname.split('/').pop()+'#'+sec.id,n:sec.n,title:sec.short||sec.title});
    Object.values(views).forEach(x=>x.hidden=true);
    if(!views[sec.id])views[sec.id]=build(sec);
    views[sec.id].hidden=false;
    FP.$('#sKick').textContent=`Раздел ${sec.n}`;FP.$('#sTitle').innerHTML=`<span class="shine">${(sec.h1||sec.title).replace(/<\/?em[^>]*>/g,'')}</span>`;
    const f=FP.$('#sF');f.hidden=!sec.f;f.innerHTML=sec.f||'';FP.typeset(f);
    /* история 1.1: заголовок лежит на фоне космоса, «Эта тема в РПД» и «Нашли ошибку?» – в конце истории */
    {const act=FP.$('.wh-act');if(act){if(sec.story){let end=views[sec.id].querySelector('.story-end');if(!end){end=document.createElement('div');end.className='story-end';views[sec.id].appendChild(end)}end.appendChild(act)}
      else if(act.previousElementSibling!==FP.$('#sTitle'))FP.$('#sTitle').after(act)}}
    root.classList.toggle('story-head',!!sec.story);
    nav(sec.id);if(sec.story)setTimeout(()=>checkDone(sec.id),0);
    /* низ раздела: предыдущий – в начало – следующий, в том числе на соседних страницах */
    const all=FP.allSecs(),here=location.pathname.split('/').pop()||'index.html',gi=all.findIndex(x=>x.href===`${here}#${sec.id}`);
    const pr=gi>0?all[gi-1]:null,nx=gi>=0&&gi<all.length-1?all[gi+1]:null;
    const lnk=(x,dir)=>x?`<a class="sf-${dir}${x.soon?' soon':''}" href="${x.href.startsWith(here+'#')?x.href.slice(here.length):x.href}"><small>${dir==='prev'?FP.AL+' Предыдущий раздел':'Следующий раздел '+FP.AR}</small><b>${x.n} ${x.title}</b></a>`
      :`<a class="sf-${dir}" href="index.html"><small>${dir==='prev'?FP.AL+' На главную':'На главную '+FP.AR}</small><b>Формула полёта. Метеорология</b></a>`;
    FP.$('#pager').innerHTML=lnk(pr,'prev')+`<button class="sf-top" type="button">${FP.ico('up')}<span>В начало</span></button>`+lnk(nx,'next');
    {const nx=FP.$('#pager .sf-next');if(nx&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){nx.classList.remove('call');void nx.offsetWidth;nx.classList.add('call');io.disconnect()}},{threshold:.7});io.observe(nx)}}
    FP.$('#pager .sf-top').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    if(!o.keep)window.scrollTo(0,0);
    FP.toc.build();
  }
  /* «Эта тема в РПД» и «Нашли ошибку?» */
  FP.$('#sRpdB').onclick=()=>FP.modal('Эта тема в РПД',`<p class="fm-kick">Дисциплина «Авиационная метеорология», раздел ${cfg.n}${TP.rpdT?` «${TP.rpdT}»`:''}</p>${TP.rpd?`<p>${TP.rpd[0].toUpperCase()+TP.rpd.slice(1)}.</p>`:''}${TP.pz?`<p><b>Практическое занятие:</b> ${TP.pz}.</p>`:''}${cur&&cur.rpd&&!TP.rpd?`<p>${cur.rpd}</p>`:''}<p class="fm-note">Названия разделов и тем – по рабочей программе дисциплины для профиля ЛЭГВС (25.03.03 «Аэронавигация»).</p>`);
  FP.$('#sErrB').onclick=()=>{const s=cur?`раздел ${cur.n} «${(cur.short||cur.title)}»`:'';
    FP.modal('Нашли ошибку?',`<p>Опечатка в тексте, неверная формула или странное поведение модели – напишите нам, мы поправим.</p><p>Укажите, где это: ${s}, вкладка и что именно не так. Снимок экрана очень помогает.</p><p class="fm-mail"><a href="mailto:Milleinelium@yandex.ru?subject=${encodeURIComponent('Метеорология, '+s)}">Milleinelium@yandex.ru</a></p><div class="fm-row"><a class="btn lime" href="mailto:Milleinelium@yandex.ru?subject=${encodeURIComponent('Метеорология, '+s)}">Написать письмо</a><button class="btn" type="button" data-copy>Скопировать адрес</button></div>`);
    const c=document.querySelector('.fp-modal:last-child [data-copy]');if(c)c.onclick=()=>{(navigator.clipboard?navigator.clipboard.writeText('Milleinelium@yandex.ru'):Promise.reject()).then(()=>{c.textContent='Адрес скопирован'}).catch(()=>{c.textContent='Milleinelium@yandex.ru'})}};
  /* раздел пройден полностью: открыты все вкладки и «Проверь себя» без ошибок */
  const checkDone=id=>{const s=secs.find(x=>x.id===id);if(!s||s.stub||(!s.story&&!s.allTabs))return;
    const seen=FP.store.json('fp-meteo-tabs-'+id,[]),qz=FP.store.json('fp-meteo-quiz-'+id,{});
    const ok=s.story?true:s.allTabs.every(t=>seen.includes(t))&&(!s.quiz||s.quiz.every((q,i)=>qz[i]===0));
    const d=new Set(FP.store.json('fp-meteo-done',[]));if(ok===d.has(id))return;ok?d.add(id):d.delete(id);FP.store.put('fp-meteo-done',[...d]);nav(cur.id)};
  document.addEventListener('fp-tab',e=>checkDone(e.detail.sec));document.addEventListener('fp-quiz',e=>checkDone(e.detail.sec));
  /* переход к месту внутри страницы: раздел, вкладка, абзац или положение прокрутки */
  FP.open=t=>{if(t.id&&(!cur||cur.id!==t.id)&&secs.some(s=>s.id===t.id)){history.replaceState(null,'','#'+t.id);show(t.id)}
    const v=views[cur.id];if(t.tab&&v&&v.__pick)v.__pick(t.tab);
    setTimeout(()=>{if(t.find){const p=v&&(v.querySelector('.pane:not([hidden])')||v);const el=FP.findIn(p,t.find);if(el)FP.flash(el)}else if(t.y!=null)scrollTo(0,t.y);FP.backBtn()},t.find?250:60)};
  const route=()=>show(location.hash.slice(1)||secs[0].id);
  addEventListener('hashchange',route);route();
  {let g=null;try{g=JSON.parse(sessionStorage.getItem('fp-meteo-go'));sessionStorage.removeItem('fp-meteo-go')}catch(e){}
   if(g)setTimeout(()=>FP.open(g),350);else FP.backBtn()}
  if(FP.introPending())setTimeout(()=>FP.intro({label:'К теме '+FP.AR}),500);
  document.addEventListener('fp-theme',()=>{Object.values(views).forEach(v=>v.dispatchEvent(new Event('rerender')))});
};

/* модель на весь экран: панель занимает всё окно, Esc или кнопка возвращают обратно */
FP.fullPane=(p,b)=>{const on=!p.classList.contains('fs');p.classList.toggle('fs',on);root.classList.toggle('pane-fs',on);
  b.innerHTML=on?`${FP.ico('shrink')}<span>Свернуть</span>`:`${FP.ico('full')}<span>На весь экран</span>`;
  if(on){p.scrollTop=0;const k=e=>{if(e.key==='Escape'&&p.classList.contains('fs')){FP.fullPane(p,b)}if(!p.classList.contains('fs'))removeEventListener('keydown',k)};addEventListener('keydown',k)}
  dispatchEvent(new Event('resize'))};

/* подсказка «потяните» при первом показе модели с ползунками */
FP.hint=pane=>{if(!pane||FP.store.get('fp-meteo-hint-drag')==='1')return;
  const r=pane.querySelector('input[type=range]');if(!r||pane.hidden)return;
  setTimeout(()=>{if(pane.hidden||pane.querySelector('.drag-hint')||FP.store.get('fp-meteo-hint-drag')==='1')return;
    const ctl=r.closest('.ctl')||r.parentNode;ctl.classList.add('has-hint');
    ctl.insertAdjacentHTML('beforeend',`<div class="drag-hint" role="note">${FP.ico('hand')}<span>Потяните ползунок – модель пересчитается сразу</span></div>`);
    const h=ctl.querySelector('.drag-hint');
    const off=()=>{FP.store.set('fp-meteo-hint-drag','1');h.classList.add('out');setTimeout(()=>{h.remove();ctl.classList.remove('has-hint')},500);pane.removeEventListener('input',off)};
    pane.addEventListener('input',off);h.onclick=off;setTimeout(()=>{if(h.isConnected)off()},7000)},600)};

/* страница раздела, который ещё готовится: план «что здесь будет» */
FP.soonPage=n=>{const tp=FP.TOPICS.flatMap(g=>g.items).find(t=>t.n===n);
  FP.topic({topic:'t'+n,n,title:tp.t,plan:tp.plan,sections:[{id:'s'+n,n:String(n),title:tp.t,short:tp.t,stub:1,
    tabs:{theory:`<div class="soon-box glass"><div class="soon-ic">${FP.ico('rpd')}</div><div><div class="kick">Раздел готовится</div><h3 class="h">Что здесь будет</h3>
      <ul>${tp.plan.map(x=>`<li>${x[0].toUpperCase()+x.slice(1)}</li>`).join('')}</ul>
      <p class="note">Как и в готовых разделах: сначала теория научным языком и «Простыми словами», затем интерактивная модель, примеры «В полёте» на DA&nbsp;40&nbsp;NG и SSJ&nbsp;100 и «Проверь себя».</p>
      <div class="row"><a class="btn lime" href="t1.html" data-intro>Раздел 1</a><a class="btn" href="t2.html">Раздел 2</a></div></div></div>`}}]})};
FP.slider=(id,label,min,max,step,val)=>`<div class="ctl"><div class="top"><label for="${id}">${label}</label><output id="o-${id}"></output></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
FP.vals=(el,ids)=>ids.map(i=>+el.querySelector('#'+i).value);
FP.out=(el,id,txt)=>{el.querySelector('#o-'+id).textContent=txt};
FP.bind=(el,fn)=>{el.addEventListener('input',e=>{if(e.target.type==='range')fn()});fn()};

/* ====================== 3.2: инструменты ======================
   Глоссарий с подсказками в тексте, окно инструментов (поиск, глоссарий, «Мой прогресс», калькулятор МСА),
   переход к месту с подсветкой и «Вернуться к …», настройки. */
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* текст блока без формул MathJax – одинаково для индекса поиска и для поиска места на странице */
FP.textOf=el=>{const c=el.cloneNode(true);c.querySelectorAll('mjx-container,script,style,svg,.fp-tip').forEach(x=>x.remove());return c.textContent.replace(/[\u200b\u200c]/g,'').replace(/\s+/g,' ').trim()};
const norm=t=>String(t).toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();

/* ---------- глоссарий: определения взяты из теории разделов 1–2 ----------
   [термин, формула TeX или '', определение, раздел, основа для поиска в тексте] */
FP.GLOSS=[
 ['Стандартная атмосфера (СА, МСА)','','Условное вертикальное распределение температуры, давления и плотности воздуха, которое по международному соглашению представляет среднегодовое состояние атмосферы для средних широт (около 45° с. ш.). В России действует ГОСТ 4401-81.','t1.html#s14','стандартн[а-я]* атмосфер[а-я]*|МСА'],
 ['Тропосфера','','Нижний основной слой атмосферы. Температура падает с высотой в среднем на 0,65 °C на 100 м. Более 80 % массы атмосферы и около 90 % водяного пара; здесь образуются облака, циклоны и антициклоны.','t1.html#s13','тропосфер[а-я]*'],
 ['Тропопауза','','Переходный слой толщиной от нескольких сотен метров до 1–2 км, где падение температуры с высотой прекращается или резко ослабевает. Задерживающий слой: часто служит верхней границей облачности.','t1.html#s13','тропопауз[а-я]*'],
 ['Стратосфера','','Слой над тропопаузой. До 20–25 км температура почти постоянна (−56,5 °C в СА), выше растёт почти до 0 °C из-за поглощения ультрафиолета озоном. Водяного пара ничтожно мало, облака редки.','t1.html#s13','стратосфер[а-я]*'],
 ['Мезосфера','','Слой над стратопаузой (около 50–55 км), где температура падает с высотой; у верхней границы, в мезопаузе, – самые низкие температуры в атмосфере, около −90 °C.','t1.html#s13','мезосфер[а-я]*'],
 ['Озоносфера','','Слой повышенной концентрации озона в стратосфере. Озон поглощает ультрафиолетовое излучение Солнца и служит источником тепла для стратосферы.','t1.html#s13','озоносфер[а-я]*'],
 ['Ионосфера','','Область ионизированного воздуха в мезосфере и термосфере с высокой электропроводностью. Отражает, преломляет и поглощает радиоволны, особенно КВ-диапазона.','t1.html#s13','ионосфер[а-я]*'],
 ['Аэрозоли','','Пыль, дым, кристаллы морских солей, вулканический пепел. Ухудшают видимость и служат ядрами конденсации.','t1.html#s12','аэрозол[а-я]*'],
 ['Вертикальный градиент температуры','\\gamma = -\\dfrac{\\Delta T}{\\Delta H}\\cdot 100','Изменение температуры на 100 м высоты, °C/100 м. γ > 0 – температура падает с высотой.','t2.html#s21','вертикальн[а-я]* градиент[а-я]*'],
 ['Изотермия','\\gamma = 0','Слой, в котором вертикальный градиент температуры равен нулю: температура с высотой не меняется.','t2.html#s21','изотерми[а-я]*'],
 ['Инверсия','\\gamma < 0','Слой, в котором вертикальный градиент температуры отрицательный: температура с высотой растёт.','t2.html#s21','инверси[а-я]*'],
 ['Кривая стратификации','','График распределения температуры по высоте по данным зондирования.','t2.html#s21','крив[а-я]* стратификаци[а-я]*'],
 ['Адвекция','','Горизонтальный перенос тёплого или холодного воздуха.','t2.html#s21','адвекци[а-я]*'],
 ['Точка росы','T_d','Температура, до которой нужно охладить воздух при неизменных давлении и влагосодержании, чтобы он стал насыщенным.','t2.html#s21','точк[а-я]* росы'],
 ['Дефицит точки росы','\\Delta = t - T_d','Разность температуры воздуха и точки росы: чем она меньше, тем ближе туман и низкая облачность.','t2.html#s21','дефицит[а-я]* точки росы'],
 ['Упругость водяного пара','e','Парциальное давление водяного пара, гПа. Упругость насыщения E зависит только от температуры.','t2.html#s21','упругост[а-я]* (водяного )?пара'],
 ['Относительная влажность','f = \\dfrac{e}{E}\\cdot 100\\,\\%','Отношение упругости водяного пара к упругости насыщения при той же температуре, в процентах.','t2.html#s21','относительн[а-я]* влажност[а-я]*'],
 ['Удельная влажность','s \\approx \\dfrac{622\\,e}{p}','Масса водяного пара в 1 кг воздуха, г/кг. Не меняется при нагревании, охлаждении, расширении и сжатии воздуха, если нет конденсации или испарения.','t2.html#s21','удельн[а-я]* влажност[а-я]*'],
 ['Абсолютная влажность','a','Масса водяного пара в 1 м³ воздуха, г/м³.','t2.html#s21','абсолютн[а-я]* влажност[а-я]*'],
 ['Атмосферное давление','p','Сила, действующая со стороны атмосферы на единицу площади; численно равно весу столба воздуха единичного сечения до верхней границы атмосферы. 1 гПа = 1 мбар = 100 Па.','t2.html#s21','атмосферн[а-я]* давлени[а-я]*'],
 ['Плотность воздуха','\\rho = \\dfrac{p}{RT}','Масса единицы объёма воздуха, кг/м³. Непосредственно не измеряется, а вычисляется из уравнения состояния. Тем больше, чем выше давление и ниже температура.','t2.html#s21','плотност[а-я]* воздуха'],
 ['Аэрологическая диаграмма','','Термодинамический график, на котором по осям отложены температура и давление (в логарифмическом масштабе). На бланк нанесены изобары, изотермы, сухие и влажные адиабаты.','t2.html#s22','аэрологическ[а-я]* диаграмм[а-я]*'],
 ['Сухие адиабаты','','Линии равной потенциальной температуры: по ним изменяется температура поднимающегося ненасыщенного воздуха, около 1 °C на 100 м.','t2.html#s22','сух[а-я]* адиабат[а-я]*'],
 ['Барическая ступень','h \\approx \\dfrac{8000\\,(1 + \\alpha t)}{p}','Высота, на которую надо подняться, чтобы давление понизилось на 1 гПа, м/гПа. У уровня моря при 0 °C около 8 м/гПа, на 5 км – около 15 м/гПа.','t2.html#s25','барическ[а-я]* ступен[а-я]*'],
 ['Барометрическая высота','','Высота в СА, на которой давление равно фактическому на уровне полёта. По ней тарирована шкала высотомера.','t1.html#s14','барометрическ[а-я]* высот[а-я]*'],
 ['Высота по плотности','','Высота в СА с той же плотностью воздуха, что и фактическая (плотностная высота).','t1.html#s14','высот[а-я]* по плотности|плотностн[а-я]* высот[а-я]*'],
 ['QFE','','Давление на уровне порога ВПП. Высотомер показывает высоту над аэродромом, на земле – ноль.','t2.html#s25','QFE'],
 ['QNH','','Давление, приведённое к уровню моря по СА. Высотомер показывает высоту над уровнем моря, на земле – превышение аэродрома.','t2.html#s25','QNH'],
 ['QNE','','Стандартная установка 1013,25 гПа (760 мм рт. ст.), полёт по эшелонам; высотомер показывает барометрическую высоту.','t2.html#s25','QNE'],
 ['QFF','','Давление, приведённое к уровню моря по фактической температуре; используется на картах погоды.','t2.html#s25','QFF'],
 ['Эшелон перехода','','Наименьший эшелон, лежащий выше высоты перехода не меньше чем на слой перехода. При низком давлении эшелон перехода поднимается.','t2.html#s25','эшелон[а-я]* перехода'],
 ['Барическое поле','','Распределение атмосферного давления в пространстве; поле скалярное. На картах его изображают изобарами.','t2.html#s26','барическ[а-я]* пол[а-я]*'],
 ['Барический градиент','','Вектор, направленный по нормали к изобарической поверхности в сторону уменьшения давления; по модулю равен изменению давления на единицу расстояния.','t2.html#s26','барическ[а-я]* градиент[а-я]*'],
 ['Циклон','','Барическая система с пониженным к центру давлением, изобары замкнуты. Барический градиент направлен к центру.','t2.html#s26','циклон[а-я]*'],
 ['Антициклон','','Барическая система с повышенным к центру давлением. Градиент направлен от центра.','t2.html#s26','антициклон[а-я]*'],
 ['Ложбина','','Полоса пониженного давления между областями повышенного, вытянутая от циклона. Изобары V-образны.','t2.html#s26','ложбин[а-я]*'],
 ['Гребень','','Полоса повышенного давления между областями пониженного, вытянутая от антициклона. Изобары U-образны.','t2.html#s26','гребн[а-я]*|гребень'],
 ['Седловина','','Поле между двумя циклонами (или ложбинами) и двумя антициклонами (или гребнями), расположенными крест-накрест. Ветры слабые и неустойчивые.','t2.html#s26','седловин[а-я]*'],
 ['Погода','','Состояние атмосферы, характеризующееся комплексом атмосферных явлений и физических (метеорологических) величин в определённый момент или промежуток времени.','t1.html#s11',''],
 ['Климат','','Многолетний, относительно устойчивый режим погоды в данном регионе, определяемый его географическими условиями.','t1.html#s11','']];
FP.GLOSS.forEach(g=>{g.rx=g[4]?new RegExp('(^|[^а-яёa-z])('+g[4].replace(/ /g,'[\\s\\u00a0]+')+')(?![а-яёa-z])','i'):null});
const secLabel=href=>{const x=FP.allSecs().find(s=>s.href===href);return x?`${x.n} ${x.title}`:''};
const gf=g=>g[1]?`\\(${g[1]}\\)`:'';

/* подчёркивание терминов: первое упоминание каждого термина на вкладке */
FP.terms=pane=>{if(!pane||pane.dataset.terms||FP.store.get('fp-meteo-terms')==='0')return;pane.dataset.terms='1';
  const used={};
  const w=document.createTreeWalker(pane,NodeFilter.SHOW_TEXT,{acceptNode(n){const p=n.parentElement;if(!p||!n.nodeValue||n.nodeValue.length<4)return NodeFilter.FILTER_REJECT;
    if(p.closest('mjx-container,a,button,h1,h2,h3,h4,label,output,.fp-term,.q,.opts,script,style,svg,select,table,.ro,.ctl,.kick,.g1000,.stub,.soon-box'))return NodeFilter.FILTER_REJECT;
    return p.closest('p,li')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
  const q=[];while(w.nextNode())q.push(w.currentNode);
  let n;while((n=q.shift())){for(let k=0;k<FP.GLOSS.length;k++){const g=FP.GLOSS[k];if(used[k]||!g.rx)continue;
    const m=g.rx.exec(n.nodeValue);if(!m)continue;used[k]=1;
    const mid=n.splitText(m.index+m[1].length),tail=mid.splitText(m[2].length);
    const sp=document.createElement('span');sp.className='fp-term';sp.tabIndex=0;sp.dataset.g=k;sp.setAttribute('role','button');sp.setAttribute('aria-label',m[2]+' – определение');
    mid.parentNode.replaceChild(sp,mid);sp.appendChild(mid);q.unshift(n,tail);break}}};
let tip=null,tipFor=null;
const showTip=el=>{const g=FP.GLOSS[+el.dataset.g];if(!g)return;
  if(!tip){tip=document.createElement('div');tip.className='fp-tip';tip.setAttribute('role','tooltip');document.body.appendChild(tip);
    tip.addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(a){e.preventDefault();hideTip();FP.go(a.dataset.go,{tab:'theory',back:1})}})}
  tipFor=el;const here=FP.cur?location.pathname.split('/').pop()+'#'+FP.cur.id:'',lab=g[3]!==here?secLabel(g[3]):'';
  tip.innerHTML=`<b>${esc(g[0])}</b>${g[1]?`<span class="tf">${gf(g)}</span>`:''}<span class="td">${esc(g[2])}</span>${lab?`<a href="${g[3]}" data-go="${g[3]}">Подробнее: ${esc(lab)} ${FP.AR}</a>`:''}`;
  FP.typeset(tip);tip.classList.add('on');tip.t0=Date.now();
  const r=el.getBoundingClientRect(),wd=Math.min(340,innerWidth-20);tip.style.width=wd+'px';
  tip.style.left=Math.max(10,Math.min(innerWidth-wd-10,r.left))+'px';
  const h=tip.offsetHeight||160;tip.style.top=(r.bottom+8+h>innerHeight?Math.max(10,r.top-8-h):r.bottom+8)+'px'};
const hideTip=()=>{if(tip)tip.classList.remove('on');tipFor=null};
document.addEventListener('mouseover',e=>{if(matchMedia('(hover:none)').matches)return;const t=e.target.closest&&e.target.closest('.fp-term');if(t)showTip(t);else if(!(e.target.closest&&e.target.closest('.fp-tip')))hideTip()});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.fp-term');if(t){if(tipFor===t&&Date.now()-tip.t0>400)hideTip();else if(tipFor!==t)showTip(t);return}if(!(e.target.closest&&e.target.closest('.fp-tip')))hideTip()});
document.addEventListener('focusin',e=>{if(e.target.classList&&e.target.classList.contains('fp-term'))showTip(e.target)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tip&&tip.classList.contains('on'))hideTip()});
addEventListener('scroll',()=>{if(tip&&tip.classList.contains('on'))hideTip()},{passive:true});

/* ---------- переход к месту: раздел, вкладка, абзац; подсветка и «Вернуться к …» ---------- */
const GO='fp-meteo-go',BACK='fp-meteo-back';
const ss={get(k){try{return JSON.parse(sessionStorage.getItem(k))}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
FP.here=()=>{const c=FP.cur;return c?{href:location.pathname.split('/').pop()+'#'+c.id,tab:c.tab,y:scrollY,label:`${c.n} ${c.short||c.title}`}:null};
FP.go=(href,o={})=>{const [page,id]=href.split('#'),here=location.pathname.split('/').pop()||'index.html';
  if(o.back){const h=FP.here();if(h&&h.href!==href)ss.set(BACK,h)}
  const t={id,tab:o.tab||null,find:o.find||null,y:o.y};
  if((page||here)===here&&FP.open){FP.open(t);return}
  ss.set(GO,t);root.classList.add('fp-leave');setTimeout(()=>{location.href=href},300)};
FP.flash=el=>{if(!el)return;el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  el.classList.remove('anchor-flash');void el.offsetWidth;el.classList.add('anchor-flash');setTimeout(()=>el.classList.remove('anchor-flash'),4200)};
FP.findIn=(pane,find)=>{if(!pane||!find)return null;const f=norm(find);
  return [...pane.querySelectorAll('h3,h4,p,li,.callout,.q')].find(e=>norm(FP.textOf(e)).includes(f))||null};
/* кнопка «Вернуться к …» */
FP.backBtn=()=>{const b=ss.get(BACK);let el=document.getElementById('fpBack');if(!b){if(el)el.remove();return}
  if(!el){el=document.createElement('button');el.id='fpBack';el.type='button';el.className='fp-back';document.body.appendChild(el)}
  el.innerHTML=`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l-6 6 6 6M4 12h16"/></svg><span>Вернуться к ${esc(b.label)}</span><i class="x" aria-label="Скрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></i>`;
  el.onclick=e=>{ss.del(BACK);el.remove();if(e.target.closest('.x'))return;FP.go(b.href,{tab:b.tab,y:b.y})};
  requestAnimationFrame(()=>el.classList.add('on'))};
/* ссылки на другие разделы в тексте: <a href="t2.html#s25" data-tab="theory" data-find="начало абзаца"> */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.xref');if(!a||e.metaKey||e.ctrlKey)return;e.preventDefault();e.stopPropagation();
  const href=a.getAttribute('href'),here=location.pathname.split('/').pop();FP.go(href.startsWith('#')?here+href:href,{tab:a.dataset.tab,find:a.dataset.find,back:1})},true);

/* ---------- окно инструментов ---------- */
const TI={search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',gloss:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  prog:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',calc:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
FP.ti=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${TI[k]}</svg>`;
let dlg=null,dTop,dBody,curT='search',lastFocus=null;
const loadIdx=cb=>{if(window.FP_SEARCH){cb();return}const s=document.createElement('script');s.src='assets/search-index.js';s.onload=cb;s.onerror=cb;document.head.appendChild(s)};
FP.tools=t=>{if(!dlg){dlg=document.createElement('div');dlg.className='fp-dlg';dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-label','Инструменты');
    dlg.innerHTML=`<div class="fp-dlg-box"><div class="fp-dlg-tabs" role="tablist">${[['search','Поиск'],['gloss','Глоссарий'],['prog','Мой прогресс'],['calc','Калькулятор МСА']].map(x=>`<button type="button" role="tab" data-t="${x[0]}">${FP.ti(x[0])}<span>${x[1]}</span></button>`).join('')}<button type="button" class="fm-x" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="fp-dlg-top"></div><div class="fp-dlg-body"></div></div>`;
    document.body.appendChild(dlg);dTop=dlg.querySelector('.fp-dlg-top');dBody=dlg.querySelector('.fp-dlg-body');
    dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.fm-x')){closeTools();return}const b=e.target.closest('[data-t]');if(b)setT(b.dataset.t)})}
  lastFocus=document.activeElement;dlg.classList.add('on');root.classList.add('fp-dlg-on');setT(t||'search')};
const closeTools=()=>{if(!dlg)return;dlg.classList.remove('on');root.classList.remove('fp-dlg-on');hideTip();if(lastFocus&&lastFocus.focus)try{lastFocus.focus({preventScroll:true})}catch(e){}};
document.addEventListener('keydown',e=>{const k=(e.key||'').toLowerCase(),open=dlg&&dlg.classList.contains('on');
  if((e.metaKey||e.ctrlKey)&&(k==='k'||k==='л')){e.preventDefault();open?closeTools():FP.tools('search');return}
  if(e.key==='/'&&!/^(input|textarea|select)$/i.test(e.target.tagName||'')&&!e.target.isContentEditable&&!open&&!document.querySelector('.fp-modal,.fp-news-ov,#fpIntro')){e.preventDefault();FP.tools('search');return}
  if(k==='escape'&&open){e.stopPropagation();closeTools()}});
const setT=t=>{curT=t;dlg.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));dTop.innerHTML='';dBody.innerHTML='';dBody.scrollTop=0;
  ({search:tSearch,gloss:tGloss,prog:tProg,calc:tCalc})[t]()};
const mark=(txt,words)=>{let h=esc(txt);words.forEach(w=>{if(w.length<2)return;h=h.replace(new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/е/g,'[её]')+')','gi'),'<mark>$1</mark>')});return h};
const snip=(txt,w)=>{const i=norm(txt).indexOf(w);if(i<0)return txt.slice(0,150)+(txt.length>150?'…':'');const a=Math.max(0,i-60);return (a?'…':'')+txt.slice(a,a+170)+(a+170<txt.length?'…':'')};
function tSearch(){
  dTop.innerHTML=`<label class="fp-sbox">${FP.ti('search')}<input type="search" placeholder="Поиск: раздел, термин, формула, вопрос" aria-label="Поиск по тренажёру" autocomplete="off"><kbd>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></label>`;
  const inp=dTop.querySelector('input');setTimeout(()=>inp.focus(),60);
  const run=()=>{const q=norm(inp.value);if(q.length<2){dBody.innerHTML=`<p class="fp-hint">Наберите хотя бы две буквы. Ищем по названиям разделов, тексту теории и «В полёте», вопросам «Проверь себя» и глоссарию.</p>`;return}
    const ws=q.split(' ').filter(Boolean),hit=t=>ws.every(w=>norm(t).includes(w)),res=[];
    FP.allSecs().forEach(s=>{if(hit(s.n+' '+s.title))res.push({w:9,href:s.href,h:`${s.n} ${s.title}`,sub:s.soon?'раздел готовится':'раздел',tab:null})});
    FP.GLOSS.forEach((g,i)=>{if(hit(g[0]+' '+g[2]))res.push({w:hit(g[0])?8:4,gl:i,h:g[0],sub:'глоссарий',x:g[2]})});
    ((window.FP_SEARCH||{}).items||[]).forEach(it=>{const full=it.hd+' '+it.x;if(hit(full))res.push({w:(hit(it.hd)?3:1)+(it.tab==='theory'?1:0),href:it.href,tab:it.tab,find:it.f,h:`${it.n} ${it.s}`,sub:({theory:'теория',model:'модель',flight:'в полёте',quiz:'проверь себя'})[it.tab]+(it.hd?' – '+it.hd:''),x:it.x})});
    res.sort((a,b)=>b.w-a.w);const top=res.slice(0,40);
    dBody.innerHTML=top.length?`<p class="fp-hint">Найдено: ${res.length}${res.length>40?', показаны первые 40':''}</p><ul class="fp-res">${top.map((r,i)=>`<li><button type="button" data-i="${i}"><b>${mark(r.h,ws)}</b><small>${esc(r.sub)}</small>${r.x?`<span>${mark(snip(r.x,ws[0]),ws)}</span>`:''}</button></li>`).join('')}</ul>`
      :`<p class="fp-hint">Ничего не найдено. Попробуйте другое слово или начало слова: «инверс», «QNH», «точка росы».</p>`;
    dBody.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const r=top[+b.dataset.i];if(r.gl!=null){setT('gloss');const el=dBody.querySelector(`[data-g="${r.gl}"]`);if(el){el.scrollIntoView({block:'center'});el.classList.add('anchor-flash')}return}
      closeTools();FP.go(r.href,{tab:r.tab,find:r.find,back:1})})};
  inp.addEventListener('input',run);inp.addEventListener('keydown',e=>{if(e.key==='Enter'){const b=dBody.querySelector('[data-i]');if(b)b.click()}});
  run();loadIdx(()=>{if(curT==='search')run()})}
function tGloss(){
  dTop.innerHTML=`<label class="fp-sbox">${FP.ti('search')}<input type="search" placeholder="Найти термин" aria-label="Найти термин" autocomplete="off"></label>`;
  const inp=dTop.querySelector('input'),list=[...FP.GLOSS.map((g,i)=>({g,i}))].sort((a,b)=>a.g[0].localeCompare(b.g[0],'ru'));
  const draw=()=>{const q=norm(inp.value);dBody.innerHTML=`<dl class="fp-gl">${list.filter(x=>!q||norm(x.g[0]+' '+x.g[2]).includes(q)).map(({g,i})=>`<div data-g="${i}"><dt>${esc(g[0])}${g[1]?` <span class="tf">${gf(g)}</span>`:''}</dt><dd>${esc(g[2])}${secLabel(g[3])?` <a href="${g[3]}" data-go="${g[3]}">${esc(secLabel(g[3]))} ${FP.AR}</a>`:''}</dd></div>`).join('')||'<p class="fp-hint">Такого термина пока нет.</p>'}</dl>`;FP.typeset(dBody)};
  dBody.onclick=e=>{const a=e.target.closest('[data-go]');if(a){e.preventDefault();closeTools();FP.go(a.dataset.go,{tab:'theory',back:1})}};
  inp.addEventListener('input',draw);draw()}
/* прогресс: открытые вкладки и результат «Проверь себя» по каждому разделу */
FP.secDone=id=>(FP.store.json('fp-meteo-done',[])).includes(id);
function tProg(){dBody.onclick=null;
  const vis=new Set(FP.store.json('fp-meteo-visited',[])),done=new Set(FP.store.json('fp-meteo-done',[]));
  const ready=FP.TOPICS.flatMap(g=>g.items).filter(t=>t.href);let all=0,dn=0,weak=[];
  const rows=ready.map(t=>`<h4>Раздел ${t.n}. ${esc(t.short||t.t)}</h4><ul class="fp-prog">${t.secs.filter(x=>!x[3]).map(x=>{const id=x[2],qz=FP.store.json('fp-meteo-quiz-'+id,{}),qn=FP.store.get('fp-meteo-quiz-n-'+id),tabs=FP.store.json('fp-meteo-tabs-'+id,[]);
      const ok=Object.values(qz).filter(v=>v===0).length,ans=Object.keys(qz).length;all++;if(done.has(id))dn++;
      (FP.store.json('fp-meteo-quiz-q-'+id,[])).forEach((q,i)=>{if(qz[i]!=null&&qz[i]!==0)weak.push({id,href:`${t.href}#${id}`,n:x[0],q})});
      const st=done.has(id)?'done':vis.has(id)?'seen':'';
      return `<li class="${st}"><a href="${t.href}#${id}" data-href="${t.href}#${id}"><i>${st==='done'?FP.ti('check'):''}</i><span><b>${x[0]} ${esc(x[1])}</b><small>${st==='done'?'пройден полностью':vis.has(id)?`открыто вкладок: ${tabs.length}${qn?` из ${qn.split('/')[1]}`:''}${ans?`, тест: ${ok} из ${qn?qn.split('/')[0]:ans}`:''}`:'ещё не открыт'}</small></span></a></li>`}).join('')}</ul>`).join('');
  dBody.innerHTML=`<div class="fp-pbar"><div><b>${dn} из ${all}</b> разделов пройдено полностью</div><i style="--p:${all?dn/all*100:0}%"></i></div><p class="fp-hint">Раздел считается пройденным, когда открыты все его вкладки и «Проверь себя» решён без ошибок. Прогресс хранится только в этом браузере.</p>${rows}
    ${weak.length?`<h4>Вопросы для повторения</h4><ul class="fp-weak">${weak.map(w=>`<li><a href="${w.href}" data-href="${w.href}" data-tab="quiz">${esc(w.n)}: ${esc(w.q)}</a></li>`).join('')}</ul>`:''}
    <div class="fm-row"><button class="btn" type="button" data-reset>Сбросить прогресс</button></div>`;
  dBody.querySelectorAll('[data-href]').forEach(a=>a.onclick=e=>{e.preventDefault();closeTools();FP.go(a.dataset.href,{tab:a.dataset.tab,back:1})});
  dBody.querySelector('[data-reset]').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='А Вы уверены? Нажмите ещё раз';return}
    try{Object.keys(localStorage).filter(k=>/^fp-meteo-(quiz-|tabs-|visited|done|last)/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}tProg()}}
/* калькулятор МСА: высота, температура, давление, плотность, скорость звука */
function tCalc(){dBody.onclick=null;const {ISA:I,f}=FP;
  dTop.innerHTML=`<div class="fp-calc-in"><label>Высота в СА<input type="number" inputmode="decimal" step="any" value="3000" data-h></label><div class="seg" data-u><button type="button" data-v="m" aria-pressed="true">м</button><button type="button" data-v="ft" aria-pressed="false">ft</button></div><span class="or">или</span><label>Давление, гПа<input type="number" inputmode="decimal" step="any" data-p placeholder="например, 700"></label></div>`;
  const h=dTop.querySelector('[data-h]'),p=dTop.querySelector('[data-p]'),u=dTop.querySelector('[data-u]');let unit='m';FP.slide(u);
  const draw=H=>{if(!isFinite(H)||H<-2000||H>47000){dBody.innerHTML='<p class="fp-hint">Калькулятор считает от −2000 до 47 000 м (до 20 км – как в ГОСТ 4401-81 по тропосфере и изотермическому слою).</p>';return}
    if(H>20000){dBody.innerHTML='<p class="fp-hint">Выше 20 км в СА начинается рост температуры – этот слой калькулятор пока не считает. Введите высоту до 20 000 м.</p>';return}
    const T=I.T(H),P=I.P(H),R=I.RHO(H),a=Math.sqrt(I.K*I.R*T);
    dBody.innerHTML=`<div class="ro-grid fp-calc">${FP.ro('hl','Высота',`${f(H)} м`,`${f(H/I.FT)} ft, ${FP.fl(H)}`)}${FP.ro('','Температура',`${FP.sg(T-273.15,1)} °C`,`${f(T,2)} K`)}${FP.ro('','Давление',`${f(P/100,1)} гПа`,`${f(P/133.322,1)} мм рт. ст.`)}${FP.ro('','Плотность',`${f(R,4)} кг/м³`,`${FP.fr('ρ','ρ₀')} = ${f(R/I.RHO0,3)}`)}${FP.ro('','Скорость звука',`${f(a,1)} м/с`,`${f(a*3.6)} км/ч`)}${FP.ro('','Барическая ступень',`${f(I.R*T/(I.G*P)*100,1)} м/гПа`,'на этой высоте')}</div>
      <p class="fp-hint">Формулы: \\(T = T_0 - \\beta H\\) до 11 км, выше – изотермия 216,65 K; \\(p = p_0\\left(1 - \\dfrac{\\beta H}{T_0}\\right)^{5{,}256}\\); \\(\\rho = \\dfrac{p}{RT}\\); \\(a = \\sqrt{kRT}\\). Подробнее – раздел <a href="t1.html#s14" data-go="t1.html#s14">1.4 Стандартная атмосфера</a>.</p>`;
    FP.typeset(dBody);dBody.querySelector('[data-go]').onclick=e=>{e.preventDefault();closeTools();FP.go('t1.html#s14',{tab:'theory',back:1})}};
  const fromH=()=>{p.value='';const v=parseFloat(String(h.value).replace(',','.'));draw(unit==='ft'?v*I.FT:v)};
  const fromP=()=>{const v=parseFloat(String(p.value).replace(',','.'));if(!isFinite(v)||v<=0)return fromH();const H=I.Hp(v*100);h.value=Math.round(unit==='ft'?H/I.FT:H);draw(H)};
  h.addEventListener('input',fromH);p.addEventListener('input',fromP);
  u.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.v===unit)return;u.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    const v=parseFloat(h.value);unit=b.dataset.v;if(isFinite(v))h.value=Math.round(unit==='ft'?v/I.FT:v*I.FT);fromH()});
  fromH()}

/* ---------- настройки ---------- */
FP.settings=()=>{const gl=FP.glassOn?FP.glassOn():FP.store.get('fp-meteo-glass')!=='0',tm=FP.store.get('fp-meteo-terms')!=='0';
  const sw=(k,on,t,s)=>`<div class="fp-set"><div><b>${t}</b><small>${s}</small></div><div class="seg" data-k="${k}"><button type="button" data-v="1" aria-pressed="${on}">Вкл</button><button type="button" data-v="0" aria-pressed="${!on}">Выкл</button></div></div>`;
  const ch=(k,cur,t,sub,opts)=>`<div class="fp-set wide"><div><b>${t}</b><small>${sub}</small></div><div class="seg" data-k="${k}">${opts.map(o=>`<button type="button" data-v="${o[0]}" aria-pressed="${o[0]===cur}">${o[1]}</button>`).join('')}</div></div>`;
  const m=FP.modal('Настройки',sw('glass',gl,'Жидкое стекло','преломление и блики на бегунках вкладок и меню. Выключите, если компьютер или телефон греется.')+sw('terms',tm,'Подсказки терминов','подчёркивание терминов в тексте и определение при наведении.')+ch('side',root.dataset.sideLook,'Боковая панель','вид панели в светлой теме.',FP.SIDE_LOOKS)+ch('bg',root.dataset.bg,'Фон страницы','еле заметный неподвижный узор под материалом разделов.',FP.BGS)+ch('dirf',root.dataset.dirf,'Шрифт слова «Направления»','подпись под логотипом «Формула полёта» – выберите, какой шрифт оставить.',FP.DIRF.map(x=>[x[0],`<span class="df-${x[0]}${root.dataset.dirit==='1'?' df-it':''}">${x[1]}</span>`]))+sw('dirit',root.dataset.dirit==='1','Курсив для «Направления»','наклонное начертание выбранного шрифта.')+'<p class="fm-note">Настройки хранятся только в этом браузере.</p>',{cls:'fp-set-m'});
  m.el.querySelectorAll('.seg').forEach(g=>{FP.slide(g);g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    const k=g.dataset.k,on=b.dataset.v==='1';
    if(k==='glass'){if(on&&FP.glassWarn&&FP.glassWarn()&&!b.dataset.sure){b.dataset.sure=1;g.insertAdjacentHTML('afterend','<p class="fp-sure">Сейчас компьютер работает от батареи или это телефон – стекло расходует больше энергии. А Вы уверены? Нажмите «Вкл» ещё раз.</p>');g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v==='0'));return}
      if(on&&FP.glassWarn&&FP.glassWarn())try{sessionStorage.setItem('fp-meteo-glass-sure','1')}catch(e){}FP.store.set('fp-meteo-glass',on?'1':'0');FP.store.set('fp-meteo-glass-user','1');document.dispatchEvent(new Event('fp-glass'))}
    if(k==='terms'){FP.store.set('fp-meteo-terms',on?'1':'0');root.classList.toggle('no-terms',!on)}
    if(k==='side'){FP.store.set('fp-meteo-side',b.dataset.v);FP.looks()}
    if(k==='bg'){FP.store.set('fp-meteo-bg',b.dataset.v);FP.looks()}
    if(k==='dirf'){FP.store.set('fp-meteo-dirfont',b.dataset.v);FP.looks()}
    if(k==='dirit'){FP.store.set('fp-meteo-dirit',on?'1':'0');FP.looks();m.el.querySelectorAll('[class^="df-"]').forEach(x=>x.classList.toggle('df-it',on))}})})};
if(FP.store.get('fp-meteo-terms')==='0')root.classList.add('no-terms');

/* ---------- жидкое стекло: только бегунки переключателей (вкладки, оформление, режимы) ----------
   Chromium: преломление подписей под бегунком (SVG-фильтр: карта смещения, три прохода R/G/B – радужный край).
   Другие браузеры: блики, кромка и плёнка без преломления. Телефон и работа от батареи – выключено,
   включить можно в настройках после вопроса «А Вы уверены?». Ключ fp-meteo-glass. */
(()=>{
const ua=navigator.userAgentData,CHR=!!(ua&&ua.brands&&ua.brands.some(b=>/Chromium|Google Chrome|YaBrowser|Yandex|Microsoft Edge|Opera/.test(b.brand)));
const mq=q=>{try{return matchMedia(q).matches}catch(e){return false}};
const phone=()=>mq('(max-width: 760px)')||mq('(pointer: coarse)');
const sure=()=>{try{return sessionStorage.getItem('fp-meteo-glass-sure')==='1'}catch(e){return false}};
let battery=false,on=false,slow=false;
FP.glassWarn=()=>phone()||battery;
FP.glassOn=()=>on;
const want=()=>{const v=FP.store.get('fp-meteo-glass');if(v==='0')return false;
  if(FP.glassWarn())return sure();
  if(v!=='1'&&mq('(prefers-reduced-transparency: reduce)'))return false;return true};
const DPR=Math.min(2,window.devicePixelRatio||1),NS='http://www.w3.org/2000/svg';let defs=null;
const ensureDefs=()=>{if(defs&&defs.isConnected)return defs;const s=document.createElementNS(NS,'svg');s.setAttribute('width','0');s.setAttribute('height','0');s.setAttribute('aria-hidden','true');
  s.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';defs=document.createElementNS(NS,'defs');s.appendChild(defs);document.body.appendChild(s);return defs};
const gs=(x,m,s)=>{const d=(x-m)/s;return Math.exp(-d*d)};
const SPEC=[];for(let i=0;i<7;i++){const l=400+i*50;SPEC.push([l,gs(l,610,45)+.3*gs(l,440,25),gs(l,545,45),gs(l,455,35)])}
const SW=SPEC.reduce((a,s)=>[a[0]+s[1],a[1]+s[2],a[2]+s[3]],[0,0,0]);
const cache={};
/* карта смещения (фаска тянет подписи к кромке, центр чуть увеличен) и слой бликов с плёнкой */
function maps(w,h,r){const key=w+'|'+h+'|'+r;if(cache[key])return cache[key];
  const B=Math.min(Math.min(w,h)*.5,22),hx=w/2,hy=h/2,m0=h<60?.22:.06;
  const sdf=(px,py)=>{const ax=Math.abs(px),ay=Math.abs(py),qx=ax-hx+r,qy=ay-hy+r;let sd,nx,ny;
    if(qx>0&&qy>0){const ln=Math.hypot(qx,qy)||1;sd=ln-r;nx=qx/ln;ny=qy/ln}else if(qx>qy){sd=qx-r;nx=1;ny=0}else{sd=qy-r;nx=0;ny=1}
    return [sd,px<0?-nx:nx,py<0?-ny:ny]};
  const cd=document.createElement('canvas');cd.width=w;cd.height=h;const xd=cd.getContext('2d'),D=xd.createImageData(w,h),dd=D.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const px=x+.5-hx,py=y+.5-hy,o=(y*w+x)*4,s=sdf(px,py),dIn=-s[0];
    if(dIn<=0){dd[o]=dd[o+1]=128;dd[o+3]=255;continue}
    const t=Math.min(1,dIn/B),u=1-t,m=Math.min(1,.42*u/Math.sqrt(Math.max(.002,1-u*u)))*(1-t*t);
    const dx=-s[1]*m-m0*px/Math.max(hx,1),dy=-s[2]*m-m0*py/Math.max(hy,1);
    dd[o]=Math.max(0,Math.min(255,Math.round(128+127*dx)));dd[o+1]=Math.max(0,Math.min(255,Math.round(128+127*dy)));dd[o+3]=255}
  xd.putImageData(D,0,0);
  const OW=Math.round(w*DPR),OH=Math.round(h*DPR),co=document.createElement('canvas');co.width=OW;co.height=OH;
  const xo=co.getContext('2d'),Do=xo.createImageData(OW,OH),od=Do.data,Lx=-.6,Ly=-.8;
  for(let y=0;y<OH;y++)for(let x=0;x<OW;x++){const qx=(x+.5)/DPR-hx,qy=(y+.5)/DPR-hy,s=sdf(qx,qy),d=-s[0],oo=(y*OW+x)*4;if(d<=-.5)continue;
    const cov=Math.min(1,d+.5),t=Math.min(1,Math.max(0,d)/B),u=1-t,lit=s[1]*Lx+s[2]*Ly,F=Math.pow(u,5)*.28;
    const sp=Math.pow(Math.max(0,lit),2)*Math.pow(u,6)*.9+Math.pow(Math.max(0,-lit),3)*Math.pow(u,8)*.35;
    const line=Math.max(0,1-Math.abs(d-.6)/.9)*(.48+.4*Math.max(0,lit));
    const film=420+170*Math.sin(qx*.021+Math.sin(qy*.013)*2.2)+120*Math.sin(qy*.017-qx*.009+Math.sin(qx*.011)*1.7)+60*Math.sin((qx+qy)*.043),cosT=.3+.7*t;
    let ir=0,ig=0,ib=0;for(let j=0;j<7;j++){const S=SPEC[j],v=.5+.5*Math.cos(4*Math.PI*1.33*film*cosT/S[0]);ir+=S[1]*v;ig+=S[2]*v;ib+=S[3]*v}
    const fa=.06+.3*Math.pow(u,3),a=Math.min(1,(F+sp+line+fa)*cov);if(a<.004)continue;const n=F+sp+line+fa;
    od[oo]=Math.min(255,255*(F+sp+line+fa*ir/SW[0])/n);od[oo+1]=Math.min(255,255*(F+sp+line+fa*ig/SW[1])/n);od[oo+2]=Math.min(255,255*(F+sp+line+fa*ib/SW[2])/n);od[oo+3]=Math.round(255*a)}
  xo.putImageData(Do,0,0);
  return (cache[key]={disp:cd.toDataURL('image/png'),ov:co.toDataURL('image/png')})}
let uid=0;const items=new Set();
const CM=['1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0','0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0','0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0'];
function filterFor(it){if(it.f&&it.f.isConnected)return it.f;
  const f=document.createElementNS(NS,'filter');f.id='fpLens'+(++uid);['x','y'].forEach(a=>f.setAttribute(a,'0'));
  f.setAttribute('filterUnits','userSpaceOnUse');f.setAttribute('primitiveUnits','userSpaceOnUse');f.setAttribute('color-interpolation-filters','sRGB');
  f.innerHTML='<feImage x="0" y="0" preserveAspectRatio="none" result="dm"/><feFlood flood-color="#0B0B0C" result="fl"/><feComposite in="SourceGraphic" in2="fl" operator="over" result="src"/>'+
    [0,1,2].map(n=>`<feDisplacementMap in="src" in2="dm" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" type="matrix" values="${CM[n]}" result="c${n}"/>`).join('')+
    '<feBlend in="c0" in2="c1" mode="screen" result="c01"/><feBlend in="c01" in2="c2" mode="screen"/>';
  ensureDefs().appendChild(f);return (it.f=f)}
const setBF=(el,v)=>{el.style.backdropFilter=v;el.style.webkitBackdropFilter=v};
function update(it){const el=it.el;if(!el.isConnected){items.delete(it);if(it.f)it.f.remove();return}
  if(!on){setBF(el,'');el.style.removeProperty('--lg-ov');return}
  const w=el.offsetWidth,h=el.offsetHeight;if(w<8||h<8)return;
  const r=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||0,w/2,h/2);
  const wb=Math.max(6,Math.round(w/6)*6),hb=Math.max(2,Math.round(h/2)*2),rb=Math.round(Math.min(r,wb/2,hb/2)),ck=wb+'|'+hb+'|'+rb;
  let m;if(it.m&&!cache[ck]&&!it.force){m=it.m;clearTimeout(it.rt);it.rt=setTimeout(()=>{it.force=1;update(it);it.force=0},180)}else m=maps(wb,hb,rb);
  it.m=m;el.style.setProperty('--lg-ov',`url(${m.ov})`);
  if(!CHR||slow){setBF(el,'none');return}
  const f=filterFor(it),S=Math.min(h*.34,16);f.setAttribute('width',w);f.setAttribute('height',h);
  f.children[1].setAttribute('flood-color',root.dataset.theme==='light'?'#F3F4EF':'#0B0B0C');
  const im=f.firstChild;if(im.getAttribute('href')!==m.disp)im.setAttribute('href',m.disp);im.setAttribute('width',w);im.setAttribute('height',h);
  f.querySelectorAll('feDisplacementMap').forEach((d,n)=>d.setAttribute('scale',(S*[.78,1,1.22][n]).toFixed(1)));
  setBF(el,moving?'none':`url(#${f.id})`)}
const ro='ResizeObserver' in window?new ResizeObserver(es=>es.forEach(e=>e.target.__lg&&update(e.target.__lg))):null;
FP.lens=el=>{if(!el||el.__lg)return;const it={el};el.__lg=it;items.add(it);if(ro)ro.observe(el);update(it)};
const apply=()=>{on=want();root.dataset.glass=on?'on':'off';slow=false;items.forEach(update);if(on)setTimeout(watch,800)};
/* преломление не снимается во время прокрутки: линзы мелкие, а мигание заметно */
const moving=false;
/* страховка: если кадров меньше 24 в секунду, преломление выключается, блики остаются */
let wid=0;function watch(){if(!CHR||!on||slow)return;const id=++wid,until=performance.now()+10000;let n=0,t0=0,bad=0;
  const f=t=>{if(id!==wid||slow||!on)return;if(!t0)t0=t;n++;
    if(t-t0>=2000){bad=n*1000/(t-t0)<24?bad+1:0;n=0;t0=t;if(bad>=2){slow=true;items.forEach(update);return}}
    if(t<until&&!document.hidden)requestAnimationFrame(f)};requestAnimationFrame(f)}
document.addEventListener('fp-glass',apply);
addEventListener('storage',e=>{if(e.key==='fp-meteo-glass')apply()});
new MutationObserver(()=>items.forEach(update)).observe(root,{attributes:true,attributeFilter:['data-theme']});
if(navigator.getBattery)navigator.getBattery().then(b=>{const u=()=>{const was=battery;battery=!b.charging;if(was!==battery)apply()};u();b.addEventListener('chargingchange',u)}).catch(()=>{});
apply();
})();

})();
