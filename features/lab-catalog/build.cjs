const fs = require("node:fs");
const path = require("node:path");

const source = name => fs.readFileSync(path.join(__dirname,name),"utf8").trim();
function change(html,needle,replacement) {
  const count = html.split(needle).length-1;
  if (count !== 1) throw new Error(`Expected one build anchor (${count}): ${needle.slice(0,100)}`);
  return html.replace(needle,() => replacement);
}
function changePattern(html,needle,replacement) {
  if (!needle.global) throw new Error("Build pattern requires a counter");
  const count = [...html.matchAll(needle)].length;
  if (count !== 1) throw new Error(`Expected one build anchor (${count}): ${needle}`);
  return html.replace(needle,replacement);
}

function book(original,stamp) {
  let html = change(original,"</head>",`<style id="lab-catalog-style">\n${source("book.css")}\n</style>\n</head>`);
  const reset = 'function labfReset(){ LABF.only=false; LABF.q=""; LABF.dates=3; LABF.moreSys=false; }';
  html = change(html,reset,`${source("model.js")}\n${source("follow-up.js")}\n${source("book.js")}\n
function labfReset(){ LABF.only=false; LABF.q=""; LABF.dates=3; LABF.moreSys=false; lcMode="index"; lcKey=""; lcGroupOpen={}; }`);
  html = change(html,'function knownLabName(name) {','function knownLabName(name) {\n  const canonical = LabCatalog.known(name); if(canonical) return canonical;');
  html = change(html,'const u=comparableLabUnit(unit);','const u=LabCatalog.unit(unit);');
  html = change(html,'const known=knownLabName(raw); if(known) return known;','const known=knownLabName(raw)||LabCatalog.cell(raw,unit); if(known) return known;');
  html = change(html,'const b=labBare(name); if(known&&known[b]) return known[b];',
    'const named=knownLabName(name); if(named==="Ферритин") return "blood"; if(named==="ТТГ") return "thyro";\n  const b=labBare(name); if(known&&known[b]) return known[b];');
  html = changePattern(html,/function labQHit\(r,q\)\{[^\n]+\}/g,
    `function labQHit(r,q){ const name=labName(r.title,labRecordPoint(r).u);
  return LabCatalog.search(name,[r.title,r.raw,r.v],q); }`);
  html = change(html,'return `<div class="labtop">','return lcSearchTop()+`<div class="labtop">');
  html = change(html,'${act&&!LABF.q.trim()?','${act&&!LABF.q.trim()&&lcMode!=="index"?');
  html = change(html,'const showCharts=(tab==="lab"||sysFilter)&&ser.length;',
    'const showCharts=tab!=="lab"&&sysFilter&&ser.length;\n    if(query){ const indexed=new Set(lcIndex().map(x=>x.key)); S.ser=S.ser.filter(s=>!indexed.has(LabCatalog.labelKey(labName(s.name,s.unit)))); }');
  html = change(html,'const d=DATA[cur], cards=indicatorCards(query,measRows(cur));',
    'const d=DATA[cur], cards=indicatorCards(query,lcSearchMeasurements(cur));');
  html = change(html,'function labLineHtml(m,o){',
    `function labLineHtml(m,o){
  if (m.rec.lcKey) return \`<button type="button" class="lc-row" data-lc-date-item="\${esc(m.rec.lcKey)}">
    <span class="lc-name">\${esc(m.title)}</span><span class="lc-reading"><b>\${esc(m.value)}</b></span>
    <span class="lc-arrow" aria-hidden="true">›</span></button>\`;`);
  html = change(html,'function labBodyHtml(){','function labBodyHtml(){ return lcBodyHtml(); }\nfunction labChronologyHtml(){');
  html = change(html,'const labs=labPool("lab"), instr=labPool("instr"), today=localDay(), MR=measRows(cur), q=LABF.q.trim();',
    'const labs=lcMode==="days"?lcChronologyRows():[], instr=lcMode==="studies"?labPool("instr"):[], today=localDay(), MR=measRows(cur), q=LABF.q.trim();');
  html = change(html,'const open=labInstrOpen(LABFOLD[cur],M.instr.length,q), pg=pgSlice(M.instr,pgShown.instr);',
    'const open=true, pg=pgSlice(M.instr,pgShown.instr);');
  html = change(html,'} else h+=`<section class="lsec"><h3 class="lsec-h">Анализы</h3>',
    '} else if(lcMode!=="studies") h+=`<section class="lsec"><h3 class="lsec-h">Анализы</h3>');
  html = change(html,'const M=labCardModel(D,r), MR=measRows(cur), point=labRecordPoint(r), card=indicatorCards(r.title,MR,point.u)[0]||null;',
    'const M=labCardModel(D,r), MR=measRows(cur), card=lcSeriesForRecord(D,r);');
  html = change(html,'const word=!m.hasNorm&&!x.norm?"Нет нормы":p.word==="выше"?"Выше":p.word==="ниже"?"Ниже":p.edge?"У границы":"Норма";',
    'const own=x.ownRef&&flagByNorm(p.v,x.norm); const word=x.ownRef?(own==="в норме"||own==="норма"?"Норма":own==="выше"?"Выше":own==="ниже"?"Ниже":x.norm?"См. референс":"Нет нормы"):!m.hasNorm&&!x.norm?"Нет нормы":p.word==="выше"?"Выше":p.word==="ниже"?"Ниже":p.edge?"У границы":"Норма";');
  html = change(html,'const chartHtml=card?indCardChart({...card,nosum:true}):"", row=p=>',
    'const chartHtml=card?lcChart(card,{points:card.dyn,unit:card.unit}):"", row=p=>');
  html = change(html,'res:it.raw?`на бланке: ${it.raw}`:"",from,full:[],files:e.files||[],entry:e.id,source:e.source_id||null});',
    'raw:it.raw||"",res:it.raw?`на бланке: ${it.raw}`:"",from,full:[],files:e.files||[],entry:e.id,source:e.source_id||null});');
  html = change(html,'mkApi("measurements").then(j=>{ window.__MEAS=j.measurements||[]; render(); }).catch(()=>{ window.__MEAS=[]; });',
    `mkApi("measurements").then(j=>{
      window.__MEAS=j.measurements||[]; window.__measLoading=0; window.__labRegisterError=false;
      if(document.activeElement?.id==="lcSearch") labBodyPaint(); else render();
    }).catch(()=>{ window.__MEAS=[]; window.__measLoading=0; window.__labRegisterError=true; if(tab==="lab") labBodyPaint(); });`);
  html = change(html,'[["назначено","Назначено"],["начали","Принимаем"],["отменено","Отменено"]]',
    '[["назначено","Назначено"],["начали","Принимаем"],["завершено","Курс завершён"],["отменено","Отменено"]]');
  html = change(html,'      <div class="fld" id="mStopF"',
    `      <div class="fld" id="mCompletedF"\${st==="завершено"?"":" hidden"}>
        <label for="mCompletedStart">Начало курса</label><input id="mCompletedStart" type="date" value="\${esc(ex.from||"")}">
        <label for="mCompleted">Курс завершён</label><input id="mCompleted" type="date" max="\${today}" value="\${esc(ex.completed_on||today)}">
        <label for="mCompletedLab">Контрольный анализ</label><input id="mCompletedLab" placeholder="Например, ферритин" value="\${esc(ex.monitor||"")}"></div>
      <div class="fld" id="mStopF"`);
  html = change(html,'document.getElementById("mFromF").hidden=status!=="начали"; document.getElementById("mStopF").hidden=status!=="отменено";',
    'document.getElementById("mFromF").hidden=status!=="начали"; document.getElementById("mStopF").hidden=status!=="отменено"; document.getElementById("mCompletedF").hidden=status!=="завершено";');
  html = change(html,'    if(status==="начали"&&!v("mFrom"))',
    `    if(status==="завершено"&&(!LabCatalog.iso(v("mCompleted"))||v("mCompleted")>today||(v("mCompletedStart")&&v("mCompletedStart")>v("mCompleted")))){
      log("Укажите фактическую дату завершения курса. Она должна быть между началом курса и сегодняшним днём.","er"); return;
    }
    if(status==="начали"&&!v("mFrom"))`);
  html = change(html,'status,from:status==="начали"?v("mFrom"):"",to:status==="начали"?v("mTo"):"",stopped:',
    'status,from:status==="завершено"?v("mCompletedStart"):status==="начали"?v("mFrom"):"",to:status==="начали"?v("mTo"):"",...(status==="завершено"?{completed_on:v("mCompleted"),monitor:v("mCompletedLab")}:{}),stopped:');
  html = change(html,'  if(!m) return status("none","В списке назначений записи нет");',
    `  if(!m) return status("none","В списке назначений записи нет");
  const completed=LabCatalog.iso(x.completed_on||m.completed_on);
  if(completed&&completed<=today) return status("off","Курс завершён · "+dd2(completed));`);
  if (stamp) html = changePattern(html,/const BUILD="[^"]*";/g,() => `const BUILD=${JSON.stringify(stamp)};`);
  return html;
}

