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
import { dividirDia, diaMisto, diasEstudados, ehMistoDia, escolherTopico, fasesDe, prazoDe, previsao } from "./metodo.js";
export const INICIO = "2026-12-28";
// A janela Trocar de concurso só mostra os que já têm edital e banca. Os outros ficam no Radar.
export const noSeletor = (c) => c.status !== "aguardando" && !!c.banca;
export const AREAS = ["TI", "Educação", "Qualquer formação", "Outra"];
export const STATUS = { edital: "Edital publicado", aguardando: "Aguardando edital" };
export function configuracao(items) {
  const c = items.cfg || {};
  // Em 01/01/2027 o tempo passou a 2h por dia. Tempos salvos antes disso ("dv" menor que 2) viram 2h e as folgas continuam.
  const dias = Array.isArray(c.dias) && c.dias.length === 7 ? (c.dv >= 2 ? c.dias : c.dias.map((d) => (d ? 120 : 0))) : Array(7).fill(120);
  // Tamanho de bloco escolhido antes do método de 2h ("pl" marca os de depois) não vale mais, senão o dia fica com menos matérias.
  return { dif: c.dif || {}, bloco: (c.pl && +c.bloco) || 0, modo: c.modo || "ciclo", maxRev: c.maxRev || 8, dias, iph: c.iph || 20, ini: c.ini || INICIO, sel: c.sel || "anpd3", nome: c.nome || "", inicial: c.inicial || "", minimo: c.minimo ?? 60, frase: c.frase !== false };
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

/* ---------- plano do dia ---------- */
// Dias fixos. Sem escolha salva em "rot-", a semana sai pronta: matérias diferentes em cada dia, com as partes da prova misturadas.
export function rotinaDe(items, c, dias) {
  const ids = c.materias.map((e) => e.id), salva = items["rot-" + c.id]?.d, cf = configuracao(items);
  if (Array.isArray(salva) && salva.length === 7) return salva.map((d) => (d || []).filter((id) => ids.includes(id)));
  const r = [[], [], [], [], [], [], []], uteis = [1, 2, 3, 4, 5, 6, 0].filter((d) => dias[d] > 0);
  if (!ids.length || !uteis.length) return r;
  // Primeiro uma vez cada matéria, depois as de maior peso de novo.
  const todos = montarBlocos(items, c), uma = [...new Set(todos.map((b) => b.e))], fila = uma.map((e) => ({ e })), resto = [...todos];
  tirar(resto, uma); fila.push(...resto);
  let ontem = [];
  for (const d of uteis) {
    if (ids.some((id) => !fila.some((b) => b.e === id))) fila.push(...montarBlocos(items, c));
    r[d] = escolher(fila, c, quantas(cf, dias[d]), ontem);
    tirar(fila, r[d]); ontem = r[d];
  }
  return r;
}
// Fases e data em que o edital fica completo.
export function planoAteProva(items, c) {
  const cf = configuracao(items), h = hoje(), prev = previsao(items, c), fases = fasesDe(c, cf.ini, prev.fim), dia = h < cf.ini ? cf.ini : h;
  return { prev, fases, fase: fases.findLast((f) => f.de <= dia)?.id || "base" };
}
export function planoDoDia(items, c, bib) {
  const cf = configuracao(items), h = hoje(), dia = h < cf.ini ? cf.ini : h, sem = diaSemana(dia);
  const acabou = ehData(c.prova) && h > c.prova, min = acabou || c.prova === h ? 0 : cf.dias[sem];
  const feito = (k, x) => !!items["top-" + k]?.[x], sug = [];
  const { prev, fases, fase } = planoAteProva(items, c), rotina = cf.modo === "semana" ? rotinaDe(items, c, cf.dias) : null;
  // Nos dias fixos, a matéria que aparece pouco na semana junta mais tópicos por bloco.
  const juntarNa = (id) => (prev.limite ? Math.min(3, Math.max(prev.juntar, Math.ceil((prev.falta.get(id) || 0) / Math.max(1, (prev.dias * rotina.filter((d) => d.includes(id)).length) / 7)))) : 1);
  let por = "", misto = null, divisao = null;
  if (!acabou && c.materias.length) {
    const d = diaDoCiclo(items, c, min, rotina?.[sem]);
    divisao = min ? d.divisao : null;
    por = d.por;
    if (min && ehMistoDia(diasEstudados(items, c, cf.ini))) misto = diaMisto(items, c, min);
    const deHoje = lista(items, "log").filter((l) => l.d === h && temTopico(l)).map((l) => `${l.a}-${l.s}`);
    for (const x of d.mats) {
      // Bloco começado continua no mesmo tópico.
      const meio = x.f && deHoje.findLast((k) => x.e.top.includes(k)), y = escolherTopico(items, x.e, fase, h, cf.modo === "semana" ? { ...prev, juntar: juntarNa(x.e.id) } : prev), k = meio || y.k;
      sug.push({ e: x.e, k, t: k ? bib.topicos.get(k).t : "Matéria em geral", rev: !!k && feito(k, "c1"), alvo: x.m, f: x.f, ok: x.ok, m: Math.max(0, x.m - x.f), tipo: meio ? "questoes" : y.tipo, nota: meio ? "em andamento" : y.nota, junto: meio ? [] : y.junto, parcial: !meio && y.parcial });
    }
  }
  return { min, itens: Math.round((min * cf.iph) / 60), sug, por, misto, fase, fases, divisao, prev, dia, antes: h < cf.ini, acabou };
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

/* ---------- ciclo de estudos ---------- */
// O ciclo é uma fila de blocos sem dia marcado. Ele anda com os minutos estudados em cada matéria, em qualquer concurso.
// "ciclo-<cargo>" só existe depois de uma mudança: { b: [{ e matéria, m minutos }], base: minutos já contados antes, v volta, r regra }.
// Cada dia tem 3 matérias diferentes (2 quando o tempo é curto), com as duas partes da prova juntas e sem repetir as do dia anterior, se der.
// Fila salva antes dessa regra é montada de novo. O que foi estudado vem dos registros, então nada se perde.
const REGRA = 2;
const ladoDe = (e) => (/Espec/.test(e.parte) ? "E" : e.parte ? "B" : "");
const ehMisto = (c) => new Set(c.materias.map(ladoDe).filter(Boolean)).size > 1;
const mediaDia = (cf) => { const d = cf.dias.filter(Boolean); return d.length ? d.reduce((a, b) => a + b, 0) / d.length : 120; };
export const blocoDe = (cf) => cf.bloco || dividirDia(mediaDia(cf)).m;
const quantas = (cf, min) => dividirDia(min, cf.bloco).k;
const porBloco = (cf, min) => dividirDia(min, cf.bloco).m;
// Escolhe as matérias de um dia na ordem da fila. "ja" são as que já entraram no dia.
// "falta" são as que ainda têm tópico novo: elas vêm antes das já vistas. Com o prazo apertado, ganham também da alternância.
function escolher(fila, c, k, ontem, ja = [], falta = null, apertado = false) {
  const dia = [...ja], mat = new Map(c.materias.map((e) => [e.id, e])), misto = ehMisto(c);
  while (dia.length < k) {
    let l = [...new Set(fila.map((b) => b.e))].filter((id) => mat.has(id) && !dia.includes(id));
    if (!l.length) break;
    const lados = new Set(dia.map((id) => ladoDe(mat.get(id))).filter(Boolean));
    if (misto && lados.size === 1) { const outro = l.filter((id) => ladoDe(mat.get(id)) && !lados.has(ladoDe(mat.get(id))) && (!apertado || falta.has(id))); if (outro.length) l = outro; }
    const pend = (id) => !falta || falta.has(id);
    dia.push(l.find((id) => pend(id) && !ontem.includes(id)) || (apertado && l.find(pend)) || l.find((id) => !ontem.includes(id)) || l[0]);
  }
  return dia;
}
const tirar = (fila, ids) => ids.map((id) => fila.findIndex((b) => b.e === id)).filter((i) => i >= 0).sort((a, b) => b - a).forEach((i) => fila.splice(i, 1));
const estudadas = (items, c, d) => { const { iph } = configuracao(items), logs = lista(items, "log").filter((l) => l.d === d); return new Map(c.materias.map((e) => [e.id, Math.round(logs.filter(pertenceMateria(e)).reduce((t, l) => t + minutos(l, iph), 0))]).filter(([, m]) => m > 0)); };
// O dia parte da fila como ela estava de manhã, para a lista não mudar a cada registro. Estudou outra matéria? Ela entra no lugar.
// Nos dias fixos, "rotina" traz as matérias escolhidas para o dia da semana.
function diaDoCiclo(items, c, min, rotina) {
  const cf = configuracao(items), h = hoje(), manha = Object.fromEntries(Object.entries(items).filter(([k, v]) => !(k.startsWith("log-") && v?.d === h)));
  const prev = previsao(manha, c), editada = !!items["rot-" + c.id], fila = prioridade(filaDe(manha, c), prev);
  const pend = new Set([...prev.falta.keys()].filter((id) => prev.falta.get(id))), apertado = prev.aperto > 0.75, ontem = [...estudadas(items, c, soma(h, -1)).keys()];
  // Na semana montada pelo app, matéria já vista cede a vez quando o prazo aperta. A semana escolhida à mão fica como está.
  const fixas = rotina?.length && !editada && rotina.some((id) => !prev.falta.get(id)) ? escolher(fila, c, rotina.length, ontem, rotina.filter((id) => prev.falta.get(id)), pend, apertado) : rotina;
  const feitas = estudadas(items, c, h), qtd = fixas?.length || 0, divisao = dividirDia(min, cf.bloco, qtd), k = min ? divisao.k : 1;
  const ids = escolher(qtd ? fixas.map((e) => ({ e })) : fila, c, k, qtd ? [] : ontem.filter((id) => !prev.urgentes.includes(id)), [...feitas.keys()], qtd ? null : pend, !qtd && apertado), m = min ? divisao.m : blocoDe(cf), nome = (id) => c.materias.find((e) => e.id === id).nome;
  const mats = ids.map((id) => ({ e: c.materias.find((e) => e.id === id), m, f: feitas.get(id) || 0, ok: (feitas.get(id) || 0) >= m - 5 }));
  const partes = [...new Set(mats.map((x) => x.e.parte).filter(Boolean))].map((p) => p.replace("Conhecimentos ", "")), descansam = ontem.filter((id) => !ids.includes(id));
  tirar(fila, ids);
  const e = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0]);
  const por = mats.length < 2 ? "" : [`São ${mats.length} matérias diferentes${partes.length > 1 ? `, misturando ${e(partes)}` : ""}.`, descansam.length ? `Ontem você estudou ${e(descansam.map(nome))}, então hoje ${descansam.length > 1 ? "elas descansam" : "ela descansa"}.` : "Amanhã entram outras."].join(" ");
  return { mats, por, fila, divisao, prev };
}
// Blocos que faltam nesta volta e, depois deles, os da próxima.
// As matérias mais atrasadas para o prazo vêm primeiro.
function prioridade(fila, prev) {
  return [...prev.urgentes.map((e) => fila.find((b) => b.e === e)).filter(Boolean), ...fila];
}
const filaDe = (items, c) => [...cicloDe(items, c).blocos.filter((b) => !b.ok), ...montarBlocos(items, c, true)];
export function proximosDias(items, c, n = 5) {
  const cf = configuracao(items), h = hoje(), dias = [], falta = previsao(items, c).falta, pend = new Set([...falta.keys()].filter((id) => falta.get(id)));
  let est = diasEstudados(items, c, cf.ini), d = h < cf.ini ? cf.ini : h, { mats, fila } = diaDoCiclo(items, c, cf.dias[diaSemana(d)]), ontem = [...estudadas(items, c, h).keys()];
  if (cf.dias[diaSemana(d)]) { if (ehMistoDia(est)) dias.push({ d, misto: true, mats: [] }); else { dias.push({ d, mats }); ontem = mats.map((x) => x.e.id); } est++; } else fila = filaDe(items, c);
  for (let i = 0; i < 60 && dias.length < n; i++) {
    d = soma(d, 1);
    const min = cf.dias[diaSemana(d)];
    if (ehData(c.prova) && d >= c.prova) break;
    if (!min) { ontem = []; continue; }
    if (ehMistoDia(est++)) { dias.push({ d, misto: true, mats: [] }); continue; }
    if (c.materias.some((e) => !fila.some((b) => b.e === e.id))) fila.push(...montarBlocos(items, c, true));
    const k = quantas(cf, min), ids = escolher(fila, c, k, ontem, [], pend);
    dias.push({ d, mats: ids.map((id) => ({ e: c.materias.find((e) => e.id === id), m: porBloco(cf, min), f: 0 })) });
    tirar(fila, ids); ontem = ids;
  }
  return dias;
}
export const DIFICULDADE = { 1: "Fácil", 2: "Média", 3: "Difícil" };
const minutos = (l, iph) => l.m || (itens(somaLogs([l])) * 60) / iph;
function minutosPorMateria(items, c) {
  const { iph } = configuracao(items), logs = lista(items, "log");
  return Object.fromEntries(c.materias.map((e) => [e.id, Math.round(logs.filter(pertenceMateria(e)).reduce((t, l) => t + minutos(l, iph), 0))]));
}
// Quanto mais perto da prova, mais curta a volta: todas as matérias passam mais vezes.
export function montarBlocos(items, c, vivo) {
  const cf = configuracao(items), n = ehData(c.prova) ? dif(hoje(), c.prova) : null, mats = c.materias;
  if (!mats.length) return [];
  const total = Math.max(mats.length * 30, (cf.dias.reduce((a, b) => a + b, 0) || 840) * (n == null || n > 90 ? 1.5 : n > 30 ? 1 : 0.6));
  const qs = mats.map((e) => +e.q || 0).filter(Boolean), media = qs.reduce((a, b) => a + b, 0) / (qs.length || 1), logs = vivo ? lista(items, "log") : [];
  const pesos = mats.map((e) => {
    let p = (qs.length ? +e.q || media : Math.sqrt(e.top.length || 1)) * { 1: 0.7, 2: 1, 3: 1.4 }[cf.dif[e.id] || 2];
    if (vivo) { p *= 1 - 0.4 * (progresso(items, e.top).p1 / 100); if (fraco(somaLogs(logs.filter(pertenceMateria(e))), cf.minimo)) p *= 1.25; }
    return p;
  });
  const soma_ = pesos.reduce((a, b) => a + b, 0), l = [], lado = blocoDe(cf), prazo = prazoDe(items, c, !vivo), volta = total / lado;
  mats.forEach((e, i) => {
    const m = Math.max(30, Math.round((total * pesos[i]) / soma_ / 15) * 15), q = Math.max(1, Math.round(m / lado), prazo.cabem ? Math.ceil((prazo.falta.get(e.id) * volta) / Math.max(prazo.cabem, prazo.total)) : 0);
    for (let j = 0; j < q; j++) l.push({ e: e.id, m: lado, pos: (j + 0.5) / q, p: pesos[i] });
  });
  l.sort((a, b) => a.pos - b.pos || b.p - a.p);
  const ordem = [], k = quantas(cf, mediaDia(cf));
  for (let ontem = []; l.length;) { const ids = escolher(l, c, k, ontem); ids.forEach((id) => ordem.push({ e: id, m: lado })); tirar(l, ids); ontem = ids; }
  return ordem;
}
// Junta aos dados os estudos novos, com a revisão agendada e a volta do ciclo, se fechou. Devolve { m: o que gravar, volta }.
export function lancar(items, c, logs, m = {}) {
  let d = { ...items, ...m };
  const por = (x) => { Object.assign(m, x); d = { ...d, ...x }; };
  for (const [k, l] of Object.entries(logs)) { por(agendar(d, l)); por({ [k]: l }); }
  const volta = cicloDe(d, c).fim && !cicloDe(items, c).fim;
  if (volta) por(novaVolta(d, c));
  return { m, volta };
}
export function cicloDe(items, c) {
  const doc = items["ciclo-" + c.id], ids = new Set(c.materias.map((e) => e.id)), b = ((doc?.r === REGRA && doc.b) || montarBlocos(items, c)).filter((x) => ids.has(x.e)), base = doc?.base || {};
  const tem = minutosPorMateria(items, c);
  for (const id in tem) tem[id] = Math.max(0, tem[id] - (base[id] || 0));
  const blocos = b.map((x) => { const f = Math.min(tem[x.e], x.m); tem[x.e] -= f; return { ...x, f, ok: f >= x.m, mat: c.materias.find((e) => e.id === x.e) }; });
  blocos.sort((x, y) => y.ok - x.ok); // feitos primeiro, sem mudar a ordem do resto
  const usadas = new Set(b.map((x) => x.e));
  return { blocos, base, v: doc?.v || 1, atual: blocos.findIndex((x) => !x.ok), feitos: blocos.filter((x) => x.ok).length, m: blocos.reduce((t, x) => t + x.m, 0), f: blocos.reduce((t, x) => t + x.f, 0), fim: blocos.length > 0 && blocos.every((x) => x.ok), faltam: c.materias.filter((e) => !usadas.has(e.id)) };
}
const chaveCiclo = (c) => "ciclo-" + c.id;
export const refazerCiclo = (items, c) => { const x = cicloDe(items, c); return { [chaveCiclo(c)]: { b: montarBlocos(items, c, true), base: x.base, v: x.v, r: REGRA } }; };
export const novaVolta = (items, c) => ({ [chaveCiclo(c)]: { b: montarBlocos(items, c, true), base: minutosPorMateria(items, c), v: cicloDe(items, c).v + 1, r: REGRA } });
export function pularBloco(items, c, i) {
  const x = cicloDe(items, c), b = x.blocos.map(({ e, m }) => ({ e, m }));
  b.push(...b.splice(i, 1));
  return { [chaveCiclo(c)]: { b, base: x.base, v: x.v, r: REGRA } };
}
