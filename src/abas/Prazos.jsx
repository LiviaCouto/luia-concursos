import { bs, chaveData, dif, ehData, emDias, hoje } from "../lib.js";
import { areaDe } from "../avisos.js";
import { Cartao, Onde, Selo, Vazio, useApp } from "../ui.jsx";

// Provas, inscrições e tópicos que contam em mais de um edital, em todos os concursos ativos.
export default function Prazos({ area }) {
  const { avisos, items, bib, ativos: todosAtivos, cargo, trocar, ir, setCron, cron, avisar } = useApp(), h = hoje(), ativos = todosAtivos.filter((c) => !area || c.area === area), dias = (c) => (ehData(c.prova) ? dif(h, c.prova) : null);
  const grupos = [...ativos.reduce((m, c) => m.set(c.grupo + c.prova, m.get(c.grupo + c.prova) || c), new Map()).values()];
  const provas = grupos.filter((c) => dias(c) != null && dias(c) >= 0).sort((a, b) => (a.prova < b.prova ? -1 : 1));
  const inscs = [...grupos, ...[...avisos.mests, ...avisos.cursos].filter((a) => !area || areaDe(a) === area)].filter((c) => ehData(c.inscAte) && c.inscAte >= h && !(c.grupo && items[chaveData(c, "insc")]?.ok)).sort((a, b) => (a.inscAte < b.inscAte ? -1 : 1));
  // Dois cargos do mesmo concurso contam uma vez.
  const topicos = new Map(), porMat = {};
  for (const c of ativos) if (!(dias(c) < 0)) for (const e of c.materias) for (const k of e.top) { if (!topicos.has(k)) topicos.set(k, { k, e, cs: new Map() }); if (!topicos.get(k).cs.has(c.grupo)) topicos.get(k).cs.set(c.grupo, c); }
  const valem = [...topicos.values()].filter((t) => !items["top-" + t.k]?.c1 && t.cs.size > 1).sort((a, b) => b.cs.size - a.cs.size).filter((t) => (porMat[t.e.id] = (porMat[t.e.id] || 0) + 1) <= 2).slice(0, 8);
  const estudar = (t) => {
    const c = [cargo, ...ativos].find((x) => x?.materias.some((m) => m.top.includes(t.k)));
    if (c.id !== cargo?.id) trocar(c.id);
    setCron({ c: c.id, e: c.materias.find((m) => m.top.includes(t.k)).id, k: t.k, marca: "c1", t: "", alvo: 0, acc: 0, ini: Date.now() }); ir("hoje"); avisar("Cronômetro iniciado");
  };
  return (
    <>
      <div className="colunas">
        <Cartao titulo="Próximas provas">
          {provas.map((c) => { const junto = provas.filter((o) => o !== c && o.prova === c.prova).map((o) => o.orgao); return <div className="linha" key={c.id}><span>{c.orgao}<small>{emDias(c.prova)}</small>{junto.length > 0 && <small className="choque">Mesmo dia de {junto.join(" e ")}</small>}</span><b className={dias(c) < 30 ? "total urgente" : "total"}>{bs(c.prova)}</b></div>; })}
          {!provas.length && <Vazio>Nenhuma prova com data marcada.</Vazio>}
        </Cartao>
        <Cartao titulo="Prazos de inscrição">
          {inscs.map((c) => <div className="linha" key={c.id}><span>{c.orgao}<small>{c.grupo ? "" : c.id.startsWith("curso-") ? "Curso, " : "Mestrado, "}{c.inscDe > h ? `abre em ${bs(c.inscDe)}` : `termina ${emDias(c.inscAte)}`}</small></span><b className={dif(h, c.inscAte) <= 7 ? "total urgente" : "total"}>{bs(c.inscAte)}</b></div>)}
          {!inscs.length && <Vazio>Nenhuma inscrição pela frente.</Vazio>}
        </Cartao>
      </div>
      <Cartao titulo="Tópicos que mais rendem" icone="alvo" tom="terra" texto="Ainda não estudados e cobrados em mais de um concurso. Aparecem até dois por matéria.">
        {valem.map((t) => <div className="linha rende" key={t.k}><span><Onde nome={t.e.nome} />{bib.topicos.get(t.k).t}</span><Selo tom="ok">{t.cs.size} concursos</Selo>{!cron && <button type="button" className="botao claro" onClick={() => estudar(t)}>Estudar</button>}</div>)}
        {!valem.length && <Vazio>Nenhum tópico pendente em comum entre os seus concursos.</Vazio>}
      </Cartao>
    </>
  );
}
