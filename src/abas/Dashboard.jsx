import { useMemo, useState } from "react";
import { AREAS, STATUS, aproveitamento, br, bs, dif, ehData, emDias, f1, filaRevisao, fraco, hoje, itens, lista, pertence, pl, porTopico, resumo, semanaAtual, soma, somaLogs, chaveData, configuracao } from "../lib.js";
import { Barra, Campo, Cartao, Ficha, Selo, Vazio, useApp } from "../ui.jsx";
import { GraficoHoras, porTempo } from "../graficos.jsx";

const PERIODOS = [["", "Qualquer data"], ["30", "Próximos 30 dias"], ["60", "Próximos 60 dias"], ["90", "Próximos 90 dias"], ["semdata", "Sem data de prova"], ["passou", "Já realizadas"]];

// Compara todos os concursos ativos. Hoje cuida só do cargo selecionado.
export default function Dashboard() {
  const { avisos, items, bib, ativos, cargo, trocar, ir, setCron, cron, avisar } = useApp(), cf = configuracao(items), h = hoje();
  const [area, setArea] = useState(""), [status, setStatus] = useState(""), [periodo, setPeriodo] = useState(""), [tudo, setTudo] = useState(false);
  const dias = (c) => (ehData(c.prova) ? dif(h, c.prova) : null);
  const noPeriodo = (c) => { const n = dias(c); return !periodo ? true : periodo === "semdata" ? n == null : periodo === "passou" ? n != null && n < 0 : n != null && n >= 0 && n <= +periodo; };
  const filtrou = area || status || periodo, l = ativos.filter((c) => (!area || c.area === area) && (!status || c.status === status) && noPeriodo(c));
  const d = useMemo(() => {
    const passam = l.map(pertence), est = porTopico(items);
    const logs = lista(items, "log").filter((x) => !filtrou || passam.some((f) => f(x)));
    // Em quantos concursos cada tópico aparece. Dois cargos do mesmo concurso contam uma vez.
    const topicos = new Map();
    for (const c of l) if (!(dias(c) < 0)) for (const e of c.materias) for (const k of e.top) {
      if (!topicos.has(k)) topicos.set(k, { k, e, cs: new Map() });
      topicos.get(k).cs.set(c.grupo, [...(topicos.get(k).cs.get(c.grupo) || []), c]);
    }
    const porMat = {}, valem = [...topicos.values()].filter((t) => !items["top-" + t.k]?.c1 && t.cs.size > 1).sort((a, b) => b.cs.size - a.cs.size).filter((t) => (porMat[t.e.id] = (porMat[t.e.id] || 0) + 1) <= 2).slice(0, 8);
    const fracos = [...topicos.values()].filter((t) => fraco(est.get(t.k), cf.minimo)).map((t) => ({ ...t, o: est.get(t.k), a: aproveitamento(est.get(t.k), false) })).sort((a, b) => a.a - b.a).slice(0, 6);
    const revs = new Map();
    for (const c of l) { const q = filaRevisao(items, c); for (const r of [...q.hoje, ...q.espera]) revs.set(r.id, r); }
    return { logs, valem, fracos, revs: [...revs.values()] };
  }, [items, ativos, area, status, periodo, h]);
  const total = somaLogs(d.logs), sem = semanaAtual(items, d.logs), nota = aproveitamento(total, false), atrasadas = d.revs.filter((r) => r.next < h).length;
  const grupos = [...l.reduce((m, c) => m.set(c.grupo + c.prova, [...(m.get(c.grupo + c.prova) || []), c]), new Map()).values()].map((g) => g[0]);
  const provas = grupos.filter((c) => dias(c) >= 0 && dias(c) != null).sort((a, b) => (a.prova < b.prova ? -1 : 1)), prox = provas[0];
  const inscs = [...grupos, ...(filtrou ? [] : avisos.mests)].filter((c) => ehData(c.inscAte) && c.inscAte >= h && !(c.grupo && items[chaveData(c, "insc")]?.ok)).sort((a, b) => (a.inscAte < b.inscAte ? -1 : 1));
  const ordenados = [...l].sort((a, b) => ((dias(a) ?? 9999) < 0 ? 99999 : dias(a) ?? 9999) - ((dias(b) ?? 9999) < 0 ? 99999 : dias(b) ?? 9999));
  const abrir = (c) => { trocar(c.id); ir("hoje"); };
  const estudar = (t) => {
    const cs = [...t.cs.values()].flat(), c = cs.find((x) => x.id === cargo?.id) || cs[0], e = c.materias.find((m) => m.top.includes(t.k));
    if (c.id !== cargo?.id) trocar(c.id);
    setCron({ c: c.id, e: e.id, k: t.k, marca: "c1", t: "", alvo: 0, acc: 0, ini: Date.now() }); ir("hoje"); avisar("Cronômetro iniciado");
  };
  return (
    <>
      <div className="grade filtros">
        <Campo nome="Área"><select value={area} onChange={(x) => setArea(x.target.value)}><option value="">Todas</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Campo>
        <Campo nome="Status"><select value={status} onChange={(x) => setStatus(x.target.value)}><option value="">Todos</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
        <Campo nome="Data da prova"><select value={periodo} onChange={(x) => setPeriodo(x.target.value)}>{PERIODOS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
      </div>
      {!l.length ? <Cartao><Vazio>Nenhum concurso com esses filtros.</Vazio></Cartao> : <>
        <div className="indicadores">
          <section className="indicador prova-ind"><h2>{prox ? `Próxima prova, ${prox.orgao}` : "Próxima prova"}</h2><p className="valor">{!prox ? "Sem data" : dias(prox) === 0 ? "É hoje" : <>{dias(prox)} <small>{dias(prox) === 1 ? "dia" : "dias"}</small></>}</p><p>{prox ? br(prox.prova) : "Nenhuma prova marcada."}</p></section>
          <section className="indicador"><h2>Horas na semana</h2><Ficha nome="relogio" tom="terra" /><p className="valor">{f1(sem.feito.m / 60)}h</p><p className="mudo">meta de {f1(sem.meta / 60)}h</p></section>
          <section className="indicador"><h2>Revisões pendentes</h2><Ficha nome="revisoes" /><p className="valor">{d.revs.length}</p><p className="mudo">{atrasadas ? pl(atrasadas, "atrasada", "atrasadas") : "nenhuma atrasada"}</p></section>
          <section className="indicador"><h2>Acerto geral</h2><Ficha nome="alvo" /><p className="valor">{nota == null ? "—" : `${nota}%`}</p><p className="mudo">{nota == null ? "Sem questões ainda" : `em ${pl(itens(total), "questão", "questões")}`}</p></section>
        </div>
        <div className="painel">
          <div>
            <Cartao titulo="Tópicos que mais rendem" icone="alvo" tom="terra" texto="Ainda não estudados e cobrados em mais de um concurso. Aparecem até dois por matéria.">
              {d.valem.map((t) => <div className="linha rende" key={t.k}><span>{bib.topicos.get(t.k).t}<small>{t.e.nome}</small></span><Selo tom="ok">{t.cs.size} concursos</Selo>{!cron && <button type="button" className="botao claro" onClick={() => estudar(t)}>Estudar</button>}</div>)}
              {!d.valem.length && <Vazio>Nenhum tópico pendente em comum entre estes concursos.</Vazio>}
            </Cartao>
            <Cartao titulo="Edital por concurso" texto="Da prova mais próxima para a mais distante.">
              {(tudo ? ordenados : ordenados.slice(0, 8)).map((c) => { const p = resumo(items, c).prog, n = dias(c); return (
                <div className="comparar" key={c.id}><button type="button" onClick={() => abrir(c)}><b>{c.orgao}</b><small>{c.curto || c.cargo}, {n == null ? "sem data" : n < 0 ? "prova realizada" : n === 0 ? "prova hoje" : pl(n, "dia", "dias")}</small></button>
                  {p.n ? <div className="barras"><Barra nome="Estudado" pct={p.p1} /><Barra nome="Revisado" tom="terra" pct={p.p2} /></div> : <span className="mudo peq">Sem matérias</span>}</div>); })}
              {ordenados.length > 8 && <button type="button" className="botao claro" onClick={() => setTudo(!tudo)}>{tudo ? "Mostrar menos" : `Ver os ${ordenados.length} cargos`}</button>}
            </Cartao>
          </div>
          <div>
            <Cartao titulo="Próximas provas">
              {provas.slice(0, 6).map((c) => { const junto = provas.filter((o) => o !== c && o.prova === c.prova).map((o) => o.orgao); return <div className="linha" key={c.id}><span>{c.orgao}<small>{emDias(c.prova)}</small>{junto.length > 0 && <small className="choque">Mesmo dia de {junto.join(" e ")}</small>}</span><b className={dias(c) < 30 ? "total urgente" : "total"}>{bs(c.prova)}</b></div>; })}
              {!provas.length && <Vazio>Nenhuma prova com data marcada.</Vazio>}
            </Cartao>
            <Cartao titulo="Prazos de inscrição">
              {inscs.slice(0, 6).map((c) => <div className="linha" key={c.id}><span>{c.orgao}<small>{c.grupo ? "" : "Mestrado, "}{c.inscDe > h ? `abre em ${bs(c.inscDe)}` : `termina ${emDias(c.inscAte)}`}</small></span><b className={dif(h, c.inscAte) <= 7 ? "total urgente" : "total"}>{bs(c.inscAte)}</b></div>)}
              {!inscs.length && <Vazio>Nenhuma inscrição pela frente.</Vazio>}
            </Cartao>
            <Cartao titulo="Pontos fracos" texto={`Tópicos abaixo de ${cf.minimo}% de acerto.`}>
              {d.fracos.map((t) => <div className="linha" key={t.k}><span>{bib.topicos.get(t.k).t}<small>{t.e.nome}, {pl(t.cs.size, "concurso", "concursos")}</small></span><Selo tom="alerta">{t.a}%</Selo></div>)}
              {!d.fracos.length && <Vazio>Nenhum por enquanto. Contam os tópicos com 5 questões ou mais.</Vazio>}
            </Cartao>
            <Cartao titulo="Últimos 14 dias"><GraficoHoras dados={porTempo(d.logs, soma(h, -13)).dados} altura={150} /></Cartao>
          </div>
        </div>
      </>}
    </>
  );
}
