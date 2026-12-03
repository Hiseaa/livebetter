'use strict';

const splits = [
  {name:'背＋肩后束＋肱二头', groups:[
    ['下拉','背','1–2 个动作 · 共 6–8 组','引体向上|高位下拉|器械下拉'],
    ['划船','背','1–2 个动作 · 共 6–8 组','杠铃俯身划船|T 杆俯身划船|坐姿器械划船|单边哑铃划船|龙门架直臂下压'],
    ['肩后束','肩后束','1–2 个动作 · 共 6–8 组','哑铃俯身飞鸟|蝴蝶机反向飞鸟|龙门架反向飞鸟|坐姿器械划船（水平开肘）|坐姿绳索划船（水平开肘）'],
    ['肱二头','肱二头','1–2 个动作 · 共 6–8 组','哑铃弯举|杠铃弯举|集中弯举|器械弯举|牧师椅弯举'],
  ]},
  {name:'胸＋肩前中束＋肱三头',groups:[
    ['中胸','胸','2–3 个动作 · 共 10 组','杠铃平板卧推|哑铃平板卧推|史密斯平板卧推|器械水平推胸|蝴蝶机夹胸|龙门架水平夹胸'],
    ['下胸','胸','可选加项 · 1 个动作 · 共 4 组','龙门架完全下夹|龙门架下斜夹胸|器械下斜推胸|杠铃下斜卧推|哑铃下斜卧推|史密斯下斜卧推|双杠臂屈伸（前倾）'],
    ['上胸','胸','可选加项 · 1 个动作 · 共 4 组','杠铃上斜卧推|哑铃上斜卧推|史密斯上斜卧推|器械上斜推胸|龙门架上斜夹胸'],
    ['肩前束','肩前束','1 个动作 · 共 5 组','器械推举|哑铃推举|史密斯推举|杠铃前平举|杠铃片前平举'],
    ['肩中束','肩中束','1 个动作 · 共 5 组','哑铃侧平举|龙门架侧平举|杠铃提拉'],
    ['肱三头','肱三头','1 个动作 · 共 5 组','龙门架直杆下压|龙门架绳索臂屈伸|哑铃颈后臂屈伸|杠铃仰卧臂屈伸|杠铃窄距卧推|哑铃窄距卧推|史密斯窄距卧推'],
  ]},
  {name:'腿臀＋腹',groups:[
    ['股四头肌','股四头肌','1–2 个动作 · 共 6–8 组','杠铃深蹲|器械腿屈伸'],
    ['腘绳肌','腘绳肌','1–2 个动作 · 共 6–8 组','罗马尼亚硬拉|传统硬拉|器械腿弯举'],
    ['臀大肌','臀大肌','1–2 个动作 · 共 6–8 组','器械臀冲|杠铃臀冲'],
    ['兼练动作','腿臀','1–2 个动作 · 共 6–8 组','哈克机|倒蹬机|箭步蹲|史密斯深蹲'],
    ['腹','腹','1–2 个动作 · 共 6–8 组','平板卷腹|悬垂举腿'],
  ]},
];
const cardioKinds = ['跑步机爬坡','快走','骑车','自定义'];
const inclineTemplate = [[5,4,0],[5,4,4],[10,5,7],[5,4,4]];
let trainingTab = 'overview';
let splitIndex = 0;
let focusGroup = '股四头肌';
let chosen = [];
let historyFilter = 'all';
let planFilter = 'all';
let trainingId = '';
let restUntil = 0;

