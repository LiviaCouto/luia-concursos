import { useState } from "react";
import { gravar } from "../store.js";
import { STATUS, br, ehData, emDias, f1, hoje, linkSeguro, resumo } from "../lib.js";
import { Barras, BotaoApagar, Numeros, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";
import Mestrados from "./Mestrados.jsx";
import FormConcurso from "./FormConcurso.jsx";

export default function Radar() {
  const { todos, pedido, ir } = useApp();
  const [form, setForm] = useState(pedido), [arq, setArq] = useState(false), [parte, setParte] = useState("conc");
  if (form) return <FormConcurso inicial={form === "novo" ? null : form} fechar={() => { setForm(null); ir("radar"); }} />;
  const nArq = todos.filter((c) => c.arq).length, verArq = arq && nArq > 0, l = todos.filter((c) => !!c.arq === verArq);
  const partes = <Segmentos valor={parte} mudar={setParte} opcoes={[["conc", "Concursos"], ["mest", "Mestrados"]]} />;
  if (parte === "mest") return <>{partes}<Mestrados /></>;
  return (
    <>
      {partes}
      <div className="topo-lista">
        {nArq > 0 ? <Segmentos valor={verArq} mudar={setArq} opcoes={[[false, "Ativos"], [true, `Arquivados (${nArq})`]]} /> : <p className="mudo">{l.length === 1 ? "1 cargo" : `${l.length} cargos`}</p>}
        <button type="button" className="botao" onClick={() => setForm("novo")}>Novo concurso</button>
      </div>
      <div className="cargos">{l.map((c) => <Cargo key={c.id} c={c} editar={() => { setForm(c); scrollTo(0, 0); }} />)}</div>
      {!l.length && <Vazio>Nenhum concurso ativo.</Vazio>}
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
        <div><dt>Inscrição</dt><dd>{ehData(c.inscAte) ? <>até {br(c.inscAte)} <em>{fechou ? "encerrada" : ehData(c.inscDe) && c.inscDe > h ? `abre ${emDias(c.inscDe)}` : `termina ${emDias(c.inscAte)}`}</em></> : "sem data"}</dd></div>
        <div><dt>Prova</dt><dd>{ehData(c.prova) ? <>{br(c.prova)} <em>{r.dias < 0 ? "realizada" : emDias(c.prova)}</em></> : "sem data"}</dd></div>
      </dl>
      {c.materias.length ? <Barras p={r.prog} /> : <p className="nota">Sem matérias. Toque em Editar para incluir.</p>}
      <Numeros l={[[f1(r.total.m / 60) + "h", "estudadas"], [f1(r.semana.m / 60) + "h", "em 7 dias"], [r.dias == null ? "—" : Math.max(0, r.dias), "dias até a prova"]]} />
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
