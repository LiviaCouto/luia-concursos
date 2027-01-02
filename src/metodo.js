// Método de estudo por questões, igual para qualquer concurso. Aqui ficam só as contas, a tela está em Hoje e em Planejamento.
import { blocosDe } from "./data/subtopicos.js";
import { aproveitamento, configuracao, diaSemana, dif, ehData, hoje, itens, lista, pertence, porTopico, soma } from "./lib.js";

// O dia de 2h: 10 min de revisão, 3 blocos de 35 e 5 de fechamento. Outros tempos seguem a mesma proporção.
export function dividirDia(min, bloco = 0, qtd = 0) {
  const rev = min >= 75 ? Math.round(min / 60) * 5 : 5, fim = 5, livre = Math.max(10, min - rev - fim);
  const k = qtd || (bloco ? Math.max(2, Math.round(livre / bloco)) : min < 75 ? 2 : Math.max(3, Math.round(livre / 40)));
  const m = Math.max(5, Math.floor(livre / k / 5) * 5);
  return { rev: Math.max(5, min - fim - m * k), fim, k, m };
}

/* ---------- fases, contadas de trás para a frente ---------- */
export const FASES = {
  base: { nome: "Primeira passada", texto: "Tópicos novos, com questões antes e depois da teoria." },
  fixa: { nome: "Fixação", texto: "Mais questões do que teoria, começando pelo que você mais erra." },
  reta: { nome: "Reta final", texto: "Só questões, revisões e simulados." },
};
// A primeira passada dura até o edital inteiro ser visto. As três últimas semanas são de questões, e a fixação fica entre as duas.
export function fasesDe(c, ini, fim) {
  if (!ehData(c.prova) || c.prova <= ini) return [];
  const r = soma(c.prova, -Math.min(21, Math.ceil(dif(ini, c.prova) / 4))), b = fim < ini ? ini : fim;
  const l = b < soma(r, -1) ? [["base", ini, b], ["fixa", soma(b, 1), soma(r, -1)], ["reta", r]] : [["base", ini, b], ["reta", soma(b, 1)]];
  return l.map(([id, de, ate]) => ({ id, de, ate: ate || soma(c.prova, -1) })).filter((f) => f.ate >= f.de);
}

/* ---------- edital completo sete dias antes da prova ---------- */
const diasDoTopico = (items) => { const g = new Map(); for (const l of lista(items, "log")) { const k = `${l.a}-${l.s}`; g.set(k, (g.get(k) || new Set()).add(l.d)); } return g; };
const faltaNo = (items, k, g) => (items["top-" + k]?.c1 ? 0 : Math.max(0, blocosDe(k) - (g.get(k)?.size || 0)));
// Blocos que cabem até a data limite. "zero" conta desde o começo do plano, como se nada tivesse sido visto.
export function prazoDe(items, c, zero) {
  const cf = configuracao(items), h = hoje(), g = zero ? new Map() : diasDoTopico(items), base = zero ? {} : items;
  const falta = new Map(c.materias.map((e) => [e.id, e.top.reduce((t, k) => t + faltaNo(base, k, g), 0)])), total = [...falta.values()].reduce((a, b) => a + b, 0);
  const de = zero || h < cf.ini ? cf.ini : h;
  if (!ehData(c.prova) || c.prova <= de) return { falta, total, limite: "", cabem: 0, porDia: [], uso: 1 };
  const limite = soma(c.prova, -7) > de ? soma(c.prova, -7) : soma(c.prova, -1), porDia = [];
  // Ritmo real: depois de uma semana de plano, conta a parte dos dias em que houve estudo.
  let previstos = 0, i = zero ? 0 : diasEstudados(items, c, cf.ini);
  for (let d = cf.ini; d < h; d = soma(d, 1)) if (cf.dias[diaSemana(d)]) previstos++;
  const uso = zero || previstos < 7 ? 1 : Math.min(1, Math.max(0.4, i / previstos));
  let cabem = 0;
  for (let d = de; d <= limite; d = soma(d, 1)) { const min = cf.dias[diaSemana(d)], k = min && !ehMistoDia(i++ ) ? dividirDia(min, cf.bloco).k * uso : 0; if (!min) i--; cabem += k; porDia.push([d, k]); }
  return { falta, total, limite, cabem, porDia, uso };
}
// Quando o edital inteiro fica visto, o que está mais atrasado e quantos tópicos curtos juntar por bloco para caber no prazo.
export function previsao(items, c) {
  const p = prazoDe(items, c), tops = [...new Set(c.materias.flatMap((e) => e.top))], feitos = tops.filter((k) => items["top-" + k]?.c1).length;
  const dias = Math.max(1, p.porDia.filter(([, k]) => k).length * p.uso), aperto = p.cabem ? p.total / p.cabem : p.limite ? 9 : 0;
  const maior = Math.max(0, ...p.falta.values()), limita = (x) => Math.min(3, Math.max(1, Math.ceil(x)));
  const juntar = p.limite && p.total ? Math.max(limita(aperto / 0.9), limita(maior / (dias * 0.8))) : 1;
  // Uma matéria costuma entrar dia sim, dia não. A que precisa de mais do que isso passa na frente.
  const urgentes = p.limite ? [...p.falta].filter(([, f]) => f / juntar > dias * 0.4).sort((a, b) => b[1] - a[1]).map(([id]) => id) : [];
  const precisa = Math.max((p.total / juntar) * 1.1, juntar > 1 ? Math.min(p.total, p.cabem) * 0.85 : 0);
  let t = 0, fim = p.limite;
  if (!p.total) fim = soma(hoje(), -1); else for (const [d, k] of p.porDia) { t += k; if (t >= precisa) { fim = d; break; } }
  return { limite: p.limite, falta: p.falta, dias, feitos, total: tops.length, juntar, aperto, urgentes, completo: !p.total, fim, cabe: !p.total || p.total <= p.cabem * 3 };
}
/* ---------- qual tópico estudar em cada bloco ---------- */
// Com 10 questões ou mais no tópico: abaixo de 60% volta com teoria, até 79% pede questões, a partir de 80% fica só na revisão.
export function passoDoTopico(o) {
  if (!o || itens(o) < 10) return "";
  const a = aproveitamento(o, false);
  return a < 60 ? "teoria" : a < 80 ? "questoes" : "revisao";
}
export function escolherTopico(items, e, fase, h = hoje(), plano = {}) {
  const notas = porTopico(items), dias = diasDoTopico(items);
  const l = e.top.map((k, i) => {
    const o = notas.get(k), ds = dias.get(k), feitas = ds ? ds.size : 0, blocos = blocosDe(k), c1 = items["top-" + k]?.c1;
    return { k, i, novo: !c1 && feitas < blocos, feitas, blocos, passo: passoDoTopico(o), a: o && aproveitamento(o, false), u: ds ? [...ds].sort().at(-1) : "" };
  });
  const fila = l.filter((x) => x.u !== h), antigo = (x, y) => (x.u < y.u ? -1 : x.u > y.u ? 1 : x.i - y.i), nota = (x, y) => (x.a ?? 50) - (y.a ?? 50) || antigo(x, y);
  // Tópico grande começado continua primeiro. Enquanto houver tópico novo, o fraco volta só depois de uma semana.
  const novos = fila.filter((x) => x.novo).sort((x, y) => !!y.feitas - !!x.feitas || x.i - y.i), semana = (x) => x.u <= soma(h, -7);
  const volta = fila.filter((x) => !x.novo && x.passo === "teoria" && (!novos.length || (semana(x) && !(plano.aperto > 0.8)))).sort(nota);
  const treino = fila.filter((x) => !x.novo && (x.passo === "questoes" || !x.passo)).sort(nota);
  const x = (novos[0]?.feitas ? novos : [...volta, ...novos, ...treino])[0] || [...fila].sort(antigo)[0] || l[0];
  if (!x) return { k: "", tipo: "", nota: "", junto: [] };
  const tipo = !x.novo && fase === "reta" ? "questoes" : x.novo || x.passo === "teoria" ? "teoria" : "questoes";
  const junto = x.novo && x.blocos === 1 && plano.juntar > 1 ? novos.filter((y) => y !== x && y.blocos === 1).slice(0, plano.juntar - 1).map((y) => y.k) : [];
  const nota_ = x.novo ? (x.blocos > 1 ? `parte ${x.feitas + 1} de ${x.blocos}` : "") : x.passo === "teoria" ? `acerto de ${x.a}%, volta com teoria` : x.passo === "questoes" ? `acerto de ${x.a}%, mais questões` : x.passo ? `acerto de ${x.a}%, manter` : "faltam questões";
  return { k: x.k, tipo, nota: nota_, junto, parcial: x.novo && x.feitas + 1 < x.blocos };
}