function catalogue(index) {
  const standard=splits[index].groups.flatMap(([group,muscle,hint,names])=>names.split('|').map(name=>({name,group,muscle})));
  return [...standard,...(trainingPrefs.custom?.[index]||[])];
}
function legacyMuscle(name) {
  return {'高位下拉':'背','低位划船':'背','腿伸展':'股四头肌','哑铃卧推':'胸'}[name] || '未分类';
}
function stableTrainingSets(sets) {
  const reserved=new Set(sets.map(set=>set?.id).filter(id=>typeof id==='string' && id.length));
  const used=new Set();
  return sets.map((set,index)=>{
    if (!set || typeof set!=='object') return set;
    if (typeof set.id==='string' && /^[a-zA-Z0-9-]{1,80}$/.test(set.id) && !used.has(set.id)) {
      used.add(set.id);
      return set;
    }
    let id='legacy-set-'+(index+1);
    while (reserved.has(id)||used.has(id)) id+='-1';
    used.add(id);
    return {...set,id};
  });
}
function sessionsFor(value) {
  const item = day(value);
  if (Array.isArray(item.training)) return item.training.map(session=>({...session,sets:stableTrainingSets(session.sets)}));
  const old = item.workout;
  if (!old) return [];
  return [{
    id:'legacy-'+value, date:value, type:'mixed', name:'爬坡＋力量', done:old.done, rotation:false,
    exercises:[...new Set(old.sets.map(set=>set.exercise))].map(name=>({name,group:'旧版记录',muscle:legacyMuscle(name)})),
    sets:stableTrainingSets(old.sets).map(set=>({...set,phase:'work'})), segments:old.cardio?[{id:'legacy-cardio', minutes:old.cardio}]:[],
  }];
}
function allTraining() {
  return Object.keys(records).sort().reverse().flatMap(date=>[...sessionsFor(date)].reverse());
}
function activeTraining() { return sessionsFor(selected).find(session=>!session.done); }
function todayTrainings(value) { return sessionsFor(value).filter(session=>session.done); }
function sessionMinutes(session) { return session.segments.reduce((total,segment)=>total+segment.minutes,0); }
function lastSplit() {
  return allTraining().find(session=>session.date<=selected && session.done && session.type==='strength' && session.rotation);
}
function workoutAdvice() {
  const last = lastSplit();
  const next = last ? (last.split+1)%3 : 0;
  return {next, reason:last ? shortDate(last.date)+'完成 Day '+(last.split+1)+'。有氧和休息不改变轮换。' : '还没有计入轮换的无氧记录，可以从 Day 1 开始。'};
}
function alterTraining(update,message) {
  const list = structuredClone(sessionsFor(selected));
  update(list);
  change(item=>{item.training=list;},message);
}
function updateSession(update,message) {
  const current = sessionsFor(selected).find(session=>session.id===trainingId);
  if (!current) return;
  alterTraining(list=>update(list.find(session=>session.id===trainingId)),message);
}
function trainingSummary(session) {
  return [session.sets.length?session.sets.length+' 组':'', sessionMinutes(session)?sessionMinutes(session)+' 分钟':''].filter(Boolean).join(' · ') || '尚未录入';
}
function trainingHomeCard() {
  const active = activeTraining();
  const done = todayTrainings(selected);
  const session = active || done.at(-1);
  const advice = workoutAdvice();
  const plan=trainingPlanLabel(selected);
  return '<article class="card"><div class="card-heading"><div class="card-name">'+titleIcon('dumbbell')+'训练</div>'+
    (session?workoutLabel(session):plan==='休息'?badge('休息'):workoutLabel(null))+'</div><div><h3>'+escape(session?.name || (['有氧','休息'].includes(trainingPlanLabel(selected))?'计划 · '+trainingPlanLabel(selected):'无氧 · Day '+(advice.next+1)))+'</h3><p>'+
    escape(session?trainingSummary(session):['有氧','休息'].includes(trainingPlanLabel(selected))?'':splits[advice.next].name)+'</p></div>'+
    btn(active?'继续训练':done.length?'查看或继续记录':'选择训练','start-workout')+'</article>';
}
function trainingView() {
  const session=sessionsFor(selected).find(item=>item.id===trainingId);
  let body;
  if (trainingTab==='session' && session) body=sessionView(session);
  else if (trainingTab==='history') body=historyView();
  else if (trainingTab==='strength') body=strengthView();
  else if (trainingTab==='cardio') body=cardioView();
  else {
    const current = activeTraining();
    const advice = workoutAdvice();
    const plan=trainingPlanLabel(selected);
    const title=plan==='有氧'||plan==='休息'?'计划 · '+plan:'下次无氧 · Day '+(advice.next+1)+' '+splits[advice.next].name;
    const entry=plan==='有氧'?btn('开始有氧','training-tab','primary','clock','data-tab="cardio"'):
      plan==='休息'?'':btn('查看 Day '+(advice.next+1),'select-split','primary','dumbbell','data-index="'+advice.next+'"');
    body='<div class="stack"><section class="panel training-feature"><div><h2>'+escape(current?current.name:title)+'</h2>'+
      (current?'<p>'+trainingSummary(current)+'</p>':plan==='有氧'||plan==='休息'?'':'<p>'+escape(advice.reason)+'</p>')+'</div>'+
      (current?btn('继续训练','open-training','primary','','data-id="'+current.id+'"'):entry)+'</section>'+planControls()+'</div>';
  }
  return pageHeading('训练','')+'<nav class="toggle training-tabs" aria-label="训练板块">'+
    [['概览','overview','home'],['有氧','cardio','clock'],['无氧','strength','dumbbell'],['历史记录','history','chart']].map(([label,tab,symbol])=>
      btn(label,'training-tab','quiet',symbol,'data-tab="'+tab+'" aria-pressed="'+(trainingTab===tab)+'"')).join('')+'</nav>'+body;
}
function strengthView() {
  const split=splits[splitIndex];
  const choices=catalogue(splitIndex);
  const last=allTraining().find(session=>session.date<=selected && session.done && session.split===splitIndex);
  const groups=split.groups.map(([group,muscle,hint])=>{
    if(splitIndex===2 && planFilter==='focus' && ![focusGroup,'兼练动作','腹'].includes(group)) return '';
    const parts=choices.filter(item=>item.group===group);
    return '<details class="training-group" '+((chosen.some(name=>parts.some(item=>item.name===name)) || group===split.groups[0][0] || (planFilter==='focus' && group===focusGroup))?'open':'')+'>'+
      '<summary><strong>'+group+'</strong><small>原表参考 '+hint+'</small></summary><div class="exercise-options">'+parts.map(item=>
        '<label><input type="checkbox" name="exercise" value="'+escape(item.name)+'" '+(chosen.includes(item.name)?'checked':'')+'><span>'+escape(item.name)+'</span></label>').join('')+'</div></details>';
  }).join('');
  return '<section class="panel"><div class="toggle">'+splits.map((split,index)=>btn('Day '+(index+1),'select-split','quiet','','data-index="'+index+'" aria-pressed="'+(splitIndex===index)+'"')).join('')+'</div>'+
    '<h2>'+split.name+'</h2><div class="actions">'+
    (templateRows(splitIndex).length?btn('我的 Day '+(splitIndex+1),'load-template','soft','dumbbell'):'')+
    (last?btn('沿用上次','reuse-exercises','quiet'):'')+
    btn('保存为模板','edit-template','quiet','edit')+btn('自定义动作','custom-exercise','quiet','plus')+'</div>'+
    (splitIndex===2?'<div class="toggle training-focus">'+[['全部','all'],['股四头肌','股四头肌'],['腘绳肌','腘绳肌'],['臀大肌','臀大肌']].map(([label,focus])=>
      btn(label,'leg-focus','quiet','','data-focus="'+focus+'" aria-pressed="'+(focus==='all'?planFilter==='all':planFilter==='focus'&&focus===focusGroup)+'"')).join('')+'</div>':'')+
    '<div class="training-groups">'+groups+'</div><div class="actions">'+btn('开始 Day '+(splitIndex+1),'begin-strength','primary','',chosen.length?'':'disabled')+
    btn('补录这天训练','begin-strength','secondary','','data-backfill="true" '+(chosen.length?'':'disabled'))+
    '<span class="muted training-count">'+chosen.length+' 个已选动作</span></div></section>';
}
function cardioView() {
  return '<div class="cards training-options">'+cardioKinds.map(kind=>'<article class="card"><div class="card-name">'+titleIcon('clock')+kind+'</div>'+
    (kind==='跑步机爬坡'?'<p>25 分钟模板</p>':'')+
    btn('选择'+kind,'begin-cardio','secondary','','data-kind="'+kind+'"')+'</article>').join('')+'</div>';
}
function historyView() {
  const list=allTraining().filter(session=>session.done && (historyFilter==='all'||session.type===historyFilter||String(session.split)===historyFilter));
  return '<section class="panel"><h2>训练历史</h2><div class="toggle training-focus">'+
    [['全部','all'],['有氧','cardio'],['无氧','strength'],['旧版混合','mixed'],['Day 1','0'],['Day 2','1'],['Day 3','2']].map(([label,filter])=>
      btn(label,'filter-training','quiet','','data-filter="'+filter+'" aria-pressed="'+(historyFilter===filter)+'"')).join('')+'</div>'+
    (list.length?list.map(session=>'<div class="line entry"><div><strong>'+escape(session.name)+'</strong><small>'+fmtDate(session.date)+' · '+trainingSummary(session)+'</small></div>'+
      btn('查看详情','open-training','quiet','','data-date="'+session.date+'" data-id="'+session.id+'"')+'</div>').join(''):'<p>这个筛选下还没有已完成的训练。</p>')+'</section>';
}
function sessionView(session) {
  const groups = new Map();
  for(const exercise of session.exercises) {
    if(session.done && !exercise.addedForCorrection && !session.sets.some(set=>set.exercise===exercise.name)) continue;
    if(!groups.has(exercise.muscle)) groups.set(exercise.muscle,[]);
    groups.get(exercise.muscle).push(exercise);
  }
  const exerciseList=[...groups].map(([muscle,exercises])=>'<div class="training-muscle"><h3>'+escape(muscle)+'</h3>'+exercises.map(exercise=>{
    const sets=session.sets.filter(set=>set.exercise===exercise.name);
    const last=matchingHistory(exercise,session.id)[0];
    return '<div class="entry"><div class="line"><strong>'+escape(exercise.name)+'</strong>'+badge(exercise.skipped?'已跳过':sets.length+' 组')+'</div>'+
      (exercise.target?'<div class="gym-target"><span>计划 '+escape(targetLabel(exercise))+'</span><span>实际 '+sets.filter(set=>set.phase!=='warmup').length+' 组</span></div>':'')+
      (last && !session.done?'<small>上次 '+shortDate(last.date)+' · '+last.sets.map(set=>set.kg+' kg × '+set.reps).join('／')+'</small>':'')+
      sets.map((set,index)=>'<div class="line training-set"><span>第 '+(index+1)+' 组 · '+set.kg+' kg × '+set.reps+' 次'+(set.phase==='warmup'?' · 热身':'')+'</span>'+
        btn('更正','record-set','quiet','','data-exercise="'+escape(exercise.name)+'" data-set="'+set.id+'"')+'</div>').join('')+
      '<div class="actions">'+btn('记组／补录','record-set','soft','plus','data-exercise="'+escape(exercise.name)+'"')+
      btn('趋势','exercise-trend','quiet','chart','data-exercise="'+escape(exercise.name)+'"')+
      btn('器械与提醒','gear-note','quiet','edit','data-exercise="'+escape(exercise.name)+'"')+
      (!session.done && session.type==='strength' && !sets.length?btn('换动作','replace-exercise','quiet','','data-exercise="'+escape(exercise.name)+'"'):'')+'</div></div>';
  }).join('')+'</div>').join('');
  const cardio = session.type!=='strength' ? '<section class="panel"><h2>有氧记录</h2>'+session.segments.map((segment,index)=>
    '<div class="line entry"><div><strong>第 '+(index+1)+' 段 · '+segment.minutes+' 分钟</strong><small>'+
    [segment.speed!=null?segment.speed+' km/h':'', segment.incline!=null?segment.incline+'% 坡度':'',segment.hr?segment.hr+' bpm':''].filter(Boolean).join(' · ')+'</small></div>'+
    btn('更正','add-segment','quiet','','data-segment="'+segment.id+'"')+'</div>').join('')+
    '<div class="actions">'+btn('记录时长／分段','add-segment','soft','plus')+
    (!session.segments.length && session.name==='跑步机爬坡'?btn('套用 25 分钟爬坡模板','incline-template','quiet'):'')+'</div></section>':'';
  const strength = session.type!=='cardio' && (groups.size || session.type==='strength') ?
    '<section class="panel"><div class="line"><h2>无氧动作</h2>'+
    (session.type==='strength'?btn('添加动作','append-exercise','quiet','plus'):'')+'</div>'+exerciseList+'</section>':'';
  return '<div class="stack"><section class="panel training-feature"><div><p>'+fmtDate(session.date)+'</p><h2>'+escape(session.name)+'</h2><p>'+trainingSummary(session)+'</p></div>'+workoutLabel(session)+'</section>'+
    (session.type==='strength' && !session.done?'<section class="panel line"><div><strong id="rest-label">组间休息</strong></div><div class="actions rest-actions">'+
      btn('开始','rest-start','quiet','clock')+btn('暂停／继续','rest-pause','quiet')+btn('结束','rest-stop','quiet')+'</div></section>':'')+
    (session.type==='strength'&&!session.done?'<div class="toggle gym-toggle">'+
      btn('单动作','gym-mode','quiet','dumbbell','data-mode="focus" aria-pressed="'+gymMode+'"')+
      btn('全部动作','gym-mode','quiet','','data-mode="list" aria-pressed="'+!gymMode+'"')+'</div>':'')+
    (session.type==='strength'&&!session.done&&gymMode?gymSession(session):strength)+cardio+
    '<div class="actions">'+(session.type==='strength'?btn('更新 Day 模板','save-session-template','quiet','edit'):'')+(!session.done?btn('结束并保存','finish-training','primary','check',(session.sets.length||session.segments.length)?'':'disabled')+
      btn('放弃未完成训练','discard-training','quiet'):btn('返回历史','training-tab','secondary','','data-tab="history"'))+'</div></div>';
}
function beginTraining(type,name,exercises=[],split=null,backfill=false) {
  const active=activeTraining();
  if(active) {
    toast('这天有一场未结束的训练，已打开该记录。');
    showTraining(active);
    return;
  }
  const session={id:crypto.randomUUID(),date:selected,type,name,exercises,split,backfill,sets:[],segments:[],done:false,rotation:false};
  alterTraining(list=>list.push(session));
  showTraining(session);
}
function showTraining(session) {
  if (!session) return;
  if (trainingId!==session.id) {restUntil=restRemaining=0;gymCursor=0;gymMode=!session.backfill;}
  selected=session.date;
  trainingId=session.id;
  trainingTab='session';
  closeDialog();
  go('workout');
}
function refreshRest() {
  const target=document.querySelector('#rest-label');
  if (!target) return;
  const seconds=Math.max(0,Math.ceil((restUntil-Date.now())/1000));
  const value=seconds?'组间休息 · '+seconds+' 秒':restRemaining?'已暂停 · '+Math.ceil(restRemaining/1000)+' 秒':restUntil?'休息计时结束':'组间休息';
  if(target.textContent!==value) target.textContent=value;
}
setInterval(refreshRest,500);

