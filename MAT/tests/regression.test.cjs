const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname,'..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const bank = vm.runInNewContext(read('ulohy.js') + '\nwindow.ULOHY',{window:{}});
const app = read('app.js').split("window.addEventListener('hashchange'")[0];
const appContext = vm.createContext({
  window:{ULOHY:bank}, document:{querySelector(){},addEventListener(){}}, setInterval(){}
});
vm.runInContext(app,appContext);
const run = code => vm.runInContext(code,appContext);

test('písemné převody používají přesnou rovnost a správné mezery v číslech', () => {
  for (const [input,target,result] of [
    [' 1\u00a0234,50 ',1234.5,true],['1 2',12,null],
    ['3 / 2',1.5,true],['1/0',0,null],
    ['1 / 3',0.33333333,false],['−0,5',-0.5,true],
    ['1.0001',1,false],['0,1000000000000000001',0.1,false]
  ]) {
    assert.equal(run(`checkConversion(${JSON.stringify(input)},${target})`),result);
  }
});

test('rozvrh zachovává prosincové a lednové volné víkendy i termín přijímaček', () => {
  assert.equal(run("isFreeWeekend('2026-12-05')"),true);
  assert.equal(run("isFreeWeekend('2027-01-31')"),true);
  assert.equal(run("isFreeWeekend('2027-02-06')"),false);
  assert.equal(run("isFreeWeekend('2026-12-10')"),false);
  assert.equal(run("countdownMessage('2027-04-12')"),'Dnes jsou přijímačky!');
});

test('zveřejněné dny mají tři úplné úlohy a všechny obrázky existují', () => {
  const editor = read('editor.js').split('drafts=readDrafts();')[0];
  const validDraft = vm.runInNewContext(editor+'\nvalidDraft',{document:{querySelector(){}}});
  for (const [date,rows] of Object.entries(bank)) {
    assert.equal(validDraft(date,rows),true,date);
    for (const row of rows) {
      if (row.image) assert.ok(fs.existsSync(path.join(root,row.image)),row.image);
    }
  }
  assert.equal(validDraft('2027-02-29',bank['2026-12-10']),false);
  const invalid = structuredClone(bank['2026-12-10']);
  invalid[0].steps = [false];
  assert.equal(validDraft('2026-12-10',invalid),false);
  assert.match(bank['2026-12-10'][0].result,/3\/5/);
  assert.match(bank['2026-12-10'][2].result,/67,5 cm³/);
});

test('ZIP export zachovává nedotčené úlohy, metadata i odkazy na obrázky', async () => {
  const exportTasks = vm.runInNewContext(read('export.js') + '\nexportTasks',{
    Blob, TextEncoder, Uint8Array, crypto:require('node:crypto').webcrypto, atob
  });
  const edited = structuredClone(bank['2026-12-10']);
  edited[0].additional = {example:'zachovat'};
  edited[0].image = edited[1].image = 'data:image/png;base64,AAECAw==';
  const bytes = Buffer.from(await (await exportTasks(bank,{'2026-12-10':edited})).arrayBuffer());
  const entries = new Map();
  for(let offset=0;bytes.readUInt32LE(offset)===0x04034b50;){
    const length=bytes.readUInt32LE(offset+18), nameLength=bytes.readUInt16LE(offset+26);
    const start=offset+30+nameLength;
    entries.set(bytes.toString('utf8',offset+30,start),bytes.subarray(start,start+length));
    offset=start+length;
  }
  assert.equal(entries.size,2);
  const exported=JSON.parse(entries.get('ulohy.js').toString('utf8').slice('window.ULOHY = '.length,-2));
  assert.deepEqual(exported['2026-12-11'],structuredClone(bank['2026-12-11']));
  assert.deepEqual(exported['2026-12-10'][0].additional,edited[0].additional);
  assert.equal(exported['2026-12-10'][0].image,exported['2026-12-10'][1].image);
  assert.deepEqual(entries.get(exported['2026-12-10'][0].image),Buffer.from([0,1,2,3]));
  assert.equal(exported['2026-12-10'][2].image,edited[2].image);
});
