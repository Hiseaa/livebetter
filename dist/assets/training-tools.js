'use strict';

let gymMode = true;
let gymCursor = 0;
let restRemaining = 0;
const prefsKey = 'livebetter-training-preferences-v1';
let trainingPrefs = {};
try { trainingPrefs = JSON.parse(localStorage.getItem(prefsKey) || '{}') || {}; } catch {}

function applyPrefs(update) {
  const next = structuredClone(trainingPrefs);
  update(next);
  try {
    localStorage.setItem(prefsKey, JSON.stringify(next));
    trainingPrefs = next;
    render();
    return true;
  } catch {
    toast('浏览器未能保存设置。');
    return false;
  }
}
function templateRows(index) { return trainingPrefs.templates?.[index] || []; }
function gearName(exercise) { return exercise?.gear || ''; }
function exerciseKey(exercise) { return JSON.stringify([exercise.name,gearName(exercise)]); }
function activeExercise(session) {
  return session.exercises[Math.min(gymCursor,session.exercises.length-1)];
}
function matchingHistory(exercise, exclude, date=selected) {
  return allTraining().filter(session=>session.done && session.date<=date && session.id!==exclude).flatMap(session=>{
    const same = session.exercises.find(item=>exerciseKey(item)===exerciseKey(exercise));
    const sets = same ? session.sets.filter(set=>set.exercise===same.name && set.phase!=='warmup') : [];
    return sets.length ? [{date:session.date,sets}] : [];
  });
}
function progression(exercise, entry, increment) {
  if(!entry || !exercise.target || !increment) return '';
  const {sets,max}=exercise.target;
  const logs=entry.sets;
  if(logs.length<sets || !logs[0].kg || !logs.every(set=>set.kg===logs[0].kg && set.reps>=max)) return '';
  return (Math.round((logs[0].kg+increment)*100)/100)+' kg 可选';
}
function targetLabel(exercise) {
  const target=exercise.target;
  return target ? target.sets+' 组 × '+target.min+'–'+target.max+' 次' : '自由记录';
}
function gearInput(value='') {
  return label('器械／健身房','<input name="gear" maxlength="40" value="'+escape(value)+'" placeholder="例如 公司健身房 · 1 号机">');
}
function numberField(name,title,value,min,max,step=1) {
  return label(title,'<input type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" required>');
}
function templateEditor(index, rows) {
  const fields=rows.map((row,i)=>'<fieldset class="template-row"><legend>'+escape(row.name)+'</legend><div class="fields two">'+
    numberField('sets'+i,'目标组数',row.target?.sets??2,1,30)+numberField('rest'+i,'休息秒数',row.target?.rest??90,10,600)+
    numberField('min'+i,'最少次数',row.target?.min??8,1,999)+numberField('max'+i,'最多次数',row.target?.max??12,1,999)+
    label('器械／健身房','<input name="gear'+i+'" maxlength="40" value="'+escape(gearName(row))+'">')+
    numberField('step'+i,'加重档位（kg，0 关闭）',row.target?.step??0,0,100,.1)+
    numberField('order'+i,'顺序',i+1,1,rows.length)+numberField('pair'+i,'超级组编号（0 关闭）',row.pair??0,0,9)+'</div></fieldset>').join('');
  openDialog('我的 Day '+(index+1), form('template','<input type="hidden" name="index" value="'+index+'">'+fields));
}
let templateDraft = [];
function plannedExercises(index) {
  const catalog = catalogue(index);
  const saved = templateRows(index);
  const ordered = [...saved.map(row=>row.name),...chosen.filter(name=>!saved.some(row=>row.name===name))];
  return ordered.filter(name=>chosen.includes(name)).map(name=>saved.find(row=>row.name===name)||catalog.find(row=>row.name===name));
}
function firstDayOfTrainingWeek(value) {return week(value)[0];}
function weekPlanEffectiveDate(today,prefs) {
  const history=repairFirstTrainingWeek(prefs.weekHistory);
  return history&&Object.keys(history).some(date=>date!=='0000-00-00') ? today : firstDayOfTrainingWeek(today);
}
function repairFirstTrainingWeek(history) {
  if (!history || history['0000-00-00']?.length!==0) return history;
  const first=Object.keys(history).filter(date=>date!=='0000-00-00').sort()[0];
  if (!first) return history;
  const monday=week(first)[0];
  return {...history,[monday]:history[monday]||history[first]};
}
function trainingDayType(date) {
  const history=repairFirstTrainingWeek(trainingPrefs.weekHistory);
  const version=history&&Object.keys(history).filter(day=>day<=date).sort().at(-1);
  const week=version?history[version]:history?[]:trainingPrefs.week;
  return trainingPrefs.dayOverrides?.[date] || week?.[(parseDate(date).getDay()+6)%7] || '';
}
function trainingPlanLabel(date) {
  return {strength:'力训',cardio:'有氧',rest:'休息'}[trainingDayType(date)] || '';
}
function planControls() {
  return '<section class="panel"><div class="line"><div><h2>每周安排</h2><p>'+escape(trainingPlanLabel(selected)||'未安排')+' · '+fmtDate(selected)+'</p></div>'+
    '<div class="actions">'+btn('编辑','edit-week','quiet','calendar')+btn('调整当天','training-day-override','quiet')+'</div></div><div class="plan-days">'+week(selected).map((date,index)=>
      '<span'+(date===selected?' class="current"':'')+'><b>周'+weekNames[index]+'</b><span>'+escape(trainingPlanLabel(date)||'—')+'</span></span>').join('')+'</div></section>';
}
function gymSession(session) {
  if(!session.exercises.length) return '';
  const exercise=activeExercise(session);
  const index=session.exercises.indexOf(exercise);
  const sets=session.sets.filter(set=>set.exercise===exercise.name && set.phase!=='warmup');
  const history=matchingHistory(exercise,session.id)[0];
  const prior=sets.at(-1) || history?.sets.at(-1);
  const hint=progression(exercise,history,exercise.target?.step);
  const note=trainingPrefs.notes?.[exerciseKey(exercise)];
  return '<section class="panel gym-session"><div class="line"><div><div class="muted">'+(index+1)+' / '+session.exercises.length+' · '+escape(exercise.muscle)+'</div><h2>'+escape(exercise.name)+'</h2></div>'+
    badge(sets.length+(exercise.target?'/'+exercise.target.sets:'')+' 组')+'</div>'+
    '<div class="gym-target"><span>'+escape(exercise.skipped?'已跳过':targetLabel(exercise)+(exercise.pair?' · 超级组 '+exercise.pair:''))+'</span><span>'+escape(gearName(exercise)||'通用器械')+'</span></div>'+
    (history?'<div class="gym-meta"><span>上次</span><strong>'+history.sets.map(set=>set.kg+' kg × '+set.reps).join(' / ')+'</strong></div>':'')+
    (hint?'<div class="gym-meta"><span>进阶</span><strong>'+hint+'</strong></div>':'')+
    (note?'<div class="gym-meta"><span>提醒</span><strong>'+escape(note)+'</strong></div>':'')+
    '<form data-form="gym-set"><div class="fields two">'+numberField('kg','重量（kg）',prior?.kg??'',0,1000,.1)+numberField('reps','次数',prior?.reps??'',1,999)+
    '</div><button class="primary gym-complete" type="submit" '+(exercise.skipped?'disabled':'')+'>'+icon('check')+'完成本组</button></form>'+
    '<div class="actions">'+btn('上一动作','gym-move','quiet','','data-delta="-1" '+(index?'':'disabled'))+
    btn('下一动作','gym-move','quiet','','data-delta="1" '+(index<session.exercises.length-1?'':'disabled'))+
    btn('稍后再练','gym-later','quiet','clock','')+
    btn(exercise.skipped?'恢复动作':'本次跳过','gym-skip','quiet','','')+
    (!sets.length && !session.sets.some(set=>set.exercise===exercise.name)?btn('换动作','replace-exercise','quiet','','data-exercise="'+escape(exercise.name)+'"'):'')+
    btn('器械与提醒','gear-note','quiet','edit','data-exercise="'+escape(exercise.name)+'"')+
    btn('动作趋势','exercise-trend','quiet','chart','data-exercise="'+escape(exercise.name)+'"')+'</div></section>';
}
function backupDownload(contents,type,filename) {
  const url=URL.createObjectURL(new Blob([contents],{type}));
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download=filename;
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportTrainingCsv() {
  const rows=[['日期','场次','部位','动作','器械','组别','重量 kg','次数','分钟','速度 km/h','坡度 %','心率']];
  for(const session of allTraining().filter(item=>item.done)) {
    for (const set of session.sets) {
      const exercise=session.exercises.find(item=>item.name===set.exercise);
      rows.push([session.date,session.name,exercise?.muscle,set.exercise,gearName(exercise),set.phase==='warmup'?'热身':'正式',set.kg,set.reps]);
    }
    for(const segment of session.segments) rows.push([session.date,session.name,'','有氧','','','','',segment.minutes,segment.speed,segment.incline,segment.hr]);
  }
  const csv=rows.map(row=>Array.from({length:rows[0].length},(_,i)=>{
    const value=row[i]??'';
    const safe=typeof value==='string' && /^[=+\-@\t\r]/.test(value) ? "'"+value : String(value);
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
  backupDownload('\ufeff'+csv,'text/csv;charset=utf-8','LiveBetter-training-'+isoNow()+'.csv');
}

function validNumber(value,min,max) {return typeof value==='number' && Number.isFinite(value) && value>=min && value<=max;}
function validObject(value) {return value && typeof value==='object' && !Array.isArray(value);}
function textValue(value) {return typeof value==='string' && value.length<=250;}
function safeId(value) {return typeof value==='string' && /^[a-zA-Z0-9-]{1,80}$/.test(value);}
function validSet(set) {
  return validObject(set) && safeId(set.id) && textValue(set.exercise) && validNumber(set.kg,0,1000) && Number.isInteger(set.reps) && validNumber(set.reps,1,999);
}
function validExercise(item) {
  return validObject(item) && textValue(item.name) && textValue(item.muscle) && textValue(item.group) &&
    (item.gear==null||textValue(item.gear)) && (item.pair==null || validNumber(item.pair,0,9)) && (!item.target || (
      validNumber(item.target.sets,1,30)&&validNumber(item.target.min,1,999)&&validNumber(item.target.max,item.target.min,999)&&
      validNumber(item.target.rest,10,600)&&validNumber(item.target.step,0,100)));
}
function validSession(item,date) {
  return validObject(item) && safeId(item.id) && item.date===date && ['strength','cardio','mixed'].includes(item.type) &&
    (item.type!=='strength' || [0,1,2].includes(item.split)) && textValue(item.name) && typeof item.done==='boolean' &&
    Array.isArray(item.exercises) && item.exercises.every(validExercise) && Array.isArray(item.sets) && item.sets.every(validSet) &&
    Array.isArray(item.segments) && item.segments.every(segment=>validObject(segment)&&safeId(segment.id)&&validNumber(segment.minutes,1,600)&&
      ['speed','incline','hr'].every(field=>segment[field]==null||validNumber(segment[field],0,600))) &&
    new Set(item.sets.map(set=>set.id)).size===item.sets.length && new Set(item.segments.map(segment=>segment.id)).size===item.segments.length;
}
function validateBackup(payload) {
  if(!validObject(payload)||payload.format!=='livebetter'||payload.version!==1||!validObject(payload.records)||!validObject(payload.preferences)) return false;
  const prefs=payload.preferences;
  if(prefs.templates && (!validObject(prefs.templates)||!Object.entries(prefs.templates).every(([index,rows])=>['0','1','2'].includes(index)&&Array.isArray(rows)&&rows.every(validExercise)))) return false;
  if(prefs.custom && (!validObject(prefs.custom)||!Object.entries(prefs.custom).every(([index,rows])=>['0','1','2'].includes(index)&&Array.isArray(rows)&&rows.every(validExercise)))) return false;
  if(prefs.week && (!Array.isArray(prefs.week)||prefs.week.length!==7||!prefs.week.every(value=>['','strength','cardio','rest'].includes(value)))) return false;
  if(prefs.notes && (!validObject(prefs.notes)||!Object.values(prefs.notes).every(textValue))) return false;
  return Object.entries(payload.records).every(([date,item])=>
    /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(parseDate(date).valueOf())&&dateKey(parseDate(date))===date&&validObject(item)&&
    validObject(item.meals)&&Object.entries(item.meals).every(([slot,meal])=>allMealPlans.some(plan=>plan.slot===slot)&&validObject(meal)&&textValue(meal.name)&&textValue(meal.amount))&&
    validObject(item.skin)&&['am','pm'].every(period=>Array.isArray(item.skin[period])&&new Set(item.skin[period]).size===item.skin[period].length&&item.skin[period].every(index=>Number.isInteger(index)&&index>=0&&index<routines[period].length))&&
    (item.training==null||(Array.isArray(item.training)&&item.training.every(session=>Array.isArray(session?.sets)&&validSession({...session,sets:stableTrainingSets(session.sets)},date))&&new Set(item.training.map(session=>session.id)).size===item.training.length))&&
    (item.workout==null||(validObject(item.workout)&&typeof item.workout.done==='boolean'&&validNumber(item.workout.cardio,0,300)&&Array.isArray(item.workout.sets)&&stableTrainingSets(item.workout.sets).every(validSet))));
}
let backupCandidate;
const trainingToolActions = {
  'custom-exercise'() {
    const groups=splits[splitIndex].groups;
    openDialog('自定义动作',form('custom-exercise','<div class="fields">'+
      label('名称','<input name="name" maxlength="48" required>')+
      label('分组','<select name="group">'+groups.map(([group])=>'<option>'+escape(group)+'</option>').join('')+'</select>')+'</div>'));
  },
  'edit-template'() {
    templateDraft=plannedExercises(splitIndex);
    if(!templateDraft.length) {toast('先选择动作，再保存模板。');return;}
    templateEditor(splitIndex,templateDraft);
  },
  'load-template'() {
    chosen=templateRows(splitIndex).map(row=>row.name);
    planFilter='all';
    render();
  },
  'save-session-template'() {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    templateDraft=session.exercises.filter(exercise=>!exercise.skipped);
    if(!templateDraft.length){toast('本场没有可保存的动作。');return;}
    templateEditor(session.split,templateDraft);
  },
  'training-day-override'() {
    const current=trainingPrefs.dayOverrides?.[selected] || '';
    const options=[['','按周计划'],['strength','力训'],['cardio','有氧'],['rest','休息']];
    openDialog('调整 '+fmtDate(selected),form('training-day-override','<input type="hidden" name="date" value="'+escape(selected)+'"><div class="fields">'+
      label('当天安排','<select name="type">'+options.map(([value,title])=>'<option value="'+value+'"'+(value===current?' selected':'')+'>'+title+'</option>').join('')+'</select>')+'</div>'));
  },
  'edit-week'() {
    const today=isoNow();
    const effective=weekPlanEffectiveDate(today,trainingPrefs);
    const scope=(selected<effective?'当前查看的是较早日期。':'')+'保存后从 '+fmtDate(effective)+' 生效。';
    openDialog('每周安排',form('week-plan','<div class="fields">'+weekNames.map((name,index)=>
      label('周'+name,'<select name="day'+index+'">'+[['','未安排'],['strength','无氧'],['cardio','有氧'],['rest','休息']].map(([value,title])=>
        '<option value="'+value+'" '+((trainingPrefs.week?.[index]||'')===value?'selected':'')+'>'+title+'</option>').join('')+'</select>')).join('')+'</div>',scope));
  },
  'gym-mode'(button) {gymMode=button.dataset.mode==='focus';render();},
  'gym-move'(button) {gymCursor+=Number(button.dataset.delta);render();},
  'gym-later'() {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    if(session.exercises.length<2 || gymCursor===session.exercises.length-1) {toast('这个动作已排在最后。');return;}
    updateSession(item=>{item.exercises.push(...item.exercises.splice(gymCursor,1));});
  },
  'gym-skip'() {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const exercise=activeExercise(session);
    const name=exercise.name;
    if(exercise.skipped){updateSession(item=>{item.exercises.find(row=>row.name===name).skipped=false;},'已恢复动作');return;}
    updateSession(item=>{item.exercises.find(exercise=>exercise.name===name).skipped=true;},'已标记跳过');
    if(gymCursor<session.exercises.length-1) {gymCursor++;render();}
    else {gymMode=false;render();}
  },
  'rest-pause'() {
    if(restUntil>Date.now()) {restRemaining=restUntil-Date.now();restUntil=0;}
    else if(restRemaining) {restUntil=Date.now()+restRemaining;restRemaining=0;}
    refreshRest();
  },
  'gear-note'(button) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const exercise=session.exercises.find(item=>item.name===button.dataset.exercise);
    openDialog(escape(exercise.name),form('gear-note','<input type="hidden" name="exercise" value="'+escape(exercise.name)+'"><div class="fields">'+gearInput(gearName(exercise))+
      label('下次提醒','<input name="note" maxlength="100" value="'+escape(trainingPrefs.notes?.[exerciseKey(exercise)]||'')+'" placeholder="例如 座椅第 4 档">')+'</div>',
      session.sets.some(set=>set.exercise===exercise.name)?'修改器械会应用到本场这个动作的全部记录。':''));
  },
  'exercise-trend'(button) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const exercise=session.exercises.find(item=>item.name===button.dataset.exercise);
    const rows=matchingHistory(exercise,null).slice(0,8);
    openDialog(escape(exercise.name),'<p>'+escape(gearName(exercise)||'通用器械')+'</p>'+
      (rows.length ? rows.map(row=>'<div class="entry"><strong>'+fmtDate(row.date)+'</strong><div class="trend-sets">'+
        row.sets.map(set=>badge(set.kg+' kg × '+set.reps)).join('')+'</div></div>').join(''):'<p>还没有这个器械的正式组记录。</p>'));
  },
  'data-tools'() {
    openDialog('备份与导出','<div class="actions data-actions">'+btn('导出 JSON 备份','export-json','primary')+
      btn('导出训练 CSV','export-csv','secondary')+'</div><form data-form="inspect-backup"><div class="fields">'+
      label('从 JSON 恢复','<input name="backup" type="file" accept=".json,application/json" required>')+
      '</div><div class="actions"><button class="secondary">预览备份</button></div></form>');
  },
  'export-json'() {
    const payload={format:'livebetter',version:1,exportedAt:new Date().toISOString(),records,preferences:trainingPrefs};
    backupDownload(JSON.stringify(payload,null,2),'application/json','LiveBetter-backup-'+isoNow()+'.json');
  },
  'export-csv':exportTrainingCsv,
  'restore-backup'() {
    if(!backupCandidate) return;
    try {
      const oldPrefs=localStorage.getItem(prefsKey);
      localStorage.setItem(prefsKey,JSON.stringify(backupCandidate.preferences));
      try {localStorage.setItem(key,JSON.stringify(backupCandidate.records));}
      catch(error) {
        if(oldPrefs===null) localStorage.removeItem(prefsKey);
        else localStorage.setItem(prefsKey,oldPrefs);
        throw error;
      }
      records=backupCandidate.records;
      trainingPrefs=backupCandidate.preferences;
      backupCandidate=null;
      trainingTab='overview';
      trainingId='';
      chosen=[];
      gymCursor=0;
      restUntil=restRemaining=0;
      render();
      closeDialog();
      toast('备份已恢复');
    } catch {toast('恢复失败，当前记录未更换。');}
  },
};
const trainingToolForms={
  'custom-exercise'(data) {
    const name=data.get('name').trim();
    const group=splits[splitIndex].groups.find(row=>row[0]===data.get('group'));
    if(!name||!group||catalogue(splitIndex).some(row=>row.name===name)) {toast('请输入新的动作名称。');return false;}
    chosen=[...chosen,name];
    if(applyPrefs(prefs=>{((prefs.custom??={})[splitIndex]??=[]).push({name,group:group[0],muscle:group[1]});})) return true;
    chosen=chosen.filter(item=>item!==name);
    return false;
  },
  'template'(data) {
    const index=Number(data.get('index'));
    const rows=templateDraft.map((row,i)=>({name:row.name,group:row.group,muscle:row.muscle,gear:data.get('gear'+i).trim(),
      order:Number(data.get('order'+i)),pair:Number(data.get('pair'+i)),target:{sets:Number(data.get('sets'+i)),min:Number(data.get('min'+i)),max:Number(data.get('max'+i)),rest:Number(data.get('rest'+i)),step:Number(data.get('step'+i))}}));
    if(rows.some(row=>row.target.max<row.target.min)||new Set(rows.map(row=>row.order)).size!==rows.length) {
      toast('请检查次数范围和顺序，顺序不能重复。');
      return false;
    }
    return applyPrefs(prefs=>{(prefs.templates??={})[index]=rows.sort((a,b)=>a.order-b.order);});
  },
  'week-plan'(data) {
    return applyPrefs(prefs=>{
      const week=weekNames.map((_,i)=>data.get('day'+i));
      const today=isoNow();
      const history=repairFirstTrainingWeek(prefs.weekHistory);
      const effective=weekPlanEffectiveDate(today,prefs);
      prefs.weekHistory={...(history||(prefs.week?.length?{'0000-00-00':prefs.week}:{})),[effective]:week};
      prefs.week=week;
    });
  },
  'training-day-override'(data) {
    const date=data.get('date'), type=data.get('type');
    if (date!==selected || !['','strength','cardio','rest'].includes(type)) return false;
    return applyPrefs(prefs=>{
      prefs.dayOverrides={...prefs.dayOverrides};
      if (type) prefs.dayOverrides[date]=type;
      else delete prefs.dayOverrides[date];
    });
  },
  'gym-set'(data) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const exercise=activeExercise(session);
    if(!exercise || exercise.skipped) {toast('请切换到要记录的动作。');return false;}
    const partners=exercise.pair?session.exercises.filter(item=>item.pair===exercise.pair&&!item.skipped):[];
    const setsDone=session.sets.filter(set=>set.exercise===exercise.name&&set.phase==='work').length+1;
    const next=partners.find(item=>item.name!==exercise.name &&
      session.sets.filter(set=>set.exercise===item.name&&set.phase==='work').length<Math.min(setsDone,item.target?.sets??setsDone));
    restUntil=next?0:Date.now()+(exercise.target?.rest??90)*1000;
    restRemaining=0;
    if(next) gymCursor=session.exercises.indexOf(next);
    updateSession(item=>item.sets.push({id:crypto.randomUUID(),exercise:exercise.name,kg:Number(data.get('kg')),reps:Number(data.get('reps')),phase:'work'}),'已完成一组');
    refreshRest();
    return false;
  },
  'gear-note'(data) {
    const session=sessionsFor(selected).find(item=>item.id===trainingId);
    const name=data.get('exercise');
    const gear=data.get('gear').trim();
    const note=data.get('note').trim();
    if(!applyPrefs(prefs=>{(prefs.notes??={})[exerciseKey({name,gear})]=note;})) return false;
    if(session.exercises.find(item=>item.name===name).gear!==gear) updateSession(item=>{item.exercises.find(exercise=>exercise.name===name).gear=gear;});
    return true;
  },
  'inspect-backup'(data) {
    const file=data.get('backup');
    if(!file?.size||file.size>15_000_000) {toast('请选择 15 MB 以内的 LiveBetter 备份。');return false;}
    backupCandidate=null;
    file.text().then(content=>{
      if(!modal.open || !modal.querySelector('[data-form="inspect-backup"]')) return;
      const result=JSON.parse(content);
      if(!validateBackup(result)) throw new Error('Invalid backup');
      backupCandidate=result;
      openDialog('恢复备份','<p>备份含 '+Object.keys(result.records).length+' 天记录。恢复会替换本浏览器中的记录和训练设置。</p><div class="actions">'+
        btn('取消','data-tools','secondary')+btn('确认替换','restore-backup','primary')+'</div>');
    }).catch(()=>toast('无法读取这个备份，当前记录未更换。'));
    return false;
  },
};
