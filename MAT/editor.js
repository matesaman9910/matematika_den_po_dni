const day=document.querySelector('#day'),form=document.querySelector('#form'),statusLine=document.querySelector('#status'),storageKey='matematika-koncepty-v1';
let drafts={},dirty=false,current='';
try{
 const saved=JSON.parse(localStorage.getItem(storageKey)??'{}');
 if(!saved||typeof saved!=='object'||Array.isArray(saved))throw new Error();
 drafts=Object.fromEntries(Object.entries(saved).filter(([date,rows])=>
  /^\d{4}-\d{2}-\d{2}$/.test(date)&&Array.isArray(rows)&&rows.length===3&&
  rows.every(row=>row&&typeof row==='object'&&!Array.isArray(row))));
 if(Object.keys(drafts).length!==Object.keys(saved).length)throw new Error();
}catch{statusLine.textContent='Některé koncepty v tomto prohlížeči nelze načíst.'}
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
 return {load:q=>display(q?.image,q?.imageAlt),save(row){if(source){row.image=source;row.imageAlt=description.value.trim()}}};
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
function load(){current=day.value;const list=drafts[current]||window.ULOHY[current]||[];
 for(let i=0;i<3;i++)for(const key of Object.keys(allLabels)){const v=list[i]?.[key];form.elements[key+i].value=Array.isArray(v)?v.join('\n'):v||''}
 pictures.forEach((picture,i)=>picture.load(list[i]));
 dirty=false;document.querySelector('#state').textContent=drafts[current]?'Místní koncept':list.length?'Den ze souboru ulohy.js':'Nový den';
 document.querySelector('#summary').textContent='Export zahrne všechny dny ze souboru i uložené místní koncepty. '+(Object.keys(drafts).length?'Koncepty: '+Object.keys(drafts).sort().map(nice).join(', ')+'.':'Zatím nemáš uložený žádný koncept.')}
day.value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());load();
day.onchange=()=>{if(!day.value||(dirty&&!confirm('Přejít na jiný den a zahodit neuložené změny?'))){day.value=current;return}statusLine.textContent='';load()};
form.oninput=e=>{dirty=true;e.target.setCustomValidity('')};
form.onsubmit=e=>{e.preventDefault();if(loadingPictures){statusLine.textContent='Počkej na načtení obrázku.';return}const rows=[];
 for(let i=0;i<3;i++){const row={};for(const key of Object.keys(allLabels)){const field=form.elements[key+i],value=field.value.trim();if(!value && key in sourceLabels){if(key==='testCode')row.testCode='';continue;}if(!value){field.setCustomValidity('Doplň prosím text.');field.reportValidity();return}row[key]=key==='steps'?value.split('\n').map(s=>s.trim()).filter(Boolean):value}pictures[i].save(row);rows.push(row)}
 drafts[current]=rows;let message='Den je uložený v tomto prohlížeči.';try{localStorage.setItem(storageKey,JSON.stringify(drafts))}catch{message='Prohlížeč koncept trvale neuložil. Před zavřením stránky stáhni soubor.'}load();statusLine.textContent=message};
const download = document.querySelector('#download');
download.onclick = async () => {
 if (dirty || loadingPictures) {
  statusLine.textContent = 'Nejdřív ulož rozepsaný den do konceptů.';
  return;
 }
 download.disabled = true;
 try {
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
