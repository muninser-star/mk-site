const labPersonForms = {
  denis:/^денис(?:а|у|ом|е)?$/i, anya:/^(?:аня|ане|аню|ани|аней)$/i,
  dima:/^(?:дима|диме|диму|димы|димой)$/i, danya:/^(?:даня|дане|даню|дани|даней)$/i,
};

async function askLabSchedule(question, prior, selectedPerson) {
  if (!LabFollowUp.timing(question)) return null;
  const terms = LabCatalog.normalize(question).match(/[\p{L}]+/gu) || [];
  const explicit = Object.entries(labPersonForms).filter(([,form]) => terms.some(word => form.test(word)));
  const personId = explicit.length === 1 ? explicit[0][0] : selectedPerson;
  const scope = [question,prior].filter(Boolean).join(" ");
  if (explicit.length > 1 || !personId) {
    return {answer:"Выберите профиль человека и задайте вопрос о следующей сдаче.",sources:[]};
  }
  const [book,register,state,entries] = await Promise.all([
    api("medbook"),api("measurements"),api("task_state_list"),api("entry_list",{},true,"entries"),
  ]);
  if (!book.data?.[personId]) return {answer:"Профиль недоступен. Выберите человека из своей медкнижки.",sources:[]};
  const profile = book.data[personId], personEntries = (entries.rows || []).filter(r => r.person === personId);
  const rows = LabCatalog.collect(profile,register.measurements,personId,undefined,personEntries);
  const index = LabCatalog.catalog(rows.filter(r => !/\s+\/\s+|^Контроль железа:/i.test(r.n)));
  const names = index.filter(x => LabFollowUp.mentions(question,x.name));
  const candidates = names.length ? names : index.filter(x => LabFollowUp.mentions(scope,x.name));
  if (!candidates.length && LabFollowUp.mentions(scope,"Ферритин")) candidates.push({name:"Ферритин",rows:[]});
  // A qualifier in a full name takes precedence over a shorter matching label.
  const longest = candidates.filter(x => !candidates.some(y => x !== y &&
    LabCatalog.normalize(y.name).includes(LabCatalog.normalize(x.name)) &&
    LabCatalog.normalize(y.name).length > LabCatalog.normalize(x.name).length));
  const item = longest.length === 1 ? longest[0] : null;
  if (!item) return {answer:longest.length
    ? "Уточните один показатель. В вопросе нашлись " + longest.map(x=>x.name).join(", ") + "."
    : "Укажите название показателя, чтобы сверить его результаты и срок в плане.",sources:[]};

  const states = (state.rows || []).filter(r => r.person === personId);
  const today = new Date(Date.now() - new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  const result = LabFollowUp.facts(item.name,item.rows,profile,{today,entries:personEntries,
    stateFor:label => states.find(r=>r.task_key === LabCatalog.normalize(label).slice(0,120))?.status || ""});
  const sources = [];
  function source(title,kind,content) {
    sources.push({title,kind,person:personId,content:"Запись медкнижки\n"+content,n:sources.length+1});
    return " ["+sources.length+"]";
  }
  const lines = LabFollowUp.lines(result,ru);
  if (result.last) lines[0] += source("Результаты анализов","lab_series",item.name+" · "+ru(result.last.d));
  if (result.course?.confirmed) lines[1] += source("Курс лечения","med",result.course.name+" · "+ru(result.course.d));
  const plan = result.next || result.overdue;
  if (plan) lines[lines.length-1] += source("План контроля","task",plan.basedOn);
  return {answer:`**${item.name} · ${NAME[personId]}**\n\n${lines.join("\n\n")}`,sources,person:personId};
}
