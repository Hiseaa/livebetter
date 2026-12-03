'use strict';

const paths = {
  brand:'<path d="M5 15c6 0 10-4 14-10 0 8-3 13-10 13H5m0 1V8"/>',
  home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6 11v-7h6v7"/>',
  dumbbell:'<path d="m6 18 12-12M4 12l8 8m0-16 8 8M3 15l6 6m6-18 6 6"/>',
  bowl:'<path d="M3 12h18a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7Zm5 10h8M8 4c2 2-2 3 0 5m5-6c2 2-2 3 0 5m5-4c2 2-2 3 0 5"/>',
  drop:'<path d="M12 3c-3 5-7 8-7 12a7 7 0 0 0 14 0c0-4-4-7-7-12Zm-3 13a3 3 0 0 0 3 3"/>',
  chart:'<path d="M4 4v16h16M8 16v-4m4 4V9m4 7V6m4 10v-5"/>',
  person:'<circle cx="12" cy="8" r="3"/><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
  moon:'<path d="M20.8 14.1a9 9 0 0 1-10.9-10.9A9 9 0 1 0 20.8 14.1Z"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  settings:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  edit:'<path d="m4 15-1 6 6-1L21 8l-5-5Zm10-10 5 5"/>',
};
function icon(key) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[key]+'</svg>';
}

const titles = {today:'今天', workout:'训练', meals:'饮食', skin:'护肤', review:'周回顾'};
const mealPlans = [
  {slot:'早餐', name:'牛奶燕麦、蓝莓', note:'牛奶 200 ml · 燕麦 40 g · 蓝莓 50 g'},
  {slot:'午餐', name:'食堂餐', note:'小碗米饭 · 两荤三素，份量可留空'},
  {slot:'晚餐', name:'煎鳕鱼配蔬菜', note:'鳕鱼 · 西兰花 · 米饭'},
];
const routines = {am:['洁面','保湿','防晒'],pm:['洁面','保湿']};
const weekNames = ['一','二','三','四','五','六','日'];
const key = 'livebetter-prototype-v1';
const screen = document.querySelector('#screen');
const modal = document.querySelector('#modal');
const modalContent = document.querySelector('#modal-content');
let period = 'am';
let selected = dateKey(new Date());
let toastTimer;
let records = {};
let savingAvailable = true;
try { records = JSON.parse(localStorage.getItem(key) || '{}') || {}; }
catch { savingAvailable = false; }
if (typeof records !== 'object' || Array.isArray(records)) records = {};

function correctMilletRiceRecord() {
  const marker = key + ':millet-rice-correction';
  try {
    if (localStorage.getItem(marker)) return;
    const meals = Object.values(records).flatMap(day=>Object.values(day?.meals || {}));
    const matches = meals.filter(meal=>Array.isArray(meal?.nutrition) &&
      meal.nutrition.some(item=>item?.name?.trim()==='金包银炒饭'));
    if (matches.length!==1) return;
    const [meal] = matches;
    const dishes = meal.nutrition.filter(item=>item?.name?.trim()==='金包银炒饭');
    if (dishes.length!==1) return;
    Object.assign(dishes[0],{name:'小米杂粮饭',grams:150,carbs:38.9,protein:4.7,fat:1});
    meal.name = meal.nutrition.map(item=>item.name).join('、').slice(0,80);
    meal.amount = meal.nutrition.reduce((sum,item)=>sum+item.grams,0).toFixed(1)+' g';
    localStorage.setItem(key,JSON.stringify(records));
    localStorage.setItem(marker,'1');
  } catch { /* Local storage may be unavailable. */ }
}
correctMilletRiceRecord();

function addDecember3Breakfast() {
  const date = '2026-12-03';
  const marker = key + ':breakfast-restored:' + date;
  try {
    if (localStorage.getItem(marker)) return;
    const nutrition = [
      {name:'脱脂牛奶（300 ml）',grams:309,carbs:15.3,protein:10.4,fat:0.2},
      {name:'干燕麦',grams:40,carbs:27.1,protein:5.3,fat:2.6},
      {name:'蓝莓',grams:50,carbs:7.3,protein:0.4,fat:0.2},
      {name:'茶叶蛋（1 个）',grams:50,carbs:0.6,protein:6.3,fat:5.3},
    ];
    const current = records[date] || {workout:null,meals:{},skin:{am:[],pm:[]}};
    if (current.meals?.[mealPlans[0].slot]) {
      localStorage.setItem(marker,'1');
      return;
    }
    const meal = {name:'脱脂牛奶、燕麦、蓝莓、茶叶蛋',amount:'300 ml · 40 g · 50 g · 1 个',nutrition};
    const updated = {...current,meals:{...current.meals,[mealPlans[0].slot]:meal}};
    localStorage.setItem(key,JSON.stringify({...records,[date]:updated}));
    records[date] = updated;
    localStorage.setItem(marker,'1');
  } catch { /* Local storage may be unavailable. */ }
}
addDecember3Breakfast();



