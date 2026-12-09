const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const shared = read('exercises.js');
const bank = JSON.parse(read('kalendar/ulohy.json'));
const {validDate, openingDate, validTasks, isCorrect} =
  vm.runInNewContext(shared + '\nexerciseData');

test('calendar and editor use real civil dates and the preceding Sunday', () => {
  assert.equal(validDate('2028-02-29'),true);
  assert.equal(validDate('2027-02-29'),false);
  assert.equal(validDate('2027-04-31'),false);
  assert.equal(openingDate('2028-02-29'),'2028-02-27');
  assert.equal(openingDate('2027-01-01'),'2026-12-27');
  assert.equal(openingDate('2026-11-01'),'2026-10-25');

  const calendar = read('kalendar/calendar.js').split('function canOpen')[0];
  const pragueToday = iso => vm.runInNewContext(shared + calendar + '\ntoday()',{
    Date:class extends Date { constructor() { super(iso); } }
  });
  assert.equal(pragueToday('2026-12-31T23:15:00Z'),'2027-01-01');
  assert.equal(pragueToday('2027-03-28T22:15:00Z'),'2027-03-29');
});

test('numerical equivalents, grouped Czech notation and literal alternatives', () => {
  const grade = (answer, value) => isCorrect({type:'text',answers:[answer]},value);
  assert.equal(grade('6 000','6000'),true);
  assert.equal(grade('1234,5','1\u00a0234.50'),true);
  assert.equal(grade('-0,75',' x = −3 / 4 '),true);
  assert.equal(grade('1/3','0,3333333333333333'),false);
  assert.equal(grade('0','1/0'),false);
  assert.equal(grade('12','1 2'),false);
  assert.equal(grade('9007199254740992','9007199254740993'),false);
  assert.equal(isCorrect({type:'text',answers:['bez řešení','nelze']},'  BEZ   ŘEŠENÍ '),true);
});

test('choice, grid and multipart answers check all required components', () => {
  assert.equal(isCorrect({type:'choice',correct:0},'0'),true);
  assert.equal(isCorrect({type:'choice',correct:0},''),false);
  const grid = {type:'text',grid:{rows:2,columns:5},answers:[3]};
  assert.equal(isCorrect(grid,'1,2,7'),true);
  assert.equal(isCorrect(grid,'1,01,10'),false);
  const percent = {type:'text',parts:['a','b','c','d'],fractionLayout:true,answers:['9|20|45|45']};
  assert.equal(isCorrect(percent,'45|100|45|45,0'),true);
  assert.equal(isCorrect(percent,'45|0|45|45'),false);
  assert.equal(isCorrect(percent,'45|100|43|45'),false);
  assert.equal(isCorrect(percent,'45|100|45'),false);
  const parts = {type:'text',parts:['a','b'],answers:['1,5|30','3|15']};
  assert.equal(isCorrect(parts,' 3 / 2 | 30 '),true);
  assert.equal(isCorrect(parts,'3|15'),true);
  assert.equal(isCorrect(parts,'3|30'),false);
});

test('published banks and offline demo pass validation, malformed render data is rejected', () => {
  assert.equal(validTasks(bank),true);
  assert.equal(validTasks(JSON.parse(read('ulohy.json'))),true);
  const demo = read('kalendar/index.html').match(/id="demoData">([^<]+)<\/script>/)[1];
  assert.equal(validTasks(JSON.parse(demo)),true);
  const broken = structuredClone(bank);
  Object.values(broken).flatMap(day=>day.questions).find(q=>q.hotspots).hotspots.pop();
  assert.equal(validTasks(broken),false);
  const malformed = structuredClone(bank);
  Object.values(malformed).flatMap(day=>day.questions).find(q=>q.grid).grid = null;
  assert.equal(validTasks(malformed),false);
  const emptyParts = structuredClone(bank);
  Object.values(emptyParts).flatMap(day=>day.questions).find(q=>q.parts).parts = [];
  assert.equal(validTasks(emptyParts),false);
});

test('editor keeps existing question metadata and numeric answer types on save', () => {
  for (const file of ['kalendar/ucitel.html','ucitel.html']) {
    const source = read(file);
    const start = source.indexOf('function readQuestion(');
    const end = source.indexOf("$('form').oninput",start);
    const originals = new WeakMap();
    const readQuestion = vm.runInNewContext(source.slice(start,end) + '\nreadQuestion',{originals});
    const queries = Object.values(bank).flatMap(day=>day.questions);
    const hotspot = queries.find(q=>q.hotspots);
    const examples = [hotspot,queries.find(q=>q.grid),queries.find(q=>q.fractionLayout),
      {type:'text',prompt:'Číslo',answers:[3,'4']}];
    for (const question of examples) {
      const original = {...question, extension:{keep:['A']}};
      const controls = {
        type:question.type === 'choice' ? 'choice' + question.options.length : 'text',
        prompt:'Upravené zadání', correct:String(question.correct ?? 0),
        answers:question.answers?.join('\n') ?? '', imageAlt:question.imageAlt ?? ''
      };
      const block = {
        dataset:{image:question.image ?? ''},
        querySelector:s=>({value:controls[s.slice(1)]}),
        querySelectorAll:()=> (question.options ?? []).map(value=>({value}))
      };
      originals.set(block,original);
      assert.deepEqual(JSON.parse(JSON.stringify(readQuestion(block))),{...original,prompt:controls.prompt});
    }
  }
});

test('calendar loads legacy and current progress and ignores malformed fields', () => {
  const calendar = read('kalendar/calendar.js').split('function restoreShortenedMonday')[0];
  const values = new Map([
    ['kalendar-rovnic-2026-11-v1',JSON.stringify([2,'03'])],
    ['kalendar-rovnic-2026-11-v1-drafts',JSON.stringify({'2':['old']})],
    ['skolni-kalendar-2026-27',JSON.stringify({
      drafts:{'2026-12-05':[4,null],'2026-12-06':false}, completed:{'2026-12-05':true},
      steps:{good:1,bad:'x'}, attempts:{good:{errors:2,best:1},bad:null}
    })]
  ]);
  const localStorage = {getItem:key=>values.get(key), setItem:(key,value)=>values.set(key,value)};
  const run = script => JSON.parse(vm.runInNewContext(shared + calendar + '\n' + script,{localStorage}));
  const initial = run('JSON.stringify(loadState())');
  assert.deepEqual(initial.completed,{'2026-11-02':true,'2026-11-03':true,'2026-12-05':true});
  assert.deepEqual(initial.drafts,{'2026-11-02':['old'],'2026-12-05':['4','']});
  assert.deepEqual(initial.steps,{good:1});

  values.set('kalendar-rovnic-2026-11-v1','{}');
  const merged = run(`
    storage = loadState();
    const current = loadState();
    current.completed['2026-12-06'] = true;
    current.attempts.good.best = 0;
    localStorage.setItem(stateKey, JSON.stringify(current));
    storage.attempts.good.errors++;
    saveState('good','attempts');
    JSON.stringify(loadState());
  `);
  assert.equal(merged.completed['2026-12-06'],true);
  assert.deepEqual(merged.attempts.good,{errors:3,best:0,retrying:false});
});
