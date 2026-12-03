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
    '<div class="cards today-cards">'+trainingHomeCard()+
    '<article class="card"><div class="card-heading"><div class="card-name">'+titleIcon('bowl','meals')+'饮食</div>'+badge(meals+'/3 餐',meals===3?'done':'')+'</div><div class="mini-list">'+mealPlans.map(plan=>'<div class="line"><span class="ellipsis">'+plan.slot+'</span><span class="ellipsis meal-preview">'+escape(current.meals[plan.slot]?.name||plan.name)+'</span>'+badge(current.meals[plan.slot]?'已记':'待确认',current.meals[plan.slot]?'done':'')+'</div>').join('')+'</div><a class="secondary" href="#meals">'+icon('bowl')+'饮食记录</a></article>'+
    '<article class="card"><div class="card-heading"><div class="card-name">'+titleIcon('drop','skin')+'护肤</div>'+badge(skinSteps+'/5 步',skinSteps===5?'done':'')+'</div><div class="mini-list"><div class="line"><span>早间流程</span><strong>'+current.skin.am.length+'/3 步</strong></div><div class="line"><span>晚间流程</span><strong>'+current.skin.pm.length+'/2 步</strong></div></div><a class="secondary" href="#skin">'+icon('drop')+'护肤步骤</a></article></div>'+
    '';
}
function workout() { return trainingView(); }
const mealMacros = [['carbs','碳水'],['protein','蛋白质'],['fat','脂肪']];
const mealMeasure = value => Math.round(value*10)/10+' g';
function mealMacroTiles(items) {
  return '<div><span>热量</span><strong>'+roundCalories(items.reduce((sum,item)=>sum+foodCalories(item),0))+' kcal</strong></div>'+mealMacros.map(([key,title])=>'<div><span>'+title+'</span><strong>'+mealMeasure(items.reduce((sum,item)=>sum+item[key],0))+'</strong></div>').join('');
}
function mealPhotoFields(items) {
  return '<div class="meal-photo-totals" data-meal-totals>'+mealMacroTiles(items)+'</div><div class="meal-photo-list">'+items.map(item=>
    '<details><summary><strong data-dish-name>'+escape(item.name)+'</strong><span data-dish-grams>'+mealMeasure(item.grams)+'</span></summary>'+
    '<div class="fields">'+label('菜名','<input name="dishName" maxlength="80" required value="'+escape(item.name)+'">')+
    '<div class="meal-photo-inputs">'+[['grams','份量'],...mealMacros].map(([key,title])=>
      label(title+' (g)','<input type="number" name="'+key+'" min="0" max="5000" step="0.1" required value="'+Math.round(item[key]*10)/10+'">')
    ).join('')+label('热量 (kcal)','<input name="kcal" type="number" min="0" max="30000" step="1" placeholder="按碳蛋脂折算" value="'+(Number.isFinite(item.kcal)?Math.round(item.kcal):'')+'">')+'</div></div></details>').join('')+'</div>';
}
modal.addEventListener('input',event=>{
  const formNode=event.target.closest('[data-form="meal-photo-save"]');
  if (!formNode || !photoDraft) return;
  const row=event.target.closest('details');
  if (!row) return;
  row.querySelector('[data-dish-name]').textContent=row.querySelector('[name=dishName]').value.trim() || '未命名';
  row.querySelector('[data-dish-grams]').textContent=mealMeasure(Number(row.querySelector('[name=grams]').value));
  const index=[...formNode.querySelectorAll('details')].indexOf(row);
  const kcal=row.querySelector('[name=kcal]');
  if (event.target.name==='grams') {
    const baseline=photoDraft.portions[index];
    const factor=Number(event.target.value)/baseline.grams;
    if (baseline.grams>0 && Number.isFinite(factor)) {
      for (const [key] of mealMacros) row.querySelector('[name='+key+']').value=nutritionRound(baseline[key]*factor);
      kcal.value=baseline.kcal===''?'':roundCalories(Number(baseline.kcal)*factor);
    } else kcal.value='';
  } else if (mealMacros.some(([key])=>key===event.target.name)) {
    kcal.value='';
    const portion=photoDraft.portions[index];
    portion.grams=Number(row.querySelector('[name=grams]').value);
    if (portion.grams>0) for (const [key] of mealMacros) portion[key]=Number(row.querySelector('[name='+key+']').value);
    else Object.assign(portion,photoDraft.items[index]);
    portion.kcal='';
  } else if (event.target.name==='kcal') {
    const portion=photoDraft.portions[index];
    const grams=Number(row.querySelector('[name=grams]').value);
    if (grams>0) {
      portion.grams=grams;
      for (const [key] of mealMacros) portion[key]=Number(row.querySelector('[name='+key+']').value);
      portion.kcal=kcal.value;
    }
  }
  const rows=Array.from(formNode.querySelectorAll('details'));
  const items=rows.map(item=>{
    const macros=Object.fromEntries(mealMacros.map(([key])=>[key,Number(item.querySelector('[name='+key+']').value)]));
    const value=item.querySelector('[name=kcal]').value;
    return value===''?macros:{...macros,kcal:Number(value)};
  });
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
    photoDraft = {slot,date,items:result.items,portions:result.items.map(item=>({...item,kcal:Number.isFinite(item.kcal)?roundCalories(item.kcal):''}))};
    openDialog(slot+' · 餐照估算',form('meal-photo-save',mealPhotoFields(result.items),'点开菜品可修改名称、份量和营养值。'));
  } catch(error) {
    status.textContent = error instanceof SyntaxError ? '餐照服务暂不可用' : error.message;
    formNode.querySelector('[data-do=edit-meal]').hidden=false;
  } finally {
    submit.disabled = false;
  }
}
function mealPhotoSummary(items) {
  if (!items?.length) return '';
  const known=items.filter(hasMacros);
  const calories=items.filter(item=>hasMacros(item)||Number.isFinite(item.kcal));
  const summary=[
    ...(calories.length?[roundCalories(calories.reduce((sum,item)=>sum+foodCalories(item),0))+' kcal']:[]),
    ...(known.length?mealMacros.map(([key,title])=>title+' '+mealMeasure(known.reduce((sum,item)=>sum+item[key],0))):[]),
    known.length<items.length?'部分营养待估算':'估算',
  ];
  return '<small>'+summary.join(' · ')+'</small>';
}
document.addEventListener('submit',analyzeMealPhoto);
const mealPlanKey = key+':nutrition-schedule';
const extraMealPlans = [{slot:'练前餐',name:'练前餐',note:''},{slot:'其他',name:'加餐、饮品或零食',note:''}];
const allMealPlans = [...mealPlans,...extraMealPlans];
const dayLabels = {strength:'力训日',rest:'休息日'};
const presets = {strength:[191.7,99.4,60],rest:[149.1,99.4,60]};
const mealShares = {
  strength:{早餐:[20,20],午餐:[20,30],练前餐:[15,0],晚餐:[35,30],其他:[10,20]},
  rest:{早餐:[20,20],午餐:[35,30],晚餐:[35,30],其他:[10,20]},
};
// Each token encodes carbon/protein tenths. Rows are 60–130 kg; columns 160–190 cm.
const coefficientTables = {
  strength:[
    '2614','2614 2614','2513 2514 2614 2714','2413 2513 2514 2614 2714','2413 2413 2513 2514 2614 2614',
    '2312 2413 2413 2513 2514 2614 2614','2312 2312 2413 2413 2513 2514 2614','2212 2312 2312 2413 2413 2513 2513',
    '2212 2212 2312 2312 2413 2413 2513','2112 2212 2212 2312 2312 2413 2413','2111 2212 2212 2212 2312 2313 2413',
    '2111 2111 2212 2212 2212 2312 2313','1910 2011 2011 2111 2111 2111 2212','1910 2011 2011 2011 2111 2111 2112','1910 1910 2011 2011 2011 2111 2111',
  ],
  rest:[
    '2014','1914 2014','1913 2014 2014 2114','1913 1913 2014 2114 2114','1913 1913 2013 2014 2114 2114',
    '1812 1913 1913 2013 2014 2114 2214','1812 1912 1913 2013 2013 2114 2114','1812 1812 1912 1913 2013 2013 2113',
    '1812 1812 1912 1912 2013 2013 2113','1812 1812 1912 1912 1912 2013 2013','1811 1812 1812 1912 1912 2013 2013',
    '1711 1811 1812 1912 1912 1912 2013','1610 1611 1711 1711 1811 1811 1812','1610 1611 1711 1711 1811 1811 1812','1610 1610 1711 1711 1711 1811 1811',
  ],
};
const caloriesFromMacros = ([carbs,protein,fat])=>carbs*4+protein*4+fat*9;
const foodCalories = item=>Number.isFinite(item.kcal)?item.kcal:caloriesFromMacros([item.carbs||0,item.protein||0,item.fat||0]);
const nutritionRound = value=>Math.round((value+Number.EPSILON)*10)/10;
const roundCalories = value=>Math.round(Number(value.toFixed(8)));
const hasMacros = item=>mealMacros.every(([key])=>Number.isFinite(item?.[key]));
const defaultProfile={height:173.5,weight:71,age:27,sex:'male',experience:'beginner',cardio:0,activity:0.7,deficit:20,reserve:20};
let nutritionState={profile:defaultProfile,history:{'0000-00-00':{goals:structuredClone(presets),energy:{},shares:structuredClone(mealShares)}}};
try {
  const saved=JSON.parse(localStorage.getItem(mealPlanKey));
  if (saved?.history) nutritionState=saved;
  else if (saved?.targets) {
    for (const type of Object.keys(presets)) {
      const rows=Object.values(saved.targets[type]||{});
      if (rows.length && rows.every(row=>Array.isArray(row)&&row.length===3&&row.every(Number.isFinite)))
        nutritionState.history['0000-00-00'].goals[type]=rows.reduce((sum,row)=>sum.map((n,i)=>n+row[i]),[0,0,0]);
    }
  }
  if (!trainingPrefs.week && Array.isArray(saved?.week)) {
    const next={...trainingPrefs,week:saved.week.map(active=>active?'strength':'rest')};
    localStorage.setItem(prefsKey,JSON.stringify(next));
    trainingPrefs=next;
  }
} catch { /* Defaults are available without storage. */ }
function nutritionDayType(date) {return trainingDayType(date)==='strength'?'strength':'rest';}
function nutritionConfig(date) {
  const effective=Object.keys(nutritionState.history).filter(day=>day<=date).sort().at(-1);
  return nutritionState.history[effective];
}
function nutritionCoefficients(type,profile) {
  const {height,weight,sex}=profile;
  if (sex!=='male'||height<160||height>190||weight<60||weight>130) return null;
  const row=Math.round((weight-60)/5), col=Math.round((height-160)/5);
  const tokens=coefficientTables[type][row].split(' ');
  const matchedCol=Math.min(col,tokens.length-1);
  const difference=160+matchedCol*5-height;
  if (matchedCol!==col && Math.abs(difference)>=10) return null;
  const token=tokens[matchedCol];
  return token?{height:160+matchedCol*5,weight:60+row*5,approximate:matchedCol!==col,difference,values:[Number(token.slice(0,2))/10,Number(token.slice(2))/10]}:null;
}
function nutritionSuggestion(profile,method) {
  const {height,weight,age,sex,experience,cardio,activity,deficit,reserve}=profile;
  const fat=sex==='female'?50:weight>=120?70:60;
  const bmr=9.99*weight+6.25*height-4.92*age+(sex==='female'?-161:5);
  const perSession=(sex==='female'?100:150)+({beginner:0,intermediate:50,advanced:100}[experience]||0);
  const base=bmr/activity+cardio/7;
  const factor=(1-deficit/100)*(1-reserve/100);
  const energy={strength:base*factor+perSession*factor,rest:base*factor};
  if (method==='energy') {
    const strengthRemainder=energy.strength-fat*9;
    const protein=strengthRemainder*.36/4;
    const restCarbs=(energy.rest-fat*9-protein*4)/4;
    if (strengthRemainder<0||restCarbs<0) return null;
    return {goals:{strength:[strengthRemainder*.64/4,protein,fat],rest:[restCarbs,protein,fat]},energy,bmr};
  }
  const matches=Object.fromEntries(Object.keys(presets).map(type=>[type,nutritionCoefficients(type,profile)]));
  if (Object.values(matches).some(match=>!match)) return null;
  return {goals:Object.fromEntries(Object.entries(matches).map(([type,match])=>[type,[...match.values.map(value=>value*weight),fat]])),energy:{},bmr,matches};
}
function nutritionSlots(date) {
  return [mealPlans[0],mealPlans[1],...(nutritionDayType(date)==='strength'||day(date).meals['练前餐']?[extraMealPlans[0]]:[]),mealPlans[2],extraMealPlans[1]];
}
function dailyNutrition(log,type,config) {
  const goals=config.goals[type];
  const dishes=Object.values(log).flatMap(meal=>Array.isArray(meal?.nutrition)?meal.nutrition:[]);
  const metrics=[['热量',dishes.reduce((sum,item)=>sum+foodCalories(item),0),config.energy[type]??caloriesFromMacros(goals),' kcal'],
    ...mealMacros.map(([key,title],i)=>[title,dishes.reduce((sum,item)=>sum+(Number.isFinite(item?.[key])?item[key]:0),0),goals[i],' g'])];
  const missing=Object.values(log).some(meal=>!meal?.nutrition?.length||meal.nutrition.some(item=>!hasMacros(item)));
  return '<section class="panel nutrition-overview" aria-labelledby="daily-nutrition-title">'+
    '<div class="line"><h2 id="daily-nutrition-title">每日摄入</h2>'+badge(dayLabels[type],'done')+'</div>'+
    '<div class="daily-macros nutrition-budget">'+metrics.map(([title,actual,goal,unit],index)=>{
      const percent=goal?Math.round(actual/goal*100):null;
      const display=unit===' kcal'?roundCalories:nutritionRound;
      const over=goal>0 && actual>goal;
      const amount=goal?display(Math.abs(goal-actual)):display(actual);
      return '<div class="'+(index===0?'nutrition-energy ':'')+(over?'nutrition-over':'')+'">'+
        '<span class="nutrition-label">'+title+(index===0&&goal?' · '+(over?'超出':'剩余'):over?' ↑':'')+'</span>'+
        '<strong>'+amount+'<span class="nutrition-unit">'+unit+'</span></strong>'+
        '<small aria-label="已记 '+display(actual)+(goal?'，目标 '+display(goal):'')+unit+'">'+display(actual)+(goal?' / '+display(goal):'')+'</small>'+
        (percent===null?'':'<progress max="100" value="'+Math.min(100,percent)+'" aria-label="'+title+'目标进度 '+percent+'%"></progress>')+'</div>';
    }).join('')+'</div>'+
    (missing?'<p class="nutrition-partial">部分食物待估算，剩余量可能偏高。</p>':'')+
    '<details class="nutrition-controls"><summary>目标与日型</summary><div class="actions">'+btn('饮食目标','nutrition-settings','secondary')+btn('训练周历','edit-week','secondary','calendar')+
    btn('调整当天','training-day-override','secondary')+'</div></details></section>';
}
function nutritionProfileFields(profile) {
  const select=(name,title,options)=>label(title,'<select name="'+name+'">'+options.map(([value,caption])=>
    '<option value="'+value+'"'+(profile[name]===value?' selected':'')+'>'+caption+'</option>').join('')+'</select>');
  return '<div class="fields two">'+numberField('height','身高 (cm)',profile.height,100,250,.1)+numberField('weight','体重 (kg)',profile.weight,25,350,.1)+
    numberField('age','年龄',profile.age,18,120)+select('sex','公式参数',[['male','男'],['female','女']])+
    select('experience','力训经验',[['beginner','新手'],['intermediate','有基础'],['advanced','老手']])+
    numberField('cardio','每周有氧 (kcal)',profile.cardio,0,10000)+numberField('activity','基础代谢占比',profile.activity,.3,1,.01)+
    numberField('deficit','目标热量缺口 (%)',profile.deficit,0,60,.1)+numberField('reserve','额外预留 (%)',profile.reserve,0,60,.1)+'</div>'+
    '<div class="actions">'+btn('按系数表预填','nutrition-calculate','secondary','','data-method="table"')+
    btn('按热量预填','nutrition-calculate','secondary','','data-method="energy"')+'</div>';
}
function nutritionSettingsFields() {
  const config=nutritionConfig(isoNow());
  return '<details class="nutrition-targets"><summary>个人状态与计算</summary>'+nutritionProfileFields(nutritionState.profile)+'</details>'+
    Object.keys(dayLabels).map(type=>'<details class="nutrition-targets"'+(type===nutritionDayType(selected)?' open':'')+'><summary>'+dayLabels[type]+'</summary>'+
      '<div class="fields two">'+mealMacros.map(([,title],i)=>numberField(type+'-goal-'+i,title+' (g)',config.goals[type][i],0,5000,.1)).join('')+
      label('热量目标 (kcal)','<input type="number" name="'+type+'-kcal" min="0" max="30000" step="1" placeholder="按碳蛋脂折算" value="'+(config.energy[type]??'')+'">')+'</div>'+
      '<p data-energy-summary="'+type+'"></p>'+
      '<div class="nutrition-target-grid nutrition-share-grid"><span>餐次</span><span>碳水 %</span><span>蛋白质 %</span>'+
      Object.entries(config.shares[type]).map(([slot,row])=>'<strong>'+slot+'</strong>'+row.map((value,i)=>
        '<input required type="number" min="0" max="100" step=".1" name="'+type+'-'+slot+'-'+i+'" value="'+value+'" aria-label="'+slot+mealMacros[i][1]+'占比">').join('')).join('')+'</div></details>').join('')+'<p role="status"></p>';
}
function profileFromForm(data) {
  return Object.fromEntries(Object.entries(defaultProfile).map(([key,value])=>[key,typeof value==='number'?Number(data.get(key)):data.get(key)]));
}
function refreshEnergySummary(editor) {
  for (const type of Object.keys(dayLabels)) {
    const values=presets[type].map((_,i)=>Number(editor.elements[type+'-goal-'+i].value));
    const kcal=Math.round(caloriesFromMacros(values));
    const manual=editor.elements[type+'-kcal'].value;
    const difference=manual===''?0:Number(manual)-kcal;
    editor.querySelector('[data-energy-summary="'+type+'"]').textContent='碳蛋脂折算 '+kcal+' kcal'+
      (difference?' · 热量目标差 '+(difference>0?'+':'')+difference+' kcal':'');
  }
}
modal.addEventListener('input',event=>{
  const editor=event.target.closest('[data-form="nutrition-settings"]');
  if(editor) refreshEnergySummary(editor);
});
modal.addEventListener('invalid',event=>{
  if(event.target.form?.dataset.form==='nutrition-settings') {
    const details=event.target.closest('details');
    if(details) details.open=true;
  }
},true);
function meals() {
  const log = day().meals;
  const type=nutritionDayType(selected);
  const config=nutritionConfig(selected);
  const shares=config.shares[type];
  return pageHeading('饮食','')+dailyNutrition(log,type,config)+
    '<div><section class="stack">'+nutritionSlots(selected).map(plan=>{
      const actual = log[plan.slot];
      return '<article class="panel meal-panel"><div class="line"><h2>'+plan.slot+'</h2>'+badge(actual?'已记':'未记',actual?'done':'')+'</div><div class="entry"><strong>'+escape(actual?.name || plan.name)+'</strong><details class="meal-details"><summary>详情</summary><small>'+escape(actual ? actual.amount || '份量未填' : plan.note)+'</small>'+mealPhotoSummary(actual?.nutrition)+(shares[plan.slot]?'<small class="meal-target">'+(plan.slot==='其他'?'预留':'目标')+' · 碳水 '+mealMeasure(config.goals[type][0]*shares[plan.slot][0]/100)+' · 蛋白质 '+mealMeasure(config.goals[type][1]*shares[plan.slot][1]/100)+'</small>':'')+'</details></div><div class="meal-action-grid'+(actual?'':' meal-actions-empty')+'">'+
        [[actual?'编辑':'记一餐','edit-meal','<path d="m4 20 1-5L16 4l4 4L9 19Z M14 6l4 4"/>'],['上传','meal-photo','<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1"/><path d="m4 17 5-4 3 2 4-5 4 4"/>'],['撤销','remove-meal','<path d="m9 5-5 5 5 5M4 10h10a5 5 0 0 1 0 10h-3"/>']].map(([title,action,shape])=>btn('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+shape+'</svg><span>'+title+'</span>',action,(!actual&&action==='edit-meal'?'primary':'secondary')+' meal-action','','data-slot="'+plan.slot+'"')).filter((_,i)=>actual||i!==2).join('')+'</div></article>';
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
  screen.dataset.page = page;
  screen.innerHTML = pages[page]();
}
function go(page) {
  if (currentPage()===page) render();
  else location.hash=page;
}
let opener, initialMealDraft;
function mealDraftSnapshot() {
  const editor=modal.querySelector('[data-form="manual-meal"],[data-form="meal-photo-save"]');
  return editor ? JSON.stringify([...editor.querySelectorAll('input')].map(input=>[input.name,input.value])) : null;
}
function canDiscardMealDraft() {
  const current=mealDraftSnapshot();
  return current===null || current===initialMealDraft || confirm('放弃这餐未保存的修改？');
}
modal.addEventListener('cancel',event=>{
  if (!canDiscardMealDraft()) event.preventDefault();
});
function openDialog(title,body) {
  modal.setAttribute('aria-labelledby','dialog-title');
  modalContent.innerHTML = '<div class="line"><h2 id="dialog-title">'+title+'</h2>'+
    btn(icon('close'),'close','quiet close','','aria-label="关闭"')+'</div>'+body;
  initialMealDraft=mealDraftSnapshot();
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
  'nutrition-settings'() {
    openDialog('饮食目标',form('nutrition-settings',nutritionSettingsFields()));
    refreshEnergySummary(modal.querySelector('form'));
  },
  'nutrition-calculate'(button) {
    const editor=button.form;
    const profileFields=Object.keys(defaultProfile).map(key=>editor.elements[key]);
    const invalid=profileFields.find(field=>!field.checkValidity());
    if (invalid) {invalid.reportValidity();return;}
    const suggestion=nutritionSuggestion(profileFromForm(new FormData(editor)),button.dataset.method);
    const status=editor.querySelector('[role=status]');
    if (!suggestion) {
      status.textContent=button.dataset.method==='table'?'当前资料没有匹配的表格档位，可改用热量法或手填。':'当前热量不足以完成碳蛋脂分配，请调整系数或手填。';
      return;
    }
    for (const [type,values] of Object.entries(suggestion.goals)) {
      values.forEach((value,i)=>{editor.elements[type+'-goal-'+i].value=nutritionRound(value);});
      editor.elements[type+'-kcal'].value=suggestion.energy[type]===undefined?'':Math.round(suggestion.energy[type]);
    }
    refreshEnergySummary(editor);
    status.textContent=suggestion.matches?Object.entries(suggestion.matches).map(([type,match])=>dayLabels[type]+' '+match.height+' cm / '+match.weight+' kg · '+match.values.join(' / ')+' g/kg'+(match.approximate?'（身高相差 '+nutritionRound(Math.abs(match.difference))+' cm）':'')).join('；'):'基础代谢约 '+Math.round(suggestion.bmr)+' kcal，已预填两种日型目标。';
  },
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
      '</div><p role="status">照片将发送给 Google Gemini 分析。</p><div class="actions"><button class="primary" type="submit">分析餐照</button><button type="button" class="secondary" data-do="edit-meal" data-slot="'+escape(slot)+'" hidden>手动记这餐</button></div></form>');
  },
  'edit-meal'(button) {
    const slot=button.dataset.slot;
    if (!allMealPlans.some(plan=>plan.slot===slot)) return;
    const meal=day().meals[slot];
    const weight=meal?.amount?.match(/^([0-9.]+) *g$/i);
    const items=meal?.nutrition?.length?meal.nutrition:[{name:meal?.name,grams:weight?Number(weight[1]):undefined}];
    openDialog(slot+' · 编辑','<form data-form="manual-meal" data-slot="'+escape(slot)+'"><fieldset class="manual-meal"><div data-food-rows>'+items.map(manualFoodRow).join('')+
      '</div><div class="actions">'+btn('添加食物','add-food','secondary')+btn('导入昨天','import-yesterday-meal','secondary')+'<button type="submit" class="primary">估算并保存</button><button type="submit" value="without-estimate" class="secondary" hidden>仅保存名称与克数</button></div></fieldset><p role="status"></p></form>');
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
    const rows=editor.querySelector('[data-food-rows]');
    if (rows.children.length+items.length>15 && !confirm('合计超过 15 项，是否替换当前草稿？')) return;
    const append=rows.children.length+items.length<=15 &&
      [...rows.querySelectorAll('input')].some(input=>input.value) &&
      confirm('追加昨天的食物？点取消可选择替换。');
    const empty=![...rows.querySelectorAll('input')].some(input=>input.value);
    if (!append && !empty && rows.children.length+items.length<=15 && !confirm('是否改为替换当前草稿？')) return;
    editor.importedNutrition=[...(append?(editor.importedNutrition||day().meals[editor.dataset.slot]?.nutrition||[]):[]),...(previous.nutrition||[])];
    if (append) rows.insertAdjacentHTML('beforeend',items.map(manualFoodRow).join(''));
    else rows.innerHTML=items.map(manualFoodRow).join('');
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
  close(){if (canDiscardMealDraft()) closeDialog();},
};
modal.addEventListener('input',event=>{
  if (!['name','grams'].includes(event.target.name)) return;
  const row=event.target.closest('[data-food-row]');
  if (row) row.querySelector('[name=kcal]').value='';
});
function manualFoodRow(item={}) {
  return '<div class="fields manual-food-row" data-food-row>'+label('名称','<input name="name" maxlength="80" required value="'+escape(item.name)+'">')+
    label('克数','<input name="grams" type="number" min="0.1" max="5000" step="0.1" required value="'+(item.grams===undefined?'':Math.round(item.grams*10)/10)+'">')+
    btn('删除','delete-food','quiet')+'<details class="manual-food-energy"><summary>热量</summary>'+label('热量 (kcal)','<input name="kcal" type="number" min="0" max="30000" step="1" placeholder="自动估算" value="'+(Number.isFinite(item.kcal)?Math.round(item.kcal):'')+'">')+'</details></div>';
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
  const nutrition=names.map((name,i)=>({...original.find(item=>item.name===name && Math.round(item.grams*10)/10===grams[i]),name,grams:grams[i]}));
  const pending=nutrition.filter(item=>!hasMacros(item));
  fieldset.disabled=true;
  try {
    if (pending.length && event.submitter?.value!=='without-estimate') {
      status.textContent='正在估算…';
      const response=await fetch('/api/meal-items',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(pending)});
      const result=await response.json();
      if (!response.ok) throw Error(result.error || '估算失败');
      pending.forEach((item,i)=>Object.assign(item,result.items[i]));
    }
    if (!formNode.isConnected || !modal.open || selected!==date) return;
    data.getAll('kcal').forEach((value,i)=>{if(value!=='') nutrition[i].kcal=Number(value);});
    change(day=>{
      if (!nutrition.length) {delete day.meals[slot];return;}
      day.meals[slot]={name:nutrition.map(item=>item.name).join('、').slice(0,80),
        amount:mealMeasure(nutrition.reduce((sum,item)=>sum+item.grams,0)),nutrition};
    },'已保存这餐');
    closeDialog();
  } catch(error) {
    status.textContent=error instanceof SyntaxError?'估算服务暂不可用':error.message;
    formNode.querySelector('[value=without-estimate]').hidden=false;
  } finally {fieldset.disabled=false;}
});

const forms = {
  'nutrition-settings'(data) {
    const goals={},energy={},shares={};
    for (const [type,slots] of Object.entries(mealShares)) {
      goals[type]=presets[type].map((_,i)=>Number(data.get(type+'-goal-'+i)));
      const kcal=data.get(type+'-kcal');
      if (kcal!=='') energy[type]=Number(kcal);
      shares[type]=Object.fromEntries(Object.keys(slots).map(slot=>[slot,[0,1].map(i=>Number(data.get(type+'-'+slot+'-'+i)))]));
      const rows=Object.values(shares[type]);
      if ([0,1].some(i=>Math.abs(rows.reduce((sum,row)=>sum+row[i],0)-100)>0.001)) {
        modal.querySelector('[role=status]').textContent=dayLabels[type]+'的碳水和蛋白质占比都须分别加到 100%。';
        return false;
      }
    }
    const next={profile:profileFromForm(data),history:{...nutritionState.history,[isoNow()]:{goals,energy,shares}}};
    try {localStorage.setItem(mealPlanKey,JSON.stringify(next));}
    catch {modal.querySelector('[role=status]').textContent='无法保存设置，请检查浏览器存储。';return false;}
    nutritionState=next;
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
    const energy=data.getAll('kcal');
    const nutrition=draft.items.map((item,i)=>({name:names[i],...Object.fromEntries(Object.entries(fields).map(([key,values])=>[key,values[i]])),...(energy[i]!==''?{kcal:Number(energy[i])}:{})}));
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