function dateKey(date) {
  return [date.getFullYear(), date.getMonth()+1, date.getDate()]
    .map((part,index)=>String(part).padStart(index ? 2 : 4,'0')).join('-');
}
function parseDate(value) { return new Date(value+'T12:00:00'); }
function week(value) {
  const monday = parseDate(value);
  monday.setDate(monday.getDate() - (monday.getDay()+6)%7);
  return Array.from({length:7}, (_,index)=>{
    const date = new Date(monday);
    date.setDate(monday.getDate()+index);
    return dateKey(date);
  });
}
function shortDate(value) {
  const date = parseDate(value);
  return (date.getMonth()+1)+'月'+date.getDate()+'日';
}
function isoNow() { return dateKey(new Date()); }
function fmtDate(value) {
  return shortDate(value)+' · 周'+weekNames[(parseDate(value).getDay()+6)%7];
}
function currentPage() {
  const page = location.hash.slice(1);
  return Object.hasOwn(titles,page) ? page : 'today';
}
function day(value=selected) {
  return records[value] || {workout:null, meals:{}, skin:{am:[],pm:[]}};
}
function change(update,message) {
  const next = structuredClone(day());
  update(next);
  records[selected] = next;
  try {
    localStorage.setItem(key,JSON.stringify(records));
    savingAvailable = true;
  } catch {
    savingAvailable = false;
  }
  render();
  if (message || !savingAvailable) {
    toast(savingAvailable ? message : '目前只能在本次打开期间保留记录。');
  }
}
function toast(message) {
  const node = document.querySelector('#toast');
  node.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{ node.textContent=''; },2600);
}
function escape(value) {
  const escapes = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  return String(value ?? '').replace(/[&<>"']/g,character=>escapes[character]);
}
function btn(text,action,style='primary',symbol='',extra='') {
  return '<button type="button" class="'+style+'" data-do="'+action+'" '+extra+'>'+
    (symbol ? '<span class="icon">'+icon(symbol)+'</span>' : '')+text+'</button>';
}
function badge(text,variant='') {
  return '<span class="tag '+variant+'">'+text+'</span>';
}
function titleIcon(symbol,theme='') {
  return '<span class="title-icon '+theme+'">'+icon(symbol)+'</span>';
}
function unit(count,total) {
  return '<div class="bar" aria-hidden="true"><span style="width:'+Math.min(100,Math.round(count/total*100))+'%"></span></div>';
}
function pageHeading(title,details) {
  return '<h1 class="page-title">'+title+'</h1>'+(details?'<p class="lead">'+details+'</p>':'');
}
function workoutLabel(value) {
  if (value?.done) return badge('已完成','done');
  if (value) return badge('进行中','live');
  return badge('待开始');
}
function calendar() {
  return '<div class="calendar"><div class="cal-heading">本周</div><div class="cal-days">'+week(selected).map((date,index)=>
    btn('<span>周'+weekNames[index]+'</span>'+parseDate(date).getDate(),'select-date','day','','data-date="'+date+'" aria-label="'+fmtDate(date)+'" aria-pressed="'+(date===selected)+'"')).join('')+'</div></div>';
}
function today() {
  const current = day();
  const meals = mealPlans.filter(plan=>current.meals[plan.slot]).length;
  const skinSteps = current.skin.am.length+current.skin.pm.length;
  const trainingExpected=trainingPlanLabel(selected)!=='休息'||todayTrainings(selected).length>0;
  const total = mealPlans.length+routines.am.length+routines.pm.length+Number(trainingExpected);
  const complete = meals+skinSteps+Number(todayTrainings(selected).length>0);
  const intro = selected===isoNow() ? '今天' : shortDate(selected)+'的记录';
  return '<section class="hero"><div><p class="overline">'+fmtDate(selected)+'</p><h1>'+intro+'</h1>'+
    btn('快速记录','quick','primary','plus')+'</div><div class="hero-metric"><div class="ring" style="--progress:'+(complete/total*100)+'%"><strong>'+complete+'/'+total+'</strong></div><span>日程已完成</span></div></section>'+
    calendar()+'<div class="section-head"><h2>日程概览</h2><a class="quiet" href="#review">'+icon('chart')+'周回顾</a></div>'+
    '<div class="cards">'+trainingHomeCard()+
    '<article class="card"><div class="card-heading"><div class="card-name">'+titleIcon('bowl','meals')+'饮食</div>'+badge(meals+'/3 餐',meals===3?'done':'')+'</div><div class="mini-list">'+mealPlans.map(plan=>'<div class="line"><span class="ellipsis">'+plan.slot+' · '+escape(current.meals[plan.slot]?.name||plan.name)+'</span>'+badge(current.meals[plan.slot]?'已记':'待确认',current.meals[plan.slot]?'done':'')+'</div>').join('')+'</div><a class="secondary" href="#meals">查看三餐</a></article>'+
    '<article class="card"><div class="card-heading"><div class="card-name">'+titleIcon('drop','skin')+'护肤</div>'+badge(skinSteps+'/5 步',skinSteps===5?'done':'')+'</div><div class="mini-list"><div class="line"><span>早间流程</span><strong>'+current.skin.am.length+'/3 步</strong></div><div class="line"><span>晚间流程</span><strong>'+current.skin.pm.length+'/2 步</strong></div></div><a class="secondary" href="#skin">查看护肤步骤</a></article></div>'+
    '';
}
function workout() { return trainingView(); }
const mealMacros = [['carbs','碳水'],['protein','蛋白质'],['fat','脂肪']];
const mealMeasure = value => Math.round(value*10)/10+' g';
function mealMacroTiles(items) {
  return mealMacros.map(([key,title])=>'<div><span>'+title+'</span><strong>'+mealMeasure(items.reduce((sum,item)=>sum+item[key],0))+'</strong></div>').join('');
}
function mealPhotoFields(items) {
  return '<div class="meal-photo-totals" data-meal-totals>'+mealMacroTiles(items)+'</div><div class="meal-photo-list">'+items.map(item=>
    '<details><summary><strong data-dish-name>'+escape(item.name)+'</strong><span data-dish-grams>'+mealMeasure(item.grams)+'</span></summary>'+
    '<div class="fields">'+label('菜名','<input name="dishName" maxlength="80" required value="'+escape(item.name)+'">')+
    '<div class="meal-photo-inputs">'+[['grams','份量'],...mealMacros].map(([key,title])=>
      label(title+' (g)','<input type="number" name="'+key+'" min="0" max="5000" step="0.1" required value="'+Math.round(item[key]*10)/10+'">')
    ).join('')+'</div></div></details>').join('')+'</div>';
}
modal.addEventListener('input',event=>{
  const formNode=event.target.closest('[data-form="meal-photo-save"]');
  if (!formNode) return;
  const row=event.target.closest('details');
  if (!row) return;
  row.querySelector('[data-dish-name]').textContent=row.querySelector('[name=dishName]').value.trim() || '未命名';
  row.querySelector('[data-dish-grams]').textContent=mealMeasure(Number(row.querySelector('[name=grams]').value));
  const rows=Array.from(formNode.querySelectorAll('details'));
  const items=rows.map(item=>Object.fromEntries(mealMacros.map(([key])=>[key,Number(item.querySelector('[name='+key+']').value)])));
  formNode.querySelector('[data-meal-totals]').innerHTML=mealMacroTiles(items);
});
modal.addEventListener('invalid',event=>{
  if (event.target.form?.dataset.form!=='meal-photo-save') return;
  const row=event.target.closest('details');
  if (row) row.open=true;
},true);
let photoDraft;
async function prepareMealPhoto(file) {
  const limit = 4_000_000;
  if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= limit) return file;
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    try { await photo.decode(); }
    catch { throw new Error('无法读取这张照片，请换一张 JPG、PNG 或 WebP 图片'); }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', {alpha:false});
    for (const edge of [1920, 1280, 960]) {
      const scale = Math.min(1, edge / Math.max(photo.naturalWidth, photo.naturalHeight));
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
      if (blob && blob.size <= limit) return blob;
    }
    throw new Error('这张照片压缩后仍过大，请换一张');
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function analyzeMealPhoto(event) {
  const formNode = event.target;
  if (formNode.dataset.form !== 'meal-photo-upload') return;
  event.preventDefault();
  const file = formNode.elements.photo.files[0];
  const slot = formNode.dataset.slot;
  const date = selected;
  const status = formNode.querySelector('[role=status]');
  const submit = formNode.querySelector('[type=submit]');
  if (!file) return;
  submit.disabled = true;
  status.textContent = '正在分析餐照…';
  try {
    const photo = await prepareMealPhoto(file);
    if (!formNode.isConnected || !modal.open || selected!==date) return;
    const response = await fetch('/api/meal-photo',{method:'POST',body:photo});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '分析失败');
    if (!formNode.isConnected || !modal.open || selected!==date) return;
    photoDraft = {slot,date,items:result.items};
    openDialog(slot+' · 餐照估算',form('meal-photo-save',mealPhotoFields(result.items),'点开菜品可修改名称、份量和营养值。'));
  } catch(error) {
    status.textContent = error instanceof SyntaxError ? '餐照服务暂不可用' : error.message;
  } finally {
    submit.disabled = false;
  }
}
function mealPhotoSummary(items) {
  if (!items?.length) return '';
  return '<small>'+[['carbs','碳水'],['protein','蛋白质'],['fat','脂肪']].map(([key,title])=>
    title+' '+Math.round(items.reduce((total,item)=>total+item[key],0)*10)/10+' g'
  ).join(' · ')+' · 估算</small>';
}
document.addEventListener('submit',analyzeMealPhoto);
const mealPlanKey = key+':nutrition-schedule';
const extraMealPlans = [{slot:'练前餐',name:'练前餐',note:''},{slot:'其他',name:'加餐、饮品或零食',note:''}];
const allMealPlans = [...mealPlans,...extraMealPlans];
const nutritionWeek = ['周一','周二','周三','周四','周五','周六','周日'];
const dayLabels = {strength:'力训日',rest:'休息日'};
const nutritionDefaults = {
  strength: {'早餐':[40,20,12],'午餐':[45,35,20],'练前餐':[28,0,0],'晚餐':[60,38,18],'其他':[19,7,10]},
  rest: {'早餐':[40,20,12],'午餐':[50,35,20],'晚餐':[45,38,18],'其他':[15,7,10]},
};
let nutritionPlan = {week:nutritionWeek.map(()=>false),targets:structuredClone(nutritionDefaults)};
try {
  const stored=JSON.parse(localStorage.getItem(mealPlanKey));
  if (stored) {
    nutritionPlan.week=nutritionWeek.map((_,i)=>stored.week?.[i]===true);
    for (const [type,slots] of Object.entries(nutritionDefaults)) {
      for (const slot of Object.keys(slots)) {
        const row=stored.targets?.[type]?.[slot];
        if (Array.isArray(row) && row.length===3 && row.every(value=>Number.isFinite(value) && value>=0 && value<=5000)) nutritionPlan.targets[type][slot]=row;
      }
    }
  }
} catch { /* Use defaults if local settings are unavailable. */ }
function nutritionDayType(date) {
  const weekday=(new Date(date+'T12:00:00').getDay()+6)%7;
  return nutritionPlan.week[weekday]?'strength':'rest';
}
function nutritionSlots(date) {
  const type=nutritionDayType(date);
  return [mealPlans[0],mealPlans[1],
    ...(type==='strength'||day(date).meals['练前餐']?[extraMealPlans[0]]:[]),
    mealPlans[2],extraMealPlans[1]];
}
function nutritionTotal(targets) {
  return Object.values(targets).reduce((sum,row)=>sum.map((value,i)=>value+row[i]),[0,0,0]);
}
function macroGoalText(values) {
  return mealMacros.map(([,title],i)=>title+' '+mealMeasure(values[i])).join(' · ');
}
function dailyNutrition(log,type) {
  const targets=nutritionTotal(nutritionPlan.targets[type]);
  const dishes=Object.values(log).flatMap(meal=>Array.isArray(meal?.nutrition)?meal.nutrition:[]);
  const missing=Object.values(log).some(meal=>!meal?.nutrition?.length);
  return '<section class="panel nutrition-overview"><div class="line"><h2>今日碳蛋脂</h2>'+badge(dayLabels[type],'done')+'</div>'+
    '<div class="daily-macros">'+mealMacros.map(([key,title],i)=>{
      const actual=dishes.reduce((sum,item)=>sum+(Number.isFinite(item?.[key])?item[key]:0),0);
      const goal=targets[i];
      const percent=goal?Math.round(actual/goal*100):null;
      return '<div><span>'+title+'</span><strong>'+(percent===null?'—':percent+'%')+'</strong><small>'+mealMeasure(actual)+' / '+mealMeasure(goal)+'</small>'+
        (percent===null?'':'<progress max="100" value="'+Math.min(100,percent)+'" aria-label="'+title+'目标进度"></progress>')+'</div>';
    }).join('')+'</div>'+
    (missing?'<small class="muted">有餐次尚无营养数据，合计仅含已估算食物。</small>':'')+
    '<div class="actions">'+btn('日型与饮食标准','nutrition-settings','secondary','calendar')+'</div></section>';
}
function nutritionSettingsFields() {
  const week='<div class="nutrition-week">'+nutritionWeek.map((label,i)=>'<label><input type="checkbox" name="strength-day" value="'+i+'"'+
    (nutritionPlan.week[i]?' checked':'')+'><span>'+label+'</span></label>').join('')+'</div>';
  return '<h3>每周力训日</h3>'+week+'<small class="muted">未勾选为休息日，含单纯有氧日。</small>'+
    Object.entries(nutritionPlan.targets).map(([type,slots])=>'<details class="nutrition-targets"'+(type===nutritionDayType(selected)?' open':'')+
      '><summary>'+dayLabels[type]+' <small data-nutrition-total="'+type+'">'+macroGoalText(nutritionTotal(slots))+'</small></summary>'+
      '<div class="nutrition-target-grid"><span>餐次</span>'+mealMacros.map(([,title])=>'<span>'+title+' (g)</span>').join('')+
      Object.entries(slots).map(([slot,row])=>'<strong>'+slot+'</strong>'+row.map((value,i)=>'<input required type="number" min="0" max="5000" step="0.1" name="'+type+'-'+slot+'-'+i+'" value="'+value+'" aria-label="'+dayLabels[type]+slot+mealMacros[i][1]+'（克）">').join('')).join('')+
      '</div></details>').join('')+'<p role="status"></p>';
}
function nutritionTargetsFromForm(data) {
  return Object.fromEntries(Object.entries(nutritionDefaults).map(([type,slots])=>[type,Object.fromEntries(
    Object.keys(slots).map(slot=>[slot,mealMacros.map((_,i)=>Number(data.get(type+'-'+slot+'-'+i)))])
  )]));
}
modal.addEventListener('input',event=>{
  const editor=event.target.closest('[data-form="nutrition-settings"]');
  if (!editor) return;
  const targets=nutritionTargetsFromForm(new FormData(editor));
  editor.querySelectorAll('[data-nutrition-total]').forEach(node=>{
    node.textContent=macroGoalText(nutritionTotal(targets[node.dataset.nutritionTotal]));
  });
});

function meals() {
  const log = day().meals;
  const type=nutritionDayType(selected);
  const targets=nutritionPlan.targets[type];
  return pageHeading('饮食','')+dailyNutrition(log,type)+
    '<div><section class="stack">'+nutritionSlots(selected).map(plan=>{
      const actual = log[plan.slot];
      return '<article class="panel"><div class="line"><h2>'+plan.slot+'</h2>'+badge(actual?'已记录':'待确认',actual?'done':'')+'</div><div class="entry"><strong>'+escape(actual?.name || plan.name)+'</strong><small>'+escape(actual ? actual.amount || '份量未填' : plan.note)+'</small>'+mealPhotoSummary(actual?.nutrition)+(targets[plan.slot]?'<small class="meal-target">目标 · '+macroGoalText(targets[plan.slot])+'</small>':'')+'</div><div class="meal-action-grid">'+
        [['编辑','edit-meal','<path d="m4 20 1-5L16 4l4 4L9 19Z M14 6l4 4"/>'],['上传','meal-photo','<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1"/><path d="m4 17 5-4 3 2 4-5 4 4"/>'],['撤销','remove-meal','<path d="m9 5-5 5 5 5M4 10h10a5 5 0 0 1 0 10h-3"/>']].map(([title,action,shape])=>btn('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+shape+'</svg><span>'+title+'</span>',action,'secondary meal-action','','data-slot="'+plan.slot+'"'+(!actual&&action==='remove-meal'?' disabled':''))).join('')+'</div></article>';
    }).join('')+'</section></div>';
}
function skin() {
  const done = day().skin[period];
  const steps = routines[period];
  return pageHeading('护肤','')+
    '<div class="content-grid"><section class="panel"><div class="toggle">'+
    btn('早间','go-am','quiet','sun','aria-pressed="'+(period==='am')+'"')+
    btn('晚间','go-pm','quiet','moon','aria-pressed="'+(period==='pm')+'"')+'</div><div class="line"><h2>'+(period==='am'?'早间护肤':'晚间护肤')+'</h2>'+
    badge(done.length+'/'+steps.length+' 步',done.length===steps.length?'done':'')+'</div><div class="step-list">'+steps.map((step,index)=>
      '<div class="line"><strong>'+step+'</strong>'+btn(icon('check'),'toggle-step','check','','aria-label="'+step+'" data-step="'+index+'" aria-pressed="'+done.includes(index)+'"')+'</div>').join('')+'</div></section>'+
    '<aside class="panel"><h2>当日进度</h2><div class="progress-row"><span>早间</span><strong>'+day().skin.am.length+'/3</strong></div>'+unit(day().skin.am.length,3)+
    '<div class="progress-row"><span>晚间</span><strong>'+day().skin.pm.length+'/2</strong></div>'+unit(day().skin.pm.length,2)+'</aside></div>';
}
function review() {
  const days = week(selected);
  const relevant = days.filter(date=>date<=isoNow() || Object.hasOwn(records,date));
  const tracked = relevant.map(date=>day(date));
  const sessions = relevant.reduce((total,date)=>total+todayTrainings(date).length,0);
  const meals = tracked.reduce((sum,item)=>sum+Object.keys(item.meals).length,0);
  const skin = tracked.reduce((sum,item)=>sum+item.skin.am.length+item.skin.pm.length,0);
  return pageHeading('周回顾',shortDate(days[0])+' 至 '+shortDate(days[6]))+
    '<div class="cards">'+[['训练',sessions+' 场','dumbbell',''],['饮食',meals+' 餐','bowl','meals'],['护肤',skin+' 步','drop','skin']].map(([title,count,symbol,theme])=>
      '<article class="card"><div class="card-name">'+titleIcon(symbol,theme)+title+'</div><h3>'+count+'</h3></article>').join('')+'</div>'+
    '<div class="section-head"><h2>每日记录</h2></div><div class="panel">'+days.map(date=>{
      const item = day(date);
      return '<div class="line"><strong>'+fmtDate(date)+'</strong><span class="muted">'+(todayTrainings(date).length?'训练 '+todayTrainings(date).length+' 场 · ':'')+Object.keys(item.meals).length+' 餐 · '+(item.skin.am.length+item.skin.pm.length)+' 步</span>'+
        btn('查看','select-date','quiet','','data-date="'+date+'" data-go="today"')+'</div>';
    }).join('')+'</div>'+weeklyTrainingBreakdown(relevant);
}
const pages = {today,workout,meals,skin,review};
function render() {
  const page = currentPage();
  document.querySelector('#location').textContent = titles[page];
  document.querySelector('#date-label').innerHTML = icon('calendar')+fmtDate(selected);
  document.querySelectorAll('[data-page]').forEach(link=>{
    if (link.dataset.page===page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  screen.innerHTML = pages[page]();
}
function go(page) {
  if (currentPage()===page) render();
  else location.hash=page;
}
let opener;
function openDialog(title,body) {
  modal.setAttribute('aria-labelledby','dialog-title');
  modalContent.innerHTML = '<div class="line"><h2 id="dialog-title">'+title+'</h2>'+
    btn(icon('close'),'close','quiet close','','aria-label="关闭"')+'</div>'+body;
  if (!modal.open) {
    opener = document.activeElement;
    modal.showModal();
  } else {
    modal.querySelector('button')?.focus();
  }
}
function closeDialog() { if(modal.open) modal.close(); }
function form(action,fields,description='') {
  return '<form data-form="'+action+'">'+(description?'<p>'+description+'</p>':'')+fields+
    '<div class="actions"><button class="primary" type="submit">保存</button></div></form>';
}
function label(text,control) { return '<label>'+text+control+'</label>'; }
const actions = {
  'nutrition-settings'() {openDialog('日型与饮食标准',form('nutrition-settings',nutritionSettingsFields()));},
  date() {
    openDialog('选择日期',form('date','<div class="fields">'+label('日期','<input type="date" name="date" value="'+selected+'" required>')+'</div>'));
  },
  'select-date'(button) {
    selected = button.dataset.date;
    if(button.dataset.go) go(button.dataset.go);
    else {
      render();
      screen.querySelector('[data-date="'+selected+'"]')?.focus();
    }
  },
  quick() {
    openDialog('快速记录','<div class="actions">'+btn('记一组训练','add-set','secondary','dumbbell')+btn('记一餐','pick-meal','secondary','bowl')+btn('早间护肤','go-am','secondary','sun')+btn('晚间护肤','go-pm','secondary','moon')+'</div>');
  },
  ...trainingActions,
  ...trainingToolActions,
  'pick-meal'() {
    openDialog('选择餐次','<div class="actions">'+nutritionSlots(selected).map(plan=>btn(plan.slot,'edit-meal','secondary','','data-slot="'+plan.slot+'"')).join('')+'</div>');
  },
  'meal-photo'(button) {
    const slot=button.dataset.slot;
    openDialog(slot+' · 上传餐照','<form data-form="meal-photo-upload" data-slot="'+escape(slot)+'"><div class="fields">'+
      label('餐照','<input type="file" name="photo" accept="image/*" required>')+
      '</div><p role="status">照片将发送给 Google Gemini 分析。</p><button class="primary" type="submit">分析餐照</button></form>');
  },
  'edit-meal'(button) {
    const slot=button.dataset.slot;
    if (!allMealPlans.some(plan=>plan.slot===slot)) return;
    const meal=day().meals[slot];
    const weight=meal?.amount?.match(/^([0-9.]+) *g$/i);
    const items=meal?.nutrition?.length?meal.nutrition:[{name:meal?.name,grams:weight?Number(weight[1]):undefined}];
    openDialog(slot+' · 编辑','<form data-form="manual-meal" data-slot="'+escape(slot)+'"><fieldset class="manual-meal"><div data-food-rows>'+items.map(manualFoodRow).join('')+
      '</div><div class="actions">'+btn('添加食物','add-food','secondary')+btn('导入昨天','import-yesterday-meal','secondary')+'<button type="submit" class="primary">估算并保存</button></div></fieldset><p role="status"></p></form>');
  },
  'import-yesterday-meal'(button) {
    const editor=button.form;
    const yesterday=new Date(selected+'T12:00:00');
    yesterday.setDate(yesterday.getDate()-1);
    const previous=day(dateKey(yesterday)).meals[editor.dataset.slot];
    const status=editor.querySelector('[role=status]');
    if (!previous) {status.textContent='昨天这个餐次没有记录';return;}
    const weight=previous.amount?.match(/^([0-9.]+) *g$/i);
    const items=previous.nutrition?.length ? previous.nutrition : [{name:previous.name,grams:weight?Number(weight[1]):undefined}];
    editor.importedNutrition=previous.nutrition || [];
    editor.querySelector('[data-food-rows]').innerHTML=items.map(manualFoodRow).join('');
    status.textContent='已带入昨天的记录，保存后生效';
  },
  'add-food'(button) {
    const rows=button.form.querySelector('[data-food-rows]');
    if (rows.children.length>=15) {
      button.form.querySelector('[role=status]').textContent='每餐最多添加 15 项食物';
      return;
    }
    rows.insertAdjacentHTML('beforeend',manualFoodRow());
    rows.lastElementChild.querySelector('input').focus();
  },
  'delete-food'(button) {
    const add=button.form.querySelector('[data-do="add-food"]');
    button.closest('[data-food-row]').remove();
    add.focus();
  },
  'remove-meal'(button) {
    const slot=button.dataset.slot;
    if (!day().meals[slot]) return;
    openDialog('撤销'+escape(slot)+'记录？','<p>确认后会清除这餐的食物和营养记录。</p><div class="actions">'+
      btn('取消','close','secondary')+btn('确认撤销','confirm-remove-meal','primary','','data-slot="'+escape(slot)+'" data-date="'+escape(selected)+'"')+'</div>');
  },
  'confirm-remove-meal'(button) {
    if (button.dataset.date!==selected) return;
    change(item=>{delete item.meals[button.dataset.slot];},'已撤销该餐记录');
    closeDialog();
  },
  'go-am'(){period='am';closeDialog();go('skin');},
  'go-pm'(){period='pm';closeDialog();go('skin');},
  'toggle-step'(button){
    const index=Number(button.dataset.step);
    change(item=>{
      const values=item.skin[period];
      item.skin[period]=values.includes(index)?values.filter(value=>value!==index):[...values,index];
    });
    screen.querySelector('[data-step="'+index+'"]')?.focus();
  },
  close:closeDialog,
};
function manualFoodRow(item={}) {
  return '<div class="fields manual-food-row" data-food-row>'+label('名称','<input name="name" maxlength="80" required value="'+escape(item.name)+'">')+
    label('克数','<input name="grams" type="number" min="0.1" max="5000" step="0.1" required value="'+(item.grams===undefined?'':Math.round(item.grams*10)/10)+'">')+
    btn('删除','delete-food','quiet')+'</div>';
}
document.addEventListener('submit',async event=>{
  const formNode=event.target;
  if (formNode.dataset.form!=='manual-meal') return;
  event.preventDefault();
  const fieldset=formNode.querySelector('fieldset');
  if (fieldset.disabled) return;
  const slot=formNode.dataset.slot, date=selected, data=new FormData(formNode);
  const status=formNode.querySelector('[role=status]');
  const names=data.getAll('name').map(name=>name.trim()), grams=data.getAll('grams').map(Number);
  if (names.some(name=>!name)) {status.textContent='请输入食物名称';return;}
  const original=formNode.importedNutrition ?? day().meals[slot]?.nutrition ?? [];
  const nutrition=names.map((name,i)=>original.find(item=>item.name===name && Math.round(item.grams*10)/10===grams[i]) || {name,grams:grams[i]});
  const pending=nutrition.filter(item=>item.carbs===undefined);
  fieldset.disabled=true;
  try {
    if (pending.length) {
      status.textContent='正在估算…';
      const response=await fetch('/api/meal-items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(pending)});
      const result=await response.json();
      if (!response.ok) throw Error(result.error || '估算失败');
      pending.forEach((item,i)=>Object.assign(item,result.items[i]));
    }
    if (!formNode.isConnected || !modal.open || selected!==date) return;
    change(day=>{
      if (!nutrition.length) {delete day.meals[slot];return;}
      day.meals[slot]={name:nutrition.map(item=>item.name).join('、').slice(0,80),
        amount:mealMeasure(nutrition.reduce((sum,item)=>sum+item.grams,0)),nutrition};
    },'已保存这餐');
    closeDialog();
  } catch(error) {
    status.textContent=error instanceof SyntaxError?'估算服务暂不可用':error.message;
  } finally {fieldset.disabled=false;}
});

const forms = {
  'nutrition-settings'(data) {
    const week=nutritionWeek.map((_,i)=>data.getAll('strength-day').includes(String(i)));
    const targets=nutritionTargetsFromForm(data);
    try {localStorage.setItem(mealPlanKey,JSON.stringify({week,targets}));}
    catch {modal.querySelector('[role=status]').textContent='无法保存设置，请检查浏览器存储。';return false;}
    nutritionPlan={week,targets};
    render();
  },
  date(data){selected=data.get('date');if(trainingTab==='session') trainingTab='overview';render();},
  ...trainingForms,
  ...trainingToolForms,
  'meal-photo-save'(data) {
    const draft=photoDraft;
    if (!draft || draft.date!==selected) return false;
    const fields=Object.fromEntries(['grams','carbs','protein','fat'].map(key=>[key,data.getAll(key).map(Number)]));
    const names=data.getAll('dishName').map(name=>name.trim());
    if (names.some(name=>!name)) {
      const input=modal.querySelectorAll('[name=dishName]')[names.indexOf('')];
      input.setCustomValidity('请输入菜名');
      input.reportValidity();
      return false;
    }
    const nutrition=draft.items.map((item,i)=>({name:names[i],...Object.fromEntries(Object.entries(fields).map(([key,values])=>[key,values[i]]))}));
    const name=nutrition.map(item=>item.name).join('、').slice(0,80);
    const amount=nutrition.reduce((sum,item)=>sum+item.grams,0).toFixed(1)+' g';
    change(item=>{item.meals[draft.slot]={name,amount,nutrition};},'已保存餐照估算');
    photoDraft=null;
  },
};
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-do]');
  if(button && !button.disabled) actions[button.dataset.do]?.(button);
});
document.addEventListener('submit',event=>{
  const submit=forms[event.target.dataset.form];
  if(!submit) return;
  event.preventDefault();
  if(submit(new FormData(event.target))!==false && modal.contains(event.target)) closeDialog();
});
modal.addEventListener('input',event=>event.target.setCustomValidity?.(''));
modal.addEventListener('close',()=>{ if(opener?.isConnected) opener.focus(); });
window.addEventListener('hashchange',()=>{
  render();
  screen.querySelector('h1')?.setAttribute('tabindex','-1');
  screen.querySelector('h1')?.focus({preventScroll:true});
  window.scrollTo(0,0);
});
document.querySelectorAll('[data-icon]').forEach(node=>{node.innerHTML=icon(node.dataset.icon);});
render();
