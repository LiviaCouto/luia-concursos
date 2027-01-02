// Dias fixos: as matérias de cada dia da semana, os tópicos da vez e a data em que o edital fica completo.
// "rot-<cargo>_fixa" guarda só as mudanças: { e: { dia da semana: { m matérias, f já concluídas quando mudou } }, h: { d data, m matérias de hoje, x extras de hoje } }.
// "top-<tópico>" ganha s (linhas marcadas e a data) e d (dia em que o tópico foi concluído). O resto do documento não muda.
import { blocosDe, subtopicosDe } from "./data/subtopicos.js";
import { aproveitamento, configuracao, diaSemana, dif, ehData, hoje, itens, lista, pertenceMateria, porTopico, soma, somaLogs } from "./lib.js";

export const MISTO = "misto"; // revisões, questões misturadas e redação
export const ORDEM = [1, 2, 3, 4, 5, 6, 0];
// Semanas combinadas. Do domingo ao sábado.
const SEMANAS = { anpd3: [[MISTO], ["dados", "gestao", "port"], ["adm", "metod", "reg"], ["dados", "riscos", "const"], ["etica", "gestao", "ppd"], ["reg", "riscos", "dados"], ["adm", "metod", "ppd"]] };
const especifica = (e) => /Espec/.test(e.parte);

/* ---------- marcações ---------- */
const linhasDe = (k, c) => subtopicosDe(k, c, "").flatMap((g) => g.linhas);
// Um tópico concluído vale por todas as linhas. Se foi desmarcado por inteiro, recomeça do zero.
const lidas = (t, linhas) => { if (t?.c1) return linhas.map((l) => l.id); const s = linhas.filter((l) => t?.s?.[l.id]).map((l) => l.id); return s.length === linhas.length ? [] : s; };
export const marcadas = (items, k, c) => new Set(lidas(items["top-" + k], linhasDe(k, c)));
const revisao = (items, k, on) => {
  const r = items["rev-" + k];
  if (on) return r ? {} : { ["rev-" + k]: { n: 0, next: soma(hoje(), 1) } };
  return r && !r.u && !r.n && !lista(items, "log").some((l) => `${l.a}-${l.s}` === k) ? { ["rev-" + k]: null } : {};
};
// Marca ou desmarca o tópico inteiro. Em Hoje, concluir um tópico também agenda a primeira revisão.
export function marcarTopico(items, k, on, rever) {
  const { s, d, ...t } = items["top-" + k] || {};
  return { ["top-" + k]: { ...t, c1: on, ...(on ? { d: t.c1 ? d : hoje() } : {}) }, ...(rever ? revisao(items, k, on) : {}) };
}
export function marcarLinha(items, k, c, id, on) {
  const linhas = linhasDe(k, c), t = items["top-" + k] || {}, tem = new Set(lidas(t, linhas));
  if (on) tem.add(id); else tem.delete(id);
  if (linhas.every((l) => tem.has(l.id))) return marcarTopico(items, k, true, true);
  const { d, ...resto } = t;
  return { ["top-" + k]: { ...resto, c1: false, s: Object.fromEntries([...tem].map((x) => [x, t.s?.[x] || hoje()])) }, ...(t.c1 ? revisao(items, k, false) : {}) };
}

/* ---------- situação no começo do dia ---------- */
// O que foi marcado ou registrado hoje só muda a lista amanhã. Assim nada troca de lugar no meio do estudo.
const pendentes = (items, e, h) => e.top.filter((k) => { const t = items["top-" + k]; return !t?.c1 || t.d === h; });
// Blocos que um tópico ainda pede, descontadas as linhas já marcadas nos outros dias.
function falta(items, k, c, h) {
  const n = blocosDe(k), t = items["top-" + k];
  if (n === 1 || !t?.s || t.c1) return n;
  const l = linhasDe(k, c);
  return Math.max(1, Math.round(n * (1 - l.filter((x) => t.s[x.id] && t.s[x.id] !== h).length / l.length)));
}
function notas(items, c, h) {
  const logs = lista(items, "log").filter((l) => l.d < h);
  return new Map(c.materias.map((e) => [e.id, aproveitamento(somaLogs(logs.filter(pertenceMateria(e))), false)]));
}

