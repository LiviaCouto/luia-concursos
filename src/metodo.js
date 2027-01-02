// Método de estudo por questões, igual para qualquer concurso. Aqui ficam só as contas, a tela está em Hoje e em Planejamento.
import { aproveitamento, dif, ehData, hoje, itens, lista, pertence, porTopico, soma } from "./lib.js";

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
export function fasesDe(c, ini) {
  if (!ehData(c.prova) || c.prova <= ini) return [];
  const total = dif(ini, c.prova), reta = Math.min(21, Math.ceil(total / 4)), fixa = Math.round((total - reta) / 3);
  const r = soma(c.prova, -reta), x = soma(r, -fixa);
  return [{ id: "base", de: ini, ate: soma(x, -1) }, { id: "fixa", de: x, ate: soma(r, -1) }, { id: "reta", de: r, ate: soma(c.prova, -1) }].filter((f) => f.ate >= f.de);
}
export const faseEm = (c, ini, d = hoje()) => fasesDe(c, ini).findLast((f) => f.de <= d)?.id || "base";

/* ---------- qual tópico estudar em cada bloco ---------- */
// Com 10 questões ou mais no tópico: abaixo de 60% volta com teoria, até 79% pede questões, a partir de 80% fica só na revisão.
export function passoDoTopico(o) {
  if (!o || itens(o) < 10) return "";
  const a = aproveitamento(o, false);
  return a < 60 ? "teoria" : a < 80 ? "questoes" : "revisao";
}
export function escolherTopico(items, e, fase, h = hoje()) {
  const notas = porTopico(items), ult = new Map();
  for (const l of lista(items, "log")) { const k = `${l.a}-${l.s}`; if (!(ult.get(k) > l.d)) ult.set(k, l.d); }
  const l = e.top.map((k, i) => { const o = notas.get(k), novo = !items["top-" + k]?.c1 && !ult.has(k); return { k, i, novo, passo: passoDoTopico(o), a: o && aproveitamento(o, false), u: ult.get(k) || "" }; });
  const fila = l.filter((x) => x.u !== h), antigo = (x, y) => (x.u < y.u ? -1 : x.u > y.u ? 1 : x.i - y.i), nota = (x, y) => (x.a ?? 50) - (y.a ?? 50) || antigo(x, y);
  // Na primeira passada, tópico fraco volta depois de uma semana, para não travar os novos.
  const volta = fila.filter((x) => x.passo === "teoria" && (fase !== "base" || x.u <= soma(h, -7))).sort(nota), novos = fila.filter((x) => x.novo);
  const treino = fila.filter((x) => !x.novo && (x.passo === "questoes" || !x.passo)).sort(nota);
  const x = (fase === "reta" ? [...volta, ...treino, ...novos] : fase === "fixa" ? [...volta, ...novos, ...treino] : [...volta, ...novos, ...treino])[0] || [...fila].sort(antigo)[0] || l[0];
  if (!x) return { k: "", tipo: "", nota: "" };
  const tipo = fase === "reta" ? "questoes" : x.novo || x.passo === "teoria" ? "teoria" : "questoes";
  return { k: x.k, tipo, nota: x.novo ? "tópico novo" : x.passo === "teoria" ? `acerto de ${x.a}%, volta com teoria` : x.passo === "questoes" ? `acerto de ${x.a}%, mais questões` : x.passo ? `acerto de ${x.a}%, manter` : "faltam questões" };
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
