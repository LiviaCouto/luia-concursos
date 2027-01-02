import { useEffect, useState } from "react";
import { gravar } from "../store.js";
import { agendar, bs, hm, hoje, itens, lancar, novoId, num, semEstudo } from "../lib.js";
import { Campo, Icone, Janela, Onde, OpcoesMateria, Segmentos, Tempo, useApp } from "../ui.jsx";

export const TIPOS = { teoria: "Teoria", questoes: "Questões", revisao: "Revisão", lei: "Lei seca", aula: "Videoaula" };

/* ---------- cronômetro ---------- */
// Fica fora dos dados do app: vale só neste aparelho e continua contando com a página fechada.
const LS = "luia-cronometro";
export function lerCronometro() { try { const o = JSON.parse(localStorage.getItem(LS)); return o && typeof o.acc === "number" ? o : null; } catch { return null; } }
export function guardarCronometro(o) { try { if (o) localStorage.setItem(LS, JSON.stringify(o)); else localStorage.removeItem(LS); } catch { /* segue só na memória */ } }
const passado = (t) => t.acc + (t.ini ? Date.now() - t.ini : 0);
const relogio = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), p = (x) => String(x).padStart(2, "0"); return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };

function useCronometro() {
  const { cron, setCron, bib, todos, trocar, abrirRegistro, cargo } = useApp();
  const [, bater] = useState(0), rodando = !!cron?.ini;
  useEffect(() => { if (!rodando) return; const i = setInterval(() => bater((x) => x + 1), 1000); return () => clearInterval(i); }, [rodando]);
  if (!cron) return null;
  const ms = passado(cron), e = todos.find((c) => c.id === cron.c)?.materias.find((x) => x.id === cron.e), mat = e?.nome || "Estudo", topico = (cron.k && bib.topicos.get(cron.k)?.t) || "";
  return {
    ms, rodando, e, mat, topico, alvo: cron.alvo || 0,
    alternar: () => setCron(rodando ? { ...cron, acc: passado(cron), ini: null } : { ...cron, ini: Date.now() }),
    concluir: () => {
      const parado = { ...cron, acc: passado(cron), ini: null };
      setCron(parado);
      if (cron.c !== cargo?.id && todos.some((c) => c.id === cron.c && !c.arq)) trocar(cron.c);
      abrirRegistro({ e: cron.e, k: cron.k, junto: cron.junto, marca: cron.marca, m: Math.max(1, Math.round(parado.acc / 60000)), t: cron.t || (cron.marca === "c2" ? "revisao" : "teoria"), cron: true });
    },
  };
}
const BotaoPausa = ({ x, grande }) => <button type="button" className={grande ? "botao claro" : ""} aria-label={grande ? undefined : x.rodando ? "Pausar" : "Continuar"} onClick={x.alternar}><Icone nome={x.rodando ? "pausa" : "tocar"} />{grande && (x.rodando ? "Pausar" : "Continuar")}</button>;

// Em Hoje o cronômetro é um cartão. Nas outras telas, fica flutuando no canto enquanto está ligado.
export function Cronometro() {
  const { aba } = useApp(), x = useCronometro();
  if (aba === "hoje") return null;
  if (!x) return null;
  return (
    <div className="cronometro" role="group" aria-label="Cronômetro de estudo">
      <span><b role="timer">{relogio(x.ms)}</b><small>{[x.e?.parte.replace("Conhecimentos ", ""), x.mat].filter(Boolean).join(", ")}</small>{x.topico && <small>{x.topico}</small>}</span><BotaoPausa x={x} /><button type="button" className="fim" onClick={x.concluir}>Salvar</button>
    </div>
  );
}
export function CartaoCronometro({ sugestao }) {
  const { cargo: c, bib, setCron } = useApp(), x = useCronometro();
  const [f, setF] = useState(null), e = c.materias.find((m) => m.id === (f?.e || sugestao?.e.id)) || c.materias[0], k = f ? f.k : sugestao?.k || "";
  const iniciar = () => { const s = !f && sugestao; setCron({ c: c.id, e: e.id, k, marca: !k ? "" : s?.rev ? "c2" : "c1", t: s?.tipo || "", alvo: s?.m || 0, acc: 0, ini: Date.now() }); setF(null); };
  return (
    <section className={x ? "cartao cron-cartao ligado" : "cartao cron-cartao"} aria-label="Cronômetro">
      <div className="cron-tempo"><h2><Icone nome="timer" />Cronômetro</h2><b role="timer">{relogio(x ? x.ms : 0)}</b>
        {x && <small>{x.rodando ? "Contando" : "Pausado"}{x.alvo ? `, bloco de ${hm(x.alvo)}` : ""}</small>}
        {x?.alvo > 0 && <div className="trilho"><i className="terra" style={{ width: `${Math.min(100, x.ms / 600 / x.alvo)}%` }} /></div>}</div>
      {x ? <div className="cron-info"><p><Onde e={x.e} nome={x.mat} />{x.topico}</p><div className="acoes"><BotaoPausa x={x} grande /><button type="button" className="botao" onClick={x.concluir}>Salvar estudo</button></div></div>
        : <div className="cron-info">
          <Campo nome="Matéria"><select value={e.id} onChange={(v) => setF({ e: v.target.value, k: "" })}><OpcoesMateria mats={c.materias} /></select></Campo>
          <Campo nome="Tópico"><select value={k} onChange={(v) => setF({ e: e.id, k: v.target.value })}><option value="">Matéria em geral</option>{e.top.map((t) => <option key={t} value={t}>{bib.topicos.get(t).t}</option>)}</select></Campo>
          <button type="button" className="botao" onClick={iniciar}><Icone nome="tocar" />Iniciar</button>
        </div>}
    </section>
  );
}