/* ---------- semana ---------- */
// Três matérias por dia, misturando as partes da prova. Quem tem mais tópicos e mais questões no edital aparece mais vezes.
function gerar(c, dias) {
  const r = [[], [], [], [], [], [], []], uteis = ORDEM.filter((d) => dias[d] > 0), ms = c.materias;
  if (!uteis.length || !ms.length) return r;
  if (uteis.length >= 5) r[uteis.pop()] = [MISTO];
  const k = uteis.map((d) => Math.min(ms.length, Math.max(dias[d] < 75 ? 2 : 3, Math.ceil(ms.length / uteis.length)))), vagas = k.reduce((a, b) => a + b, 0);
  const tops = ms.map((e) => e.top.reduce((t, x) => t + blocosDe(x), 0) || 1), qs = ms.map((e) => +e.q || 0), tt = tops.reduce((a, b) => a + b, 0), tq = qs.reduce((a, b) => a + b, 0);
  const peso = new Map(ms.map((e, i) => [e.id, tops[i] / tt + (tq ? qs[i] / tq : 0)])), resta = new Map(ms.map((e) => [e.id, 1]));
  for (let n = ms.length; n < vagas; n++) {
    const e = ms.filter((x) => resta.get(x.id) < uteis.length).sort((a, b) => peso.get(b.id) / (resta.get(b.id) + 0.5) - peso.get(a.id) / (resta.get(a.id) + 0.5))[0];
    if (!e) break;
    resta.set(e.id, resta.get(e.id) + 1);
  }
  uteis.forEach((d, i) => {
    const ontem = r[uteis[i - 1]] || [], faltam = uteis.length - i;
    while (r[d].length < k[i]) {
      const partes = new Set(r[d].map((id) => ms.find((e) => e.id === id).parte));
      const nota = (e) => (resta.get(e.id) >= faltam ? 100 : 0) + (r[d].length && !partes.has(e.parte) ? 20 : 0) - (ontem.includes(e.id) ? 10 : 0) + resta.get(e.id) + peso.get(e.id);
      const e = ms.filter((x) => resta.get(x.id) > 0 && !r[d].includes(x.id)).sort((a, b) => nota(b) - nota(a))[0];
      if (!e) break;
      r[d].push(e.id); resta.set(e.id, resta.get(e.id) - 1);
    }
  });
  return r;
}
function sugerida(c, dias) {
  const s = SEMANAS[c.id], ids = c.materias.map((e) => e.id);
  const serve = s && [1, 2, 3, 4, 5, 6].every((d) => dias[d] > 0) && ids.every((id) => s.some((d) => d.includes(id))) && s.flat().every((id) => id === MISTO || ids.includes(id));
  return serve ? s.map((d, i) => (dias[i] > 0 ? d : [])) : gerar(c, dias);
}
const docDe = (items, c) => items[`rot-${c.id}_fixa`] || {};
const guardar = (c, o) => ({ [`rot-${c.id}_fixa`]: o });
// Matéria concluída cede a vaga: primeiro para a específica em que você mais erra, depois para qualquer uma com tópico pendente.
function ceder(ids, fixas, abertas, acerto) {
  const dia = [...ids];
  return dia.map((id, i) => {
    if (id === MISTO || abertas.has(id) || fixas.includes(id)) return id;
    const l = [...abertas.values()].filter((e) => !dia.includes(e.id)), esp = l.filter(especifica);
    const nova = (esp.length ? esp : l).sort((a, b) => (acerto.get(a.id) ?? 60) - (acerto.get(b.id) ?? 60))[0];
    return (dia[i] = nova ? nova.id : id);
  });
}
// A semana como ela está valendo: o que foi editado, ou o sugerido.
export function semanaDe(items, c) {
  const { dias } = configuracao(items), h = hoje(), doc = docDe(items, c), base = sugerida(c, dias), tem = new Set([MISTO, ...c.materias.map((e) => e.id)]);
  const abertas = new Map(c.materias.filter((e) => pendentes(items, e, h).length).map((e) => [e.id, e])), acerto = notas(items, c, h);
  return base.map((ids, d) => { const e = doc.e?.[d]; return dias[d] > 0 ? ceder((e ? e.m : ids).filter((id) => tem.has(id)), e?.f || [], abertas, acerto) : []; });
}
export const editados = (items, c) => new Set(Object.keys(docDe(items, c).e || {}).map(Number));
// Edita um dia da semana para valer sempre. Sem lista, volta ao sugerido. Se for o dia de hoje, a troca de hoje sai.
export function editarDia(items, c, d, ids) {
  const doc = docDe(items, c), e = { ...doc.e }, h = hoje();
  if (ids) e[d] = { m: ids, f: c.materias.filter((x) => ids.includes(x.id) && !pendentes(items, x, h).length).map((x) => x.id) }; else delete e[d];
  return guardar(c, { ...doc, e, h: doc.h && diaSemana(h) === d ? { ...doc.h, m: null } : doc.h || null });
}

