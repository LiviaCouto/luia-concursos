import { useState } from "react";
import { areaDe } from "../avisos.js";
import { gravar } from "../store.js";
import { ehData, hoje, linkSeguro, novoId } from "../lib.js";
import { useCamada } from "../rota.js";
import { BotaoApagar, Campo, Cartao, SairSemSalvar, Vazio, useApp } from "../ui.jsx";
import { Dados, Fonte } from "./Avisos.jsx";

const CAMPOS = [["orgao", "Instituição"], ["cargo", "Programa"], ["area", "Área"], ["modalidade", "Acadêmico ou profissional"], ["cidade", "Cidade"], ["vagas", "Vagas"], ["inscDe", "Inscrição de", "date"], ["inscAte", "Inscrição até", "date"], ["taxa", "Taxa"], ["bolsa", "Bolsa"], ["link", "Link oficial"]];
const LONGOS = [["linha", "Linha de pesquisa"], ["formato", "Formato das aulas"], ["requisitos", "Requisitos"], ["etapas", "Etapas da seleção"], ["resumo", "Observações"]];

// Mestrados ficam só em prazos e avisos. Não entram no ciclo nem no progresso do edital.
export default function Mestrados({ area }) {
  const { avisos, avisar } = useApp(), [form, setForm] = useState(null), l = avisos.mests.filter((a) => !area || areaDe(a) === area);
  if (form) return <Form inicial={form} fechar={() => setForm(null)} />;
  return (
    <>
      <div className="topo-lista"><p className="mudo">{l.length ? "" : "Toque em Quero em um aviso ou cadastre por aqui."}</p><button type="button" className="botao" onClick={() => setForm({})}>Novo mestrado</button></div>
      {!l.length && <Cartao><Vazio>{area ? "Nenhum mestrado dessa área no Radar." : "Nenhum mestrado no Radar."}</Vazio></Cartao>}
      <div className="cargos">{l.map((a) => <article className="cartao cargo" key={a.id}>
        <header><div><h2>{a.orgao}</h2><p>{a.cargo}</p></div></header><Dados a={a} />{a.resumo && <p className="mudo peq">{a.resumo}</p>}
        <div className="acoes"><button type="button" className="botao claro" onClick={() => { setForm(a); scrollTo(0, 0); }}>Editar</button><Fonte link={linkSeguro(a.link)} /><BotaoApagar aoApagar={() => { gravar({ [a.id]: null }); avisar("Mestrado excluído"); }} /></div>
      </article>)}</div>
    </>
  );
}
function Form({ inicial, fechar }) {
  const { avisar } = useApp(), [f, setF] = useState(inicial), set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const camada = useCamada({ tela: true, fechar, sujo: () => JSON.stringify(f) !== JSON.stringify(inicial) });
  const salvar = (e) => {
    e.preventDefault();
    const { id, ...v } = f;
    if (!(v.orgao || "").trim()) return avisar("Escreva a instituição");
    if (v.link && !(v.link = linkSeguro(v.link))) return avisar("Esse link não parece válido");
    if (ehData(v.inscDe) && ehData(v.inscAte) && v.inscDe > v.inscAte) return avisar("A inscrição termina antes de começar");
    gravar({ [id || "mest-" + novoId()]: { ...v, dm: hoje() } }); avisar("Mestrado salvo"); fechar();
  };
  return <form onSubmit={salvar}><SairSemSalvar camada={camada} /><Cartao titulo={inicial.id ? "Editar mestrado" : "Novo mestrado"} acao={<button type="button" className="botao claro" onClick={camada.sair}>Cancelar</button>}>
    <div className="grade">{CAMPOS.map(([k, n, tipo]) => <Campo key={k} nome={n}><input type={tipo || "text"} maxLength={tipo ? undefined : 400} value={f[k] || ""} onChange={set(k)} /></Campo>)}{LONGOS.map(([k, n]) => <Campo key={k} nome={n} largo><textarea maxLength={1500} value={f[k] || ""} onChange={set(k)} /></Campo>)}</div>
    <div className="acoes"><button className="botao">Salvar mestrado</button></div></Cartao></form>;
}
