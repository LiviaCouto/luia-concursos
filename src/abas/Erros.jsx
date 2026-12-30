import { useState } from "react";
import { gravar } from "../store.js";
import { bs, hoje, lista, novoId, pertence, soma } from "../lib.js";
import { BotaoApagar, Campo, Selo, useApp } from "../ui.jsx";

const PASSOS = [1, 7, 30];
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
