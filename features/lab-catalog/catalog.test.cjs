const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const model = require("./model.js");
const follow = vm.runInNewContext(fs.readFileSync(path.join(__dirname,"follow-up.js"),"utf8")+"\nLabFollowUp;",{LabCatalog:model});
const p = "p1";
const lab = (title,d,v,unit="",n="") => ({t:"lab",title,d,v,unit,n,sys:"blood"});
const measure = (indicator,d,value,unit,person=p) => ({person,indicator,m_date:d,value_text:value,unit,m_type:"анализ",norm:"12–125"});
const profile = {
  rec:[lab("Ферритин","2026-04-04","21"),lab("Контроль железа: ферритин 50, СРБ в норме","2026-10-08","50 / <2")],
  series:[{name:"Ферритин",unit:"мкг/л",pts:[["04.04.2026",21],["08.10.2026",50]]}],
};
const register = [measure("Ферритин","2026-10-08","50","нг/мл"),measure("Ferritin","2026-11-11","44","мкг/л"),
  measure("Ферритин","2026-11-22","990","мкг/л","another")];

test("дата из реестра видна в одной истории с карточкой и устаревшим рядом", () => {
  const rows = model.collect(profile,register,p);
  for (const q of ["Ферритин","феррутин","ferritin"]) {
    const [item] = model.catalog(rows,q).filter(x=>x.name==="Ферритин");
    assert.equal(item.last.d,"2026-11-11");
    assert.equal(item.rows.length,3);
    const [series] = model.comparable(item.rows);
    assert.deepEqual(series.points.map(x=>[x.d,x.v]),[["2026-04-04",21],["2026-10-08",50],["2026-11-11",44]]);
    assert.equal(item.rows.at(-1).index,0);
    assert.equal(item.rows[1].index,1);
  }
  assert.equal(model.collect(profile,register,p).filter(x=>x.n==="Ферритин").some(x=>x.v==="990"),false);
});

test("клинически разные формы и единицы сохраняют свои ряды", () => {
  const rows = model.collect({rec:[]},[
    measure("Билирубин общий","2026-01-01","1","мкмоль/л"),measure("Прямой билирубин","2026-01-01","2","мкмоль/л"),
    measure("Эозинофилы","2026-01-01","3","%"),measure("EOS#","2026-01-01","4","10^9/л"),
    measure("Т4 свободный","2026-01-01","5","пмоль/л"),measure("FT4","2026-02-01","6","ng/dL"),
    measure("Т4 общий","2026-01-01","7","пмоль/л"),measure("25-OH витамин D","2026-01-01","8","нг/мл"),
    measure("Витамин D","2026-02-01","9","нг/мл"),measure("Кальций ионизированный","2026-01-01","1","ммоль/л"),
    measure("Кальций общий","2026-01-01","2","ммоль/л"),measure("С-реактивный белок","2026-01-01","<2","мг/л"),
  ],p);
  const items = model.catalog(rows);
  for (const name of ["Билирубин общий","Билирубин прямой","Эозинофилы относительные","Эозинофилы абсолютные","Т4 общий","Кальций общий","Кальций ионизированный"])
    assert.ok(items.some(x=>x.name===name),name);
  assert.equal(model.comparable(items.find(x=>x.name==="Т4 свободный").rows).length,2);
  assert.equal(items.find(x=>x.name==="Витамин D (25-OH)").rows.length,2);
  assert.equal(model.comparable(items.find(x=>x.name==="С-реактивный белок").rows)[0].points.length,0);
});

test("единица подтверждается точным совпадением, а разные замеры за день сохраняются", () => {
  const d="2026-11-10";
  const rows=model.collect({rec:[lab("Ферритин",d,"2"),lab("Ферритин",d,"3"),lab("Ферритин",d,"6")]},[
    measure("Ferritin",d,"2","нг/мл"),measure("Ферритин",d,"2","мг/л"),measure("Ферритин",d,"3","мкг/л"),
  ],p);
  assert.equal(rows.filter(r=>r.v==="2").length,3);
  assert.equal(rows.find(r=>r.v==="3").u,"мкг/л");
  assert.equal(rows.find(r=>r.v==="6").u,"");
  assert.equal(model.comparable(rows).find(s=>!s.key).points.length,0);
});

test("план контроля учитывает последнюю сдачу и подтверждённое завершение курса", () => {
  const rows = model.collect(profile,register,p).filter(x=>x.n==="Ферритин");
  const f = follow.facts("Ферритин",rows,{
    meds:[{n:"Тотема",from:"2026-09-10",to:"2026-11-19",status:"Курс завершён"}],
    soon:[{what:"Сдать сывороточный ферритин",when:"08.10.2026"},
      {what:"Повторить анализ Ferritin",when:"через 4 недели после завершения курса"}],
  },{today:"2026-12-12"});
  assert.equal(f.last.d,"2026-11-11");
  assert.equal(f.inCourse.d,"2026-11-11");
  assert.equal(f.course.completed,true);
  assert.equal(f.next.from,"2026-12-17");
  assert.match(follow.lines(f,x=>x).join(" "),/Следующая сдача по плану 2026-12-17/);
});

test("плановая дата окончания, отменённый контроль и чужой курс не дают дату следующей сдачи", () => {
  const f = follow.facts("Ферритин",[],{
    meds:[{n:"Тотема",from:"2026-09-09",to:"2026-11-19"},{n:"Лекарство",monitor:"ТТГ",completed_on:"2026-10-13"}],
    soon:[{what:"Сдать ферритин",when:"через 4 недели после завершения курса"},
      {what:"Повторить анализ Ferritin",when:"2026-12-18",status:"dismissed"}],
  },{today:"2026-12-12"});
  assert.equal(f.course.confirmed,false);
  assert.equal(f.next,null);
  assert.match(follow.lines(f,x=>x).at(-1),/не указана/);
});
