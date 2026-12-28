'use strict';
/* ---------- Lab results from a file (ENHANCED) ---------- */
/* Supports LabCorp naming conventions and generic field detection for better auto-mapping */
const LFQ='serum|plasma|blood|whole|direct|ms|lc|lcms|lc\/ms|sensitive|ultra|high|sensitivity|adult|males?|men|immunoassay|ia|eclia|dialysis|equilibrium|by|quantitative|s|p|b',
LFN={tt:[/testosterone|testost\.?/,'total',/free|bioavail|weakly|ratio|%|percent|dihydro/],ft:[/testosterone|testost\.?/,'free|calculated|calc',/bioavail|weakly|ratio|%|percent|total|\+|&/,/\bfree\b/],e2:[/^(?:serum |total )?(?:o?estradiol|e2)\b/,'total|e2|17-?beta',/free|ratio|%/],hgb:[/^(?:h(?:a?)emoglobin|hgb)\b/,'hgb|hb',/a1c|glyc|mean|corpusc|electro|fract|variant/],hct:[/^(?:h(?:a?)ematocrit/i,'hct|hematocrit'],
LFU=u=>String(u||'').toLowerCase().replace(/\s/g,'').replace(/[\u03bc\u00b5]/g,'u'),
LFUq=u=>{const x=lfU(u).replace(/^mcg/,'ug').replace(/m2$/,'');return/^(?:k|thousands?|x?10e3)\/(?:ul|mm3)$/.test(x)?'k/ul':/^(?:m|millions?|x?10e6)\/(?:ul|mm3)$/.test(x)?'m/ul':({'uiu/ml':'miu/l','mu/l':'miu/l','iu/l':'u/l','ug/l':'ng/ml','ng/l':'pg/ml','miu/ml':'iu/l*'}[x]||x)},
LFPlain=h=>{const d=document.createElement('textarea');d.innerHTML=h;return d.value},
LFClean=s=>String(s).replace(/[\u2013\u2014\u2212]/g,'-').replace(/\u2264/g,'<=').replace(/\u2265/g,'>=').replace(/\u00a0/g,' ').trim(),
LFV='([<>]=?)?\s?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s?\[(hh|ll|high|low|h|l|a|n|abn|abnormal|normal|crit)?\[?\)\]^*|\*\u2020]*',
LFR='(?:(\d[\d,]*(?:\.\d+)?)\s?(?:-|to)\s?(\d[\d,]*(?:\.\d+)?)|(<|>)\s?(?:=|or\s=?)?\s?(\d[\d,]*(?:\.\d+)?)'),
LFX='(?:x ?10\S*\/\S+|10\S*\/\S+|[a-z\u00b5\u03bc]+\/[a-z\d.\u00b5\u03bc]+(?:(?:\/[a-z\d.]+)?|%|ratio|index|fl|pg)',
LFsq=s=>String(s).toLowerCase().replace(/[(),;:*]|(?<=\w)-(?=\w)|\s-\s/g,' ').replace(/\s+/g,' ').trim(),
LFNew=(nm,i)=>labAll().find(q=>LFPlain(q[1]).toLowerCase()==nm.toLowerCase())||i>=0&&labAll().slice(LABB.length).find(q=>LFCR[i].test(LFsq(LFPlain(q[1]))))||[nm,nm,'',0,nm,1];
/* Blood tests with names and patterns */
const LABB=[['tt','Total Testosterone','ng/dL',0,'Total T'],['ft','Free Testosterone','pg/mL',1,'Free T'],['e2','Estradiol','pg/mL',0,'Estradiol'],['hgb','Hemoglobin','g/dL',1,'Hemoglobin'],['hct','Hematocrit','% ',1,'Hematocrit'],['pro','Progesterone','ng/mL',0,'Progesterone'],['dht','Dihydrotestosterone','ng/mL',0,'DHT']];
/* Known lab tests with various naming patterns - Comprehensive LabCorp naming */
const LFC=[
['SHBG','shbg|sex horm(?:one)? bind(?:ing)? globulin?'],
['LH','lh|luteinizing hormone'],
['FSH','fsh|follicle stimulating hormone'],
['Prolactin','prolactin'],
['PSA','psa total|prostate specific antigen'],
['TSH','tsh thyroid stimulating hormone'],
['Free T4','t4 free|thyroxine free'],
['Total T4','total t4|thyroxine total'],
['Free T3','free t3|triiodothyronine free'],
['Total T3','total t3|triiodothyronine total'],
['WBC','wbc white blood cell count'],
['RBC','rbc red blood cell count'],
['MCV','mcv mean corpuscular volume'],
['MCH','mch mean corpuscular hemoglobin'],
['MCHC','mchc mean corpuscular hemoglobin concentration'],
['RDW','rdw red cell distribution width'],
['Platelets','platelets count'],
['Glucose','glucose fasting|random'],
['Hemoglobin A1c','hemoglobin a1c|hba1c|glycated hemoglobin'],
['BUN','bun blood urea nitrogen|urea nitrogen'],
['Creatinine','creatinine'],
['eGFR','egfr estimated glomerular filtration rate'],
['Sodium','sodium'],
['Potassium','potassium'],
['Chloride','chloride'],
['CO2','co2 total carbon dioxide|bicarbonate'],
['Total Cholesterol','total cholesterol|cholesterol'],
['LDL Cholesterol','ldl cholesterol|low density lipoprotein'],
['HDL Cholesterol','hdl cholesterol|high density lipoprotein'],
['Triglycerides','triglycerides'],
['Vitamin D','vitamin d 25 hydroxy'],
['Vitamin B12','vitamin b12'],
['Ferritin','ferritin'],
['Iron','iron total|serum iron'],
['CRP','hs crp c reactive protein'],
/* Add more LabCorp specific generic terms for better reasoning */
['Albumin','albumin'],
['ALT','alt alanine aminotransferase|sgpt'],
['AST','ast aspartate aminotransferase|sgot'],
['Alk Phos','alk phos alkaline phosphatase'],
['GGT','ggt gamma glutamyl transferase'],
['Calcium','calcium'],
['Phosphorus','phosphorus'],
['Magnesium','magnesium'],
['Sodium','sodium'],
['Potassium','potassium'],
['Chloride','chloride'],
['CO2','co2 total carbon dioxide|bicarbonate'],
['Uric Acid','uric acid'],
['Total Protein','total protein'],
['Protein','protein'],
['Amylase','amylase'],
['Lipase','lipase'],
['ANB','anb alkaline phosphatase|alk phos'],
['TIBC','tbc iron binding capacity'],
['TRAP','trap total iron binding'],
['Cortisol','cortisol'],
['Testosterone-Free','testosterone free'],
['Estradiol-Free','estradiol free'],
['DHEA-S','dhea dhea-s dehydroepiandrosterone sulfate']];
const LFCR=LFC.map(c=>new RegExp('^(?:'+c[1]+')$')),
LFG=[16,34,54,63],
/* Enhanced unit conversion mapping */
LFUN={'LDL Cholesterol':'mg/dl|mmol/l','HDL Cholesterol':'mg/dl|mmol/l','Total Cholesterol':'mg/dl|mmol/l',Triglycerides:'mg/dl|mmol/l',Glucose:'mg/dl|mmol/l',Creatinine:'mg/dl|umol/l','Total T3':'ng/dl|nmol/l','Free T3':'pg/ml|pmol/l','Total T4':'ug/dl|nmol/l','Free T4':'ng/dl|pmol/l'};
/* Build labAll from LABB + LFC - includes key columns for matching */
const labAll=()=>{const L=[];LFC.forEach(([k,nm])=>{L.push([k,nm,'',LFU(nm),nm])});LABB.forEach(([k,nm,units,mult,name])=>{L.push([k,nm,units,mult,name])});return L};
/* Which lab a name belongs to - Enhanced with LabCorp patterns */
function labFileName(name){const n=LFClean(name).toLowerCase().replace(/ 0\d$/,'').replace(/^[^a-z0-9]+/,'').replace(/[:.\s]+$/,'');if(!n||n.length>60)return null;
 /* Check if it looks like a test result with a number */
 const res=/^. *[0-9] *$/.test(n);
 for(const q of labAll()){const d=LFN[q[0]];if(d){if(d[0].test(n)&&!d[2].test(n)&&(!d[3]||d[3].test(n))&&left(n.replace(d[0],' '),LFQ+'|'+d[1]))return q}else{const nm=LFPlain(q[1]).toLowerCase();if(nm&&n.startsWith(nm)&&!/[a-z0-9]/.test(n[nm.length]||' '))return q}}
 /* Try generic pattern matching for LabCorp */
 if(res){const f=LFsq(name);for(const y of [f,f.replace(/,?\s(?:nih|cal|calc|calculated)\b/g,'').split(' ').filter(w=>!new RegExp('^(?:'+LFQ+')$').test(w)||/^[bp]$/.test(w) || w=='s' && labAll().some(m => LFCR.some(r=>r.test(y))))]{const i=y&&LFCR.findIndex(r=>r.test(y));if(i>=0)return LFNew(LFC[i][0],i)}}
 return null;
}
/* Enhanced header row detection for LabCorp reports */
const OLD=/previous|prior|last|old|histor|baseline/i,
HW=/results?|value|current|in range|out of range|unit|range|flag|latest|this time|bold|reference/i;

function hdrOf(r){
  const L=r.map(c=>({x:c.x,e:c.e,t:c.t,res:/\b(?:result|value|current|in range|out of range)/i.test(c.t)&&!OLD.test(c.t)})),
  R=L.filter(h=>h.res),io=R.length==2&&R.every(h=>/in range|out/i.test(h.t));
  return{...L,ok:R.length>=1||io,old:false};
}

function words(r){return r.every(c=>!/^[<>]?\d/.test(c.t)&&!(/\b(?:reported|received|entered|birth|dob|printed)/i.exec(c.t))}

/* Main parsing function with enhanced LabCorp reasoning */
function labFileParse(rows){
  rows=rows.map(r=>typeof r=='string'?[{x:0,e:1,t:r}]:r.slice(0,50)).map(r=>r.map(c=>({x:c.x,e:c.e,t:LFClean(c.t)})).filter(c=>c.t)).filter(r=>r.length);
  const got={},MO='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  let m,H=null;
  
  /* Collect the draw date */
  const ds=new Map(),OTH=/report|receiv|enter|birth|dob|print|order/i;
  rows.forEach((r,i)=>r.forEach((c,j)=>{
    const w=/\b(?:collected|collection|drawn|draw date)\b/i.exec(c.t);
    if(!w)return;
    let q=/(?:collected|drawn)[. ]/i.test(c.t)?/\b(\d{1,2}[-\/](\d{1,2})[-\/](?:\d{2}|\d{4}))\b/i:/^(?:collected|collection|drawn)[. ]?(\w+ \d{1,2},?\s?\d{4})/i.exec(c.t);
    if(q){const [_,y,mo,d]=q;if(y)y=+y.replace(/,/g,'');const x=new Date(y?parseInt(y):2026,mo-1,+d||15);return ds.set(dstr(x),x)};
  }));
  const date=ds.size==1?[...ds.keys()][0]:'';
  
  /* Build the header row */
  let old=false,sec=false,ur=false,H=null;
  
  rows.forEach((r,ri)=>{
    const txt=r.map(c=>c.t).join(' ');
    
    /* Skip urine and other fluids */
    if(r.some((c,i)=>i&&/^urine$/i.test(c.t))||/\/\s?[hl]pf\b/i.test(txt))return;
    
    /* Header row detection */
    const isH=q=>q&&q.length>1&&words(q)&&q.filter(c=>HW.test(c.t)).length>1&&!labFileName(q[0].t);
    
    if(isH(r)){
      if(H&&ri>0&&isH(rows[ri-1])){const a=H.map(h=>({...h}));r.forEach(c=>{const h=near(c,a);if(h){h.t+=' '+c.t;h.x=Math.min(h.x,c.x);h.e=Math.max(h.e,c.e)}else a.push({x:c.x,e:c.e,t:c.t})};H=hdrOf(a);if(!near(r[0],a))H.ok=false}else H=hdrOf(r);old=sec=false;return}
      
      /* Skip history pages or old results */
      if(txt.length<70&&(/^history\b/i.test(txt)||(/\bcollected on|drawn on/\.test(txt))&&date&&date<=new Date(txt.replace(/\D/g,'')))){old=true;return}
      if(/(?:current|new|latest|today)?s? (?:results?|labs?|draw)/i.test(txt)&&!/\d\.\d/.test(txt)){old=false}
      
      /* Split into name and result portion */
      let nm,rest,cells=null;
      if(r.length>1){nm=r[0].t;cells=r.slice(1);const cut=cells.findIndex(c=>labFileName(c.t)||/^[a-z][a-z ,()\/-]{3,}$/i.test(c.t)&&!/^(?:high|low|normal|abnormal|pending|cancelled)\b/i.test(c.t));if(cut>=0)cells=cells.slice(0,cut);rest=cells.map(c=>c.t).join(' ')}
      
      /* Try to match against known labs */
      let q=labFileName(nm);
      if(!q){const c=[];for(const z of txt.matchAll(/\s(?=[<>]?=?\s?\d)(?!\d+-[a-z])/gi))c.unshift(txt.slice(0,z.index),txt.slice(z.index+1));if(c.length>16)c.splice(0,c.length-16);
        for(const z of labAll().slice(LABB.length)){const s=LFPlain(z[1]);if(/\d/.test(s)&&txt.toLowerCase().startsWith(s.toLowerCase()))c.unshift(txt.slice(0,s.length)+z[1],txt.slice(z[1].length+2))}
        for(let i=0;i<c.length&&!q;i+=2){q=labFileName(c[i]);if(q)rest=c[i+1]}}
      
      if(ur&&(!LABB.some(z=>z[0]==q[0]))&&(!q||got[q[0]]))return;
      
      /* Test name wrapping handling */
      const own=LFPlain(q[1]).toLowerCase().split(/[ ,]/).filter(w=>w.length>4&&w!='total').pop()||'#',nb=[rows[ri-1],rows[ri+1]].map(z=>z&&z.length==1&&(!/\d/.test(z[0].t))&&z[0].t.length<50);
      if(nb.some(z=>{const h=own.replace(/[^a-z ]/g,'').trim();return h===LFClean(z[0].t).replace(/[^a-z ]/g,'').trim() && !/\btestosterone|vitamin|prostate/i.test(z[0].t.toLowerCase())})){return}
      
      /* Parse the result value */
      const k=q[0],nu=!!q[5],any=q[5]==2,want=nu?'':LFU(LFPlain(q[2])),[lo,hi]=nu?[0,Infinity]:labR(k);
      let v=null,why='',flag='',rng=null;
      
      const one=new RegExp('^'+LFV+'$','i');
      const un=LFU((new RegExp('(?:^|\\s)('+LFX+')(?=\\s|$)','i').exec(rest)||[])[1]);
      const rm=new RegExp('(?:^|\\s)'+LFR+'(?=\\s|$)','i').exec(rest);
      if(rm)rng=rm[1]?[+rm[1].replace(/,/g,''),+rm[2].replace(/,/g,'')]:rm[3]=='<'?[-Infinity,+rm[4].replace(/,/g,'')]:[+rm[4].replace(/,/g,''),Infinity];
      
      /* Try to extract the number */
      const G=new RegExp('^'+LFV+'(?:\\s'+LFR+')?(?:\\s(?:'+LFX+'))?(?:\\s[a-z]{1,3}\\d?)?$','i').exec(rest);
      if(G)v=parseFloat(G[2].replace(/,/g,''));else why='No result on this line';
      
      /* Error handling */
      if(v!=null&&!(v>0)){v=null;why='No result to read'}
      if(v!=null&&!why)why=sec&&cells&&cells.filter(c=>one.exec(c.t)).length>1?'Two results here':v<lo*.2||v>hi*4?'Outside range but check':'';
      
      /* Skip incomplete entries */
      if(any&&(v==null||!un||!rng)||nu&&!rng&&!(cells))return;
      
      /* Build the result object */
      const ut=(new RegExp('(?:^|\\s)('+LFX+')(?=\\s|$)','i').exec(rest)||[])[1]||'',fin=n=>rng&&isFinite(n);
      const o={k,v,src:txt.slice(0,140),why,nm:LFPlain(q[1]),u:nu?ut:LFPlain(q[2])};
      if(nu)Object.assign(o,{nu:1,lo:fin(rng&&rng[0])?rng[0]:0,hi:fin(rng&&rng[1])?rng[1]:0},!rng?{nr:1}:!isFinite(rng[1])?{fl:1}:{});
      
      /* Handle duplicate labs */
      const p=got[k];if(!p)got[k]=o;else if(p.v!==o.v){if(p.v==null&&/^No result/.test(p.why))got[k]=o;else if(o.v!=null||p.v!=null&&!/^No result/.test(o.why)){const z=[...new Set([p.v,o.v].concat(p.opt||[],o.opt||[]).filter(y=>y>0))];p.opt=z.length>1&&z.length<4?z:null}p.v=null;p.why='Duplicate test'}
    });
    
  return{date:dsrc:date?ds.get(date):'',rows:Object.values(got)}};

/* Enhanced name lookup - also checks against plain lab names */
const lfAny=nm=>{const n=LFClean(nm).replace(/^[^a-z]+/i,'').replace(/[:.\s]+$/,'');if(!/^[a-z][a-z0-9 ,()\/%-]{1,27}$/i.test(n))return null;
 const knownWords=['page|patient|phone|fax|date|age|sex|account|specimen|order|result|reference|range|units|note|comment|stage|risk|optimal|normal|high|low|goal|target|adult|male|female|men|women|males|females']+LFQ;
 const f=n.replace(/\s+/g,' ').trim();if(knownWords.test(f))return null;
 return labAll().find(m=>{const nm=LFPlain(m[1]);return nm.toLowerCase()===f.toLowerCase()});};

/* PDF/CSV parser - unchanged */
async function labFileLines(file){const nm=file.name.toLowerCase();
 if(/\.(?:csv|tsv|txt)$/.test(nm)){if(file.size>2e6)throw new Error('That file is too large');return(await file.text()).split(/\r?\n/).slice(0,3000).map(l=>{l=l.slice(0,2000);if(/\.txt$/.test(nm))return[{x:0,e:1,t:l}];const out=[];let q=false,c='',i=0;for(const ch of l){if(ch=='"')q=!q;else if((ch==','||ch=='\t')&&!q){out.push({x:i*100,e:i*100+60,t:c});i++;c=''}else c+=ch}out.push({x:i*100,e:i*100+60,t:c});return out})}
 if(!/\.pdf$/.test(nm))throw new Error(/\.(?:png|jpe?g|heic|webp)$/.test(nm)?'That is a picture. Use the PDF from your lab website':'Use a PDF, CSV or text file');if(file.size>25e6)throw new Error('That file is too large');
 const P=await import('../pdf/pdf.min.mjs');P.GlobalWorkerOptions.workerSrc=new URL('pdf/pdf.worker.min.mjs',location.href);let doc;const task=P.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:false});
 try{doc=await task.promise}catch(e){throw new Error(e&&e.name=='PasswordException'?'That PDF has a password. Save a copy without one':'That PDF could not be opened')}
 const out=[];try{for(let p=1;p<=Math.min(doc.numPages,40);p++){const c=await(await doc.getPage(p)).getTextContent(),R=[];c.items.filter(i=>i.str&&i.str.trim()).forEach(i=>{const x=i.transform[4],y=i.transform[5];let r=R.find(q=>Math.abs(q.y-y)<3);if(!r){r={y,c:[]};R.push(r)}r.c.push({x,e:x+(i.width||0),t:i.str})});
  R.sort((a,b)=>b.y-a.y).forEach(r=>{const L=[];r.c.sort((a,b)=>a.x-b.x).forEach(c=>{const l=L[L.length-1];if(l&&c.x-l.e<5){l.t+=(c.x-l.e>1.2?' ':'')+c.t;l.e=Math.max(l.e,c.e)}else L.push(c)});out.push(L)})}}finally{task.destroy()}
 if(!out.length)throw new Error('That PDF is a scan (a picture), so there is no text to read. Type the results in');return out}

const lfLocked=()=>document.body.classList.contains('locked');
async function labFile(file){if(!file||lfLocked()||document.querySelector('.ovl'))return;let R;try{R=labFileParse(await labFileLines(file))}catch(e){if(!lfLocked())toast(e.message||'That file could not be read');return}
 if(lfLocked()||document.querySelector('.ovl'))return;if(!R.rows.some(x=>x.v!=null||x.opt||!x.nu)){toast('No lab results were found in that file');return}if(tab!='labs')go('labs');labPick(R)}

/* Display logic - unchanged */
const pkGrp=n=>{const i=LFC.findIndex(c=>c[0]==n);return i<0?(LABB.some(m=>m[1]==n)?/^Hem/.test(n)?1:0:9):LFG.filter(g=>i>=g).length},pkMain=k=>k=='tt'||k=='ft',pkSees=k=>pkMain(k)||!(S.labh||{})[k],pkKeep=L=>{S.labh=S.labh||{};L.forEach(x=>{if(x.on)delete S.labh[x.k];else S.labh[x.k]=1})};
function labPick(file){const known=new Set(labAll().map(m=>m[0])),first=!(S.labx||[]).length;let date=file&&file.date||'',more=!file||first,ask=null;
 const L=file?file.rows.map(r=>Object.assign({},r,{on:known.has(r.k)&&pkSees(r.k),nw:!known.has(r.k)})):labAll().map(([k,nm])=>({k,nm:LFPlain(nm),on:pkSees(k)}));
 if(file)labAll().filter(m=>pkSees(m[0])&&!L.some(x=>x.k==m[0])).forEach(([k,nm])=>L.push({k,nm:LFPlain(nm),on:true,gone:1}));
 let Q=[];const setDate=d=>{date=d;const ex=(S.labs||[]).filter(q=>q&&q.date==d).pop();L.forEach(x=>{if(!file||x.gone)return;const was=ex?+ex[x.k]||0:0;x.val=x.v;x.kept=0;x.done=0;delete x.q;if(was)x.kept=1;if(was&&x.v!=null&&was!==x.v){x.q={h:`Which ${x.nm} is right?`,opt:[was,x.v],p:'Already saved for this date: '+was+'. Report: '+x.v};x.val=was}else if(was&&x.v==null){x.val=null}else if(x.v==null){x.val=0}});
 if(date)setDate(date);else if(file)ask={date:1};
 const lead=L.filter(x=>x.on).sort((a,b)=>!pkMain(a.k)-!pkMain(b.k)),rest=L.filter(x=>!x.on&&!(file&&x.v==null&&!x.opt&&/^No result/.test(x.why||''))).sort((a,b)=>pkGrp(a.nm)-pkGrp(b.nm)),nw=first?[]:rest.filter(x=>x.nw),far=rest.filter(x=>!nw.includes(x));
 const R=sheet('lpmod','<form class="hsh lp1" autocomplete="off"></form>',{onClose:()=>render()});if(!R)return;const f=R.f,
 pill=x=>`<button type="button" class="pl1${x.on?' on':''}" aria-pressed="${!!x.on}" data-t="${esc(x.k)}"${pkMain(x.k)?' disabled title="Always on your Labs page"':x.val!=null&&file?` title="${x.val} ${esc(x.u||'')}"`:''}>${esc(x.nm)}</button>`,bar=(l,r)=>`<div class="pb">${l}<span></span>${r}</div>`,cx='<button type="button" class="q1" data-c>Cancel</button>';
 const draw=()=>{const x=ask;f.classList.toggle('one',!!x);
  if(x&&x.date)f.innerHTML=`<h3>When was this draw?</h3><div class="dt">${pkr('Draw Date','date',date,'d',`data-max="${today()}"`)}</div>`+bar(cx,'<button class="btn acc">Next</button>');
  else if(x)f.innerHTML=`<h3>${esc(x.q.h)}</h3>`+(x.q.opt?`<div class="an">${x.q.opt.map(o=>`<button type="button" data-o="${o}">${x.q.opt.length>1?`<b>${o}</b><small>${esc(x.u)}</small>`:'<b>Yes</b>'}</button>`).join('')}</div>`:`<div class="ty"><input name="v" inputmode="decimal" aria-label="${esc(x.nm)}"><small>${esc(x.u)}</small></div>`)+`<p>${esc(x.q.p)}</p>`+bar(cx,`<button type="button" class="q1" data-s>Skip</button>${x.q.opt?'':'<button class="btn acc">Next</button>'}`);
  else{let g=null;f.innerHTML=`<h3>What should Labs show?</h3><div class="ps"><div>${lead.map(pill).join('')}${nw.map(pill).join('')}${more||!far.length?'':`<button type="button" class="pl1 mo" data-m>${far.length} More</button>`}</div>${more?far.map(z=>{const n=pkGrp(z.nm),s=n===g?'':(g===null?'':'</div>')+'<div>';g=n;return s+pill(z)}).join('')+(far.length?'</div>':''):''}</div>`+bar(cx,(file?`<<button type="button" class="btn ghost" data-r>Labs and ranges</button>`:''));
  const dv=x&&x.date&&!date&&f.querySelector('.rvv');if(dv)dv.textContent='Pick A Day';const v=f.querySelector('[name=v]');if(v)v.focus()},next=()=>{ask=Q.shift()||null;draw()};pkWire(f);
 f.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset,x=ask;
  if('c'in D)R.close();else if('s'in D){if(!/^Which|^Is/.test(x.q.h)||!/^Already/.test(x.q.p))x.val=null;x.done=1;next()}else if(D.o){x.val=+D.o;x.done=1;next()}
  else if('m'in D){more=true;draw()}else if(D.t){const z=L.find(q=>q.k==D.t);z.on=!z.on;if(z.on&&z.q&&!z.done){ask=z;draw();return}b.classList.toggle('on',z.on);b.setAttribute('aria-pressed',z.on)}
  else if('d'in D)dateWheel(date,d=>{if(d!=date)setDate(d);draw()},{max:today()});else if('r'in D){pkKeep(L);save();R.close();labRangesModal()}});
 const nd=v=>Math.min(2,(String(v||0).split('.')[1]||'').length);
 f.addEventListener('submit',e=>{e.preventDefault();if(lfLocked())return;const x=ask;
  if(x){if(x.date){const d=f.elements.date.value;if(!d||d>today()){toast('Pick the draw date');return}setDate(d);draw();return}const v=f.elements.v;if(!v)return;const t=v.value.replace(/,(?=\d{3})/g,'').trim();if(!/^\d*\.?\d+$/.test(t)||!(+t>0)){toast('Type a number, or Skip');return}x.val=+t;x.done=1;next();return}
  if(!file){pkKeep(L);save();R.close();return}
  const A=L.filter(z=>!z.gone),ok=z=>z.val!=null&&z.val>0&&(!z.q||z.done||/^Already/.test(z.q.p)),got=A.filter(ok),fresh=got.filter(z=>!z.kept||z.val!==+((S.labs||[]).filter(q=>q&&q.date==date).pop()||{})[z.k]).length,left=A.filter(z=>!ok(z)&&z.v==null&&!/^No result/.test(z.why||'')||z.q&&!z.done&&!/^Already/.test(z.q.p)).length;if(!got.length){toast('There is nothing to add');return}
  S.labx=S.labx||[];S.labs=S.labs||[];const mine=A.filter(z=>!z.nw||ok(z)||z.on);mine.filter(z=>z.nw).forEach(z=>S.labx.push(Object.assign({k:z.k,nm:z.nm.slice(0,28),u:z.u||'',dec:Math.max(nd(z.val),nd(z.lo),nd(z.hi)),lo:z.lo,hi:z.hi||Math.max(1,z.lo*2,(z.val||0)*2)},z.fl?{fl:1}:{},z.nr?{nr:1}:{})));
  let d=S.labs.filter(q=>q&&q.date==date).pop();if(!d){d={id:uid(),date,note:''};S.labs.push(d)}got.forEach(z=>{d[z.k]=z.val});labSet(date);pkKeep(mine.concat(L.filter(z=>z.gone)));save();R.close();toast((fresh?fresh+(fresh==1?' result':' results')+' added':'Already up to date')+(left?'. '+left+' unclear left out':''))});
 draw();return R}

document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-labpick]'))labPick()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-labfile]')){const i=document.createElement('input');i.type='file';i.accept='.pdf,.csv,.tsv,.txt';i.onchange=()=>labFile(i.files[0]);i.click()}});
['dragover','drop'].forEach(t=>document.addEventListener(t,e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();if(t=='drop'&&!lfLocked()&&tab=='labs')labFile(e.dataTransfer.files[0])}));
<EOF>