"use strict";

const LabCatalog = (() => {
  const aliases = new Map();
  const names = new Map();
  const groups = new Map();
  const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase().replace(/ё/g, "е")
    .replace(/[–—−]/g, "-").replace(/\s+/g, " ").trim();
  const labelKey = value => normalize(value).replace(/[()[\],:]+/g, " ").replace(/\s+/g, " ").trim();
  function define(group, label, variants = []) {
    const key = labelKey(label);
    const all = [label, ...variants];
    groups.set(key, group);
    names.set(key, all);
    for (const name of all) aliases.set(labelKey(name), label);
  }
  define("iron", "Ферритин", ["Ferritin", "феррутин", "Ферритина", "Сывороточный ферритин", "Ферритин (Ferritin)"]);
  define("iron", "Железо сыворотки", ["Железо", "Железо сывороточное", "Сывороточное железо", "Serum iron"]);
  define("iron", "Трансферрин", ["Transferrin"]);
  define("iron", "ОЖСС", ["Общая железосвязывающая способность", "TIBC"]);
  define("iron", "НЖСС", ["НЖСС (ненасыщенная железосвязывающая способность)", "Ненасыщенная железосвязывающая способность", "UIBC"]);
  define("iron", "Насыщение трансферрина", ["Насыщение", "Коэффициент насыщения трансферрина", "TSAT"]);
  define("thyroid", "ТТГ", ["TSH", "Тиреотропный гормон", "Тиротропин", "Thyrotropin", "Thyroid stimulating hormone"]);
  define("thyroid", "Т4 свободный", ["Свободный Т4", "Тироксин свободный", "Свободный тироксин", "FT4", "Free T4"]);
  define("thyroid", "Т4 общий", ["Общий Т4", "Общий тироксин", "Тироксин общий", "Total T4"]);
  define("thyroid", "Т3 свободный", ["Свободный Т3", "Свободный трийодтиронин", "FT3", "Free T3"]);
  define("thyroid", "Т3 общий", ["Общий Т3", "Общий трийодтиронин", "Total T3"]);
  define("thyroid", "Антитела к ТПО", ["Анти-ТПО", "АТ-ТПО", "Anti-TPO", "Антитела к тиреопероксидазе"]);
  define("blood", "Общий анализ крови", ["Клинический анализ крови", "ОАК", "CBC", "Клинический анализ крови с лейкоформулой и СОЭ", "ОАК с лейкоформулой"]);
  define("blood", "Лейкоцитарная формула", ["Лейкоформула", "Лейкоцитарная формула (дифференциальный подсчёт)"]);
  define("blood", "Гемоглобин", ["Hb", "HGB", "Гемоглобин (Hb)", "Гемоглобин (HGB)"]);
  define("blood", "Гематокрит", ["HCT", "HCT (гематокрит)", "Гематокрит (HCT)"]);
  define("blood", "Эритроциты", ["RBC", "Эритроциты (RBC)"]);
  define("blood", "Лейкоциты", ["WBC", "Лейкоциты (WBC)"]);
  define("blood", "Тромбоциты", ["PLT", "Тромбоциты (PLT)"]);
  define("blood", "СОЭ", ["Скорость оседания эритроцитов", "ESR", "СОЭ (ESR)"]);
  define("blood", "MCV", ["Средний объём эритроцита", "Средний объем эритроцита (MCV)"]);
  define("blood", "MCH", ["МСН", "Среднее содержание гемоглобина в эритроците"]);
  define("blood", "MCHC", ["МСНС", "Средняя концентрация гемоглобина в эритроците"]);
  define("blood", "Средний объём тромбоцитов (MPV)", ["MPV", "Средний объём тромбоцитов"]);
  define("blood", "Ширина распределения тромбоцитов (PDW)", ["PDW", "Ширина распределения тромбоцитов"]);
  define("blood", "Тромбокрит (PCT)", ["Тромбокрит"]);
  define("blood", "Фракция незрелых ретикулоцитов (IRF)", ["IRF", "Фракция незрелых ретикулоцитов"]);
  define("inflam", "С-реактивный белок", ["СРБ", "CRP", "С-реактивный белок (СРБ)", "С-реактивный белок (CRP)"]);
  define("sugar", "Гликированный гемоглобин", ["Гликированный гемоглобин (HbA1c)", "HbA1c", "Гликозилированный гемоглобин"]);
  define("sugar", "Глюкоза натощак", ["Глюкоза крови натощак", "Глюкоза плазмы натощак", "Fasting glucose"]);
  define("sugar", "Глюкоза", ["Глюкоза крови", "Glucose"]);
  define("sugar", "ПГТТ через 2 часа", ["ПГТТ через 2 ч", "ПГТТ через 2 ч (городская лаборатория)", "ПГТТ через 2 ч (HELIX)"]);
  define("lipids", "Липидный профиль", ["Липидограмма"]);
  define("lipids", "Холестерин общий", ["Общий холестерин", "Холестерин", "Total cholesterol"]);
  define("lipids", "ЛПНП", ["LDL", "Холестерин ЛПНП", "Липопротеины низкой плотности", "ЛПНП (LDL)"]);
  define("lipids", "ЛПВП", ["HDL", "Холестерин ЛПВП", "Липопротеины высокой плотности", "ЛПВП (HDL)"]);
  define("lipids", "Триглицериды", ["Triglycerides"]);
  define("chem", "АЛТ", ["АлАТ", "ALT", "Аланинаминотрансфераза", "АЛТ (ALT)"]);
  define("chem", "АСТ", ["АсАТ", "AST", "Аспартатаминотрансфераза", "АСТ (AST)"]);
  define("chem", "ГГТ", ["ГГТП", "Гамма-ГТ", "GGT", "Гамма-глутамилтрансфераза"]);
  define("chem", "Билирубин общий", ["Общий билирубин", "Total bilirubin"]);
  define("chem", "Билирубин прямой", ["Прямой билирубин", "Direct bilirubin"]);
  define("chem", "Билирубин непрямой", ["Непрямой билирубин", "Indirect bilirubin"]);
  define("chem", "Общий белок", ["Белок общий", "Total protein"]);
  define("chem", "Биохимический анализ крови", ["Биохимия", "Биохимия (в стационаре)", "Биохимия: печень, глюкоза, креатинин"]);
  define("urine", "Общий анализ мочи", ["ОАМ", "Клинический анализ мочи"]);
  define("vit", "Витамин D (25-OH)", ["Витамин D", "25(OH)D", "25(OH) витамин D", "25-OH витамин D", "25-ОН витамин D", "Витамин D (25-ОН)", "25-гидроксивитамин D"]);
  define("vit", "Витамин B12", ["Витамин В12", "B12", "В12", "Кобаламин"]);
  define("vit", "Фолиевая кислота", ["Витамин B9", "Витамин В9", "Фолиевая кислота (B9)", "Фолат"]);
  define("vit", "Цинк", ["Цинк (Zn)", "Zn"]);
  define("vit", "Селен", ["Селен (Se)", "Se"]);
  define("immun", "Общий IgA", ["IgA общий", "Иммуноглобулин A общий", "Иммуноглобулин А общий"]);
  define("immun", "Общий IgE", ["IgE общий", "Иммуноглобулин E общий", "Иммуноглобулин Е общий"]);
  define("immun", "Антитела к тканевой трансглутаминазе IgA", ["Анти-тТГ IgA", "tTG IgA"]);
  define("other", "Соскоб на энтеробиоз (острицы)", ["Соскоб на острицы", "Соскоб на острицы (третий раз)", "Соскоб на энтеробиоз"]);
  define("other", "Кал на гельминты", ["Яйца гельминтов", "Кал на яйца глист"]);

  function known(name) {
    const key = labelKey(name);
    if (aliases.has(key)) return aliases.get(key);
    if (/^(?:общий анализ крови|оак) (?:в стационаре|\d+(?:[,.]\d+)? (?:месяц\S*|недел\S*))$/.test(key))
      return "Общий анализ крови";
    if (/^(?:(?:исследование|определение|измерение|анализ) )?(?:(?:уровень|уровня|концентрация|концентрации|содержание|содержания|на) )?(?:(?:сывороточный|сывороточного|serum|plasma) )?(?:ферр[иу]тина?|ferritin)(?: (?:в )?(?:крови|кровь|сыворотк[ае](?: крови)?|плазм[ае](?: крови)?|сывороточный|ferritin|ферритин))*$/.test(key))
      return "Ферритин";
    if (/^(?:(?:исследование|определение|анализ) )?(?:(?:уровень|уровня) )?(?:ттг|tsh|тиреотропный гормон|тиреотропного гормона|тиротропин|thyrotropin|thyroid stimulating hormone)(?: (?:ттг|tsh|тиреотропный гормон|thyroid stimulating hormone|thyrotropin|в крови|в сыворотке крови))*$/.test(key))
      return "ТТГ";
    return "";
  }

  function unit(value) {
    const u = normalize(value).replace(/\s+/g, "").replace(/μ/g, "µ");
    if (/^(?:мкг|[uµ]g)\/[lл]$|^(?:нг|ng)\/(?:мл|ml)$/.test(u)) return "µg/l";
    if (/^(?:мед|ме?д|мме|m(iu|u))\/[lл]$|^(?:мкме|мкед|[uµ]iu|[uµ]u)\/(?:мл|ml)$/.test(u)) return "miu/l";
    if (/^(?:[xх×*]?10(?:\^|\*)?3\/(?:u|µ|мк)[lл]|[xх×*]?10\^?9\/[lл]|тыс\.?\/(?:мкл|[uµ]l))$/.test(u)) return "10^9/l";
    if (/^(?:[xх×*]?10(?:\^|\*)?6\/(?:u|µ|мк)[lл]|[xх×*]?10\^?12\/[lл]|млн\.?\/(?:мкл|[uµ]l))$/.test(u)) return "10^12/l";
    if (/^(?:фл|fl|мкм3|[uµ]m3)$/.test(u)) return "fl";
    if (/^(?:пг|pg)$/.test(u)) return "pg";
    if (/^(?:г|g)\/[lл]$/.test(u)) return "g/l";
    if (/^(?:f\/[lл]|[lл]\/[lл])$/.test(u)) return "l/l";
    if (/^(?:ммоль|mmol)\/[lл]$/.test(u)) return "mmol/l";
    if (/^(?:мкмоль|[uµ]mol)\/[lл]$/.test(u)) return "µmol/l";
    if (/^(?:пмоль|pmol)\/[lл]$/.test(u)) return "pmol/l";
    if (/^(?:мг|mg)\/[lл]$/.test(u)) return "mg/l";
    return u;
  }

  function cell(name, rawUnit) {
    const n = normalize(name), u = unit(rawUnit);
    if (/палочкоядер|микроскоп|ручн/.test(n)) return "";
    const match = /^(моноциты|базофилы|эозинофилы|ретикулоциты|незрелые гранулоциты|нормобласты|mon(?:o)?|bas(?:o)?|eos|ret(?:ic)?|ig|nrbc)(?:\s*\((?:%|#|abs)\)|\s*(%|#|относительные|абсолютные|abs))?$/.exec(n);
    if (!match) return "";
    const raw = match[1];
    const label = ({mon:"Моноциты",mono:"Моноциты",bas:"Базофилы",baso:"Базофилы",eos:"Эозинофилы",
      ret:"Ретикулоциты",retic:"Ретикулоциты",ig:"Незрелые гранулоциты",nrbc:"Нормобласты"})[raw] || raw[0].toUpperCase()+raw.slice(1);
    const relative = /%|относительные/.test(n), absolute = /#|абсолютные|\babs\b/.test(n);
    if ((relative && u === "10^9/l") || (absolute && u === "%")) return "";
    if (relative || u === "%") return label + " относительные";
    if (absolute || u === "10^9/l") return label + " абсолютные";
    return label;
  }

  const title = (name, u, fallback = x => x) => known(name) || cell(name,u) || fallback(String(name ?? "").trim(),u);
  const knownAliases = name => names.get(labelKey(name)) || [];
  const groupOf = (name, system) => groups.get(labelKey(name)) ||
    ({blood:"blood",thyro:"thyroid",liver:"chem",kidney:"chem",uro:"urine",vit:"vit",endo:"sugar",allergy:"immun",allerg:"immun",immun:"immun",gi:"other"})[system] ||
    (/^(?:нейтрофил|лимфоцит|моноцит|эозинофил|базофил|ретикулоцит|нормобласт|незрелые гранулоциты|rdw)/i.test(name) ? "blood" : "other");
  const iso = value => {
    const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(value ?? "").trim());
    const s = m ? [m[3],m[2],m[1]].join("-") : String(value ?? "");
    const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + "T00:00:00Z") : null;
    return d && Number.isFinite(+d) && d.toISOString().slice(0,10) === s ? s : "";
  };
  const decimal = value => {
    const s = String(value ?? "").trim().replace(/−/g,"-").replace(",",".");
    return /^-?\d+(?:\.\d+)?$/.test(s) && Number.isFinite(+s) ? +s : null;
  };
  function result(text, explicitUnit = "") {
    const value = String(text ?? "").trim();
    const m = /^([<>≤≥]?\s*[−-]?\d+(?:[.,]\d+)?)(?:\s*(.*))$/.exec(value);
    const u = m?.[2].trim() || "";
    const validSuffix = !u || /^(?:(?:[хx×*]?10|[а-яa-zµμ%‰])[^;·]*|%)$/iu.test(u) && !/\d\s*\/\s*\d|\b(?:норма|normal)\b/i.test(u);
    return {
      v: m && validSuffix ? m[1].trim() : value,
      u: explicitUnit || (m && validSuffix ? u : ""),
    };
  }
  function sameValue(value) {
    const n = decimal(value);
    return n === null ? normalize(value).replace(/([<>≤≥])\s+/g, "$1").replace(/,(?=\d)/g,".") : n;
  }

  function collect(profile, register, person, fallback, entries = []) {
    const rows = [], dateRecords = new Map();
    function add(name, date, value, units, meta) {
      const d = iso(date), n = title(name, units, fallback);
      if (!d || !n) return;
      rows.push({ n, d, v:value, u:String(units || ""), raw:name, ...meta });
    }
    for (const [index,r] of (profile.rec || []).entries()) {
      if (r.t !== "lab") continue;
      const p = result(r.v, r.unit);
      add(r.title,r.d,p.v,p.u,{ref:r.n || "", system:r.sys, status:r.st, index, raw:r.raw || r.title, source:"card", priority:r.entry ? 4 : 2});
      const day = dateRecords.get(r.d) || [];
      day.push([r,index]);
      dateRecords.set(r.d,day);
    }
    for (const r of register || []) {
      if (r.person !== person || !["анализ","lab"].includes(normalize(r.m_type))) continue;
      const p = result(r.value_text || r.value_num, r.unit);
      // The registry has a few historical non-laboratory readings marked as analyses.
      if (/^(?:вес|рост|окружность головы|qtc|чсс по экг|фракция выброса|внутриглазное давление|рефракция|открытое овальное окно|межпредсердное сообщение|глубина передних рогов|доминантный узел миомы|объем матки)(?:\b|\s|[,([^а-я]|$)/iu.test(normalize(r.indicator))) continue;
      add(r.indicator,r.m_date,p.v,p.u,{ref:r.norm || "",system:r.system,status:r.status,source:"register",priority:3});
    }
    for (const r of profile.series || []) {
      const n = title(r.name,r.unit,fallback);
      if (!groups.has(labelKey(n)) && !rows.some(x => labelKey(x.n) === labelKey(n))) continue;
      for (const p of r.pts || [])
        add(r.name,p[0],String(p[1] ?? ""),r.unit,{ref:"",system:r.sys,source:"series",priority:1});
    }
    for (const e of entries || []) {
      if (e.person !== person || e.kind !== "lab" || !["saved","transferred"].includes(e.status)) continue;
      for (const r of e.data?.items || []) {
        const p = result(r.value,r.unit);
        add(r.raw || r.name,e.data?.d || String(e.created_at || "").slice(0,10),p.v,p.u,
          {ref:r.norm || "",system:e.data?.sys,status:r.flag,source:"entry",priority:4});
      }
    }

    const compatible = new Map();
    const matchKey = r => JSON.stringify([labelKey(r.n),r.d,sameValue(r.v)]);
    for (const r of rows) {
      if (!r.u || !r.v) continue;
      const key = matchKey(r);
      if (!compatible.has(key)) compatible.set(key,new Map());
      compatible.get(key).set(unit(r.u),r.u);
    }
    const unique = new Map();
    for (const r of rows.sort((a,b) => b.priority-a.priority)) {
      const match = matchKey(r), options = compatible.get(match);
      if (!r.u && options?.size === 1) r.u = options.values().next().value;
      const key = JSON.stringify([match,unit(r.u)]);
      const found = unique.get(key);
      if (found) {
        if (!found.ref) found.ref = r.ref;
        if (!found.system) found.system = r.system;
        if (found.index == null) found.index = r.index;
        found.aliases.add(r.raw);
      } else {
        const panel = (dateRecords.get(r.d) || []).find(([rec]) =>
          /[:/]/.test(rec.title) && !known(rec.title) &&
          normalize(rec.title).split(/\s+/).some(word => known(word.replace(/[,:]/g,"")) === r.n));
        unique.set(key,{...r,index:r.index ?? panel?.[1],aliases:new Set([r.raw])});
      }
    }
    return [...unique.values()].sort((a,b) => b.d.localeCompare(a.d) || b.priority-a.priority);
  }

  function search(name, names, query) {
    const q = normalize(query);
    if (!q) return true;
    const knownQuery = known(q);
    if (knownQuery && labelKey(knownQuery) === labelKey(name)) return true;
    const terms = q.split(/\s+/);
    const forms = [name,...knownAliases(name),...names].map(normalize);
    return forms.some(form => terms.every(word => form.includes(word)));
  }

  function catalog(rows, query = "", filter = () => true) {
    const entries = new Map();
    for (const row of rows) {
      const k = labelKey(row.n);
      if (!entries.has(k)) entries.set(k,{key:k,name:row.n, rows:[], aliases:new Set(), group:groupOf(row.n,row.system)});
      const item = entries.get(k);
      item.rows.push(row);
      for (const alias of row.aliases || [row.raw]) item.aliases.add(alias);
    }
    return [...entries.values()].filter(item => filter(item) && search(item.name,item.aliases,query))
      .map(item => ({...item,last:item.rows.find(r => r.v) || item.rows[0]}))
      .sort((a,b) => a.name.localeCompare(b.name,"ru"));
  }

  function comparable(rows) {
    const sub = new Map();
    for (const r of rows) {
      const u = unit(r.u);
      if (!sub.has(u)) sub.set(u,[]);
      sub.get(u).push(r);
    }
    return [...sub.entries()].map(([key, list]) => ({
      key, rows:list, unit:list.find(r => r.u)?.u || "",
      points:key ? list.filter(r => decimal(r.v) !== null).slice().reverse().map(r => ({d:r.d,v:decimal(r.v),row:r})) : [],
    })).sort((a,b) => Number(!!b.key)-Number(!!a.key));
  }
  return {normalize,labelKey,known,unit,cell,title,iso,decimal,result,collect,search,catalog,comparable};
})();

if (typeof module !== "undefined") module.exports = LabCatalog;
