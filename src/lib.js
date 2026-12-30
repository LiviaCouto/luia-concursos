// Datas, textos e contas. Nada aqui depende do React.
import { MATERIAS } from "./data/materias.js";
import { CARGOS } from "./data/cargos.js";

/* ---------- datas (sempre "AAAA-MM-DD", no fuso do aparelho) ---------- */
const z = (n) => String(n).padStart(2, "0");
export const fmt = (d) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
export const hoje = () => fmt(new Date());
export const ehData = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const D = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
export const soma = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return fmt(d); };
export const dif = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const br = (s) => (ehData(s) ? s.split("-").reverse().join("/") : "");
export const bs = (s) => br(s).slice(0, 5);
export const diaSemana = (s) => D(s).getDay();
export const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

/* ---------- textos ---------- */
export const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? Math.max(0, n) : 0; };
export const f1 = (x, casas = 1) => x.toLocaleString("pt-BR", { maximumFractionDigits: casas });
export const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const normal = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function linkSeguro(u) {
  u = String(u || "").trim();
  if (!u) return "";
  if (!/^[a-z][\w+.-]*:/i.test(u)) u = "https://" + u;
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes(".") ? x.href : ""; } catch { return ""; }
}
export function emDias(d) {
  const n = dif(hoje(), d);
  return n < 0 ? "encerrado" : n === 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`;
}

/* ---------- configuração ---------- */
export const INICIO = "2026-12-28";
export const AREAS = ["TI", "Educação", "Qualquer formação", "Outra"];
export const STATUS = { edital: "Edital publicado", aguardando: "Aguardando edital" };
export function configuracao(items) {
  const c = items.cfg || {};
  return { dias: c.dias || [90, 90, 90, 90, 90, 90, 150], iph: c.iph || 20, ini: c.ini || INICIO, sel: c.sel || "anpd3", nome: c.nome || "", inicial: c.inicial || "", minimo: c.minimo ?? 60, frase: c.frase !== false };
}
export const lista = (items, prefixo) =>
  Object.entries(items).filter(([k, v]) => k.startsWith(prefixo + "-") && v && typeof v === "object").map(([id, v]) => ({ ...v, id }));

/* ---------- biblioteca de matérias ---------- */
// Um documento "mat-<id>" acrescenta tópicos a uma matéria pronta ou cria uma matéria nova.
export function biblioteca(items) {
  const mapa = new Map(MATERIAS.map((m) => [m.id, m]));
  for (const d of lista(items, "mat")) {
    const id = d.id.slice(4), base = mapa.get(id), extra = (Array.isArray(d.t) ? d.t : []).filter((t) => t && t.id && t.t);
    mapa.set(id, base ? { ...base, topicos: [...base.topicos, ...extra] } : { id, nome: d.n || "Matéria", links: [], topicos: extra });
  }
  const topicos = new Map();
  for (const m of mapa.values()) for (const t of m.topicos) topicos.set(`${m.id}-${t.id}`, { t: t.t, mat: m.id });
  return { mapa, topicos };
}

/* ---------- concursos ---------- */
// "conc-<id>" guarda um concurso criado ou editado. "radar-<id>" é o formato antigo, ainda aceito.
export function concursos(items, bib) {
  const mapa = new Map(CARGOS.map((c) => [c.id, { ...c, pronto: true }]));
  for (const r of lista(items, "radar")) {
    const id = r.id.replace("-", "_");
    mapa.set(id, { id, grupo: id, orgao: r.n || "Concurso", cargo: r.c || "", banca: r.b || "", area: "Outra", status: "edital", vagas: "", salario: r.r || "", inscDe: "", inscAte: r.i || "", prova: r.p || "", link: r.u || "", obs: r.o || "", datas: [], materias: [], arq: r.s === "fora" });
  }
  for (const d of lista(items, "conc")) {
    const id = d.id.slice(5);
    mapa.set(id, { ...(mapa.get(id) || { grupo: id }), ...d, id });
  }
  return [...mapa.values()].map((c) => ({
    ...c,
    orgao: c.orgao || "Concurso",
    datas: c.datas || [],
    materias: (c.materias || []).filter((e) => bib.mapa.has(e.id)).map((e) => ({ ...e, nome: e.nome || bib.mapa.get(e.id).nome, top: (e.top || []).filter((k) => bib.topicos.has(k)) })),
  })).sort(porProva);
}
export function porProva(a, b) {
  const h = hoje(), o = (c) => (!ehData(c.prova) ? "8" : c.prova < h ? "9" + c.prova : c.prova);
  return o(a) < o(b) ? -1 : o(a) > o(b) ? 1 : (a.orgao + a.cargo).localeCompare(b.orgao + b.cargo);
}
export const nomeCurto = (c) => c.curto || c.cargo || "Cargo";
// A ANPD usa as chaves antigas, para manter o que já foi marcado.
export const chaveData = (c, id) => `crono-${c.grupo === "anpd" ? "" : c.grupo + "_"}${id}`;
export function cronograma(c) {
  const l = [...c.datas];
  if (ehData(c.inscAte)) l.push({ id: "insc", de: ehData(c.inscDe) ? c.inscDe : c.inscAte, ate: c.inscAte, t: "Inscrição", d: c.inscTxt || "", acao: true });
  if (ehData(c.prova)) l.push({ id: "prova", de: c.prova, ate: c.prova, t: "Prova", d: c.provaTxt || "" });
  return l.filter((d) => ehData(d.de) && ehData(d.ate)).sort((a, b) => (a.de + a.ate < b.de + b.ate ? -1 : 1));
}

/* ---------- progresso ---------- */
export const topicosDe = (c) => [...new Set(c.materias.flatMap((e) => e.top))];
export function progresso(items, chaves) {
  let c1 = 0, c2 = 0;
  for (const k of chaves) { const t = items["top-" + k]; if (t?.c1) c1++; if (t?.c2) c2++; }
  const n = chaves.length, pct = (x) => (n ? Math.round((100 * x) / n) : 0);
  return { n, c1, c2, p1: pct(c1), p2: pct(c2) };
}
const temTopico = (r) => r.s !== "" && r.s != null;
// Um registro vale para o cargo se o tópico está no edital dele, ou se foi lançado na matéria em geral.
export function pertence(c) {
  const tops = new Set(topicosDe(c)), mats = new Set(c.materias.map((e) => e.id));
  return (r) => (temTopico(r) ? tops.has(`${r.a}-${r.s}`) : mats.has(r.a));
}
export function pertenceMateria(e) {
  const tops = new Set(e.top);
  return (r) => (temTopico(r) ? tops.has(`${r.a}-${r.s}`) : r.a === e.id);
}
export const somaLogs = (l) => l.reduce((o, x) => ({ c: o.c + (x.c || 0), e: o.e + (x.e || 0), b: o.b + (x.b || 0), m: o.m + (x.m || 0) }), { c: 0, e: 0, b: 0, m: 0 });
export const itens = (o) => o.c + o.e + o.b;
// No Cebraspe cada erro desconta um acerto. Nas outras bancas vale o percentual de acertos.
export const aproveitamento = (o, saldo) => (itens(o) ? Math.round((100 * (o.c - (saldo ? o.e : 0))) / itens(o)) : null);
export function resumo(items, c) {
  const logs = lista(items, "log").filter(pertence(c)), h = hoje(), t = somaLogs(logs), sem = somaLogs(logs.filter((l) => l.d > soma(h, -7) && l.d <= h));
  return { logs, total: t, semana: sem, prog: progresso(items, topicosDe(c)), dias: ehData(c.prova) ? dif(h, c.prova) : null };
}

/* ---------- plano do dia ---------- */
export function rotinaDe(items, c, dias) {
  const ids = c.materias.map((e) => e.id), salva = items["rot-" + c.id]?.d;
  const crua = Array.isArray(salva) && salva.length === 7 ? salva : c.rotina;
  if (crua) return crua.map((d) => (d || []).filter((id) => ids.includes(id)));
  const r = [[], [], [], [], [], [], []], uteis = [1, 2, 3, 4, 5, 6, 0].filter((d) => dias[d] > 0);
  if (!ids.length || !uteis.length) return r;
  if (ids.length >= uteis.length) ids.forEach((id, i) => r[uteis[i % uteis.length]].push(id));
  else uteis.forEach((d, i) => r[d].push(ids[i % ids.length]));
  return r;
}
export function planoDoDia(items, c, bib) {
  const cf = configuracao(items), h = hoje(), dia = h < cf.ini ? cf.ini : h, sem = diaSemana(dia);
  const acabou = ehData(c.prova) && h > c.prova, min = acabou || c.prova === h ? 0 : cf.dias[sem];
  const mats = rotinaDe(items, c, cf.dias)[sem].map((id) => c.materias.find((e) => e.id === id)).filter(Boolean);
  const feito = (k, x) => !!items["top-" + k]?.[x], vistos = new Set(), sug = [];
  const add = (e, k) => { if (!vistos.has(k)) { vistos.add(k); sug.push({ e, k, t: bib.topicos.get(k).t, rev: feito(k, "c1") }); } };
  for (const e of mats) e.top.filter((k) => !feito(k, "c1")).slice(0, 2).forEach((k) => add(e, k));
  if (!sug.length) for (const e of c.materias) { if (sug.length >= 3) break; e.top.filter((k) => !feito(k, "c1")).slice(0, 1).forEach((k) => add(e, k)); }
  if (!sug.length) {
    const notas = notasPorTopico(items, c);
    c.materias.flatMap((e) => e.top.map((k) => [e, k])).filter(([, k]) => !feito(k, "c2")).sort((a, b) => (notas.get(a[1]) ?? 45) - (notas.get(b[1]) ?? 45)).slice(0, 4).forEach(([e, k]) => add(e, k));
  }
  // Tópicos por dia para fechar a 1ª passada três semanas antes da prova.
  let ritmo = null;
  if (ehData(c.prova) && !acabou) {
    const ate = dif(dia, c.prova) > 28 ? soma(c.prova, -21) : soma(c.prova, -1), p = progresso(items, topicosDe(c));
    let n = 0; for (let d = dia; d <= ate; d = soma(d, 1)) if (cf.dias[diaSemana(d)] > 0) n++;
    if (n && p.n > p.c1) ritmo = { ate, dia: Math.ceil((p.n - p.c1) / n) };
  }
  return { min, itens: Math.round((min * cf.iph) / 60), mats, sug, ritmo, dia, antes: h < cf.ini, acabou };
}
export function notasPorTopico(items, c) {
  const g = new Map();
  for (const l of lista(items, "log").filter(pertence(c))) if (temTopico(l)) { const k = `${l.a}-${l.s}`; g.set(k, [...(g.get(k) || []), l]); }
  return new Map([...g].map(([k, l]) => [k, aproveitamento(somaLogs(l), c.saldo)]).filter(([, v]) => v != null));
}

/* ---------- constância ---------- */
// Dias com estudo em qualquer cargo. A sequência aceita as folgas da rotina e o dia de hoje ainda em aberto.
export function constancia(items, n = 30) {
  const cf = configuracao(items), h = hoje(), estudou = new Set(lista(items, "log").map((l) => l.d));
  const folga = (d) => !cf.dias[diaSemana(d)];
  const dias = Array.from({ length: n }, (_, i) => soma(h, i - n + 1)).map((d) => ({ d, s: estudou.has(d) ? "sim" : d === h ? "hoje" : d < cf.ini ? "antes" : folga(d) ? "folga" : "nao" }));
  let seq = 0;
  for (let d = estudou.has(h) ? h : soma(h, -1), i = 0; i < 3650; d = soma(d, -1), i++) { if (estudou.has(d)) seq++; else if (!folga(d) || d < cf.ini) break; }
  return { dias, seq, total: dias.filter((x) => x.s === "sim").length };
}
// Semana de segunda a domingo: o que a rotina previa e o que foi feito.
export function semanaAtual(items, logs) {
  const cf = configuracao(items), h = hoje(), seg = soma(h, -((diaSemana(h) + 6) % 7));
  const dias = Array.from({ length: 7 }, (_, i) => soma(seg, i)).map((d) => ({ d, m: somaLogs(logs.filter((l) => l.d === d)).m }));
  const meta = dias.reduce((t, x) => t + (x.d >= cf.ini ? cf.dias[diaSemana(x.d)] : 0), 0), feito = somaLogs(logs.filter((l) => l.d >= seg && l.d <= h));
  return { dias, meta, feito, itens: Math.round((meta * cf.iph) / 60) };
}