const trainingActions={
  'start-workout'() {
    if (activeTraining()) showTraining(activeTraining());
    else {trainingTab='overview';closeDialog();go('workout');}
  },
  'add-set'() {
    if (activeTraining()) showTraining(activeTraining());
    else {splitIndex=workoutAdvice().next;chosen=templateRows(splitIndex).map(row=>row.name);trainingTab='strength';closeDialog();go('workout');}
  },
  'training-tab'(button) {trainingTab=button.dataset.tab;go('workout');},
  'select-split'(button) {
    const next=Number(button.dataset.index);
    if (next!==splitIndex || trainingTab!=='strength') {chosen=templateRows(next).map(row=>row.name);planFilter='all';}
    splitIndex=next;
    trainingTab='strength';
    go('workout');
  },
  'leg-focus'(button) {
    const focus=button.dataset.focus;
    planFilter=focus==='all'?'all':'focus';
    if(focus!=='all') focusGroup=focus;
    render();
  },
  'reuse-exercises'() {
    const last=allTraining().find(session=>session.date<=selected && session.done && session.split===splitIndex);
    const names=catalogue(splitIndex).map(exercise=>exercise.name);
    chosen=last.exercises.map(exercise=>exercise.name).filter(name=>names.includes(name));
    planFilter='all';
    render();
  },
  'begin-strength'(button) {
    const exercises=plannedExercises(splitIndex);
    if(exercises.length) beginTraining('strength','Day '+(splitIndex+1)+' · '+splits[splitIndex].name,exercises,splitIndex,button.dataset.backfill==='true');
  },
  'begin-cardio'(button) {
    const name=button.dataset.kind;
    if(name==='自定义') openDialog('自定义有氧',form('custom-cardio','<div class="fields">'+label('活动名称','<input name="activity" maxlength="50" required>')+'</div>'));
    else beginTraining('cardio',name);
  },
  'filter-training'(button) {historyFilter=button.dataset.filter;render();},
  'open-training'(button) {
    showTraining(sessionsFor(button.dataset.date||selected).find(session=>session.id===button.dataset.id));
  },
  'record-set'(button) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const name=button.dataset.exercise;
    const set=session.sets.find(set=>set.id===button.dataset.set);
    const last=matchingHistory(session.exercises.find(exercise=>exercise.name===name),session.id)[0]?.sets.at(-1);
    openDialog(escape(name),form('training-set','<input type="hidden" name="exercise" value="'+escape(name)+'"><input type="hidden" name="set" value="'+(set?.id||'')+'"><div class="fields two">'+
      label('重量（kg）','<input name="kg" type="number" min="0" max="1000" step="0.1" inputmode="decimal" value="'+(set?.kg??last?.kg??'')+'" placeholder="徒手填 0" required>')+
      label('次数','<input name="reps" type="number" min="1" max="999" inputmode="numeric" value="'+(set?.reps??last?.reps??'')+'" required>')+
      (!set?label('组数','<input name="count" type="number" min="1" max="30" value="1" required>'):'')+
      label('组别','<select name="phase"><option value="work">正式组</option><option value="warmup" '+(set?.phase==='warmup'?'selected':'')+'>热身组</option></select>')+'</div>',
      last && !set?'已带入这个动作上次正式组的重量和次数，可直接修改。':'' )+
      (set?'<div class="actions">'+btn('删除这一组','delete-training-set','quiet','','data-id="'+set.id+'"')+'</div>':''));
  },
  'delete-training-set'(button) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    if(session.done && session.sets.length===1 && !session.segments.length) {toast('已完成场次需保留至少一条实际记录。');return;}
    updateSession(item=>{item.sets=item.sets.filter(set=>set.id!==button.dataset.id);},'已删除这一组');
    closeDialog();
  },
  'append-exercise'() {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const options=catalogue(session.split).filter(exercise=>!session.exercises.some(item=>item.name===exercise.name));
    if(!options.length) {toast('本 Day 的动作已全部加入。');return;}
    openDialog('添加动作',form('append-exercise','<div class="fields">'+label('选择动作','<select name="exercise">'+
      options.map(item=>'<option value="'+escape(item.name)+'">'+escape(item.group+' · '+item.name)+'</option>').join('')+'</select>')+'</div>'));
  },
  'replace-exercise'(button) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const previous=session.exercises.find(exercise=>exercise.name===button.dataset.exercise);
    const options=catalogue(session.split).filter(exercise=>exercise.group===previous.group && !session.exercises.some(item=>item.name===exercise.name));
    if(!options.length) {toast('本分组的候选动作已全部选用。');return;}
    openDialog('换一个动作',form('replace-exercise','<input type="hidden" name="old" value="'+escape(previous.name)+'"><div class="fields">'+
      label(previous.group,'<select name="next">'+options.map(item=>'<option>'+escape(item.name)+'</option>').join('')+'</select>')+'</div>'));
  },
  'add-segment'(button) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const segment=session.segments.find(item=>item.id===button.dataset.segment);
    const field=(name,title,value,min,max,step)=>label(title,'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" inputmode="decimal" value="'+(value??'')+'" '+(name==='minutes'?'required':'')+'>');
    openDialog(segment?'更正有氧记录':'记录有氧',form('training-segment','<input type="hidden" name="id" value="'+(segment?.id||'')+'"><div class="fields two">'+
      field('minutes','时长（分钟）',segment?.minutes,1,600,1)+field('speed','速度（km/h）',segment?.speed,0,80,0.1)+
      field('incline','坡度（%）',segment?.incline,0,50,0.1)+field('hr','平均心率（bpm）',segment?.hr,30,250,1)+'</div>')+
      (segment?'<div class="actions">'+btn('删除这一段','delete-segment','quiet','','data-id="'+segment.id+'"')+'</div>':''));
  },
  'delete-segment'(button) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    if(session.done && session.segments.length===1 && !session.sets.length) {toast('已完成场次需保留至少一条实际记录。');return;}
    updateSession(item=>{item.segments=item.segments.filter(segment=>segment.id!==button.dataset.id);},'已删除这一段');
    closeDialog();
  },
  'incline-template'() {
    updateSession(item=>{if(!item.segments.length) item.segments=inclineTemplate.map(([minutes,speed,incline])=>({id:crypto.randomUUID(),minutes,speed,incline}));},'已填入四段爬坡，可修改后保存');
  },
  'finish-training'() {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    if(session.type==='strength' && session.sets.some(set=>set.phase==='work')) {
      openDialog('结束无氧训练','<p>本次已记 '+trainingSummary(session)+'。计入轮换后，下次建议会推进到下一个 Day。</p><div class="actions">'+
        btn('保存并推进轮换','confirm-training','primary','','data-rotation="true"')+
        btn('仅保存记录','confirm-training','secondary')+'</div>');
    } else trainingActions['confirm-training']({dataset:{}});
  },
  'confirm-training'(button) {
    updateSession(item=>{item.done=true;item.rotation=button.dataset.rotation==='true';},'训练已保存');
    restUntil=0;
    closeDialog();
  },
  'discard-training'() {
    openDialog('放弃未完成训练','<p>这场训练中已填写的内容会一起移除。</p><div class="actions">'+btn('保留训练','close','secondary')+btn('确认放弃','confirm-discard','primary')+'</div>');
  },
  'confirm-discard'() {
    trainingTab='overview';
    alterTraining(list=>{const index=list.findIndex(item=>item.id===trainingId && !item.done);if(index>=0) list.splice(index,1);},'已放弃本次训练');
    restUntil=0;
    closeDialog();
  },
  'rest-start'(){const session=sessionsFor(selected).find(item=>item.id===trainingId);restRemaining=0;restUntil=Date.now()+(activeExercise(session)?.target?.rest??90)*1000;refreshRest();},
  'rest-stop'(){restUntil=restRemaining=0;refreshRest();},
};

