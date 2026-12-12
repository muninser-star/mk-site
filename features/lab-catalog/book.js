const LC_GROUPS = [
  ["iron","Железо"],["blood","Общий анализ крови"],["inflam","Воспаление"],
  ["thyroid","Щитовидная железа"],["sugar","Глюкоза и обмен веществ"],["lipids","Липиды"],
  ["chem","Биохимия крови"],["vit","Витамины и микроэлементы"],["urine","Моча"],
  ["immun","Иммунитет и аллергия"],["other","Другие анализы"],
];
const LC_NOCAT = /\s+\/\s+|^Контроль железа:/i;
const LC_MODES = [["index","По показателям"],["days","По датам"],["studies","Исследования"]];
let lcMode = "index", lcKey = "", lcBackKey = "", lcGroupOpen = {};
let lcMemo = null;

function lcRows(person,profile) {
  const registry = window.__MEAS, entries = window.__entries, pending = window.__delPending;
  if (lcMemo?.person === person && lcMemo.registry === registry && lcMemo.entries === entries &&
      lcMemo.pendingCount === pending?.size && lcMemo.rec === profile.rec && lcMemo.series === profile.series)
    return lcMemo.rows;
  const rows = LabCatalog.collect(profile,registry,person,labName,(entries || []).filter(e => !pending?.has(e.id)));
  lcMemo = {person,registry,entries,pendingCount:pending?.size,rec:profile.rec,series:profile.series,rows};
  return rows;
}
function lcIndex() {
  return LabCatalog.catalog(lcRows(cur,DATA[cur]).filter(r => !LC_NOCAT.test(r.n)));
}
function lcSearchMeasurements(person) {
  const catalog = lcRows(person,DATA[person]).filter(r=>r.v && !LC_NOCAT.test(r.n));
  const keys = new Set(catalog.map(r=>LabCatalog.labelKey(r.n)));
  const other = measRows(person).filter(r=>!keys.has(LabCatalog.labelKey(labName(r.n,r.u))));
  return [...catalog.map(r=>({d:r.d,n:r.n,v:r.v,u:r.u,norm:r.ref})),...other];
}
function lcValue(r) {
  const pure = /^[<>≤≥]?\s*-?\d+(?:[.,]\d+)?$/.test(String(r.v));
  return r.v ? [pure ? String(r.v).replace(".",",") : r.v,r.u].filter(Boolean).join(" ") : "Бланк";
}
function lcSearchTop() {
  return `<div class="lc-tools"><input id="lcSearch" type="search" aria-label="Найти анализ" placeholder="Найти анализ" value="${esc(LABF.q)}">
    <div class="lc-modes" role="group" aria-label="Вид списка">${LC_MODES.map(([key,label]) =>
      `<button type="button" aria-pressed="${lcMode===key}" data-lc-mode="${key}">${label}</button>`).join("")}</div></div>`;
}
function lcIsDeviation(row) {
  if (/^(?:bad|warn|выше|ниже|вне нормы|пограничный)$/i.test(row.status || "")) return true;
  return ["выше","ниже"].includes(flagByNorm(row.v,row.ref));
}
function lcMatchesSystem(item) {
  if (!sysFilter) return true;
  return item.rows.some(r => {
    const source = r.index == null ? null : DATA[cur].rec[r.index];
    const system = source?.sys || r.system || labSysFor(r.n,{});
    return system === sysFilter || (source && matches(source));
  });
}
function lcCatalogHtml() {
  const q = LABF.q.trim(), raw = lcIndex();
  if (lcKey) {
    const item = raw.find(x => x.key === lcKey);
    if (item) return lcItemHtml(item);
    lcKey = "";
  }
  const visible = raw.filter(item => LabCatalog.search(item.name,item.aliases,q) &&
    lcMatchesSystem(item) && (!LABF.only || lcIsDeviation(item.last)));
  const byGroup = new Map(LC_GROUPS.map(([key]) => [key,[]]));
  for (const item of visible) byGroup.get(item.group).push(item);
  if (!visible.length && window.__measLoading && !window.__MEAS)
    return '<p class="lc-empty muted" role="status">Загружаем результаты…</p>';
  if (!visible.length) {
    const text = q ? "Анализ не найден" : LABF.only || sysFilter ? "По этим фильтрам анализов нет" : "Результатов пока нет";
    return `<p class="lc-empty muted" role="status">${text}</p>`;
  }
  const defaultGroup = LC_GROUPS.find(([key]) => byGroup.get(key).length)?.[0];
  return `<div class="lc-index">${LC_GROUPS.map(([key,label]) => {
    const list = byGroup.get(key);
    if (!list.length) return "";
    const open = !!q || (lcGroupOpen[key] ?? key === defaultGroup);
    return `<details class="lc-group" data-lc-group="${key}"${open ? " open" : ""}><summary>${label}<span>${list.length}</span></summary>
      ${list.map(item => `<button class="lc-row" type="button" data-lc-item="${esc(item.key)}">
        <span class="lc-name">${esc(item.name)}</span><span class="lc-reading"><b>${esc(lcValue(item.last))}</b><time datetime="${item.last.d}">${ru(item.last.d)}</time></span>
        <span class="lc-arrow" aria-hidden="true">›</span></button>`).join("")}</details>`;
  }).join("")}</div>`;
}
function lcChart(item,series) {
  if (series.points.length < 2) return "";
  const value = point => [ru(point.d),point.v,{iso:point.d,unit:point.row.u,norm:point.row.ref,rec:point.row.index ?? -1,ownRef:true}];
  const ranges = series.points.map(p => normRange(p.row.ref));
  const first = ranges[0];
  const shared = first && ranges.every(r => r && r.lo === first.lo && r.hi === first.hi && r.upper === first.upper);
  return chart({name:item.name,unit:series.unit,pts:series.points.map(value),nosum:true,measurement:true,
    lo:shared && !first.upper ? first.lo : null,hi:shared ? first.hi : null});
}
function lcHistory(item,series,label) {
  return `<section class="lc-history"><h4>${esc(label)}</h4>${lcChart(item,series)}
    <div class="lc-results">${series.rows.map(r => {
      const source = r.index == null ? null : DATA[cur].rec[r.index];
      const alt = r.raw && r.raw !== item.name ? r.raw : "";
      const content = `<span><time datetime="${r.d}">${ru(r.d)}</time>${alt ? `<small>${esc(alt)}</small>` : ""}</span>
        <span class="lc-reading"><b>${esc(lcValue(r))}</b>${r.ref ? `<small>${esc(r.ref)}</small>` : ""}</span>`;
      return source ? `<button class="lc-result" type="button" data-rec="${r.index}">${content}<span class="lc-arrow" aria-hidden="true">›</span></button>`
        : `<div class="lc-result">${content}<span></span></div>`;
    }).join("")}</div></section>`;
}
function lcItemHtml(item) {
  const profile = DATA[cur];
  const series = LabCatalog.comparable(item.rows);
  const F = LabFollowUp.facts(item.name,item.rows,profile,{today:localDay(),
    entries:(window.__entries || []).filter(e => e.person === cur && !window.__delPending?.has(e.id)),
    stateFor:label => taskState(cur,label)?.s || ""});
  const followUp = LabFollowUp.lines(F,ru).slice(F.last ? 1 : 0);
  const details = followUp.map(line => `<p>${esc(line)}</p>`).join("");
  return `<article class="lc-item">
    <button type="button" class="linkbtn lc-back" data-lc-back="1">‹ К списку анализов</button>
    <h3 tabindex="-1">${esc(item.name)}</h3>
    <div class="lc-last"><span>Последняя сдача <time datetime="${item.last.d}">${ru(item.last.d)}</time></span><b>${esc(lcValue(item.last))}</b></div>
    ${item.rows.some(r=>r.v) ? `<details class="lc-follow"><summary>Когда сдавать снова</summary>${details}
      <button type="button" class="linkbtn" data-lc-ask="${esc(item.name)}">Спросить медкнижку</button></details>` : ""}
    ${series.map(s => lcHistory(item,s,series.length > 1 ? s.unit || "Записи без единицы" : "История результатов")).join("")}
  </article>`;
}
function lcChronologyRows() {
  const d = DATA[cur];
  const q = LABF.q.trim();
  const linked = d.rec.filter(r => r.t === "lab");
  const additions = lcRows(cur,d).filter(r => ["register","entry"].includes(r.source) &&
    (r.index == null || LabCatalog.labelKey(labName(d.rec[r.index]?.title,r.u)) !== LabCatalog.labelKey(r.n)))
    .map(r => ({t:"lab",title:r.n,raw:r.raw,d:r.d,v:r.v,n:r.ref,unit:r.u,
      st:lcIsDeviation(r) ? "bad" : "",sys:labSysFor(r.n,{}) || r.system || null,lcKey:LabCatalog.labelKey(r.n)}));
  const rows = [...linked,...additions].filter(r => q ? labQHit(r,q) : matches(r));
  rows.sort((a,b) => b.d.localeCompare(a.d));
  return q ? rows : labFilterApply(rows,LABF);
}
function lcBodyHtml() {
  if (lcMode === "index") {
    const active = labFilterSummary(LABF,sysFilter ? sysName(sysFilter) : "");
    const error = window.__labRegisterError ? '<p class="lc-empty muted" role="status">Реестр анализов недоступен. <button type="button" class="linkbtn" data-lc-retry="1">Повторить</button></p>' : "";
    return error + (active && !lcKey ? `<div class="labact"><span>${esc(active)}</span><button type="button" class="linkbtn" data-labreset="1">Сбросить</button></div>` : "") + lcCatalogHtml();
  }
  return labChronologyHtml();
}