/* ---------- janela de registro ---------- */
// "dados" pode trazer matéria, tópico e minutos já preenchidos, ou o id de um estudo para corrigir.
export function RegistrarEstudo({ dados = {}, fechar }) {
  const { items, bib, cargo: c, avisar, setCron } = useApp(), [caderno, setCaderno] = useState(!!dados.caderno);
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
    if (!itens(l) && !l.m && !f.marca) return avisar("Preencha o tempo ou as questões");
    if (l.d > hoje()) return avisar("A data está no futuro");
    if (f.marca && !f.k) return avisar("Escolha o tópico que quer marcar");
    const m = {};
    if (velho) m[dados.id] = l;
    if (f.marca) m["top-" + f.k] = { ...items["top-" + f.k], [f.marca]: true };
    // Tópicos curtos feitos no mesmo bloco ficam marcados e entram na revisão junto com o principal.
    if (!velho && f.marca && f.k === dados.k) for (const k of dados.junto || []) { const j = k.lastIndexOf("-"); m["top-" + k] = { ...items["top-" + k], [f.marca]: true }; if (l.m || itens(l)) Object.assign(m, agendar(items, { ...l, a: k.slice(0, j), s: k.slice(j + 1), c: 0, e: 0, b: 0 })); }
    const salvou = itens(l) || l.m, mudouTopico = velho && (velho.a !== l.a || String(velho.s) !== String(l.s));
    if (mudouTopico) Object.assign(m, semEstudo(items, dados.id));
    const volta = salvou && (!velho || mudouTopico) && lancar(items, c, { [velho ? dados.id : "log-" + novoId()]: l }, m).volta;
    const rev = Object.entries(m).find(([k, v]) => k.startsWith("rev-") && v)?.[1];
    gravar(m); if (dados.cron) setCron(null);
    avisar(velho ? "Estudo corrigido" : volta ? "Estudo salvo. Você fechou uma volta do ciclo" : rev?.next ? `Estudo salvo. Revisão em ${bs(rev.next)}` : "Estudo salvo"); fechar();
  };
  const n = (nome, k) => <Campo nome={nome}><input type="number" min="0" inputMode="numeric" value={f[k]} onChange={(x) => set({ [k]: x.target.value })} /></Campo>;
  return (
    <Janela titulo={velho ? "Corrigir estudo" : "Adicionar estudo"} texto={`${c.orgao}, ${c.curto || c.cargo}`} fechar={fechar} cuidar>
      {!velho && !dados.cron && <Segmentos valor={caderno} mudar={setCaderno} opcoes={[[false, "Um estudo"], [true, "Caderno de questões"]]} />}
      {caderno ? <Caderno fechar={fechar} inicial={f.k || e.id} /> : <form className="grade" onSubmit={salvar} id="registrar">
        <p className="largo"><Onde e={e} /></p>
        <Campo nome="Matéria" largo><select value={e.id} onChange={(x) => set({ e: x.target.value, k: "", marca: "" })}><OpcoesMateria mats={c.materias} /></select></Campo>
        <Campo nome="Tópico" largo><select value={f.k} onChange={(x) => set({ k: x.target.value, marca: x.target.value ? f.marca : "" })}><option value="">Matéria em geral</option>{e.top.map((k) => <option key={k} value={k}>{bib.topicos.get(k).t}</option>)}</select></Campo>
        <Campo nome="Tipo"><select value={f.t} onChange={(x) => set({ t: x.target.value })}>{velho && !velho.t && <option value="">Não informado</option>}{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
        <Campo nome="Data"><input type="date" value={f.d} max={hoje()} onChange={(x) => set({ d: x.target.value })} /></Campo>
        <Tempo nome="Tempo" valor={f.m} mudar={(m) => set({ m })} />{n("Certas", "c")}{n("Erradas", "er")}{n("Em branco", "b")}
        <Campo nome="Marcar o tópico como" largo><select value={f.marca} onChange={(x) => set({ marca: x.target.value })}><option value="">Não marcar</option><option value="c1">Estudado</option><option value="c2">Revisado</option></select></Campo>
        {!velho && f.k === dados.k && dados.junto?.length > 0 && <p className="mudo peq largo">Estudado no mesmo bloco: {dados.junto.map((k) => bib.topicos.get(k).t).join("; ")}.</p>}
        <div className="acoes largo"><button className="botao">{velho ? "Salvar correção" : "Salvar estudo"}</button>{dados.cron && <button type="button" className="botao claro perigo" onClick={() => { setCron(null); fechar(); }}>Descartar tempo</button>}</div>
      </form>}
    </Janela>
  );
}

