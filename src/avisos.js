// Central de avisos. Uma busca diária grava avisos.json na branch "avisos" deste repositório, só com dados públicos de editais.
//   dec-<id>  decisão sobre um aviso: { s: "sim" ou "nao", ref: chave criada, visto, v: mudança desfeita }
import { useEffect, useState } from "react";
import { AREAS, ehData, linkSeguro, lista, normal, novoId, porProva } from "./lib.js";

const ARQUIVO = "https://raw.githubusercontent.com/LiviaCouto/luia-concursos/avisos/avisos.json", LS = "luia-avisos";
export const TIPOS = { concurso: "Concurso", mestrado: "Mestrado", curso: "Curso" };
const PREFIXO = { mestrado: "mest-", curso: "curso-" }; // o que não é concurso fica fora do ciclo e do edital
const CONFERIDO = "2026-12-29"; // data dos concursos que já vêm no app
const guardado = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };

// Busca ao abrir e ao voltar para a página. Sem internet, usa a última cópia.
export function useAvisos() {
  const [o, setO] = useState(guardado);
  useEffect(() => {
    const f = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const n = await (await fetch(ARQUIVO, { cache: "no-cache" })).json();
        if (!Array.isArray(n?.avisos)) return;
        setO(n); localStorage.setItem(LS, JSON.stringify(n));
      } catch { /* fica com a cópia */ }
    };
    f(); addEventListener("visibilitychange", f); return () => removeEventListener("visibilitychange", f);
  }, []);
  return o;
}

const t = (v, n = 1500) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, n) : ""), d = (v) => (ehData(v) ? v : "");
export function lerAviso(o) {
  const tipo = PREFIXO[o.tipo] ? o.tipo : "concurso", insc = d(o.prazo_inscricao);
  return {
    id: t(o.id, 120).replace(/[^\w-]/g, ""), tipo, grupo: t(o.grupo, 60), titulo: t(o.titulo, 200), orgao: t(tipo === "concurso" ? o.concurso : o.instituicao, 200) || t(o.titulo, 200), cargo: t({ mestrado: o.programa, curso: o.curso, concurso: o.cargo }[tipo], 200), area: t(o.area, 100),
    status: insc || /^edital publicado/.test(normal(t(o.situacao))) ? "edital" : "aguardando", situacao: t(o.situacao, 200), resumo: t(o.resumo), dia: d(o.data_aviso), inscDe: d(o.inicio_inscricao), inscAte: insc, prova: d(o.data_prova), link: linkSeguro(o.fonte_oficial),
    vagas: t(o.vagas, 200), salario: t(o.salario, 100), taxa: t(o.taxa, 100), banca: t(o.banca, 100), requisitos: t(o.requisitos), cidade: t(o.cidade, 200), linha: t(o.linha_de_pesquisa), modalidade: t(o.modalidade, 60), formato: t(o.formato_das_aulas, 400), etapas: t(o.etapas_selecao), bolsa: t(o.bolsa, 300), carga: t(o.carga_horaria, 100), certificado: t(o.certificado, 200), inicio: t(o.inicio_aulas, 100),
  };
}

