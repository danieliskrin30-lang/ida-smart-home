'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function rise(element) {
  if (!reduceMotion.matches) element.animate([{opacity:0, transform:'translateY(9px)'}, {opacity:1,transform:'translateY(0)'}], {duration:550,easing:'ease-out'});
}
for (const wave of all('.wave')) {
  [18,36,68,44,84,100,57,72,42,28,14].forEach((height, index) => {
    const bar = document.createElement('i');
    bar.style.setProperty('--h', height + '%');
    bar.style.setProperty('--d', -index * .32 + 's');
    wave.append(bar);
  });
}
const nav = one('#navigation');
const toggle = one('.menu-toggle');
function menu(open) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) menu(false);
});
nav.addEventListener('focusout', e => {
  if (e.relatedTarget && !nav.contains(e.relatedTarget) && !toggle.contains(e.relatedTarget)) menu(false);
});
const observed = new IntersectionObserver(entries => {
  entries.forEach(({isIntersecting, target}) => {
    if (isIntersecting) {
      target.classList.remove('prepared');
      observed.unobserve(target);
    }
  });
}, {rootMargin:'0px 0px 10px 0px'});
all('.reveal').forEach(el => {
  if (el.getBoundingClientRect().top >= innerHeight && !reduceMotion.matches) {
    el.classList.add('prepared');
    observed.observe(el);
  }
});
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(({isIntersecting,target})=>one('a[href="#'+target.id+'"]',nav).classList.toggle('active',isIntersecting));
},{rootMargin:'-16% 0px -73% 0px'});
all('a',nav).forEach(a=>sectionObserver.observe(one(a.hash)));

// Состояние гостиной. Значения каждой демонстрации восстанавливаются при выборе времени.
const hero = one('.hero');
const devices = all('.device');
const buttons = all('.times button');
const scenes = [
  {name:'Утро', values:[45,22,80], time:'07:30', title:'Мягкое пробуждение', text:'Шторы открываются постепенно. Датчик света подсказывает, сколько добавить тёплого света, пока комната прогревается до 22 °C.'},
  {name:'День', values:[0,23,100], time:'13:00', title:'Больше дневного света', text:'Солнце уже осветило гостиную. Система выключает подвесной светильник и поддерживает в комнате 23 °C.'},
  {name:'Вечер', values:[65,21,30], time:'20:30', title:'Время для отдыха', text:'Одной фразы «Я дома» достаточно. В гостиной загорается тёплый свет, шторы прикрываются, а климат переходит в вечерний режим.'}
];
const specs = [
  ['Яркость света',0,100,'%', 'Измените яркость подвесного светильника.'],
  ['Температура',16,29,'°C','Задайте желаемую температуру воздуха в гостиной.'],
  ['Шторы открыты',0,100,'%','Выберите, насколько открыть шторы.']
];
const pop = one('#device-pop'), setting = one('#setting');
let currentTime = 0, currentDevice = -1, values = [...scenes[0].values];
function renderRoom(){
  devices.forEach((button, i) => {
    const value = values[i] + specs[i][3];
    one('b',button).textContent = value;
    button.setAttribute('aria-label', specs[i][0]+' — '+value);
  });
  const [light, temperature, curtains] = values;
  const change = light - scenes[currentTime].values[0];
  one('.glow').classList.toggle('dim', change < 0);
  one('.glow').style.opacity = Math.min(1,Math.abs(change)/65);
  one('.tint').style.background = temperature < 22 ? '#66a6ff' : '#ffb052';
  one('.tint').style.opacity = Math.abs(temperature-22)/14;
  one('.veil').style.opacity = clamp((scenes[currentTime].values[2]-curtains)/100,0,.87);
  if (currentDevice !== -1) {
    const current = values[currentDevice] + specs[currentDevice][3];
    one('output',pop).textContent = current;
    setting.setAttribute('aria-valuetext',current);
  }
}
function hideDevice(restoreFocus=false) {
  if (currentDevice >= 0) {
    const button = devices[currentDevice];
    button.setAttribute('aria-expanded','false');
    currentDevice = -1;
    pop.hidden = true;
    if (restoreFocus) button.focus({preventScroll:true});
  }
}
function placeDevice(){
  if (currentDevice===-1) return;
  const rect = hero.getBoundingClientRect();
  const anchor = one('span',devices[currentDevice]).getBoundingClientRect();
  const top = anchor.bottom - rect.top + 12;
  const left = anchor.left - rect.left + (anchor.width - pop.offsetWidth)/2;
  pop.style.left = clamp(left,14,rect.width-pop.offsetWidth-14)+'px';
  pop.style.top = (top+pop.offsetHeight < rect.height-86 ? top : anchor.top-rect.top-12-pop.offsetHeight)+'px';
}
devices.forEach((device,i)=>{
  device.addEventListener('click',()=>{
    const opened = currentDevice===i;
    hideDevice();
    if (opened) return;
    currentDevice = i;
    const [name,min,max,,hint]=specs[i];
    one('label',pop).textContent=name;
    one('p',pop).textContent=hint;
    Object.assign(setting,{min,max,value:values[i]});
    device.setAttribute('aria-expanded','true');
    pop.hidden=false;
    renderRoom();
    placeDevice();
    setting.focus({preventScroll:true});
  });
});
one('.hide-pop').onclick=()=>hideDevice(true);
window.addEventListener('resize',placeDevice);
document.addEventListener('pointerdown', e=>{if(!e.target.closest('.device, .pop'))hideDevice()});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape') {
    hideDevice(true);
    if(nav.classList.contains('open')){menu(false);toggle.focus()}
  }
});
pop.addEventListener('focusout',e=>{
  if(e.relatedTarget && !pop.contains(e.relatedTarget) && !e.relatedTarget.closest('.device')) hideDevice();
});
setting.oninput = () => {
  if (currentDevice < 0) return;
  values[currentDevice] = Number(setting.value);
  renderRoom();
};
buttons.forEach((button,i)=>button.onclick=()=>{
  hideDevice();
  currentTime = i;
  values = [...scenes[i].values];
  hero.dataset.time = i;
  hero.style.setProperty('--scene',i);
  buttons.forEach((b,k)=> b.setAttribute('aria-pressed',String(k===i)));
  renderRoom();
  one('#announcement').textContent=scenes[i].name+'. '+devices.map(d=>d.getAttribute('aria-label')).join(', ');
});
renderRoom();

