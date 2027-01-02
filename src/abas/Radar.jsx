import { useState } from "react";
import { gravar } from "../store.js";
import { br, dif, ehData, emDias, hm, hoje, linkSeguro, resumo, STATUS } from "../lib.js";
import { Barras, BotaoApagar, Campo, FiltroArea, Numeros, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";
import { pedir } from "../rota.js";
import { areaDe } from "../avisos.js";
import Prazos from "./Prazos.jsx";
import Formacao from "./Formacao.jsx";
import FormConcurso from "./FormConcurso.jsx";

const PERIODOS = [["", "Qualquer data"], ["30", "Próximos 30 dias"], ["60", "Próximos 60 dias"], ["90", "Próximos 90 dias"], ["semdata", "Sem data de prova"], ["passou", "Já realizadas"]];

export default function Radar() {
  const { todos, pedido, limparPedido, avisos } = useApp();
  const [form, setForm] = useState(pedido), [arq, setArq] = useState(false), [parte, setParte] = useState("conc"), [area, setArea] = useState(""), [status, setStatus] = useState(""), [periodo, setPeriodo] = useState("");
  if (form) return <FormConcurso inicial={form === "novo" ? null : form} fechar={() => { setForm(null); limparPedido(); }} />;
  const nArq = todos.filter((c) => c.arq).length, verArq = arq && nArq > 0, n = (c) => (ehData(c.prova) ? dif(hoje(), c.prova) : null);
  const noPeriodo = (c) => { const x = n(c); return !periodo ? true : periodo === "semdata" ? x == null : periodo === "passou" ? x != null && x < 0 : x != null && x >= 0 && x <= +periodo; };
  const l = todos.filter((c) => !!c.arq === verArq && (!area || c.area === area) && (!status || c.status === status) && noPeriodo(c));
  const partes = <><Segmentos valor={parte} mudar={(v) => pedir(() => setParte(v))} opcoes={[["conc", "Concursos"], ["mest", "Mestrados"], ["curso", "Cursos"], ["prazos", "Prazos"]]} /><FiltroArea valor={area} mudar={setArea} areas={[...todos, ...avisos.mests, ...avisos.cursos].map(areaDe)} /></>;
  if (parte === "prazos") return <>{partes}<Prazos area={area} /></>;
  if (parte !== "conc") return <>{partes}<Formacao key={parte} tipo={parte} area={area} /></>;
  return (
    <>
      {partes}
      <div className="topo-lista">
        {nArq > 0 ? <Segmentos valor={verArq} mudar={setArq} opcoes={[[false, "Ativos"], [true, `Arquivados (${nArq})`]]} /> : <p className="mudo">{l.length === 1 ? "1 cargo" : `${l.length} cargos`}</p>}
        <button type="button" className="botao" onClick={() => setForm("novo")}>Novo concurso</button>
      </div>
      <div className="grade filtros">
        <Campo nome="Status"><select value={status} onChange={(x) => setStatus(x.target.value)}><option value="">Todos</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
        <Campo nome="Data da prova"><select value={periodo} onChange={(x) => setPeriodo(x.target.value)}>{PERIODOS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
      </div>
      <div className="cargos">{l.map((c) => <Cargo key={c.id} c={c} editar={() => { setForm(c); scrollTo(0, 0); }} />)}</div>
      {!l.length && <Vazio>Nenhum concurso com esses filtros.</Vazio>}
    </>
  );
}

function Cargo({ c, editar }) {
  const { items, trocar, ir, avisar } = useApp();
  const r = resumo(items, c), h = hoje(), fechou = ehData(c.inscAte) && c.inscAte < h, link = linkSeguro(c.link);
  const { id, pronto, ...dados } = c;
  const arquivar = () => { gravar({ ["conc-" + id]: { ...dados, arq: !c.arq } }); avisar(c.arq ? "Concurso de volta à lista" : "Concurso arquivado"); };
  // Concursos que vêm no app só podem ser arquivados.
  const apagar = () => { gravar({ ["conc-" + id]: null, ...(id.startsWith("radar_") ? { ["radar-" + id.slice(6)]: null } : {}) }); avisar("Concurso excluído. O progresso nas matérias continua salvo"); };
  return (
    <article className="cartao cargo">
      <header><div><h2>{c.orgao}</h2><p>{c.cargo}</p></div><Selo tom={c.status === "edital" ? "ok" : "info"}>{STATUS[c.status]}</Selo></header>
      <dl>
        {c.vagas && <div><dt>Vagas</dt><dd>{c.vagas}</dd></div>}
        {c.salario && <div><dt>Salário</dt><dd>{c.salario}</dd></div>}
        <div><dt>Inscrição</dt><dd>{!ehData(c.inscAte) ? "sem data" : ehData(c.inscDe) && c.inscDe > h ? <>de {br(c.inscDe)} a {br(c.inscAte)} <em>abre {emDias(c.inscDe)}</em></> : <>até {br(c.inscAte)} <em>{fechou ? "encerrada" : `termina ${emDias(c.inscAte)}`}</em></>}</dd></div>
        <div><dt>Prova</dt><dd>{ehData(c.prova) ? <>{br(c.prova)} <em>{r.dias < 0 ? "realizada" : emDias(c.prova)}</em></> : "sem data"}</dd></div>
      </dl>
      {c.materias.length ? <Barras p={r.prog} /> : <p className="nota">Sem matérias. Toque em Editar para incluir.</p>}
      <Numeros l={[[hm(r.total.m), "estudadas"], [hm(r.semana.m), "em 7 dias"], [r.dias == null ? "—" : Math.max(0, r.dias), "dias até a prova"]]} />
      {c.obs && <p className="mudo peq">{c.obs}</p>}
      <div className="acoes">
        {!c.arq && <button type="button" className="botao" onClick={() => { trocar(id); ir("hoje"); }}>Estudar</button>}
        <button type="button" className="botao claro" onClick={editar}>Editar</button>
        <button type="button" className="botao claro" onClick={arquivar}>{c.arq ? "Desarquivar" : "Arquivar"}</button>
        {!pronto && <BotaoApagar aoApagar={apagar} />}
        {link && <a className="botao claro" href={link} target="_blank" rel="noopener noreferrer">Site</a>}
      </div>
    </article>
  );
}