const CAMPOS = { inscDe: "Início da inscrição", inscAte: "Fim da inscrição", prova: "Prova", status: "Situação" };
// Devolve os concursos, mestrados e cursos com as datas novas já aplicadas, os alertas novos, as mudanças para ver e os recusados.
// Nada é gravado: a mudança vem do aviso mais novo que a última edição feita no app. "Desfazer" guarda a assinatura dela em v.
export function central(items, base, crus) {
  const todos = [...base], mests = lista(items, "mest"), cursos = lista(items, "curso"), lugares = { concurso: todos, mestrado: mests, curso: cursos }, r = { novos: [], mudancas: [], recusados: [] };
  for (const a of (Array.isArray(crus) ? crus : []).filter((o) => o && typeof o === "object").map(lerAviso)) {
    if (!a.id || !a.titulo) continue;
    const dec = items["dec-" + a.id], lugar = lugares[a.tipo];
    if (dec?.s === "nao") { r.recusados.push(a); continue; }
    const meu = (c) => (dec?.ref ? dec.ref === (a.tipo === "concurso" ? "conc-" + c.id : c.id) : a.tipo === "concurso" && !!a.grupo && c.grupo === a.grupo);
    if (!lugar.some(meu)) { if (!dec && !a.grupo) r.novos.push(a); continue; }
    const difs = new Map();
    // A banca que faltava entra sem alerta.
    if (a.banca) lugar.forEach((c, i) => { if (meu(c) && !c.banca) lugar[i] = { ...c, banca: a.banca }; });
    lugar.forEach((c, i) => {
      if (!meu(c) || c.arq || a.dia <= (c.dm || CONFERIDO)) return;
      const n = {};
      for (const k of Object.keys(CAMPOS)) {
        // Um aviso não apaga data nem volta um edital publicado para "aguardando".
        if (!a[k] || a[k] === (c[k] || "") || (k === "status" && (a.tipo !== "concurso" || a.status !== "edital"))) continue;
        n[k] = a[k]; difs.set(k, { k, nome: CAMPOS[k], de: c[k] || "", para: a[k] });
      }
      const v = Object.entries(n).map((x) => x.join("")).join("|");
      if (v && dec?.v !== v) lugar[i] = { ...c, ...n, ...(n.prova ? { provaTxt: "" } : {}), ...(n.inscAte || n.inscDe ? { inscTxt: "" } : {}) };
    });
    const v = [...difs.values()].map((x) => x.k + x.para).join("|");
    if (v && dec?.v !== v && dec?.visto !== v) r.mudancas.push({ ...a, difs: [...difs.values()], v });
  }
  const ordem = (x, y) => ((x.inscAte || "9") < (y.inscAte || "9") ? -1 : 1);
  return { ...r, novos: r.novos.sort(ordem), mudancas: r.mudancas.sort(ordem), todos: todos.sort(porProva), mests: mests.sort(ordem), cursos: cursos.sort(ordem) };
}

// Avisos, mestrados e cursos trazem a área em texto livre. Aqui ela vira uma das quatro áreas do site.
export function areaDe(a) {
  if (AREAS.includes(a.area)) return a.area;
  const n = normal(`${a.area || ""} ${a.cargo || ""}`);
  if (/professor|docente|educac|ensino|letras|linguist|portugues/.test(n)) return "Educação";
  if (/\bti\b|sistema|dados|tecnologia|computac|software|informatica|inteligencia artificial|ciberne|seguranca da info/.test(n)) return "TI";
  return /qualquer|superior/.test(n) ? "Qualquer formação" : "Outra";
}

export function querer(a, todos, dia) {
  const id = "a" + novoId(), dec = (ref) => ({ ["dec-" + a.id]: { s: "sim", ref } }), dm = a.dia > dia ? a.dia : dia;
  if (a.tipo !== "concurso") {
    const { id: _, tipo, grupo, titulo, status, prova, salario, banca, dia: __, ...x } = a;
    const chave = PREFIXO[tipo] + id;
    return { [chave]: { ...Object.fromEntries(Object.entries(x).filter((v) => v[1])), dm }, ...dec(chave) };
  }
  const n = normal(a.area + " " + a.cargo), area = areaDe(a);
  // Professor de Português começa com as matérias mais comuns, marcadas como "A confirmar no edital".
  const base = /professor/.test(n) && /portugue/.test(n) ? (todos.find((c) => c.id === "vitoria")?.materias || []).filter((e) => e.id !== "munic").map((e) => ({ ...e, q: null, conf: "provavel" })) : [];
  const conc = { grupo: id, orgao: a.orgao, cargo: a.cargo || "Cargo a definir", curto: "", area, status: a.status, banca: a.banca, vagas: a.vagas, salario: a.salario, inscDe: a.inscDe, inscAte: a.inscAte, prova: a.prova, link: a.link, obs: [a.taxa && `Taxa: ${a.taxa}.`, a.resumo].filter(Boolean).join(" ").slice(0, 1000), saldo: false, datas: [], materias: base, dm };
  return { ["conc-" + id]: conc, ...dec("conc-" + id) };
}
export const naoQuerer = (a) => ({ ["dec-" + a.id]: { s: "nao" } });
export const desfazer = (items, a) => ({ ["dec-" + a.id]: { s: "sim", ...items["dec-" + a.id], v: a.v } });
export const vi = (items, a) => ({ ["dec-" + a.id]: { s: "sim", ...items["dec-" + a.id], visto: a.v } });