/* ---------- dia ---------- */
const deHoje = (items, c) => { const x = docDe(items, c).h; return x?.d === hoje() ? x : { d: hoje(), m: null, x: [] }; };
// Troca vale só hoje. O resto da semana fica igual.
export const trocarHoje = (items, c, sai, entra) => guardar(c, { ...docDe(items, c), h: { ...deHoje(items, c), m: materiasDe(items, c).ids.map((id) => (id === sai ? entra : id)) } });
export function extraHoje(items, c, id, on) {
  const h = deHoje(items, c), x = h.x.filter((y) => y !== id);
  return guardar(c, { ...docDe(items, c), h: { ...h, x: on ? [...x, id] : x } });
}
function materiasDe(items, c) {
  const h = deHoje(items, c), ids = h.m || semanaDe(items, c)[diaSemana(h.d)];
  return { ids, extras: h.x.filter((id) => !ids.includes(id)) };
}
export function diaDeHoje(items, c) {
  const h = hoje(), { ids, extras } = materiasDe(items, c), acabou = ehData(c.prova) && h > c.prova, ritmo = ritmoDe(items, c), logs = lista(items, "log").filter((l) => l.d === h);
  const mats = [...ids, ...extras].map((id) => c.materias.find((e) => e.id === id)).filter(Boolean).map((e) => ({ e, extra: extras.includes(e.id), feito: somaLogs(logs.filter(pertenceMateria(e))), ...topicosDaVez(items, c, e, ritmo.get(e.id)) }));
  return { acabou, folga: !ids.length, misto: ids.includes(MISTO), mats: acabou ? [] : mats };
}
// Tópicos do próximo bloco da matéria, na ordem do edital. Sem tópico novo, vem o de menor acerto para fazer questões.
export function topicosDaVez(items, c, e, n = 1) {
  const l = pendentes(items, e, hoje());
  if (!l.length) { const t = porTopico(items); return { tops: [...e.top].sort((a, b) => (nota(t.get(a)) - nota(t.get(b)))).slice(0, 1), treino: true }; }
  return { tops: blocosDe(l[0]) > 1 ? [l[0]] : l.filter((k) => blocosDe(k) === 1).slice(0, n), treino: false };
}
const nota = (o) => (o && itens(o) ? aproveitamento(o, false) : 60);

/* ---------- prazo ---------- */
// O edital precisa estar completo sete dias antes da prova.
export const limiteDe = (c) => { const h = hoje(); return !ehData(c.prova) || c.prova <= h ? "" : soma(c.prova, -7) > h ? soma(c.prova, -7) : soma(c.prova, -1); };
// Blocos que a matéria ainda pede, juntando até n tópicos curtos em cada um.
function blocosQueFaltam(items, c, e, n, h) {
  const l = pendentes(items, e, h), curtos = l.filter((k) => blocosDe(k) === 1).length;
  return l.filter((k) => blocosDe(k) > 1).reduce((t, k) => t + falta(items, k, c, h), 0) + Math.ceil(curtos / n);
}
// Quantos tópicos curtos por bloco cada matéria precisa juntar, com folga para dias perdidos. No máximo quatro.
function ritmoDe(items, c) {
  const h = hoje(), lim = limiteDe(c), sem = semanaDe(items, c), dias = lim ? Array.from({ length: dif(h, lim) + 1 }, (_, i) => diaSemana(soma(h, i))) : [];
  return new Map(c.materias.map((e) => { const cabem = dias.filter((d) => sem[d].includes(e.id)).length * 0.85; return [e.id, lim ? [1, 2, 3, 4].find((n) => blocosQueFaltam(items, c, e, n, h) <= cabem) || 4 : 1]; }));
}
// Anda pela semana até tudo ser visto. Devolve a data, ou vazio se não couber antes da prova.
export function previsao(items, c) {
  const limite = limiteDe(c), h = hoje();
  if (!limite || !c.materias.length) return { limite, fim: "" };
  const sem = semanaDe(items, c), ritmo = ritmoDe(items, c), resta = new Map(c.materias.map((e) => [e.id, blocosQueFaltam(items, c, e, ritmo.get(e.id), h)])), acerto = notas(items, c, h);
  const abertas = () => new Map(c.materias.filter((e) => resta.get(e.id) > 0).map((e) => [e.id, e]));
  if (!abertas().size) return { limite, fim: h, completo: true };
  for (let d = h; d < c.prova; d = soma(d, 1)) {
    for (const id of ceder(sem[diaSemana(d)], [], abertas(), acerto)) if (resta.get(id) > 0) resta.set(id, resta.get(id) - 1);
    if (!abertas().size) return { limite, fim: d };
  }
  return { limite, fim: "" };
}
