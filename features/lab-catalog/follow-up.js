"use strict";

const LabFollowUp = (() => {
  const {normalize,iso,known,search}=LabCatalog;
  const timing = text => /когда|следующ|очередн|через сколько|срок/.test(normalize(text))
    && /сда[чвт]|анализ|повтор|контрол|провер/.test(normalize(text));
  function mentions(text, name) {
    const words = normalize(text).split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
    const target = normalize(name);
    if (known(name) === "Ферритин") return words.some(w => /^(?:ферр[иу]тин[ауеом]*|ferritin)$/.test(w));
    return words.some(w => known(w) && known(w) === known(name)) ||
      normalize(text).includes(target) || words.some(w => w.length >= 5 && search(name,[],w) && target.startsWith(w));
  }

  function add(date,n,unit) {
    const d = new Date(date+"T00:00:00Z");
    if (unit.startsWith("месяц")) {
      const day = d.getUTCDate();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth()+n);
      const monthEnd = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
      d.setUTCDate(Math.min(day,monthEnd));
    } else {
      d.setUTCDate(d.getUTCDate()+n*(unit.startsWith("недел") ? 7 : 1));
    }
    return d.toISOString().slice(0,10);
  }

  function courseFor(name, profile, entries, today, selectedCourse) {
    const matches = m => {
      const labels = [m.monitor,m.indicator,m.data?.monitor,m.data?.indicator].flat().filter(Boolean);
      return labels.some(x => mentions(x,name)) ||
        (known(name) === "Ферритин" && /тотема|мальтофер|феррум лек|сорбифер|железа (?:глюконат|сульфат|фумарат)|пероральн\S* желез/.test(normalize(m.n)));
    };
    const meds = [...(profile.meds || []),...(profile.medsOff || []).filter(m => m && typeof m === "object"),
      ...entries.filter(e => e.kind === "med" && ["saved","transferred"].includes(e.status)).map(e => ({
        n:e.data?.title || e.data?.n, data:e.data,
      }))].filter(m => m.n && matches(m));
    if (selectedCourse) {
      const match = meds.filter(m => normalize(m.n).includes(normalize(selectedCourse)));
      if (match.length) meds.splice(0,meds.length,...match);
    }
    const byStart = (a,b) => (b.start || b.d).localeCompare(a.start || a.d) || b.d.localeCompare(a.d);
    const rows = meds.map(m => {
      const x = m.data || {}, explicit = normalize(x.status || m.status || "");
      const completed = /^(?:завершен[оа]?|закончили|закончен[оа]?|курс завершен|курс закончен|completed|finished)$/.test(explicit);
      const end = iso(x.completed_on || m.completed_on || x.finished_on || m.finished_on || (completed ? x.to || m.to || x.d : ""));
      const stop = iso(m.stopped || x.stopped);
      return {name:m.n, start:iso(m.from || x.from), d:end || stop, completed:!!end, confirmed:!!((end || stop) && (end || stop) <= today)};
    }).sort(byStart);
    if (!rows.length) return null;
    const top = rows[0];
    return top.confirmed ? top : {name:top.name,start:top.start,d:"",completed:false,confirmed:false};
  }

  function planDate(plan, last, course) {
    const direct = iso(plan.date);
    const interval = /через\s+(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?\s*(дн\S*|день|недел\S*|месяц\S*)\s+после\s+(?:(?:окончания|завершения|отмены)\s+(?:курса|приема)|(?:последней\s+)?(?:сдачи|анализа)|(?:контроля|забора))(?:\s+(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2}))?/i.exec(plan.interval);
    const explicitAnchor = iso(interval?.[4]);
    const therapy = /после\s+(?:окончания|завершения|отмены)/.test(interval?.[0] || "");
    const anchor = explicitAnchor || (therapy ? course?.d : last?.d);
    if (anchor && !therapy && explicitAnchor && last?.d > anchor) return null;
    if (direct) return {from:direct,to:direct,anchor:explicitAnchor || "",basedOn:plan.label};
    if (!interval || !anchor || +interval[1] < 1 || (interval[2] && +interval[2] < +interval[1])) return null;
    return {from:add(anchor,+interval[1],interval[3]),to:add(anchor,+(interval[2] || interval[1]),interval[3]),anchor,basedOn:plan.label};
  }

  function facts(name, rows, profile, options) {
    const {today,entries = [],stateFor = () => "",selectedCourse} = options;
    if (!iso(today)) throw new Error("Missing date for follow-up");
    const last = rows.find(r => r.d <= today && r.v) || null;
    const course = courseFor(name,profile,entries,today,selectedCourse);
    const inCourse = course?.start && course.confirmed ? rows.find(r => r.v && r.d >= course.start && r.d <= course.d) || null : null;
    const relevant = x => mentions(x,name) && /сда[чвт]|пересда|контрол|повтор|анализ|провер/.test(normalize(x));
    const ignored = /^(?:done|dismissed|cancelled|deleted|completed|выполнено|отменено)$/i;
    const list = [];
    function include(label,date,notes,status) {
      if (!relevant(label) || ignored.test(status || "") || ignored.test(stateFor(label))) return;
      const item = planDate({label,date,interval:normalize([date,label,notes].filter(Boolean).join(" "))},last,course);
      if (item && !(last?.d >= item.from && item.from <= today)) list.push(item);
    }
    for (const x of profile.soon || []) include(x.what,x.when,x.why,x.status);
    for (const x of profile.attention || []) include(x.t,x.due,x.w,x.status);
    for (const e of entries) if (e.kind === "task" && ["saved","transferred"].includes(e.status)) {
      const x = e.data || {};
      include(x.what || x.title,x.d || x.term,x.due_why,x.status);
    }
    const next = list.filter(x => x.to >= today).sort((a,b) => a.from.localeCompare(b.from))[0] || null;
    const overdue = next ? null : list.sort((a,b) => b.to.localeCompare(a.to))[0] || null;
    return {name,last,course,inCourse,next,overdue};
  }

  function lines(f, date) {
    const day = x => date(x);
    const value = r => [String(r.v).replace(/^(\d+)[.](\d+)$/,"$1,$2"),r.u].filter(Boolean).join(" ");
    const out = [];
    if (f.last) out.push(`Последняя сдача ${day(f.last.d)} · ${value(f.last)}`);
    else out.push("В карте пока нет результата с датой сдачи.");
    if (f.course?.confirmed) {
      out.push(`${f.course.completed ? "Курс завершён" : "Приём прекращён"} ${day(f.course.d)} · ${f.course.name}`);
      if (f.inCourse && f.inCourse.d !== f.last?.d)
        out.push(`Последняя сдача во время курса ${day(f.inCourse.d)} · ${value(f.inCourse)}`);
    } else if (f.course) out.push("Дата фактического завершения курса в карте не подтверждена.");
    if (f.next) out.push(`Следующая сдача по плану ${day(f.next.from)}${f.next.to !== f.next.from ? " – " + day(f.next.to) : ""}`);
    else if (f.overdue) {
      out.push(`Срок по плану прошёл ${day(f.overdue.to)}. Новая дата в карте не указана.`);
    } else out.push("Дата следующей сдачи в плане не указана.");
    return out;
  }

  return {timing,mentions,facts,lines};
})();

if (typeof module !== "undefined") module.exports = LabFollowUp;
