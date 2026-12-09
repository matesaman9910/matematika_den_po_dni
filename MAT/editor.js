const day=document.querySelector('#day'),form=document.querySelector('#form'),statusLine=document.querySelector('#status'),storageKey='matematika-koncepty-v1';
let drafts={},pendingDrafts={},dirty=false,current='',originalRows=[],shownValues=[];
const isRecord=value=>value&&typeof value==='object'&&!Array.isArray(value);
function validDraft(date,rows){
 const parsed=new Date(date+'T00:00:00Z');
 return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date&&
  Array.isArray(rows)&&rows.length===3&&rows.every(row=>isRecord(row)&&
   ['text','method','result'].every(key=>typeof row[key]==='string')&&
   Array.isArray(row.steps)&&row.steps.every(step=>typeof step==='string')&&
   ['image','imageAlt','source','sourceUrl','testCode'].every(key=>row[key]==null||typeof row[key]==='string'));
}
function readDrafts(){
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)??'{}');
  if(!isRecord(saved))throw new Error();
  const entries=Object.entries(saved),valid=entries.filter(([date,rows])=>validDraft(date,rows));
  if(valid.length!==entries.length)statusLine.textContent='Některé uložené koncepty mají neplatný formát.';
  return {...Object.fromEntries(valid),...pendingDrafts};
 }catch{
  statusLine.textContent='Uložené koncepty se nepodařilo načíst.';
  return drafts;
 }
}
drafts=readDrafts();
const labels={text:'Zadání',method:'Metoda řešení',steps:'Kroky nápovědy (každý na vlastní řádek)',result:'Výsledek'};
const sourceLabels={source:'Zdroj úlohy (nepovinný)',testCode:'Citace (číslo testu)',sourceUrl:'Odkaz na původní zadání (nepovinný)'};
const allLabels={...labels,...sourceLabels};
const pictures=[];
let loadingPictures=0;
function addPicture(section){
 const panel=document.createElement('div');
 panel.className='picture-editor';
 panel.innerHTML='<label>Obrázek pod zadání (nepovinný)<input type="file" accept="image/png,image/jpeg,image/webp"></label><img class="task-picture" alt="Náhled obrázku" hidden><label hidden>Slovní popis obrázku<input type="text"></label><button type="button" hidden>Odebrat obrázek</button><span role="status"></span>';
 section.append(panel);
 const [picker,description]=panel.querySelectorAll('input');
 const preview=panel.querySelector('img'),remove=panel.querySelector('button'),notice=panel.querySelector('[role=status]');
 let source='';
 function display(src,alt){
  source=src||'';
  description.value=alt||'';
  preview.hidden=remove.hidden=description.parentElement.hidden=!source;
  if(source)preview.src=source;else preview.removeAttribute('src');
  picker.value='';notice.textContent='';
 }
 remove.onclick=()=>{display('','');dirty=true};
 picker.onchange=async()=>{
  const file=picker.files[0];if(!file)return;
  loadingPictures++;
  picker.disabled=remove.disabled=day.disabled=true;
  notice.textContent='Načítám obrázek…';
  const url=URL.createObjectURL(file);
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
   const img=new Image();img.src=url;await img.decode();
   const scale=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const imageData=canvas.toDataURL('image/webp',0.92);
   if(!imageData.startsWith('data:image/'))throw Error();
   display(imageData,'');dirty=true;
  }catch{picker.value='';notice.textContent='Obrázek se nepodařilo načíst. Vyber soubor PNG, JPG nebo WebP.'}
  finally{URL.revokeObjectURL(url);loadingPictures--;picker.disabled=remove.disabled=false;day.disabled=loadingPictures>0}
 };
 return {load:q=>display(q?.image,q?.imageAlt),save(row){
  if(source){
   row.image=source;
   if(description.value!==(row.imageAlt??''))row.imageAlt=description.value.trim();
  }else if(row.image){
   delete row.image;
   delete row.imageAlt;
  }
 }};
}
for(let i=0;i<3;i++){
 const section=document.createElement('section');section.className='problem';section.innerHTML='<h2>Úloha '+(i+1)+'</h2>';
 for(const [key,name] of Object.entries(allLabels)){
  const label=document.createElement('label'),input=document.createElement(['text','steps'].includes(key)?'textarea':'input');
  label.textContent=name;input.required=key in labels;if(key==="sourceUrl"){input.type="url";input.pattern="https?://.+"}input.name=key+i;label.append(input);section.append(label);
  if(key==='text')pictures.push(addPicture(section));
 }
 document.querySelector('#fields').append(section);
}
const nice=k=>new Date(k+'T12:00:00').toLocaleDateString('cs-CZ');
function load(){current=day.value;originalRows=drafts[current]||window.ULOHY[current]||[];
 shownValues=Array.from({length:3},(_,i)=>Object.fromEntries(Object.keys(allLabels).map(key=>{
  const field=form.elements[key+i],value=originalRows[i]?.[key];
  field.value=Array.isArray(value)?value.join('\n'):value??'';
  return [key,field.value];
 })));
 pictures.forEach((picture,i)=>picture.load(originalRows[i]));
 dirty=false;document.querySelector('#state').textContent=drafts[current]?'Místní koncept':originalRows.length?'Den ze souboru ulohy.js':'Nový den';
 document.querySelector('#summary').textContent='Export zahrne všechny dny ze souboru i uložené místní koncepty. '+(Object.keys(drafts).length?'Koncepty: '+Object.keys(drafts).sort().map(nice).join(', ')+'.':'Zatím nemáš uložený žádný koncept.')}
day.value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());load();
day.onchange=()=>{if(!day.value||(dirty&&!confirm('Přejít na jiný den a zahodit neuložené změny?'))){day.value=current;return}statusLine.textContent='';drafts=readDrafts();load()};
form.oninput=e=>{dirty=true;e.target.setCustomValidity('')};
form.onsubmit=e=>{
 e.preventDefault();
 if(loadingPictures){statusLine.textContent='Počkej na načtení obrázku.';return}
 const rows=[];
 for(let i=0;i<3;i++){
  const row={...originalRows[i]};
  for(const key of Object.keys(allLabels)){
   const field=form.elements[key+i],value=field.value.trim();
   if(!value && key in labels){
    field.setCustomValidity('Doplň prosím text.');field.reportValidity();return;
   }
   if(field.value===shownValues[i][key])continue;
   if(!value)delete row[key];
   else row[key]=key==='steps'?value.split('\n').map(step=>step.trim()).filter(Boolean):value;
  }
  pictures[i].save(row);rows.push(row);
 }
 drafts={...readDrafts(),[current]:rows};
 let message='Den je uložený v tomto prohlížeči.';
 try{
  localStorage.setItem(storageKey,JSON.stringify(drafts));
  pendingDrafts={};
 }catch{
  pendingDrafts[current]=rows;
  message='Prohlížeč koncept trvale neuložil. Před zavřením stránky stáhni soubor.';
 }
 load();statusLine.textContent=message;
};
const download = document.querySelector('#download');
download.onclick = async () => {
 if (dirty || loadingPictures) {
  statusLine.textContent = 'Nejdřív ulož rozepsaný den do konceptů.';
  return;
 }
 download.disabled = true;
 try {
  drafts=readDrafts();
  const blob = await exportTasks(window.ULOHY, drafts);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'aktualizace-uloh.zip';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  statusLine.textContent = 'Rozbal ZIP a jeho obsah nahraj do složky MAT na GitHubu.';
 } catch {
  statusLine.textContent = 'Export se nezdařil. Koncepty zůstávají v editoru.';
 } finally {
  download.disabled = false;
 }
};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
