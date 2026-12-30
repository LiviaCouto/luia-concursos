import { useEffect, useState } from "react";
import { gravar } from "../store.js";
import { hoje, itens, novoId, num } from "../lib.js";
import { Campo, Icone, Janela, useApp } from "../ui.jsx";

export const TIPOS = { teoria: "Teoria", questoes: "Questões", revisao: "Revisão", lei: "Lei seca", aula: "Videoaula" };

/* ---------- cronômetro ---------- */
// Fica fora dos dados do app: vale só neste aparelho e continua contando com a página fechada.
const LS = "luia-cronometro";
export function lerCronometro() { try { const o = JSON.parse(localStorage.getItem(LS)); return o && typeof o.acc === "number" ? o : null; } catch { return null; } }
export function guardarCronometro(o) { try { if (o) localStorage.setItem(LS, JSON.stringify(o)); else localStorage.removeItem(LS); } catch { /* segue só na memória */ } }
const passado = (t) => t.acc + (t.ini ? Date.now() - t.ini : 0);
const relogio = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), p = (x) => String(x).padStart(2, "0"); return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };

export function Cronometro() {
  const { cron, setCron, bib, todos, trocar, abrirRegistro, cargo } = useApp();
  const [, bater] = useState(0), rodando = !!cron?.ini;
  useEffect(() => { if (!rodando) return; const i = setInterval(() => bater((x) => x + 1), 1000); return () => clearInterval(i); }, [rodando]);
  if (!cron) return cargo?.materias.length ? <button type="button" className="flutua so-pc" aria-label="Usar cronômetro" title="Usar cronômetro" onClick={() => abrirRegistro()}><Icone nome="timer" /></button> : null;
  const nome = (cron.k && bib.topicos.get(cron.k)?.t) || todos.find((c) => c.id === cron.c)?.materias.find((e) => e.id === cron.e)?.nome || "Estudo";
  const concluir = () => {
    const parado = { ...cron, acc: passado(cron), ini: null };
    setCron(parado);
    if (cron.c !== cargo?.id && todos.some((c) => c.id === cron.c && !c.arq)) trocar(cron.c);
    abrirRegistro({ e: cron.e, k: cron.k, marca: cron.marca, m: Math.max(1, Math.round(parado.acc / 60000)), t: cron.marca === "c2" ? "revisao" : "teoria", cron: true });
  };
  return (
    <div className="cronometro" role="group" aria-label="Cronômetro de estudo">
      <span><b role="timer">{relogio(passado(cron))}</b><small>{nome}</small></span>
      <button type="button" aria-label={rodando ? "Pausar" : "Continuar"} onClick={() => setCron(rodando ? { ...cron, acc: passado(cron), ini: null } : { ...cron, ini: Date.now() })}><Icone nome={rodando ? "pausa" : "tocar"} /></button>
      <button type="button" className="fim" onClick={concluir}>Concluir</button>
    </div>
  );
}

/* ---------- janela de registro ---------- */
// "dados" pode trazer matéria, tópico e minutos já preenchidos, ou o id de um estudo para corrigir.
export function RegistrarEstudo({ dados = {}, fechar }) {
  const { items, bib, cargo: c, avisar, cron, setCron } = useApp();
  const velho = dados.id && items[dados.id], s = (v) => (v ? String(v) : "");
  const [f, setF] = useState(() => velho
    ? { d: velho.d, e: dados.e, k: dados.k || "", t: velho.t || "", c: s(velho.c), er: s(velho.e), b: s(velho.b), m: s(velho.m), marca: "" }
    : { d: hoje(), e: dados.e || c.materias[0].id, k: dados.k || "", t: dados.t || "teoria", c: "", er: "", b: "", m: s(dados.m), marca: dados.marca || "" });
  const set = (o) => setF((x) => ({ ...x, ...o })), e = c.materias.find((x) => x.id === f.e) || c.materias[0];
  const salvar = (ev) => {
    ev.preventDefault();
    const v = (x) => Math.round(num(x)), i = f.k.indexOf("-");
    const l = { ...velho, d: f.d || hoje(), a: f.k ? f.k.slice(0, i) : e.id, s: f.k ? f.k.slice(i + 1) : "", c: v(f.c), e: v(f.er), b: v(f.b), m: v(f.m) };
    if (f.t) l.t = f.t;
    if (!itens(l) && !l.m && !f.marca) return avisar("Preencha os minutos ou as questões");
    if (l.d > hoje()) return avisar("A data está no futuro");
    if (f.marca && !f.k) return avisar("Escolha o tópico que quer marcar");
    const m = {};
    if (itens(l) || l.m) m[velho ? dados.id : "log-" + novoId()] = l;
    if (f.marca) m["top-" + f.k] = { ...items["top-" + f.k], [f.marca]: true };
    gravar(m); if (dados.cron) setCron(null);
    avisar(velho ? "Estudo corrigido" : "Estudo salvo"); fechar();
  };
  const comecar = () => { setCron({ c: c.id, e: e.id, k: f.k, marca: f.marca, acc: 0, ini: Date.now() }); avisar("Cronômetro iniciado"); fechar(); };
  const n = (nome, k) => <Campo nome={nome}><input type="number" min="0" inputMode="numeric" value={f[k]} onChange={(x) => set({ [k]: x.target.value })} /></Campo>;
  return (
    <Janela titulo={velho ? "Corrigir estudo" : "Adicionar estudo"} texto={`${c.orgao}, ${c.curto || c.cargo}`} fechar={fechar}>
      <form className="grade" onSubmit={salvar} id="registrar">
        <Campo nome="Matéria" largo><select value={e.id} onChange={(x) => set({ e: x.target.value, k: "", marca: "" })}>{c.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Campo>
        <Campo nome="Tópico" largo><select value={f.k} onChange={(x) => set({ k: x.target.value, marca: x.target.value ? f.marca : "" })}><option value="">Matéria em geral</option>{e.top.map((k) => <option key={k} value={k}>{bib.topicos.get(k).t}</option>)}</select></Campo>
        <Campo nome="Tipo"><select value={f.t} onChange={(x) => set({ t: x.target.value })}>{velho && !velho.t && <option value="">Não informado</option>}{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
        <Campo nome="Data"><input type="date" value={f.d} max={hoje()} onChange={(x) => set({ d: x.target.value })} /></Campo>
        {n("Minutos", "m")}{n("Certas", "c")}{n("Erradas", "er")}{n("Em branco", "b")}
        <Campo nome="Marcar o tópico como" largo><select value={f.marca} onChange={(x) => set({ marca: x.target.value })}><option value="">Não marcar</option><option value="c1">Estudado</option><option value="c2">Revisado</option></select></Campo>
        <div className="acoes largo"><button className="botao">{velho ? "Salvar correção" : "Salvar estudo"}</button>{!velho && !cron && <button type="button" className="botao claro" onClick={comecar}><Icone nome="tocar" />Usar cronômetro</button>}{dados.cron && <button type="button" className="botao claro perigo" onClick={() => { setCron(null); fechar(); }}>Descartar tempo</button>}</div>
      </form>
    </Janela>
  );
}
