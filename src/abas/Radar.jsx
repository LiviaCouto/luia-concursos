import { useState } from "react";
import { gravar } from "../store.js";
import { AREAS, STATUS, br, dif, ehData, emDias, f1, hoje, linkSeguro, resumo } from "../lib.js";
import { Barras, BotaoApagar, Campo, Cartao, Numeros, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";
import FormConcurso from "./FormConcurso.jsx";

const PERIODOS = [["", "Qualquer data"], ["30", "Próximos 30 dias"], ["60", "Próximos 60 dias"], ["90", "Próximos 90 dias"], ["semdata", "Sem data de prova"], ["passou", "Já realizadas"]];

export default function Radar() {
  const { todos, ativos, pedido, ir } = useApp();
  const [form, setForm] = useState(pedido), [area, setArea] = useState(""), [status, setStatus] = useState(""), [periodo, setPeriodo] = useState(""), [arq, setArq] = useState(false);
  if (form) return <FormConcurso inicial={form === "novo" ? null : form} fechar={() => { setForm(null); ir("radar"); }} />;
  const h = hoje(), dias = (c) => (ehData(c.prova) ? dif(h, c.prova) : null);
  const futuras = [...ativos.filter((c) => (dias(c) ?? -1) >= 0).reduce((m, c) => { const k = c.prova + c.grupo; (m.get(k) || m.set(k, []).get(k)).push(c); return m; }, new Map()).values()];
  const noPeriodo = (c) => { const n = dias(c); return !periodo ? true : periodo === "semdata" ? n == null : periodo === "passou" ? n != null && n < 0 : n != null && n >= 0 && n <= +periodo; };
  const nArq = todos.filter((c) => c.arq).length, verArq = arq && nArq > 0;
  const l = todos.filter((c) => !!c.arq === verArq && (!area || c.area === area) && (!status || c.status === status) && noPeriodo(c));
  return (
    <>
      <Cartao titulo="Próximas provas" texto="Em destaque, as que faltam menos de 30 dias." acao={<button type="button" className="botao" onClick={() => setForm("novo")}>Novo concurso</button>}>
        <div className="provas">{futuras.map((g) => { const c = g[0], n = dias(c), junto = futuras.filter((o) => o !== g && o[0].prova === c.prova).map((o) => o[0].orgao); return (
          <div key={c.id} className={n < 30 ? "prova perto" : "prova"}><b>{n}</b><small>{n === 1 ? "dia" : "dias"}</small><span>{c.orgao}<small>{br(c.prova)}</small>{junto.length > 0 && <small className="choque">Mesmo dia de {junto.join(" e ")}</small>}</span></div>); })}</div>
        {!futuras.length && <Vazio>Nenhuma prova com data marcada.</Vazio>}
      </Cartao>
      <Cartao titulo="Painel geral" texto={l.length === 1 ? "1 cargo" : `${l.length} cargos`}>
        {nArq > 0 && <Segmentos valor={verArq} mudar={setArq} opcoes={[[false, "Ativos"], [true, `Arquivados (${nArq})`]]} />}
        <div className="grade">
          <Campo nome="Área"><select value={area} onChange={(x) => setArea(x.target.value)}><option value="">Todas</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Campo>
          <Campo nome="Status"><select value={status} onChange={(x) => setStatus(x.target.value)}><option value="">Todos</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
          <Campo nome="Data da prova"><select value={periodo} onChange={(x) => setPeriodo(x.target.value)}>{PERIODOS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
        </div>
      </Cartao>
      <div className="cargos">{l.map((c) => <Cargo key={c.id} c={c} editar={() => { setForm(c); scrollTo(0, 0); }} />)}</div>
      {!l.length && <Vazio>Nenhum cargo com esses filtros.</Vazio>}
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