const askCode = () => `/* BEGIN LAB CATALOG */
${source("model.js")}
${source("follow-up.js")}
${source("ask.js")}
/* END LAB CATALOG */`;
function ask(original) {
  const block=/\/\* BEGIN LAB CATALOG \*\/[\s\S]*?\/\* END LAB CATALOG \*\//g;
  if (original.includes("/* BEGIN LAB CATALOG */")) return changePattern(original,block,askCode);
  let html = change(original,"async function api(action, payload = {}, retry = true) {",
    "async function api(action, payload = {}, retry = true, service = \"mk\") {");
  html = change(html,'${SB_URL}/functions/v1/mk','${SB_URL}/functions/v1/${service}');
  html = change(html,"return api(action, payload, false);","return api(action, payload, false, service);");
  html = change(html,"async function ask(q, parent, refresh = false) {",
    `${askCode()}\nasync function ask(q, parent, refresh = false) {`);
  html = change(html,'try { const r = await api("ask", { question: q,',
    `try {
    const schedule = await askLabSchedule(q,parent?.q,who);
    if(schedule) Object.assign(item,schedule,{schedule:true});
    else {
    const r = await api("ask", { question: q,`);
  html = change(html,'context_as_of:r.context_as_of||null }); }',
    'context_as_of:r.context_as_of||null }); } }');
  html = change(html,'function askCanFix(h) { return askNeedsFix(h.answer, h.sources) || h.flag === "fix"; }',
    'function askCanFix(h) { return !h.schedule && (askNeedsFix(h.answer, h.sources) || h.flag === "fix"); }');
  html = change(html,'if (who === person || parent) { if (parent) hist.splice',
    'if (item.schedule || who === person || parent) { if (parent) hist.splice');
  return html;
}

function build(root,stamp) {
  const main = path.join(root,"v2","index.html"), askPage = path.join(root,"v2","ask","index.html"), sw = path.join(root,"v2","sw.js");
  const mainOut = book(fs.readFileSync(main,"utf8"),stamp);
  const askOut = ask(fs.readFileSync(askPage,"utf8"));
  const swOut = changePattern(fs.readFileSync(sw,"utf8"),/const V = "mk-[^"]*";/g,() => `const V = ${JSON.stringify("mk-"+stamp)};`);
  if (/const DATA = \{|LOCK_CODE="[^"]+"/.test(mainOut)) throw new Error("The release requires a public application shell");
  for (const [file,contents] of [[main,mainOut],[askPage,askOut],[sw,swOut]]) fs.writeFileSync(file,contents);
}
module.exports = {book,ask,build};
if (require.main === module) {
  const [root,stamp] = process.argv.slice(2);
  if (!root || !stamp) throw new Error("Usage: node build.cjs <release checkout> <build stamp>");
  build(root,stamp);
}