const trainingForms={
  'custom-cardio'(data) {
    const name=data.get('activity').trim();
    if(!name) return false;
    beginTraining('cardio',name);
  },
  'training-set'(data) {
    const setId=data.get('set');
    const values={exercise:data.get('exercise'),kg:Number(data.get('kg')),reps:Number(data.get('reps')),phase:data.get('phase')};
    updateSession(item=>{
      if (setId) Object.assign(item.sets.find(set=>set.id===setId),values);
      else for(let count=0;count<Number(data.get('count'));count++) item.sets.push({id:crypto.randomUUID(),...values});
    },'已保存训练组');
  },
  'training-segment'(data) {
    const id=data.get('id');
    const values={minutes:Number(data.get('minutes'))};
    for(const field of ['speed','incline','hr']) values[field]=data.get(field)===''?null:Number(data.get(field));
    updateSession(item=>{
      if(id) Object.assign(item.segments.find(segment=>segment.id===id),values);
      else item.segments.push({id:crypto.randomUUID(),...values});
    },'已保存有氧记录');
  },
  'append-exercise'(data) {
    updateSession(item=>{item.exercises.push({...catalogue(item.split).find(exercise=>exercise.name===data.get('exercise')),addedForCorrection:item.done});},'已加入本场训练');
    trainingActions['record-set']({dataset:{exercise:data.get('exercise')}});
    return false;
  },
  'replace-exercise'(data) {
    updateSession(item=>{
      const slot=item.exercises.findIndex(exercise=>exercise.name===data.get('old'));
      const replacement=catalogue(item.split).find(exercise=>exercise.name===data.get('next'));
      item.exercises[slot]={...replacement,pair:item.exercises[slot].pair,target:item.exercises[slot].target ? {...item.exercises[slot].target,step:0}:undefined};
    },'已替换本场动作');
  },
};