// Fecha um caderno inteiro de uma vez: um resultado por assunto e o tempo total, dividido pelas questões.
const LINHA = { k: "", c: "", e: "" };
function Caderno({ fechar, inicial }) {
  const { bib, items, cargo: c, avisar } = useApp();
  const [l, setL] = useState([{ ...LINHA, k: inicial }]), [m, setM] = useState(""), [d, setD] = useState(hoje());
  const v = (x) => Math.round(num(x)), set = (i, o) => setL(l.map((x, j) => (j === i ? { ...x, ...o } : x)));
  const certas = l.reduce((t, x) => t + v(x.c), 0), total = certas + l.reduce((t, x) => t + v(x.e), 0);
  const salvar = (ev) => {
    ev.preventDefault();
    const uteis = l.filter((x) => v(x.c) + v(x.e) > 0);
    if (!uteis.length) return avisar("Preencha as certas ou as erradas");
    if (d > hoje()) return avisar("A data está no futuro");
    let resta = v(m), qs = total;
    const logs = {}, marcas = {};
    for (const x of uteis) {
      const i = x.k.indexOf("-"), n = v(x.c) + v(x.e), min = Math.round((resta * n) / qs);
      resta -= min; qs -= n;
      logs["log-" + novoId()] = { d: d || hoje(), a: i < 0 ? x.k : x.k.slice(0, i), s: i < 0 ? "" : x.k.slice(i + 1), t: "questoes", c: v(x.c), e: v(x.e), b: 0, m: min };
      if (i >= 0) marcas["top-" + x.k] = { ...items["top-" + x.k], c1: true };
    }
    const r = lancar(items, c, logs, marcas);
    gravar(r.m); avisar(`Caderno salvo: ${certas} de ${total} certas${r.volta ? ". Você fechou uma volta do ciclo" : ""}`); fechar();
  };
  const n = (nome, valor, mudar) => <Campo nome={nome}><input type="number" min="0" inputMode="numeric" value={valor} onChange={(x) => mudar(x.target.value)} /></Campo>;
  return (
    <form id="caderno" onSubmit={salvar}>
      {l.map((x, i) => <div className="caderno-linha" key={i}>
        <Campo nome="Assunto"><select value={x.k} onChange={(o) => set(i, { k: o.target.value })}>{c.materias.map((e) => <optgroup key={e.id} label={[e.parte, e.nome].filter(Boolean).join(": ")}><option value={e.id}>{e.nome}, em geral</option>{e.top.map((k) => <option key={k} value={k}>{bib.topicos.get(k).t}</option>)}</optgroup>)}</select></Campo>
        {n("Certas", x.c, (c) => set(i, { c }))}{n("Erradas", x.e, (e) => set(i, { e }))}
        {l.length > 1 && <button type="button" className="fechar" aria-label="Tirar assunto" onClick={() => setL(l.filter((_, j) => j !== i))}><Icone nome="fechar" /></button>}
      </div>)}
      <button type="button" className="botao claro" onClick={() => setL([...l, { ...LINHA, k: l.at(-1).k }])}><Icone nome="mais" />Outro assunto</button>
      <div className="grade caderno-fim"><Tempo nome="Tempo total" valor={m} mudar={setM} /><Campo nome="Data"><input type="date" value={d} max={hoje()} onChange={(x) => setD(x.target.value)} /></Campo></div>
      <p className="mudo peq">{total ? `${certas} de ${total} certas, ${Math.round((100 * certas) / total)}% de acerto. ` : ""}O tempo é dividido pelas questões de cada assunto. Os tópicos ficam marcados como estudados e entram na fila de revisão.</p>
      <div className="acoes"><button className="botao">Salvar caderno</button></div>
    </form>
  );
}