/* ---------- o que fazer dentro do bloco ---------- */
export function passosDoBloco(m, tipo, fase) {
  const erros = Math.min(5, Math.max(2, Math.round((m * 3) / 35)));
  if (tipo !== "teoria") { const t = fase === "reta" ? 0 : Math.round(m / 7); return [[m - erros - t, "Questões do tópico, sem consultar"], ...(t ? [[t, "Rever só a teoria do que errou"]] : []), [erros, "Anotar cada erro em uma linha, com o motivo"]]; }
  const antes = Math.max(2, Math.round(m / 7)), teoria = Math.round((m * 2) / 7);
  return [[antes, `${Math.max(2, antes)} questões antes da teoria`], [teoria, "Teoria só do que errou ou não sabia"], [m - antes - teoria - erros, "Mais questões do tópico"], [erros, "Anotar cada erro em uma linha, com o motivo"]];
}

/* ---------- dia misto ---------- */
// Depois de 6 dias estudados, um dia mistura a semana. Conta os dias até ontem, para hoje não mudar no meio do estudo.
export const diasEstudados = (items, c, ini, h = hoje()) => new Set(lista(items, "log").filter(pertence(c)).map((l) => l.d).filter((d) => d >= ini && d < h)).size;
export const ehMistoDia = (n) => n % 7 === 6;
export function diaMisto(items, c, min, h = hoje()) {
  const { rev, fim } = dividirDia(min), livre = min - rev - fim, meu = pertence(c), logs = lista(items, "log").filter(meu).filter((l) => l.d < h && l.d >= soma(h, -14));
  const dias = [...new Set(logs.map((l) => l.d))].sort().slice(-6), mats = c.materias.filter((e) => logs.some((l) => dias.includes(l.d) && (l.s !== "" && l.s != null ? e.top.includes(`${l.a}-${l.s}`) : l.a === e.id)));
  const notas = porTopico(items), fracos = c.materias.flatMap((e) => e.top.map((k) => ({ e, k, o: notas.get(k) }))).filter((x) => x.o && itens(x.o) >= 5).map((x) => ({ ...x, a: aproveitamento(x.o, false) })).filter((x) => x.a < 80).sort((a, b) => a.a - b.a).slice(0, 3);
  const red = c.disc ? Math.min(60, Math.round((livre * 0.4) / 5) * 5) : 0, fr = Math.round((livre * (red ? 0.25 : 0.4)) / 5) * 5;
  return { rev, fim, mats, fracos, partes: [["mistas", livre - red - fr], ["fracos", fr], ["redacao", red]].filter(([, m]) => m > 0) };
}