document.addEventListener('change',event=>{
  const input=event.target;
  if(input.name!=='exercise' || input.type!=='checkbox') return;
  chosen=input.checked?[...new Set([...chosen,input.value])]:chosen.filter(name=>name!==input.value);
  document.querySelectorAll('[data-do="begin-strength"]').forEach(button=>{button.disabled=!chosen.length;});
  document.querySelector('.training-count').textContent=chosen.length+' 个已选动作';
});

function weeklyTrainingBreakdown(dates) {
  const groups=new Map();
  let minutes=0;
  for (const session of dates.flatMap(todayTrainings)) {
    minutes+=sessionMinutes(session);
    for (const set of session.sets) {
      if (set.phase==='warmup') continue;
      const muscle=session.exercises.find(exercise=>exercise.name===set.exercise)?.muscle || '未分类';
      groups.set(muscle,(groups.get(muscle)||0)+1);
    }
  }
  const planned=dates.filter(date=>['无氧','有氧'].includes(trainingPlanLabel(date)));
  const matched=planned.filter(date=>todayTrainings(date).some(item=>{
    const plan=trainingPlanLabel(date);
    return item.type===(plan==='有氧'?'cardio':'strength') || item.type==='mixed'&&(plan==='有氧'?sessionMinutes(item)>0:item.sets.length>0);
  })).length;
  return '<div class="section-head"><h2>训练明细</h2></div><div class="panel">'+
    (planned.length?'<div class="line"><strong>计划训练</strong><span>'+matched+' / '+planned.length+' 天</span></div>':'')+
    '<div class="line"><strong>有氧</strong><span>'+minutes+' 分钟</span></div>'+
    '<div class="muscle-grid" aria-label="本周肌群热力">'+
    [...new Set(splits.flatMap(split=>split.groups.map(group=>group[1])).concat([...groups.keys()]))].map(muscle=>{
      const count=groups.get(muscle)||0;
      const shade=count===0?0:Math.min(4,Math.ceil(count/3));
      return '<div class="muscle-tile heat-'+shade+'"><strong>'+escape(muscle)+'</strong><span>'+count+' 个正式组</span></div>';
    }).join('')+'</div></div>';
}
