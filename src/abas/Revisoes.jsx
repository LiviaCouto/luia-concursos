import { useState } from "react";
import { gravar } from "../store.js";
import { bs, hoje, lista, novoId, pertence, pl, soma } from "../lib.js";
import { BotaoApagar, Campo, Cartao, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";

const PASSOS = [1, 7, 30];
export default function Revisoes() {
  const { items, cargo: c, ir } = useApp();
  const { meus, outros } = errosParaHoje(items, c), total = lista(items, "erro").filter(pertence(c)).length;
  const [parte, setParte] = useState("hoje");
  if (!c.materias.length) return <Cartao><Vazio>Este concurso ainda não tem matérias. <button type="button" className="link" onClick={() => ir("radar")}>Abra o Radar e toque em Editar</button> para incluir.</Vazio></Cartao>;
  return (
    <>
      <Segmentos valor={parte} mudar={setParte} opcoes={[["hoje", `Para hoje${meus.length ? ` (${meus.length})` : ""}`], ["erros", `Caderno de erros${total ? ` (${total})` : ""}`]]} />
      {parte === "erros" ? <Caderno /> : <div className="colunas">
        <Cartao titulo="Erros para revisar" texto="Cada erro volta em 1, 7 e 30 dias.">
          {meus.map((e) => <CartaoErro key={e.id} erro={e} revisar />)}
          {!meus.length && <Vazio>Nada para revisar hoje.</Vazio>}
          {outros > 0 && <p className="mudo peq">{pl(outros, "revisão espera", "revisões esperam")} em matérias de outros concursos.</p>}
        </Cartao>
        <ParaRevisar />
      </div>}
    </>
  );
}

// Tópicos estudados que ainda não foram revisados.
function ParaRevisar() {
  const { items, bib, cargo: c, abrirRegistro } = useApp();
  const l = c.materias.flatMap((e) => e.top.filter((k) => items["top-" + k]?.c1 && !items["top-" + k]?.c2).map((k) => ({ e, k })));
  const [mais, setMais] = useState(false);
  return (
    <Cartao titulo="Tópicos para revisar" texto="Já estudados e ainda sem revisão.">
      {l.slice(0, mais ? undefined : 8).map(({ e, k }) => <div className="linha" key={k}><span>{bib.topicos.get(k).t}<small>{e.nome}</small></span><button type="button" className="botao claro" onClick={() => abrirRegistro({ e: e.id, k, marca: "c2", t: "revisao" })}>Revisar</button></div>)}
      {!l.length && <Vazio>Nenhum tópico esperando revisão.</Vazio>}
      {l.length > 8 && <button type="button" className="botao claro" onClick={() => setMais(!mais)}>{mais ? "Mostrar menos" : `Ver todos (${l.length})`}</button>}
    </Cartao>
  );
}

export function errosParaHoje(items, c) {
  const devidos = lista(items, "erro").filter((e) => e.next && e.next <= hoje()).sort((a, b) => (a.next < b.next ? -1 : 1)), meus = devidos.filter(pertence(c));
  return { meus, outros: devidos.length - meus.length };
}

export function CartaoErro({ erro: e, revisar }) {
  const { items, bib, avisar } = useApp();
  const [ver, setVer] = useState(false);
  const responder = (lembrei) => {
    const { ...x } = items[e.id];
    x.n = lembrei ? (x.n || 0) + 1 : 0;
    x.next = x.n >= PASSOS.length ? null : soma(hoje(), PASSOS[x.n]);
    gravar({ [e.id]: x });
    avisar(x.next ? `Volta em ${bs(x.next)}` : "Erro dominado");
  };
  const top = e.s !== "" && e.s != null ? bib.topicos.get(`${e.a}-${e.s}`)?.t : "";
  return (
    <article className="item">
      <p className="mudo peq">{[bib.mapa.get(e.a)?.nome, top].filter(Boolean).join(", ")}</p>
      <p><b>{e.c}</b></p>
      {e.m && <p className="peq">Por que errei: {e.m}</p>}
      {(!revisar || ver) && <p className="regra">{e.r}</p>}
      <div className="acoes">
        {revisar ? (ver ? <><button type="button" className="botao" onClick={() => responder(true)}>Lembrei</button><button type="button" className="botao claro" onClick={() => responder(false)}>Errei de novo</button></> : <button type="button" className="botao claro" onClick={() => setVer(true)}>Ver a regra</button>)
          : <><Selo tom={e.next ? "" : "ok"}>{e.next ? `Volta em ${bs(e.next)}` : "Dominado"}</Selo><BotaoApagar aoApagar={() => { gravar({ [e.id]: null }); avisar("Erro excluído"); }} /></>}
      </div>
    </article>
  );
}

export function FormErro({ aoSalvar }) {
  const { bib, cargo: c, avisar } = useApp();
  const [f, setF] = useState({ e: c.materias[0].id, k: "", c: "", r: "" }), set = (o) => setF((x) => ({ ...x, ...o }));
  const e = c.materias.find((x) => x.id === f.e) || c.materias[0];
  const salvar = (ev) => {
    ev.preventDefault();
    if (!f.c.trim() || !f.r.trim()) return avisar("Preencha o que você errou e a regra certa");
    const i = f.k.indexOf("-");
    gravar({ ["erro-" + novoId()]: { d: hoje(), a: f.k ? f.k.slice(0, i) : e.id, s: f.k ? f.k.slice(i + 1) : "", c: f.c.trim(), r: f.r.trim(), n: 0, next: soma(hoje(), 1) } });
    avisar("Erro salvo. Volta amanhã"); set({ c: "", r: "" }); aoSalvar?.();
  };
  return (
    <form className="grade caixa" onSubmit={salvar}>
      <Campo nome="Matéria" largo><select value={e.id} onChange={(x) => set({ e: x.target.value, k: "" })}>{c.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Campo>
      <Campo nome="Tópico" largo><select value={f.k} onChange={(x) => set({ k: x.target.value })}><option value="">Matéria em geral</option>{e.top.map((k) => <option key={k} value={k}>{bib.topicos.get(k).t}</option>)}</select></Campo>
      <Campo nome="O que errei" largo><input value={f.c} maxLength={300} onChange={(x) => set({ c: x.target.value })} /></Campo>
      <Campo nome="Regra certa" largo><textarea value={f.r} maxLength={2000} onChange={(x) => set({ r: x.target.value })} /></Campo>
      <button className="botao largo">Salvar erro</button>
    </form>
  );
}

function Caderno() {
  const { items, cargo: c } = useApp();
  const [f, setF] = useState("");
  const e = c.materias.find((x) => x.id === f), tops = e && new Set(e.top);
  const l = lista(items, "erro").filter(pertence(c)).filter((x) => !e || (x.s !== "" && x.s != null ? tops.has(`${x.a}-${x.s}`) : x.a === e.id)).sort((a, b) => ((a.next || "9") < (b.next || "9") ? -1 : 1));
  return (
    <div className="colunas">
      <Cartao titulo="Registrar erro" texto="Volta para revisão em 1, 7 e 30 dias, em todos os concursos com essa matéria."><FormErro /></Cartao>
      <Cartao titulo="Erros registrados">
        <Campo nome="Matéria"><select value={f} onChange={(x) => setF(x.target.value)}><option value="">Todas</option>{c.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Campo>
        {l.map((x) => <CartaoErro key={x.id} erro={x} />)}
        {!l.length && <Vazio>Nenhum erro registrado.</Vazio>}
      </Cartao>
    </div>
  );
}
