import { useState } from "react";
import { gravar } from "../store.js";
import { bs, filaRevisao, hoje, lista, novoId, pertence, pl, responder, soma } from "../lib.js";
import { BotaoApagar, Campo, Cartao, Onde, OpcoesMateria, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";

export default function Revisoes() {
  const { items, bib, cargo: c, ir, cf } = useApp();
  const q = filaRevisao(items, c), total = lista(items, "erro").filter(pertence(c)).length;
  const [parte, setParte] = useState("hoje"), [tudo, setTudo] = useState(false);
  if (!c.materias.length) return <Cartao><Vazio>Este concurso ainda não tem matérias. <button type="button" className="link" onClick={() => ir("radar")}>Abra o Radar e toque em Editar</button> para incluir.</Vazio></Cartao>;
  const nome = (r) => (r.topico ? bib.topicos.get(`${r.a}-${r.s}`)?.t || bib.mapa.get(r.a)?.nome : r.c);
  return (
    <>
      <Segmentos valor={parte} mudar={setParte} opcoes={[["hoje", `Para hoje${q.hoje.length ? ` (${q.hoje.length})` : ""}`], ["erros", `Caderno de erros${total ? ` (${total})` : ""}`]]} />
      {parte === "erros" ? <Caderno /> : <div className="colunas">
        <Cartao titulo="Fila de hoje" texto={`Tópicos e erros voltam em 1, 7 e 30 dias. No máximo ${cf.maxRev} por dia.`} acao={q.feitas > 0 && <Selo tom="ok">{pl(q.feitas, "feita", "feitas")} hoje</Selo>}>
          {[...q.hoje, ...(tudo ? q.espera : [])].map((r) => (r.topico ? <CartaoTopico key={r.id} r={r} /> : <CartaoErro key={r.id} erro={r} revisar />))}
          {!q.hoje.length && !q.espera.length && <Vazio>Nada para revisar hoje. Cada estudo que você registra entra nesta fila no dia seguinte.</Vazio>}
          {q.espera.length > 0 && !tudo && <p className="mudo peq">{pl(q.espera.length, "revisão passou", "revisões passaram")} do limite de hoje e {q.espera.length === 1 ? "fica" : "ficam"} para os próximos dias. <button type="button" className="link" onClick={() => setTudo(true)}>Mostrar mesmo assim</button></p>}
          {q.outros > 0 && <p className="mudo peq">{pl(q.outros, "revisão espera", "revisões esperam")} em matérias de outros concursos.</p>}
        </Cartao>
        <Cartao titulo="Próximas revisões">
          {q.proximas.slice(0, 10).map((r) => <div className="linha" key={r.id}><span><Onde {...origem(bib, c, r)} />{nome(r)}{!r.topico && <small>erro</small>}</span><b className="total">{bs(r.next)}</b></div>)}
          {!q.proximas.length && <Vazio>Nenhuma revisão agendada.</Vazio>}
          {q.proximas.length > 10 && <p className="mudo peq">E mais {q.proximas.length - 10}.</p>}
        </Cartao>
      </div>}
    </>
  );
}

// No concurso atual a matéria tem o nome do edital. Fora dele, vale o da biblioteca.
const origem = (bib, c, r) => { const e = c.materias.find((m) => (r.s !== "" && r.s != null ? m.top.includes(`${r.a}-${r.s}`) : m.id === r.a)); return { e, nome: e?.nome || bib.mapa.get(r.a)?.nome }; };

function CartaoTopico({ r }) {
  const { items, bib, cargo: c, avisar, abrirRegistro } = useApp();
  const k = r.s === "" ? "" : `${r.a}-${r.s}`, e = c.materias.find((m) => (k ? m.top.includes(k) : m.id === r.a));
  const dar = (lembrou) => {
    const x = responder(items[r.id], lembrou);
    gravar({ [r.id]: x, ...(k && lembrou ? { ["top-" + k]: { ...items["top-" + k], c1: true, c2: true } } : {}) });
    avisar(x.next ? `Volta em ${bs(x.next)}` : "Revisões concluídas");
  };
  return (
    <article className="item">
      <Onde e={e} />
      <p><b>{k ? bib.topicos.get(k).t : "Matéria em geral"}</b> <span className="mudo peq">{r.n ? `${r.n + 1}ª revisão` : "1ª revisão"}</span></p>
      <div className="acoes">
        <button type="button" className="botao" onClick={() => dar(true)}>Lembrei</button><button type="button" className="botao claro" onClick={() => dar(false)}>Preciso rever</button>
        <button type="button" className="botao claro" onClick={() => abrirRegistro({ e: e.id, k, marca: k ? "c2" : "", t: "revisao" })}>Registrar questões</button>
      </div>
    </article>
  );
}

export function CartaoErro({ erro: e, revisar }) {
  const { items, bib, cargo: c, avisar } = useApp();
  const [ver, setVer] = useState(false);
  const dar = (lembrou) => { const x = responder(items[e.id], lembrou); gravar({ [e.id]: x }); avisar(x.next ? `Volta em ${bs(x.next)}` : "Erro dominado"); };
  const top = e.s !== "" && e.s != null ? bib.topicos.get(`${e.a}-${e.s}`)?.t : "";
  return (
    <article className="item">
      <Onde {...origem(bib, c, e)} />
      {top && <p className="mudo peq">{top}</p>}
      <p><b>{e.c}</b></p>
      {e.m && <p className="peq">Por que errei: {e.m}</p>}
      {(!revisar || ver) && <p className="regra">{e.r}</p>}
      <div className="acoes">
        {revisar ? (ver ? <><button type="button" className="botao" onClick={() => dar(true)}>Lembrei</button><button type="button" className="botao claro" onClick={() => dar(false)}>Errei de novo</button></> : <button type="button" className="botao claro" onClick={() => setVer(true)}>Ver a regra</button>)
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
      <Campo nome="Matéria" largo><select value={e.id} onChange={(x) => set({ e: x.target.value, k: "" })}><OpcoesMateria mats={c.materias} /></select></Campo>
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
        <Campo nome="Matéria"><select value={f} onChange={(x) => setF(x.target.value)}><option value="">Todas</option><OpcoesMateria mats={c.materias} /></select></Campo>
        {l.map((x) => <CartaoErro key={x.id} erro={x} />)}
        {!l.length && <Vazio>Nenhum erro registrado.</Vazio>}
      </Cartao>
    </div>
  );
}
