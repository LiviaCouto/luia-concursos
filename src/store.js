// Dados do app: um mapa simples { chave: valor }.
//   cfg            configurações          top-<matéria>-<tópico>  {c1: estudado, c2: revisado, s: subtópicos marcados, d: dia}
//   log-<id>       estudo lançado         erro-<id>               caderno de erros
//   sim-<id>       simulado               crono-<id>              etapa do edital cumprida
//   conc-<id>      concurso criado/editado mat-<id>               matéria ou tópicos criados
//   rot-<cargo>_fixa  semana editada e troca de hoje (semana.js)
//   rot-<cargo>, ciclo-<cargo>, disc-, radar-  formatos antigos, preservados
//   rev-<matéria>-<tópico> revisão agendada
//   dec-<id>       decisão sobre um aviso mest-<id>, curso-<id>  mestrado e curso no Radar
//   Nos estudos: d data, a matéria, s tópico, t tipo, c certas, e erradas, b em branco, m minutos.
// Tudo fica no localStorage. Com login (nuvem.js) ou dentro do Claude, também sincroniza com a conta.
import { useSyncExternalStore } from "react";

const BASE = "anpd-c3-v1", MIGROU = "luia-migrado";
let LS = BASE;
const CHAVE = /^(cfg$|(log|top|erro|sim|disc|crono|radar|conc|mat|rot|rev|ciclo|dec|mest|curso)-[\w-]+$)/;
let items = {}, sujo = {}, estado = "Salvo neste aparelho", col = null, ocupado = false;
const ouvintes = new Set();
let foto = { items, estado };

function avisar() { foto = { items, estado }; ouvintes.forEach((f) => f()); }
function ler() {
  try { const o = JSON.parse(localStorage.getItem(LS) || "{}"); items = o.items || {}; sujo = o.dirty || {}; } catch { items = {}; sujo = {}; }
}
function guardar() {
  try { localStorage.setItem(LS, JSON.stringify({ items, dirty: sujo })); return true; }
  catch { estado = tab ? "Sem espaço para guardar neste aparelho. Fique com internet para salvar na conta." : "Não consegui salvar neste aparelho. Baixe uma cópia em Preferências."; return false; }
}
ler(); avisar();
// Outra aba aberta no mesmo navegador.
addEventListener("storage", (e) => { if (e.key === LS && !col) { ler(); avisar(); } });

export const useDados = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => foto);

// Grava várias chaves de uma vez. Valor null apaga a chave.
export function gravar(mudancas) {
  items = { ...items }; versao++;
  for (const [k, v] of Object.entries(mudancas)) { if (v) items[k] = v; else delete items[k]; if (nuvem || tab) sujo[k] = 1; }
  guardar(); avisar(); enviar();
}
export const mudarCfg = (o) => gravar({ cfg: { ...items.cfg, ...o } });

const nuvem = typeof window !== "undefined" && !!window.claude?.use;
const SALVO = "Salvo na sua conta, só você vê";
let tab = null, espera = 0, versao = 0;
async function enviar() {
  if ((!col && !tab) || ocupado) return;
  ocupado = true; let falhou = false;
  const t = tab;
  for (let k; (k = Object.keys(sujo)[0]); ) {
    const v = items[k];
    try {
      if (t) await t.gravar(k, v); else if (v) await col.doc(k).set(v); else await col.doc(k).delete();
      if (t !== tab) break;
      if (items[k] === v) delete sujo[k]; guardar();
    } catch { falhou = true; break; }
  }
  ocupado = false;
  if (t !== tab) return;
  estado = falhou ? "Sem conexão. Guardado neste aparelho, vou tentar de novo." : SALVO;
  avisar();
  clearTimeout(espera); if (falhou) espera = setTimeout(enviar, 15000);
}

/* ---------- conta com login (Supabase) ---------- */
// Cada conta tem a sua cópia no aparelho. No primeiro login, o que já estava aqui sobe para a conta.
export async function abrirConta(id, tabela) {
  if (tab && LS === `${BASE}:${id}`) return enviar();
  const antigo = localStorage.getItem(MIGROU) ? {} : JSON.parse(localStorage.getItem(BASE) || "{}").items || {};
  LS = `${BASE}:${id}`; tab = tabela; ler(); estado = "Abrindo sua conta"; avisar();
  await receber(antigo);
}
async function receber(antigo) {
  const t = tab;
  if (!t) return;
  try {
    const v = versao, n = await t.ler();
    if (t !== tab) return;
    if (v !== versao) return receber(antigo); // algo mudou durante a leitura
    if (antigo) {
      for (const [k, v] of Object.entries(antigo)) if (!(k in n) && !(k in items)) { items = { ...items, [k]: v }; sujo[k] = 1; }
      localStorage.setItem(MIGROU, "1");
    }
    // O que ainda não subiu deste aparelho vale mais do que a nuvem.
    for (const k of Object.keys(sujo)) { if (items[k]) n[k] = items[k]; else delete n[k]; }
    items = n; estado = SALVO; guardar(); avisar(); enviar();
  } catch {
    if (t !== tab) return;
    estado = "Sem conexão. Mostrando a cópia deste aparelho."; avisar();
    clearTimeout(espera); espera = setTimeout(() => receber(antigo), 15000);
  }
}
// Ao voltar para a página, busca o que mudou em outro aparelho.
addEventListener("visibilitychange", () => { if (tab && document.visibilityState === "visible" && !ocupado) receber(); });
export async function fecharConta() {
  await enviar();
  if (Object.keys(sujo).length) return false;
  clearTimeout(espera); localStorage.removeItem(LS);
  tab = null; LS = BASE; items = {}; sujo = {}; avisar();
  return true;
}

export async function conectar() {
  if (!nuvem || col) return;
  try {
    const [u, db] = await Promise.all([window.claude.use("user"), window.claude.use("db")]);
    const id = u && db && (await u.id());
    if (!id) return;
    col = db.collection("data/users/" + id);
    col.onSnapshot((s) => {
      if (s.metadata?.fromCache && !s.docs.length) return;
      const n = {};
      s.docs.forEach((d) => { if (!sujo[d.id]) n[d.id] = d.data(); });
      Object.keys(sujo).forEach((k) => { if (items[k]) n[k] = items[k]; });
      if (JSON.stringify(n) !== JSON.stringify(items)) items = n;
      guardar(); if (!Object.keys(sujo).length) estado = SALVO; avisar();
    }, () => { estado = "Não consegui abrir sua conta. Guardado neste aparelho."; avisar(); });
    enviar();
  } catch { /* segue com os dados do aparelho */ }
}

/* ---------- cópia de segurança ---------- */
export async function exportar(nome) {
  const texto = JSON.stringify(items, null, 1);
  if (nuvem) { const d = await window.claude.use("downloads"); if (!d) throw new Error("sem download"); await d.save({ filename: nome, data: texto }); return; }
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  a.href = url; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Junta o arquivo ao que já existe: chaves iguais são trocadas, o resto fica.
export function importar(texto) {
  const o = JSON.parse(texto), m = {};
  if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (CHAVE.test(k) && v && typeof v === "object") m[k] = v;
  if (!Object.keys(m).length) throw new Error("arquivo sem dados");
  gravar(m);
  return Object.keys(m).length;
}