function lcSeriesForRecord(profile,record) {
  const index = profile.rec.indexOf(record);
  const row = lcRows(cur,profile).find(x => x.index === index &&
    LabCatalog.labelKey(x.n) === LabCatalog.labelKey(labName(record.title,x.u)));
  const items = lcRows(cur,profile);
  if (!row) return null;
  const unitId = LabCatalog.unit(row.u);
  const rows = items.filter(x => LabCatalog.labelKey(x.n) === LabCatalog.labelKey(row.n) && LabCatalog.unit(x.u) === unitId);
  const series = LabCatalog.comparable(rows)[0];
  if (!series) return null;
  return {name:row.n,unit:series.unit,rows:rows.map(x => ({...x,norm:x.ref})),dyn:series.points,nosum:true};
}
document.addEventListener("input", e => {
  if (e.target.id !== "lcSearch") return;
  LABF.q = e.target.value;
  lcKey = "";
  LABF.dates = 3;
  labBodyPaint();
});
document.addEventListener("toggle",e => {
  const key = e.target.dataset?.lcGroup;
  if (key && e.target.isConnected && !LABF.q.trim()) lcGroupOpen[key] = e.target.open;
},true);
document.addEventListener("click", e => {
  const c = e.target.closest?.("[data-lc-mode],[data-lc-item],[data-lc-back],[data-lc-ask],[data-lc-date-item],[data-lc-retry]");
  if (!c) return;
  if (c.dataset.lcRetry) {
    window.__MEAS = undefined;
    window.__labRegisterError = false;
    measLoad();
    labBodyPaint();
  } else if (c.dataset.lcMode) {
    lcMode = c.dataset.lcMode;
    lcKey = "";
    document.querySelectorAll("[data-lc-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b===c)));
    labBodyPaint();
  } else if (c.dataset.lcItem || c.dataset.lcDateItem) {
    if (c.dataset.lcDateItem) {
      lcMode = "index";
      document.querySelectorAll("[data-lc-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lcMode==="index")));
    }
    lcKey = lcBackKey = c.dataset.lcItem || c.dataset.lcDateItem;
    labBodyPaint();
    document.querySelector(".lc-item h3")?.focus({preventScroll:true});
  } else if (c.dataset.lcBack) {
    lcKey = "";
    labBodyPaint();
    Array.from(document.querySelectorAll("[data-lc-item]")).find(b=>b.dataset.lcItem===lcBackKey)?.focus();
  } else {
    askPrefill = "Когда сдавать следующий анализ: " + c.dataset.lcAsk + "?";
    goTab("ask");
    render();
  }
});
