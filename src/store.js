// Dados do app: um mapa simples { chave: valor }.
//   cfg            configurações          top-<matéria>-<tópico>  {c1: 1ª passada, c2: revisão}
//   log-<id>       estudo lançado         erro-<id>               caderno de erros
//   sim-<id>       simulado               crono-<id>              etapa do edital cumprida
//   conc-<id>      concurso criado/editado mat-<id>               matéria ou tópicos criados
//   rot-<cargo>    rotina da semana       disc-, radar-           formatos antigos, preservados
// Tudo fica no localStorage. Quando o app roda como artifact do Claude, também sincroniza com a conta.
import { useSyncExternalStore } from "react";

const LS = "anpd-c3-v1";
const CHAVE = /^(cfg$|(log|top|erro|sim|disc|crono|radar|conc|mat|rot)-[\w-]+$)/;
let items = {}, sujo = {}, estado = "Salvo neste aparelho", col = null, ocupado = false;
const ouvintes = new Set();
let foto = { items, estado };

function avisar() { foto = { items, estado }; ouvintes.forEach((f) => f()); }
function ler() {
  try { const o = JSON.parse(localStorage.getItem(LS) || "{}"); items = o.items || {}; sujo = o.dirty || {}; } catch { items = {}; sujo = {}; }
}
function guardar() {
  try { localStorage.setItem(LS, JSON.stringify({ items, dirty: sujo })); return true; }
  catch { estado = "Não consegui salvar neste aparelho. Baixe uma cópia em Ajustes."; return false; }
}
ler(); avisar();
// Outra aba aberta no mesmo navegador.
addEventListener("storage", (e) => { if (e.key === LS && !col) { ler(); avisar(); } });

export const useDados = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => foto);

// Grava várias chaves de uma vez. Valor null apaga a chave.
export function gravar(mudancas) {
  items = { ...items };
  for (const [k, v] of Object.entries(mudancas)) { if (v) items[k] = v; else delete items[k]; if (nuvem) sujo[k] = 1; }
  guardar(); avisar(); enviar();
}
export const mudarCfg = (o) => gravar({ cfg: { ...items.cfg, ...o } });

const nuvem = typeof window !== "undefined" && !!window.claude?.use;
async function enviar() {
  if (!col || ocupado) return;
  ocupado = true; let falhou = false;
  for (let k; (k = Object.keys(sujo)[0]); ) {
    const v = items[k];
    try { if (v) await col.doc(k).set(v); else await col.doc(k).delete(); if (items[k] === v) delete sujo[k]; guardar(); }
    catch { falhou = true; break; }
  }
  ocupado = false;
  estado = falhou ? "Sem conexão. Guardado neste aparelho, vou tentar de novo." : "Salvo na sua conta, só você vê";
  avisar();
  if (falhou) setTimeout(enviar, 15000);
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
      guardar(); if (!Object.keys(sujo).length) estado = "Salvo na sua conta, só você vê"; avisar();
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
