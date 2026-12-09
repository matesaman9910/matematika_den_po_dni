const main=document.querySelector('main'), data=window.ULOHY;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fmt=(key,opts)=>new Date(key+'T12:00:00Z').toLocaleDateString('cs-CZ',{timeZone:'UTC',...opts});
const keyOf=d=>d.toISOString().slice(0,10);
let selected=today(), month=selected.slice(0,7), followingToday=true, lastDay=selected;
const examDay='2027-04-12';
function countdownMessage(day){
 const days=(Date.parse(examDay)-Date.parse(day))/86400000;
 if(days===0)return 'Dnes jsou přijímačky!';
 if(days<0)return 'První termín přijímaček proběhl.';
 return 'Do přijímaček '+(days===1?'zbývá 1 den':days<5?'zbývají '+days+' dny':'zbývá '+days+' dní');
}
function countdown(){
 return '<a class="exam-countdown" href="#prijimacky"><b data-countdown>'+countdownMessage(today())+'</b><span>12. dubna 2027 · Zobrazit v kalendáři →</span></a>';
}
function refreshCountdown(){
 const day=today();
 if(day!==lastDay && followingToday && document.querySelector('[data-day]')){
  selected=day;
  month=day.slice(0,7);
  calendar();
 }
 lastDay=day;
 const el=document.querySelector('[data-countdown]');
 if(el)el.textContent=countdownMessage(day);
}
setInterval(refreshCountdown,30000);
document.addEventListener('visibilitychange',refreshCountdown);
function home(){main.innerHTML='<section class="hero"><div class="art" aria-hidden="true"><i>α + β</i></div><h1>Matematika<br><i>den po dni</i><br>k přijímačkám</h1><a class="button" href="#dnes">Otevřít dnešní úlohy →</a></section>'+countdown()+'<h2>Kam se pustíš?</h2><div class="tiles home-tiles"><a class="tile" href="#kalendar"><em aria-hidden="true">▦</em><span>↗</span><strong>Kalendář úloh</strong><p>Tři zadání na den, každé s postupnou nápovědou.</p></a><a class="tile" href="#kvizy"><em aria-hidden="true">%</em><span>↗</span><strong>Procvičování</strong><p>Krátké kvízy na jednotky, vzorce a procenta.</p></a><a class="tile games-tile" href="#hry"><em aria-hidden="true">♟</em><span>↗</span><strong>HRY a LOGICKÉ ÚLOHY</strong><p>Mourek, houpačka a tangramy.</p></a></div>'}
function sourceNote(q){
 const parts=['Citace (číslo testu): '+(q.testCode?esc(q.testCode):'neuvedeno')];
 if(q.source)parts.push(esc(q.source));
 if(q.sourceUrl && /^https?:\/\//i.test(q.sourceUrl))parts.push('<a href="'+esc(q.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Původní zadání</a>');
 return '<p class="muted"><small>'+parts.join(' · ')+'</small></p>';
}
function isFreeWeekend(date) {
 if (date < '2026-12-01' || date >= '2027-02-01') return false;
 const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
 return weekday === 6 || weekday === 0;
}
function calendar(focus){
 const currentDay=today();
 let start=new Date(month+'-01T12:00:00Z'), end=new Date(start);end.setUTCMonth(end.getUTCMonth()+1,0);
 let cells=['Po','Út','St','Čt','Pá','So','Ne'].map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat((start.getUTCDay()+6)%7);
 for(let i=1;i<=end.getUTCDate();i++){const k=month+'-'+String(i).padStart(2,'0');const free=isFreeWeekend(k);cells+='<button data-day="'+k+'" '+((k===examDay || (data[k]&&k<=currentDay))&&!free?'':'disabled')+' class="'+(free?'free-weekend ':'')+(k===examDay?'exam-day ':'')+(k===selected?'selected ':'')+(k===currentDay?'today':'')+'"'+(k===currentDay?' aria-current="date"':'')+' aria-label="'+fmt(k,{dateStyle:'long'})+(free?' – víkend bez úloh':k===examDay?' – přijímací zkoušky':'')+'">'+i+(k===examDay?'<sup aria-hidden="true">★</sup>':'')+'</button>'}
 const tasks=!isFreeWeekend(selected) && selected<=currentDay?data[selected]:null;
 main.innerHTML='<h1>Kalendář úloh</h1>'+countdown()+'<div class="layout"><aside class="panel"><div class="row"><button id="prev" aria-label="Předchozí měsíc">‹</button><b>'+fmt(month+'-01',{month:'long',year:'numeric'})+'</b><button id="next" aria-label="Další měsíc">›</button></div><div class="week">'+cells+'</div><p class="muted">Zeleně jsou označené dny s úlohami.'+((month==='2026-12'||month==='2027-01')?' Červeně jsou víkendy bez úloh.':'')+'</p>'+(month===examDay.slice(0,7)?'<p class="exam-legend">★ 12. dubna · Přijímací zkoušky</p>':'')+'<button id="reset">Dnes</button></aside><section><h2 style="margin-top:0">'+fmt(selected,{weekday:'long',day:'numeric',month:'long'})+'</h2>'+(selected===examDay?'<p class="exam-legend">★ První termín přijímacích zkoušek</p>':'')+(tasks?tasks.map((q,i)=>'<article class="problem"><small>Úloha '+(i+1)+' ze 3</small><h3>'+esc(q.text)+'</h3>'+(q.image?'<img class="task-picture" src="'+esc(q.image)+'" alt="'+esc(q.imageAlt||'Obrázek k úloze '+(i+1))+'">':'')+sourceNote(q)+'<div class="actions"><button data-hint>Nápověda</button><button data-result aria-expanded="false">Výsledek</button></div><div class="hint" aria-live="polite"></div><div class="answer" hidden><strong>Výsledek</strong> · '+esc(q.result)+'</div></article>').join(''):'<p class="panel">'+(isFreeWeekend(selected)?'Víkendové volno – dnes jsou úlohy vynechané.':'Na tento den zatím nejsou dostupné úlohy.')+'</p>')+'</section></div>';
 for(const [id,n] of [['prev',-1],['next',1]])document.getElementById(id).onclick=()=>{followingToday=false;start.setUTCMonth(start.getUTCMonth()+n);month=keyOf(start).slice(0,7);calendar('#'+id)};
 document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{followingToday=false;selected=b.dataset.day;calendar('[data-day="'+selected+'"]')});
 document.querySelector('#reset').onclick=()=>{followingToday=true;selected=today();month=selected.slice(0,7);calendar('#reset')};
 document.querySelectorAll('article').forEach((a,i)=>{const q=tasks[i],steps=['Metoda · '+q.method,...q.steps];let j=0;const b=a.querySelector('[data-hint]');b.onclick=()=>{let p=document.createElement('p');p.textContent=(j?'Krok '+j+' · ':'')+steps[j++];a.querySelector('.hint').append(p);b.textContent=j===steps.length?'Všechny kroky zobrazeny':'Další krok';b.disabled=j===steps.length};const r=a.querySelector('[data-result]'),answer=a.querySelector('.answer');r.onclick=()=>{answer.hidden=!answer.hidden;r.setAttribute('aria-expanded',!answer.hidden);r.textContent=answer.hidden?'Výsledek':'Skrýt výsledek'}});
 if(focus)main.querySelector(focus)?.focus();
}
const topics=['Převody jednotek','Vzorce','Procenta'];
const unitGroups={
 'Délka':[['cm','mm',10],['dm','cm',10],['m','cm',100],['km','m',1000],['m','dm',10]],
 'Obsah':[['cm²','mm²',100],['dm²','cm²',100],['m²','dm²',100],['ha','m²',10000],['km²','ha',100]],
 'Objem':[['m³','l',1000],['dm³','l',1],['cm³','ml',1],['l','cm³',1000],['dm³','cm³',1000],['l','dl',10],['l','ml',1000]],
 'Čas':[['min','s',60],['h','min',60],['h','s',3600],['den','h',24],['týden','h',168],['s','ms',1000]],
 'Hmotnost':[['kg','g',1000],['g','mg',1000],['t','kg',1000],['kg','dag',100],['dag','g',10]]
};
const unitArtwork={'Délka':'delka','Obsah':'obsah','Objem':'objem','Čas':'cas','Hmotnost':'hmotnost'};
const formatNumber=v=>v.toLocaleString('cs-CZ',{maximumFractionDigits:8});
function unitMenu(){
 const names=['Smíšený kvíz',...Object.keys(unitGroups)];
 main.innerHTML='<h1>Převody jednotek</h1><p>Vyber si jednu oblast, nebo vyzkoušej po jednom příkladu ze všech pěti.</p><div class="tiles">'+names.map(name=>'<button class="tile">'+name+'</button>').join('')+'</div>';
 document.querySelectorAll('.tile').forEach((b,i)=>b.onclick=()=>modeMenu(i?names[i]:null));
}
function modeMenu(group){
 main.innerHTML='<h1>'+ (group||'Smíšený kvíz') +'</h1><p>Jak chceš procvičovat převody?</p><div class="tiles"><button class="tile" id="pick-mode"><strong>Rozhodovačka</strong>Vyber jednu ze tří odpovědí.</button><button class="tile" id="write-mode"><strong>Doplňování</strong>Napiš vlastní výsledek.</button></div>';
 document.querySelector('#pick-mode').onclick=()=>quiz(0,group,'pick');
 document.querySelector('#write-mode').onclick=()=>quiz(0,group,'write');
}
const formulas=[['obsah trojúhelníku','a · vₐ / 2','a · vₐ','2 · (a + vₐ)'],['obvod obdélníku','2 · (a + b)','a · b','a + b'],['objem krychle','a³','6 · a²','3 · a'],['obsah kruhu','π · r²','2 · π · r','π · d'],['objem kvádru','a · b · c','2 · (ab + bc + ac)','a + b + c'],['obvod čtverce','4 · a','a²','2 · a']];
function shuffle(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function gamesMenu() {
  const games = [
    ['tajny-kod/', '◆', 'LOGIK - tajný kód', 'Odhal kód se třemi nebo pěti políčky pomocí černých a bílých kolíčků.'],
    ['mourek.html', '🐾', 'Kam zmizel Mourek?', 'Najdi kočku schovanou za čtyřmi dveřmi.'],
    ['houpacka/', '⚖', 'Rovnováha na páce', 'Posaď zvířátka na houpačku tak, aby se obě strany vyvážily.'],
    ['batonnets/', 'Ⅲ', 'Bâtonnets', 'Hraj proti počítači nebo ve dvojici. Kdo vezme poslední tyčinku, prohrává.'],
    ['piskvorky/', '⊞', 'Piškvorky', 'Vytvoř řadu pěti křížků nebo koleček v síti 15 × 15. Zahraj si ve dvojici nebo proti počítači.'],
    ['zahada-se-zlatem/', '🪙', 'Záhada se zlatem', 'Odhal měšec s falešnými mincemi pomocí jediného vážení.'],
    ['tangramy/', '◩', 'Tangramy', 'Slož obrázek ze sedmi dílků. Vyber si z 18 předloh ve třech obtížnostech.']
  ];
  main.innerHTML = '<h1>HRY a LOGICKÉ ÚLOHY</h1><div class="tiles home-tiles">' +
    games.map(([url, icon, name, description]) =>
      '<a class="tile" href="' + url + '"><em aria-hidden="true">' + icon +
      '</em><strong>' + name + '</strong><p>' + description + '</p></a>'
    ).join('') + '</div>';
}
function quizMenu(){main.innerHTML='<h1>Procvičování</h1><p>Vyber si téma. V každém kvízu tě čeká pět otázek.</p><div class="tiles">'+topics.map((t,i)=>'<button class="tile" data-topic="'+i+'"><em>'+['↔','ƒ','%'][i]+'</em><strong>'+t+'</strong></button>').join('')+'</div>';document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>+b.dataset.topic===0?unitMenu():quiz(+b.dataset.topic))}
const unitScales={
 'Délka':[['km',1000],['m',1],['dm',0.1],['cm',0.01],['mm',0.001]],
 'Obsah':[['km²',1e6],['ha',1e4],['a',100],['m²',1],['dm²',0.01],['cm²',1e-4],['mm²',1e-6]],
 'Hmotnost':[['t',1e6],['q',1e5],['kg',1000],['dag',10],['g',1],['mg',0.001]],
 'Čas':[['týden',604800],['den',86400],['h',3600],['min',60],['s',1],['ms',0.001]]
};
const volumeRows=[
 [['km³',1e12,0],['m³',1000,1],['dm³',1,3],['cm³',0.001,6],['mm³',1e-6,7]],
 [['hl',100,2],['l',1,3],['dl',0.1,4],['cl',0.01,5],['ml',0.001,6],['µl',1e-6,7]]
];
function unitPathGraphic(category,from,to){
 const volume=category==='Objem';
 const rows=volume?volumeRows:[unitScales[category].map(([unit,size,alias],i)=>[unit,size,i,alias])];
 const count=volume?8:rows[0].length;
 const cells=[];
 rows.forEach((row,r)=>row.forEach(([unit,size,slot,alias],i)=>{
  const col=slot*2+1,line=r*2+1;
  const state=unit===from?' departure':unit===to?' destination':'';
  const timeStyle=category==='Čas'?( ['h','min','s'].includes(unit)?' core-time':' extra-time'):'';
  const accent=volume && ['hl','l','ml','µl'].includes(unit)?' orange-unit':timeStyle;
  cells.push('<strong class="unit-stop'+accent+state+'" style="grid-area:'+line+' / '+col+'">'+unit+(alias?'<small>'+alias+'</small>':'')+'</strong>');
  if(volume && r===1 && rows[0].some(top=>top[2]===slot))cells.push('<b class="same-unit" style="grid-area:2 / '+col+'">=</b>');
  if(i===row.length-1)return;
  const next=row[i+1],factor=Math.round(size/next[1]),f=factor===1e9?'10⁹':formatNumber(factor);
  cells.push('<span class="scale-arrow" style="grid-area:'+line+' / '+(col+1)+' / auto / '+(2*next[2]+1)+'"><b>×'+f+' →</b><small>← ÷'+f+'</small></span>');
 }));
 return '<section class="path-panel"><h2>Přehled převodů · '+category+'</h2><div class="map-scroll" tabindex="0" aria-label="Přehled jednotek od největší po nejmenší"><div class="scale-grid" style="--slots:'+count+'">'+cells.join('')+'</div></div></section>';
}
function decimalRatio(value){
 const number=value.trim().replace(/−/g,'-').replace(/\s+/g,' ')
  .replace(/^([+-]?\d{1,3}(?: \d{3})+)(?=[,.]|$)/,group=>group.replace(/ /g,''));
 if(!/^[+-]?(?:\d+(?:[,.]\d*)?|[,.]\d+)$/.test(number))return null;
 const [whole,fraction='']=number.replace(/^[+-]/,'').split(/[,.]/);
 return [(number.startsWith('-')?-1n:1n)*BigInt(whole+fraction),10n**BigInt(fraction.length)];
}
function checkConversion(value,expected){
 const parts=value.split('/');
 if(parts.length>2)return null;
 const numerator=decimalRatio(parts[0]),denominator=decimalRatio(parts[1]??'1');
 if(!numerator||!denominator||denominator[0]===0n)return null;
 const [target,scale]=decimalRatio(String(expected));
 return numerator[0]*denominator[1]*scale===target*denominator[0]*numerator[1];
}
function conversion(question,index,mode,onAnswer,onNext){
 const {category,pair,base,reverse}=question;
 const [large,small,factor]=pair;
 const converted=Number((base*factor).toFixed(8));
 const [from,to,given,expected]=reverse?[small,large,converted,base]:[large,small,base,converted];
 const timeName=(unit,value)=>unit==='den'?(value===1?'den':value<5?'dny':'dní'):unit==='týden'?(value===1?'týden':value<5?'týdny':'týdnů'):unit;
 const sourceLabel=timeName(from,given),answerLabel=timeName(to,expected);
 const typed=mode==='write';
 const field=typed?'<input id="value" aria-label="Číselný výsledek" type="text" inputmode="decimal" autocomplete="off" required>':'<b>?</b>';
 const numbers=shuffle([expected,expected/10,expected*10]);
 const controls=typed?'<button id="check">Zkontrolovat</button>':'<div class="actions">'+numbers.map(v=>'<button type="button" data-choice="'+v+'">'+formatNumber(v)+' '+timeName(to,v)+'</button>').join('')+'</div>';
 main.innerHTML='<h1>Převody jednotek</h1>'+unitPathGraphic(category,from,to)+'<section class="problem conversion-card" style="--art:url(grafika/'+unitArtwork[category]+'.png)"><small>'+category+' · Otázka '+(index+1)+' z 5</small><form id="conversion"><p>'+(typed?'Doplň číslo.':'Vyber správný výsledek.')+'</p><div class="equation"><span>'+formatNumber(given)+' '+sourceLabel+' =</span><span class="quantity">'+field+' '+answerLabel+'</span></div>'+controls+'</form><p id="feedback" aria-live="polite"></p><button id="continue" hidden>'+(index===4?'Vyhodnotit':'Další otázka →')+'</button></section>';
 const next=document.querySelector('#continue'),feedback=document.querySelector('#feedback');
 function finish(ok){
  onAnswer(ok);
  feedback.textContent=(ok?'Správně! ':'Správný převod je ')+formatNumber(given)+' '+sourceLabel+' = '+formatNumber(expected)+' '+answerLabel+'.';
  next.hidden=false;
  next.focus();
 }
 if(typed){
  const input=document.querySelector('#value');
  document.querySelector('#conversion').onsubmit=e=>{
   e.preventDefault();
   if(input.disabled)return;
   const ok=checkConversion(input.value,expected);
   if(ok===null){feedback.textContent='Do políčka napiš číslo.';input.focus();return}
   input.disabled=true;
   document.querySelector('#check').hidden=true;
   finish(ok);
  };
 }else{
  const buttons=document.querySelectorAll('[data-choice]');
  buttons.forEach(b=>b.onclick=()=>{
   if(b.disabled)return;
   buttons.forEach(option=>{
    option.disabled=true;
    if(Number(option.dataset.choice)===expected)option.classList.add('correct');
    else if(option===b)option.classList.add('wrong');
   });
   finish(Number(b.dataset.choice)===expected);
  });
 }
 next.onclick=onNext;
}
const banks={};
for(const [category,pairs] of Object.entries(unitGroups)){
 banks[category]=Array.from({length:100},(_,i)=>{
  let choices=pairs, position=i;
  if(category==='Čas'){
   const core=i<90;
   choices=core?pairs.slice(0,3):pairs.slice(3);
   position=core?i:i-90;
  }
  const pair=choices[position%choices.length],round=Math.floor(position/choices.length);
  const number=Math.floor(round/2)+1;
  const base=['den','týden'].includes(pair[0])?number:number%3===0?number/10:number;
  return {category,pair,base,reverse:round%2===1};
 });
}
const question=(title,values)=>({title,options:values.map(formatNumber)});
banks.Procenta=Array.from({length:100},(_,i)=>{
 const percent=[5,10,15,20,25,30,40,50,60,75][i%10],base=(Math.floor(i/10)+1)*100,part=base*percent/100;
 switch(Math.floor(i/10)%3){
  case 0:return question('Kolik je '+percent+' % z '+base+'?',[part,part*2,part/10]);
  case 1:return question('Kolik procent z '+base+' je '+part+'?',[percent,percent/2,percent*1.5]);
  default:return question('Část '+part+' tvoří '+percent+' % celku. Jak velký je celek?',[base,base/2,base*1.2]);
 }
});
banks.Vzorce=Array.from({length:100},(_,i)=>{
 if(i<formulas.length){const [shape,...options]=formulas[i];return {title:'Který vzorec vyjadřuje '+shape+'?',options}}
 const n=2+Math.floor((i-6)/6),m=n+2;
 switch((i-6)%6){
  case 0:return question('Trojúhelník má základnu '+n+' cm a příslušnou výšku '+m+' cm. Jaký má obsah v cm²?',[n*m/2,n*m,n*m*2]);
  case 1:return question('Obdélník má strany '+n+' cm a '+m+' cm. Jaký má obvod v cm?',[2*(n+m),n+m,4*(n+m)]);
  case 2:return question('Hrana krychle měří '+n+' cm. Jaký je její objem v cm³?',[n**3,n*n,2*n**3]);
  case 3:return question('Poloměr kruhu je '+n+' cm. Vypočítej jeho obsah v cm². Použij π ≈ 3,14.',[3.14*n*n,3.14*n*n/2,6.28*n*n]);
  case 4:return question('Kvádr má hrany '+n+', '+(n+1)+' a '+m+' cm. Jaký má objem v cm³?',[n*(n+1)*m,n*(n+1)*m/2,n*(n+1)*m*2]);
  default:return question('Čtverec má stranu '+n+' cm. Jaký má obvod v cm?',[4*n,2*n,8*n]);
 }
});
const remaining={};
function draw(name,count){
 const bank=banks[name],key=(name==='Čas'?'matematika-banka-v2-':'matematika-banka-v1-')+name;
 if(!remaining[name]){
  try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved)&&new Set(saved).size===saved.length&&saved.every(i=>Number.isInteger(i)&&i>=0&&i<bank.length))remaining[name]=saved}catch{}
  remaining[name]??=[];
 }
 let pool=remaining[name],picked=[];
 while(picked.length<count){
  if(!pool.length){
   const fresh=shuffle(bank.map((_,i)=>i));
   pool=[...fresh.filter(i=>picked.includes(i)),...fresh.filter(i=>!picked.includes(i))];
  }
  picked.push(pool.pop());
 }
 remaining[name]=pool;
 try{localStorage.setItem(key,JSON.stringify(pool))}catch{}
 return picked.map(i=>bank[i]);
}
function quiz(t,group=null,mode=null){
 let score=0,index=0;
 const order=t===0&&!group?shuffle(Object.keys(unitGroups)).map(name=>draw(name,1)[0]):draw(group||topics[t],5);
 function show(){if(index===5){main.innerHTML='<h1>'+topics[t]+'</h1><div class="panel"><h2>Správně '+score+' z 5</h2><div class="actions"><button id="again">Další kvíz</button><button id="back">Výběr tématu</button></div></div>';document.querySelector('#again').onclick=()=>quiz(t,group,mode);document.querySelector('#back').onclick=t===0?unitMenu:quizMenu;return}
 const q=order[index];
 if(t===0){conversion(q,index,mode,ok=>{if(ok)score++},()=>{index++;show()});return}
 const {title,options}=q;
 main.innerHTML='<h1>'+topics[t]+'</h1><section class="problem"><small>Otázka '+(index+1)+' z 5</small><h3>'+title+'</h3><div class="choices">'+shuffle(options).map(v=>'<button>'+v+'</button>').join('')+'</div><p id="feedback" aria-live="polite"></p><button id="continue" hidden>'+(index===4?'Vyhodnotit':'Další otázka →')+'</button></section>';
 const btns=[...document.querySelectorAll('.choices button')],next=document.querySelector('#continue');
 btns.forEach(b=>b.onclick=()=>{if(b.disabled)return;const ok=b.textContent===options[0];if(ok)score++;btns.forEach(c=>{c.disabled=true;if(c.textContent===options[0])c.classList.add('correct')});if(!ok)b.classList.add('wrong');document.querySelector('#feedback').textContent=ok?'Správně!':'Správná odpověď je '+options[0]+'.';next.hidden=false;next.focus()});
 next.onclick=()=>{index++;show();main.querySelector('.choices button, #again')?.focus()}}
 show()}
function route(){let h=location.hash.slice(1)||'uvod';if(h==='prijimacky'){followingToday=false;selected=examDay;month=examDay.slice(0,7);h='kalendar'}if(h==='dnes'){followingToday=true;h='kalendar'}document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+h));if(h==='kalendar'){if(followingToday){selected=today();month=selected.slice(0,7)}calendar()}else if(h==='kvizy')quizMenu();else if(h==='hry')gamesMenu();else home();window.scrollTo(0,0)}
window.addEventListener('hashchange',route);route();

document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const link=e.target.closest?.('header nav a, .exam-countdown');
 if(link?.hash===location.hash)route();
});
