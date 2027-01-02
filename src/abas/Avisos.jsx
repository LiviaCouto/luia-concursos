import { useState } from "react";
import { TIPOS, areaDe, desfazer, naoQuerer, querer, vi } from "../avisos.js";
import { gravar } from "../store.js";
import { STATUS, br, emDias, hoje } from "../lib.js";
import { Cartao, FiltroArea, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";

export default function Avisos() {
  const { avisos, ir } = useApp(), [tipo, setTipo] = useState(""), [area, setArea] = useState(""), [ver, setVer] = useState("novos");
  const f = (l) => l.filter((a) => (!tipo || a.tipo === tipo) && (!area || areaDe(a) === area)), novos = f(avisos.novos), mud = avisos.mudancas, rec = f(avisos.recusados);
  return (
    <>
      <Segmentos valor={tipo} mudar={setTipo} opcoes={[["", "Todos"], ["concurso", "Concursos"], ["mestrado", "Mestrados"], ["curso", "Cursos"]]} />
      <FiltroArea valor={area} mudar={setArea} areas={[...avisos.novos, ...avisos.recusados].map(areaDe)} />
      {mud.length > 0 && <Cartao titulo="Mudou no que você acompanha" icone="aviso" tom="terra" texto="Já atualizei o Radar, as Datas e a contagem.">{mud.map((a) => <Mudanca key={a.id} a={a} />)}</Cartao>}
      <div className="topo-lista"><h2>{ver === "novos" ? "Novidades" : "Não quero"}</h2>{(rec.length > 0 || ver !== "novos") && <button type="button" className="link" onClick={() => setVer(ver === "novos" ? "nao" : "novos")}>{ver === "novos" ? `Ver os que não quero (${rec.length})` : "Voltar aos novos"}</button>}</div>
      {ver === "novos" && !novos.length && <Cartao><Vazio>{area || tipo ? "Nenhuma novidade com esse filtro." : "Nenhuma novidade."} O que você quis está no <button type="button" className="link" onClick={() => ir("radar")}>Radar</button>.</Vazio></Cartao>}
      <div className="cargos">{(ver === "novos" ? novos : rec).map((a) => <Aviso key={a.id} a={a} recusado={ver !== "novos"} />)}</div>
    </>
  );
}

export const Fonte = ({ link }) => (link ? <a className="botao claro" href={link} target="_blank" rel="noopener noreferrer">Ver a fonte</a> : null);
export function Dados({ a }) {
  const h = hoje(), l = [["Vagas", a.vagas], ["Salário", a.salario], ["Inscrição", a.inscAte && a.inscDe > h ? <>de {br(a.inscDe)} a {br(a.inscAte)} <em>abre {emDias(a.inscDe)}</em></> : a.inscAte ? <>até {br(a.inscAte)} <em>{a.inscAte < h ? "encerrada" : `termina ${emDias(a.inscAte)}`}</em></> : a.tipo === "concurso" ? "sem data" : ""], ["Prova", a.prova ? <>{br(a.prova)} <em>{a.prova < h ? "realizada" : emDias(a.prova)}</em></> : a.tipo === "concurso" ? "sem data" : ""],
    ["Taxa", a.taxa], ["Banca", a.banca], ["Formato", a.modalidade], ["Duração", a.carga], ["Início", a.inicio], ["Certificado", a.certificado], ["Cidade", a.cidade], ["Aulas", a.formato], ["Pesquisa", a.linha], ["Requisito", a.requisitos], ["Seleção", a.etapas], ["Bolsa", a.bolsa]];
  return <dl>{l.filter((x) => x[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function Aviso({ a, recusado }) {
  const { todos, avisar } = useApp(), venceu = a.inscAte && a.inscAte < hoje();
  const sim = () => { gravar(querer(a, todos, hoje())); avisar(`${TIPOS[a.tipo]} no seu Radar`); };
  return (
    <article className="cartao cargo">
      <header><div><h2>{a.orgao}</h2><p>{a.cargo}</p></div><Selo tom={{ mestrado: "terra", curso: "ok" }[a.tipo] || "info"}>{TIPOS[a.tipo]}</Selo></header>
      <p className="selos">{a.situacao && <Selo tom={venceu ? "" : a.status === "edital" ? "ok" : ""}>{venceu ? "Inscrição encerrada" : a.situacao[0].toUpperCase() + a.situacao.slice(1)}</Selo>}{!a.link && <Selo tom="alerta">Sem fonte oficial</Selo>}</p>
      <Dados a={a} />
      {a.resumo && <p className="mudo peq">{a.resumo}</p>}
      <div className="acoes">
        {recusado ? <button type="button" className="botao claro" onClick={() => { gravar({ ["dec-" + a.id]: null }); avisar("De volta às novidades"); }}>Voltar a ver</button>
          : <><button type="button" className="botao" onClick={sim}>Quero</button><button type="button" className="botao claro" onClick={() => { gravar(naoQuerer(a)); avisar("Certo, esse não volta a aparecer"); }}>Não quero</button></>}
        <Fonte link={a.link} />
      </div>
    </article>
  );
}
function Mudanca({ a }) {
  const { items, avisar } = useApp(), v = (k, x) => (!x ? "sem data" : k === "status" ? STATUS[x] : br(x));
  return (
    <article className="item">
      <p><b>{a.orgao}</b></p>
      {a.difs.map((x) => <p key={x.k}><span className="mudo">{x.nome}:</span> de {v(x.k, x.de)} para <b>{v(x.k, x.para)}</b></p>)}
      {a.resumo && <p className="mudo peq">{a.resumo}</p>}
      {!a.link && <p className="selos"><Selo tom="alerta">Sem fonte oficial</Selo></p>}
      <div className="acoes"><button type="button" className="botao" onClick={() => gravar(vi(items, a))}>Entendi</button><button type="button" className="botao claro" onClick={() => { gravar(desfazer(items, a)); avisar("Voltei para a data de antes"); }}>Desfazer</button><Fonte link={a.link} /></div>
    </article>
  );
}
