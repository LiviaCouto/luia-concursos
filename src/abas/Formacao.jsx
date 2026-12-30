import { useState } from "react";
import { areaDe } from "../avisos.js";
import { gravar } from "../store.js";
import { ehData, hoje, linkSeguro, novoId } from "../lib.js";
import { useCamada } from "../rota.js";
import { BotaoApagar, Campo, Cartao, SairSemSalvar, Vazio, useApp } from "../ui.jsx";
import { Dados, Fonte } from "./Avisos.jsx";

const DATAS = [["inscDe", "Inscrição de", "date"], ["inscAte", "Inscrição até", "date"]];
const TIPOS = {
  mest: { um: "mestrado", lista: "mests",
    campos: [["orgao", "Instituição"], ["cargo", "Programa"], ["area", "Área"], ["modalidade", "Acadêmico ou profissional"], ["cidade", "Cidade"], ["vagas", "Vagas"], ...DATAS, ["taxa", "Taxa"], ["bolsa", "Bolsa"], ["link", "Link oficial"]],
    longos: [["linha", "Linha de pesquisa"], ["formato", "Formato das aulas"], ["requisitos", "Requisitos"], ["etapas", "Etapas da seleção"], ["resumo", "Observações"]] },
  curso: { um: "curso", lista: "cursos",
    campos: [["orgao", "Instituição"], ["cargo", "Curso"], ["area", "Área"], ["modalidade", "Online ou presencial"], ["cidade", "Cidade"], ["carga", "Duração"], ["inicio", "Início das aulas"], ...DATAS, ["vagas", "Vagas"], ["taxa", "Preço"], ["bolsa", "Bolsa"], ["certificado", "Certificado"], ["link", "Link oficial"]],
    longos: [["requisitos", "Requisitos"], ["resumo", "Observações"]] },
};

// Mestrados e cursos ficam só em prazos e avisos. Não entram no ciclo nem no progresso do edital.
export default function Formacao({ tipo, area }) {
  const { avisos, avisar } = useApp(), [form, setForm] = useState(null), T = TIPOS[tipo], l = avisos[T.lista].filter((a) => !area || areaDe(a) === area);
  if (form) return <Form tipo={tipo} inicial={form} fechar={() => setForm(null)} />;
  return (
    <>
      <div className="topo-lista"><p className="mudo">{l.length ? "" : "Toque em Quero em um aviso ou cadastre por aqui."}</p><button type="button" className="botao" onClick={() => setForm({})}>{`Novo ${T.um}`}</button></div>
      {!l.length && <Cartao><Vazio>{`Nenhum ${T.um}${area ? " dessa área" : ""} no Radar.`}</Vazio></Cartao>}
      <div className="cargos">{l.map((a) => <article className="cartao cargo" key={a.id}>
        <header><div><h2>{a.orgao}</h2><p>{a.cargo}</p></div></header><Dados a={a} />{a.resumo && <p className="mudo peq">{a.resumo}</p>}
        <div className="acoes"><button type="button" className="botao claro" onClick={() => { setForm(a); scrollTo(0, 0); }}>Editar</button><Fonte link={linkSeguro(a.link)} /><BotaoApagar aoApagar={() => { gravar({ [a.id]: null }); avisar(`${nome(T.um)} excluído`); }} /></div>
      </article>)}</div>
    </>
  );
}
const nome = (t) => t[0].toUpperCase() + t.slice(1);
function Form({ tipo, inicial, fechar }) {
  const T = TIPOS[tipo], { avisar } = useApp(), [f, setF] = useState(inicial), set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const camada = useCamada({ tela: true, fechar, sujo: () => JSON.stringify(f) !== JSON.stringify(inicial) });
  const salvar = (e) => {
    e.preventDefault();
    const { id, ...v } = f;
    if (!(v.orgao || "").trim()) return avisar("Escreva a instituição");
    if (v.link && !(v.link = linkSeguro(v.link))) return avisar("Esse link não parece válido");
    if (ehData(v.inscDe) && ehData(v.inscAte) && v.inscDe > v.inscAte) return avisar("A inscrição termina antes de começar");
    gravar({ [id || `${tipo}-${novoId()}`]: { ...v, dm: hoje() } }); avisar(`${nome(T.um)} salvo`); fechar();
  };
  return <form onSubmit={salvar}><SairSemSalvar camada={camada} /><Cartao titulo={`${inicial.id ? "Editar" : "Novo"} ${T.um}`} acao={<button type="button" className="botao claro" onClick={camada.sair}>Cancelar</button>}>
    <div className="grade">{T.campos.map(([k, n, tipo]) => <Campo key={k} nome={n}><input type={tipo || "text"} maxLength={tipo ? undefined : 400} value={f[k] || ""} onChange={set(k)} /></Campo>)}{T.longos.map(([k, n]) => <Campo key={k} nome={n} largo><textarea maxLength={1500} value={f[k] || ""} onChange={set(k)} /></Campo>)}</div>
    <div className="acoes"><button className="botao">Salvar {T.um}</button></div></Cartao></form>;
}
