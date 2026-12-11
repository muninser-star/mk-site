const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawn} = require("node:child_process");
const {pathToFileURL} = require("node:url");

const [checkout,before,output] = process.argv.slice(2);
if (!checkout || !before || !output) throw new Error("Usage: node browser.test.cjs <release checkout> <baseline HTML> <screenshots directory>");
fs.mkdirSync(output,{recursive:true});
const profilePath = fs.mkdtempSync(path.join(os.tmpdir(),"lab-catalog-chrome-"));
const chrome = spawn(process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new","--no-sandbox","--disable-gpu","--disable-background-networking","--disable-sync","--no-first-run",
    "--allow-file-access-from-files","--remote-debugging-pipe","--user-data-dir="+profilePath,"about:blank"],
  {stdio:["ignore","ignore","ignore","pipe","pipe"]});
let id = 0, pending = new Map(), buffer = "", sessionId;
function command(method,params = {},session = sessionId) {
  const localId = ++id;
  return new Promise((resolve,reject) => {
    const timeout = setTimeout(()=>{pending.delete(localId);reject(new Error(method+" timed out"));},7000);
    pending.set(localId,res=>{clearTimeout(timeout);res.error ? reject(new Error(res.error.message)) : resolve(res.result);});
    chrome.stdio[3].write(JSON.stringify({id:localId,method,params,...(session ? {sessionId:session} : {})})+"\0");
  });
}
chrome.stdio[4].on("data", chunk => {
  buffer += chunk;
  for (let i; (i = buffer.indexOf("\0")) >= 0;) {
    const m = JSON.parse(buffer.slice(0,i));
    buffer = buffer.slice(i+1);
    if (m.id) {
      pending.get(m.id)?.(m);
      pending.delete(m.id);
    }
    if(m.method==="Runtime.exceptionThrown") {
      const ex=m.params.exceptionDetails;
      process.stderr.write((ex.exception?.description || ex.text)+"\n");
    }
  }
});
function lab(title,d,v,n="",sys="blood"){ return {t:"lab",title,d,v,n,sys,st:"ok"}; }
const danya={name:"Профиль для проверки",short:"Тест",age:8,dob:"2018-03-04",rec:[
  lab("Ферритин","2026-10-08","50","12–110"),
  lab("Тиреотропный гормон","2026-09-05","1,5 мЕд/л","0,4–4","thyro"),
  {t:"instr",title:"УЗИ почек",sys:"kidney",d:"2026-09-13",st:"ok",v:"",n:"",res:"Синтетическое заключение",full:[]},
], series:[{name:"Ферритин",unit:"мкг/л",pts:[["04.04.2026",22],["08.10.2026",50]],sys:"blood"}],
organs:[],kpi:[],soon:[{what:"Сдать ферритин после курса",when:"через 4 недели после завершения курса",sys:"blood"}],
meds:[{n:"Тотема",from:"2026-09-05",to:"2026-11-19",status:"Курс завершён"}],medsOff:[],sym:{log:[],ep:[]},attention:[],
vac:[],past:[],diagnoses:[],resolved:[],family:[],never:[],files:[]};
const registry=[
  {person:"danya",indicator:"Ferritin",m_date:"2026-11-11",value_text:"44",unit:"нг/мл",m_type:"анализ",norm:"12–110",system:"blood"},
  {person:"danya",indicator:"АЛТ",m_date:"2026-11-11",value_text:"25",unit:"Ед/л",m_type:"анализ",norm:"<35",system:"liver"},
  {person:"danya",indicator:"АлАТ",m_date:"2026-06-11",value_text:"23",unit:"Ед/л",m_type:"анализ",norm:"<35",system:"liver"},
];
const testData = {medbook:{data:{danya},updated_at:"test"},medbook_meta:{updated_at:"test"},measurements:{measurements:registry}};
const fixture = `(() => {
  const NativeDate=Date; window.Date=class extends NativeDate {
    constructor(...x){ super(...(x.length?x:["2026-12-12T10:00:00Z"])); }
    static now(){ return +new NativeDate("2026-12-12T10:00:00Z"); }
  };
  window.fetch = async (url,opt) => {
    let request={}; try {request=JSON.parse(opt?.body||"{}");}catch{}
    const a=request.action;
    const data=${JSON.stringify(testData)};
    const entries=JSON.parse(localStorage.getItem("test-lab-entries")||"[]");
    if (a==="entry_add") {
      const row={...request,id:entries.length+1,author:"danya",status:"saved",created_at:"2026-12-12T10:00:00Z"};
      entries.push(row);
      localStorage.setItem("test-lab-entries",JSON.stringify(entries));
      data[a]={id:row.id};
    }
    if(a==="entry_list") data[a]={rows:entries};
    return new Response(JSON.stringify({status:"ok",rows:[],days:[],people:[],...data[a]}),{status:200,headers:{"Content-Type":"application/json"}});
  };
})();`;
async function evalPage(expression) {
  const x = await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
  if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text);
  return x.result.value;
}
async function until(expression) {
  for (let k=0;k<50;k++) {
    if (await evalPage(expression)) return;
    await new Promise(resolve=>setTimeout(resolve,80));
  }
  throw new Error("Not found: "+expression);
}
async function navigate(file,query = "?k=fixture") {
  await command("Page.navigate",{url:pathToFileURL(file).href+query});
}
async function click(selector) {
  await until(`!!document.querySelector(${JSON.stringify(selector)})`);
  await evalPage(`document.querySelector(${JSON.stringify(selector)}).click()`);
}
async function search(q) {
  await evalPage(`(() => {const e=document.getElementById("lcSearch"); e.focus(); e.value=${JSON.stringify(q)}; e.dispatchEvent(new Event("input",{bubbles:true}));})()`);
}
async function type(selector,value) {
  await evalPage(`(() => {const e=document.querySelector(${JSON.stringify(selector)}); e.value=${JSON.stringify(value)}; e.dispatchEvent(new Event("input",{bubbles:true}));})()`);
}
async function screenshot(file) {
  await new Promise(resolve=>setTimeout(resolve,950));
  const shot=await command("Page.captureScreenshot",{format:"png"});
  fs.writeFileSync(path.join(output,file),Buffer.from(shot.data,"base64"));
}
async function width(px) {
  await command("Emulation.setDeviceMetricsOverride",{width:px,height:px<500?810:900,deviceScaleFactor:1,mobile:px<500});
}
async function goLabs() {
  await until("typeof render==='function' && !!window.__MEAS");
  await click('[data-bt="card"]');
  await click('[data-cs="lab"]');
}
async function noOverflow() {
  assert.ok(await evalPage("!document.querySelector('.lc-item,.lc-index') || document.documentElement.scrollWidth <= innerWidth + 1"));
}
(async ()=>{
  const {targetInfos} = await command("Target.getTargets",{},null);
  ({sessionId} = await command("Target.attachToTarget",{targetId:targetInfos.find(x=>x.type==="page").targetId,flatten:true},null));
  await command("Page.enable");
  await command("Runtime.enable");
  await command("Page.addScriptToEvaluateOnNewDocument",{source:fixture});
  await width(390);
  await navigate(before);
  await goLabs();
  assert.equal(await evalPage("Boolean(document.getElementById('lcSearch'))"),false);
  await screenshot("before-390.png");
  await navigate(path.join(checkout,"v2","index.html"));
  await goLabs();
  await search("феррутин");
  await until("document.querySelectorAll('[data-lc-item]').length===1");
  assert.equal(await evalPage("Boolean(document.getElementById('s-ser'))"),false);
  await screenshot("catalog-390.png");
  await click('[data-lc-item]');
  await until("document.querySelector('.lc-last')?.textContent.includes('11.11.2026')");
  await until("document.querySelector('.lc-history svg [aria-label^=\"11.11.2026\"]')");
  await screenshot("history-390.png");
  await noOverflow();
  await click('.lc-follow > summary');
  await until("document.querySelector('.lc-follow').textContent.includes('17.12.2026')");
  await screenshot("follow-up-390.png");
  await width(320);
  await noOverflow();
  await screenshot("follow-up-320.png");
  await click('[data-lc-back]');
  await search("ALT");
  await until("document.querySelectorAll('[data-lc-item]').length===1 && document.querySelector('[data-lc-item]').textContent.includes('АЛТ')");
  await search("");
  await click('[data-lc-mode="studies"]');
  await until("document.getElementById('labBody').textContent.includes('УЗИ почек')");
  await click('[data-lc-mode="days"]');
  await until("document.getElementById('labBody').textContent.includes('Последние сдачи') && document.querySelector('[data-lc-date-item=ферритин]')");
  await width(1100);
  await click('[data-lc-mode="index"]');
  await search("TSH");
  await click('[data-lc-item]');
  await until("document.querySelector('.lc-item h3')?.textContent==='ТТГ'");
  await noOverflow();
  await screenshot("history-1100.png");
  await click('[data-lc-back]');
  await click('#recAdd');
  await evalPage("Array.from(document.querySelectorAll('#addMenu [data-add]')).find(b=>b.textContent.trim()==='Анализ').click()");
  await click("#labManual");
  await type("#labD","2026-12-08");
  await type("#labReview [data-k=name]","ALT");
  await type("#labReview [data-k=value]","29");
  await type("#labReview [data-k=unit]","Ед/л");
  await type("#labReview [data-k=norm]","<35");
  await click("#labOk");
  await until("document.getElementById('modal')?.textContent.includes('Анализ сохранён') && window.__entries?.length===1");
  await navigate(path.join(checkout,"v2","index.html"));
  await goLabs();
  await search("АлАТ");
  await click('[data-lc-item]');
  await until("document.querySelector('.lc-last')?.textContent.includes('08.12.2026')");
  assert.equal(await evalPage("document.querySelectorAll('.lc-result time[datetime=\"2026-12-08\"]').length"),1);
  await navigate(path.join(checkout,"v2","ask","index.html"),"?k=fixture&p=danya&q="+encodeURIComponent("Когда сдавать следующий анализ на ферритин?"));
  await click("#go");
  await until("document.getElementById('out')?.textContent.includes('17.12.2026') && document.querySelectorAll('.src').length===3");
  assert.ok(await evalPage("document.getElementById('out').textContent.includes('Курс завершён 19.11.2026') && document.getElementById('out').textContent.includes('11.11.2026')"));
  console.log("Chrome: before/after, alias search, latest point, course follow-up, dates and studies, and free-form Ask verified at 320, 390 and 1100 px.");
})().catch(async e=>{
  console.error(e);
  try { console.error((await evalPage("document.body.innerText")).slice(0,1000)); } catch {}
  process.exitCode=1;
}).finally(()=>{
  chrome.kill("SIGTERM");
  setTimeout(()=>{fs.rmSync(profilePath,{recursive:true,force:true});},200);
});
