import { useMemo, useState } from "react";
import { AREAS, DIAS, aproveitamento, br, bs, constancia, diaSemana, dif, ehData, fraco, hm, hoje, itens, lista, pertence, pl, porTopico, resumo, semanaAtual, soma, somaLogs } from "../lib.js";
import { Barra, Campo, Cartao, Ficha, Onde, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";
import { Calendario, GraficoHoras, Linha, Nuvem, Pizza } from "../graficos.jsx";

const PERIODOS = [["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"], ["", "Tudo"]], ORDEM = [1, 2, 3, 4, 5, 6, 0];
const parte = (a, b) => (b ? Math.min(100, Math.round((100 * a) / b)) : 0);

// Olha para o que já foi estudado, no total ou em um concurso. A comparação entre editais fica no Radar.
export default function Dashboard() {
  const { items, bib, ativos, cargo, cf, trocar, ir, setCron, cron, avisar, abrirRegistro } = useApp(), h = hoje();
  const [de, setDe] = useState(""), [per, setPer] = useState(""), [mat, setMat] = useState("");
  const c = ativos.find((x) => x.id === de) || null, area = AREAS.includes(de) ? de : "", daArea = area ? ativos.filter((x) => x.area === area) : ativos, ini = per ? soma(h, 1 - per) : "";
  const d = useMemo(() => {
    const cru = lista(items, "log").filter((l) => l.d <= h), fs = area && daArea.map((x) => pertence(x)), escopo = c ? cru.filter(pertence(c)) : fs ? cru.filter((l) => fs.some((f) => f(l))) : cru, logs = escopo.filter((l) => l.d >= ini);
    const semLogs = Object.fromEntries(Object.entries(items).filter(([k]) => !k.startsWith("log-"))), so = { ...semLogs, ...Object.fromEntries(escopo.map(({ id, ...l }) => [id, l])) };
    // No cargo, a matéria é a do edital. No total, é a da biblioteca.
    const nomeDe = (l) => { const e = c?.materias.find((m) => (l.s !== "" && l.s != null ? m.top.includes(`${l.a}-${l.s}`) : m.id === l.a)); return e ? [e.id, e.nome] : [l.a, bib.mapa.get(l.a)?.nome || "Outra matéria"]; };
    const juntar = (ls) => { const g = new Map(); for (const l of ls) { const [id, nome] = nomeDe(l), a = g.get(id) || { id, nome, ls: [], ult: "" }; a.ls.push(l); if (l.d > a.ult) a.ult = l.d; g.set(id, a); } return [...g.values()].map((a) => ({ ...a, o: somaLogs(a.ls) })).sort((a, b) => b.o.m - a.o.m); };
    const porDia = new Map(); for (const l of escopo) porDia.set(l.d, (porDia.get(l.d) || 0) + (l.m || 0));
    const recorde = [...porDia].filter(([x, m]) => m && x >= ini).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];
    const tops = [...porTopico(Object.fromEntries(logs.map((l) => [l.id, l])))].filter(([k]) => bib.topicos.has(k));
    return { logs, escopo, so, porDia, recorde, mats: juntar(logs), todasMats: juntar(escopo), tops, total: somaLogs(logs) };
  }, [items, bib, c, area, ativos, ini, h]);

  const cons = constancia(d.so), sem = semanaAtual(items, d.escopo), nota = aproveitamento(d.total, false), nada = !d.escopo.length;
  const semana = ORDEM.map((i) => ({ r: DIAS[i].slice(0, 3), t: DIAS[i], o: somaLogs(d.logs.filter((l) => diaSemana(l.d) === i)) })), melhor = [...semana].sort((a, b) => b.o.m - a.o.m)[0];
  const palavras = d.tops.filter(([, o]) => o.m).map(([k, o]) => ({ k, t: bib.topicos.get(k).t, v: o.m })).sort((a, b) => b.v - a.v).slice(0, 26);
  const fracos = d.tops.filter(([, o]) => fraco(o, cf.minimo)).map(([k, o]) => ({ k, o, a: aproveitamento(o, false) })).sort((a, b) => a.a - b.a).slice(0, 5);
  // Uma nota por semana, só onde houve questões.
  const daMat = d.todasMats.find((m) => m.id === mat), semanas = Array.from({ length: 12 }, (_, i) => { const a = soma(h, -((diaSemana(h) + 6) % 7) - 7 * (11 - i)), o = somaLogs((daMat ? daMat.ls : d.escopo).filter((l) => l.d >= a && l.d <= soma(a, 6))); return { r: bs(a), t: `Semana de ${bs(a)}`, v: aproveitamento(o, false), n: itens(o) }; });
  const vistas = new Map(d.todasMats.map((m) => [m.id, m.ult])), esquecidas = (c ? c.materias.map((e) => ({ id: e.id, nome: e.nome, ult: vistas.get(e.id) || "" })) : d.todasMats).map((m) => ({ ...m, n: m.ult ? dif(m.ult, h) : null })).filter((m) => m.n == null || m.n >= 3).sort((a, b) => (b.n ?? -1) - (a.n ?? -1)).slice(0, 6);
  const dias = (x) => (ehData(x.prova) ? dif(h, x.prova) : null), ordem = (x) => (x.id === cargo?.id ? "" : x.prova), corrida = c ? [c] : daArea.filter((x) => x.materias.length && dias(x) >= 0 && dias(x) != null).sort((a, b) => (ordem(a) < ordem(b) ? -1 : 1));

  const origem = (k) => { const e = c?.materias.find((m) => m.top.includes(k)); return { e, nome: e?.nome || bib.mapa.get(bib.topicos.get(k).mat).nome }; };
  const estudar = (k) => {
    const alvo = [c, cargo, ...ativos].find((x) => x?.materias.some((m) => m.top.includes(k))); if (!alvo) return avisar("Esse tópico não está em nenhum concurso ativo");
    if (alvo.id !== cargo?.id) trocar(alvo.id);
    setCron({ c: alvo.id, e: alvo.materias.find((m) => m.top.includes(k)).id, k, marca: "c2", t: "questoes", alvo: 0, acc: 0, ini: Date.now() }); ir("hoje"); avisar("Cronômetro iniciado");
  };
  return (
    <>
      <div className="filtro-dash">
        <Campo nome="Mostrar"><select value={c || area ? de : ""} onChange={(e) => { setDe(e.target.value); setMat(""); }}><option value="">Total, todos os concursos</option><optgroup label="Por área">{AREAS.filter((a) => ativos.some((x) => x.area === a)).map((a) => <option key={a} value={a}>{a}</option>)}</optgroup><optgroup label="Por concurso">{ativos.map((x) => <option key={x.id} value={x.id}>{x.orgao}, {x.curto || x.cargo}</option>)}</optgroup></select></Campo>
        <Segmentos valor={per} mudar={setPer} opcoes={PERIODOS} />
      </div>
      {nada && <div className="faixa-alerta novidade"><span>Os gráficos começam a se encher no seu primeiro estudo{c ? ` de ${c.orgao}` : area ? ` em ${area}` : ""}.</span>{cargo?.materias.length > 0 && <button type="button" className="botao" onClick={() => abrirRegistro()}>Adicionar estudo</button>}</div>}

      <div className="indicadores">
        <section className="indicador prova-ind"><h2>Sequência</h2><p className="valor">{cons.seq} <small>{cons.seq === 1 ? "dia seguido" : "dias seguidos"}</small></p><p>{cons.total} de 30 dias com estudo</p></section>
        <section className="indicador"><h2>Tempo de estudo</h2><Ficha nome="relogio" /><p className="valor">{hm(d.total.m)}</p><p className="mudo">{per ? `nos últimos ${per} dias` : "desde o início"}</p></section>
        <section className="indicador"><h2>Meta da semana</h2><Ficha nome="datas" tom="terra" /><p className="valor">{parte(sem.feito.m, sem.meta)}%</p><p className="mudo">{hm(sem.feito.m)} de {hm(sem.meta)}</p></section>
        <section className="indicador"><h2>Acertos</h2><Ficha nome="alvo" /><p className="valor">{nota == null ? "—" : `${nota}%`}</p><p className="mudo">{nota == null ? "Sem questões ainda" : `em ${pl(itens(d.total), "questão", "questões")}`}</p></section>
      </div>

      <Cartao titulo="Frequência de estudo" icone="chama" tom="terra" texto="Quanto mais escuro, mais você estudou no dia."><Calendario porDia={d.porDia} meta={cf.dias} /></Cartao>

      <div className="colunas par">
        <Cartao titulo="Horas por matéria">
          {d.total.m ? <Pizza partes={d.mats.filter((m) => m.o.m).map((m) => ({ id: m.id, nome: m.nome, v: m.o.m }))} ordem={d.todasMats.map((m) => m.id)} /> : <Vazio>Aqui entra a divisão das suas horas entre as matérias.</Vazio>}
        </Cartao>
        <Cartao titulo="Dia que você mais estuda" texto={melhor.o.m ? `${melhor.t}, com ${hm(melhor.o.m)} no total.` : ""}>
          <GraficoHoras dados={semana} altura={210} />
          {d.recorde && <p className="recorde"><Ficha nome="chama" tom="terra" /><span>Seu recorde em um dia<b>{hm(d.recorde[1])}, em {br(d.recorde[0])}</b></span></p>}
        </Cartao>
      </div>

      <Cartao titulo="O que você mais estudou" texto="Quanto maior o tópico, mais tempo você passou nele.">
        {palavras.length ? <Nuvem palavras={palavras} /> : <Vazio>Registre estudos escolhendo o tópico para formar a sua nuvem.</Vazio>}
      </Cartao>

      <Cartao titulo="Evolução dos acertos" texto={`Percentual nas últimas 12 semanas. A linha tracejada é o seu mínimo, ${cf.minimo}%.`} acao={d.todasMats.some((m) => itens(m.o)) && <label className="campo-linha"><span className="so-leitor">Matéria</span><select value={mat} onChange={(e) => setMat(e.target.value)}><option value="">Todas as matérias</option>{d.todasMats.filter((m) => itens(m.o)).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></label>}>
        {semanas.some((s) => s.v != null) ? <Linha dados={semanas} minimo={cf.minimo} /> : <Vazio>A linha aparece quando você lançar questões certas e erradas.</Vazio>}
      </Cartao>

      <div className="colunas par">
        <Cartao titulo="Pontos fracos" texto={`Tópicos abaixo de ${cf.minimo}% de acerto.`}>
          {fracos.map((t) => <div className="linha rende" key={t.k}><span><Onde {...origem(t.k)} />{bib.topicos.get(t.k).t}<small>{t.o.e} erradas em {itens(t.o)}</small></span><Selo tom="alerta">{t.a}%</Selo>{!cron && <button type="button" className="botao claro" onClick={() => estudar(t.k)}>Estudar</button>}</div>)}
          {!fracos.length && <Vazio>Nenhum por enquanto. Contam os tópicos com 5 questões ou mais.</Vazio>}
        </Cartao>
        <Cartao titulo="Matérias esquecidas" texto="As que você não vê há mais tempo.">
          {esquecidas.map((m) => <div className="linha" key={m.id}><span>{m.nome}</span><b className={m.n >= 14 ? "total urgente" : "total"}>{m.n == null ? "ainda não vista" : `há ${m.n} dias`}</b></div>)}
          {!esquecidas.length && <Vazio>{nada ? "Aparecem aqui depois de 3 dias sem estudo." : "Nada parado há mais de 3 dias."}</Vazio>}
        </Cartao>
      </div>

      <Cartao titulo="Ritmo até a prova" texto="Quanto do edital você já cobriu e o que falta por semana para fechar a tempo.">
        <div className="ritmos">{corrida.map((x) => { const p = resumo(items, x).prog, n = dias(x), falta = p.n - p.c1, sems = n > 0 ? Math.max(1, n / 7) : 0; return (
          <div className="ritmo" key={x.id}><Barra nome={`${x.orgao}, ${x.curto || x.cargo}`} detalhe={`${p.c1} de ${p.n} tópicos`} pct={p.p1} />
            <p className="mudo peq">{n == null ? "Sem data de prova." : n < 0 ? "Prova realizada." : `${n === 0 ? "A prova é hoje" : `${pl(n, "dia", "dias")} até a prova`}. ${!falta ? "Edital coberto." : sems ? `Faltam ${pl(falta, "tópico", "tópicos")}, cerca de ${Math.ceil(falta / sems)} por semana.` : ""}`}</p></div>); })}</div>
        {!corrida.length && <Vazio>Nenhum concurso ativo com data de prova e matérias.</Vazio>}
      </Cartao>
    </>
  );
}