const phrases=all('.phrases button');
const examples=[
  ['Спальня',one('#answer').textContent],
  ['Столовая','Над столом загорается тёплый свет. Подсветка рабочей зоны гаснет, а колонки включают музыку на малой громкости.'],
  ['Гостиная','Шторы закрываются, свет вдоль стен становится мягче. Экран включается, и звук переключается на домашний кинотеатр.']
];
phrases.forEach((button,i)=>button.onclick=()=>{
  phrases.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  all('.example img').forEach((img,j)=>img.setAttribute('aria-hidden',String(i!==j)));
  one('#room-title').textContent=examples[i][0];
  one('#answer').textContent=examples[i][1];
  rise(one('.example-copy'));
});

const brief = one('#brief'), detail = one('#detail'), demo = one('#demo');
all('dialog').forEach(d=>{
  one('.exit',d).onclick=()=>d.close();
  d.addEventListener('click',event=>{
    if (event.target!==d) return;
    const r=d.getBoundingClientRect();
    if (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) d.close();
  });
});
const info=[
  ['Начинаем с поэтажного плана и того, как вы живёте. Согласуем расположение оборудования с интерьером до начала электромонтажа.', 'План размещения клавиш, датчиков и приводов', 'Схемы подключения и кабельный журнал', 'Список оборудования и смета'],
  ['Компонуем шкаф под конкретный объект. До отправки на монтаж проверяем линии и работу модулей на стенде.', 'Подбор корпуса и компоновка модулей', 'Сборка, коммутация и маркировка линий', 'Проверка и документация для подключения'],
  ['Подключаем оборудование на объекте. Настраиваем связку автоматики с ИИ, чтобы знакомые вам фразы запускали нужные действия.', 'Монтаж и проверка полевых устройств', 'Согласование команд и сценариев по комнатам', 'Тестирование с семьёй и передача управления']
];
let serviceIndex=0;
all('.service').forEach((card,index)=>card.onclick=()=>{
  serviceIndex=index+1;
  one('#detail-title').textContent=card.lastElementChild.textContent;
  one('#detail-copy').textContent=info[index][0];
  one('#detail-list').replaceChildren(...info[index].slice(1).map(s=>{const li=document.createElement('li');li.textContent=s;return li}));
  detail.showModal();
});
const builder=one('#builder'), result=one('#result'), summary=one('#summary');
function editBrief(){
  builder.hidden=false;
  result.hidden=true;
  one('#brief-title').textContent='Ваш умный дом';
  brief.scrollTop=0;
}
function openBrief(service){
  hideDevice();
  editBrief();
  if (service!==undefined) builder.elements.service.selectedIndex=service;
  brief.showModal();
}
all('[data-brief]').forEach(b=>b.onclick=()=>openBrief());
one('#choose-service').onclick=()=>{detail.close();openBrief(serviceIndex)};
one('#edit').onclick=()=>{editBrief();one('input:checked',builder).focus()};
builder.onsubmit=event=>{
  event.preventDefault();
  const data=new FormData(builder);
  const features=data.getAll('feature');
  const area=data.get('area'), note=data.get('note').trim();
  summary.value=['Здравствуйте, IDA! Хочу обсудить проект умного дома.', '',
    'Объект — '+data.get('type').toLowerCase()+(area?', '+area+' м²':'')+'.',
    'Услуга — '+data.get('service').toLowerCase()+'.',
    features.length ? 'Интересуют следующие функции — '+features.join(', ').toLowerCase().replace('ии-сценарии','ИИ-сценарии')+'.' : 'Нужна помощь с выбором функций.',
    note ? '\n'+note : '', '\nПодскажите, пожалуйста, ориентировочную стоимость и сроки.'].join('\n').replace('настройка ии','настройка ИИ').replace(/\n{3,}/g,'\n\n');
  one('#brief-title').textContent='Заявка готова';
  one('#result .note').textContent='';
  builder.hidden=true;
  result.hidden=false;
  brief.scrollTop=0;
  one('#copy').focus({preventScroll:true});
};
one('#copy').onclick=async()=>{
  let success=false;
  try {await navigator.clipboard.writeText(summary.value);success=true}
  catch {
    summary.focus();summary.select();
    try {success=document.execCommand('copy')} catch {}
  }
  one('#result .note').textContent=success?'Текст скопирован.':'Текст выделен. Используйте команду «Копировать».';
};
one('#save').onclick=()=>{
  const file=new Blob(['\uFEFF',summary.value],{type:'text/plain;charset=utf-8'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(file);
  link.download='IDA-заявка.txt';
  result.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
};

// Демо воспроизводится по локальной временной шкале, без внешнего видеоплеера.
const shots=all('.film img'), parts=all('.track button'), pauseButton=one('#pause-btn');
let elapsed=0, last=0, frame=0, shot=-1, running=false;
const duration=21000;
function drawFilm(){
  const index=Math.min(2,Math.floor(elapsed/7000));
  if(index!==shot){
    shot=index;
    shots.forEach((img,i)=>img.classList.toggle('playing',i===shot));
    const scene=scenes[shot];
    one('#clock').textContent=scene.time+'  /  '+scene.name;
    one('.movie-text h2').textContent=scene.title;
    one('.movie-text p').textContent=scene.text;
    rise(one('.movie-text'));
  }
  if(!reduceMotion.matches) shots[shot].style.transform='scale('+(1+.055*(elapsed-shot*7000)/7000)+')';
  parts.forEach((part,i)=>part.style.setProperty('--played',clamp((elapsed-i*7000)/70,0,100)+'%'));
  one('.playback span').textContent='00:'+String(Math.floor(elapsed/1000)).padStart(2,'0')+' / 00:21';
}
function tick(now){
  if(!running) return;
  elapsed=clamp(elapsed+now-last,0,duration);
  last=now;
  drawFilm();
  if(elapsed>=duration) play(false);
  else frame=requestAnimationFrame(tick);
}
function play(shouldPlay){
  cancelAnimationFrame(frame);
  running=shouldPlay;
  if(running){
    if(elapsed===duration)elapsed=0;
    last=performance.now();frame=requestAnimationFrame(tick);
  }
  pauseButton.setAttribute('aria-label',running?'Пауза':elapsed===duration?'Смотреть сначала':'Смотреть');
  one('use',pauseButton).setAttribute('href',running?'#pause':'#play');
}
one('#watch').onclick=()=>{
  elapsed=0;shot=-1;demo.showModal();drawFilm();play(true);
};
pauseButton.onclick=()=>play(!running);
parts.forEach((part,i)=>part.onclick=()=>{elapsed=i*7000;drawFilm();play(running)});
demo.addEventListener('close',()=>play(false));
document.addEventListener('visibilitychange',()=>{if(document.hidden && demo.open)play(false)});
demo.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    elapsed=clamp(elapsed+(e.key==='ArrowRight'?5000:-5000),0,duration);
    drawFilm();
  }
});
