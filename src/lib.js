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
// A janela Trocar de concurso só mostra os que já têm edital e banca. Os outros ficam no Radar.
export const noSeletor = (c) => c.status !== "aguardando" && !!c.banca;
export const AREAS = ["TI", "Educação", "Qualquer formação", "Outra"];
export const STATUS = { edital: "Edital publicado", aguardando: "Aguardando edital" };
export function configuracao(items) {
  const c = items.cfg || {};
  // Em 01/01/2027 o tempo passou a 2h por dia. Tempos salvos antes disso ("dv" menor que 2) viram 2h e as folgas continuam.
  const dias = Array.isArray(c.dias) && c.dias.length === 7 ? (c.dv >= 2 ? c.dias : c.dias.map((d) => (d ? 120 : 0))) : Array(7).fill(120);
  // "modo", "bloco" e "dif" são de versões anteriores. Ficam guardados em cfg, sem uso.
  return { maxRev: c.maxRev || 8, dias, iph: c.iph || 20, ini: c.ini || INICIO, sel: c.sel || "anpd3", nome: c.nome || "", inicial: c.inicial || "", minimo: c.minimo ?? 60, frase: c.frase !== false };
}
// Minutos no formato de horas: 90 vira "1h30". Nos dados, o tempo continua em minutos.
export function hm(min) {
  const t = Math.max(0, Math.round(min || 0)), h = Math.floor(t / 60), m = t % 60;
  return !h ? `${m}min` : m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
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
    const base = mapa.get(id) || { grupo: id };
    // Vagas e salário que estavam vazios quando o concurso foi editado continuam vindo do app.
    mapa.set(id, { ...base, ...d, vagas: d.vagas || base.vagas, salario: d.salario || base.salario, id });
  }
  // Concurso editado antes de existir a parte da prova continua recebendo a que vem do app.
  const doApp = new Map(CARGOS.map((c) => [c.id, new Map([...c.materias.map((e) => [e.id, e.parte]), ["disc", c.disc]])]));
  return [...mapa.values()].map((c) => ({
    ...c,
    orgao: c.orgao || "Concurso",
    datas: c.datas || [],
    disc: c.disc ?? doApp.get(c.id)?.get("disc") ?? false,
    materias: (c.materias || []).filter((e) => bib.mapa.has(e.id)).map((e) => ({ ...e, parte: e.parte ?? doApp.get(c.id)?.get(e.id) ?? "", nome: e.nome || bib.mapa.get(e.id).nome, top: (e.top || []).filter((k) => bib.topicos.has(k)) })),
  })).sort(porProva);
}
export function porProva(a, b) {
  const h = hoje(), o = (c) => (!ehData(c.prova) ? "8" : c.prova < h ? "9" + c.prova : c.prova);
  return o(a) < o(b) ? -1 : o(a) > o(b) ? 1 : (a.orgao + a.cargo).localeCompare(b.orgao + b.cargo);
}
// Matérias agrupadas pela parte da prova, sem mudar a ordem delas.
export function porParte(mats) {
  const g = new Map();
  for (const e of mats) g.set(e.parte || "", [...(g.get(e.parte || "") || []), e]);
  return [...g];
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

/* ---------- notas ---------- */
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

/* ---------- revisões ---------- */
// Cada estudo agenda uma revisão em "rev-<matéria>-<tópico>": { n passos vencidos, next próxima data, u última revisão }.
export const PASSOS = [1, 7, 30];
const chaveRev = (a, s) => `rev-${a}-${s === "" || s == null ? "geral" : s}`;
// Lembrou: vai para o próximo intervalo. Não lembrou: volta ao começo. Serve para tópicos e para erros.
export function responder(r, lembrou, dia = hoje()) {
  const n = lembrou ? (r?.n || 0) + 1 : 0;
  return { ...r, n, u: dia, next: n >= PASSOS.length ? null : soma(dia, PASSOS[n]) };
}
export function agendar(items, l) {
  const k = chaveRev(l.a, l.s), r = items[k], nota = itens(l) >= 5 ? aproveitamento(l, false) : 100;
  if (l.t === "revisao" || (r?.next && r.next <= l.d)) return { [k]: responder(r, nota >= configuracao(items).minimo, l.d) };
  return r ? {} : { [k]: { n: 0, next: soma(l.d, 1) } };
}
// Sem nenhum estudo do tópico, a revisão dele também sai.
export function semEstudo(items, id) {
  const l = items[id], k = chaveRev(l.a, l.s);
  return items[k] && !lista(items, "log").some((x) => x.id !== id && chaveRev(x.a, x.s) === k) ? { [k]: null } : {};
}
// Fila única de tópicos e erros, da mais antiga para a mais nova, com limite por dia.
export function filaRevisao(items, c) {
  const h = hoje(), meu = pertence(c), max = configuracao(items).maxRev;
  const revs = lista(items, "rev").map((r) => { const x = r.id.slice(4), i = x.indexOf("-"), s = x.slice(i + 1); return { ...r, a: x.slice(0, i), s: s === "geral" ? "" : s, topico: true }; });
  const tudo = [...revs, ...lista(items, "erro")], minhas = tudo.filter(meu), ordem = (a, b) => (a.next < b.next ? -1 : a.next > b.next ? 1 : a.id < b.id ? -1 : 1);
  const devidas = minhas.filter((r) => r.next && r.next <= h).sort(ordem), feitas = minhas.filter((r) => r.u === h).length, vagas = Math.max(0, max - feitas);
  return { hoje: devidas.slice(0, vagas), espera: devidas.slice(vagas), feitas, proximas: minhas.filter((r) => r.next && r.next > h).sort(ordem), outros: tudo.filter((r) => r.next && r.next <= h).length - devidas.length };
}

/* ---------- desempenho por tópico ---------- */
export function porTopico(items) {
  const g = new Map();
  for (const l of lista(items, "log")) if (temTopico(l)) { const k = `${l.a}-${l.s}`; g.set(k, somaLogs([g.get(k) || {}, l])); }
  return g;
}
export const fraco = (o, minimo) => !!o && itens(o) >= 5 && aproveitamento(o, false) < minimo;

// Junta aos dados os estudos novos, com a revisão agendada.
export function lancar(items, logs, m = {}) {
  let d = { ...items, ...m };
  for (const [k, l] of Object.entries(logs)) { const x = { ...agendar(d, l), [k]: l }; Object.assign(m, x); d = { ...d, ...x }; }
  return m;
}
