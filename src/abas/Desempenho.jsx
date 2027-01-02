import { useState } from "react";
import { gravar } from "../store.js";
import { aproveitamento, br, diaSemana, hm, hoje, itens, lista, notasPorTopico, novoId, num, pertenceMateria, pl, progresso, resumo, soma, somaLogs } from "../lib.js";
import { BotaoApagar, Campo, Cartao, Ficha, Icone, Onde, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";
import { GraficoHoras, GraficoQuestoes, Rosca, porTempo } from "../graficos.jsx";

export default function Desempenho() {
  const [parte, setParte] = useState("ritmo");
  // Simulados ficam escondidos até março de 2027.
  const comSimulados = hoje() >= "2027-03-01";
  return (
    <>
      {comSimulados && <Segmentos valor={parte} mudar={setParte} opcoes={[["ritmo", "Evolução"], ["sim", "Simulados"]]} />}
      {comSimulados && parte === "sim" ? <Simulados /> : <Evolucao />}
    </>
  );
}
const pct = (v) => (v == null ? "—" : v + "%");

const PERIODOS = [["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"], ["", "Desde o início"]];
function Evolucao() {
  const { items, bib, cargo: c, cf, ir } = useApp();
  const [per, setPer] = useState("30"), h = hoje(), r = resumo(items, c), nome = c.saldo ? "Saldo" : "Acerto";
  const primeiro = r.logs.reduce((a, l) => (l.d < a ? l.d : a), cf.ini < h ? cf.ini : h), de = per ? soma(h, 1 - per) : primeiro;
  const logs = r.logs.filter((l) => l.d >= de && l.d <= h), o = somaLogs(logs), dias = new Set(logs.filter((l) => l.m || itens(somaLogs([l]))).map((l) => l.d)).size;
  // Só cobra os dias depois do começo do plano, fora as folgas e o dia de hoje.
  let falhou = 0; const estudou = new Set(logs.map((l) => l.d));
  for (let d = de > cf.ini ? de : cf.ini; d < h; d = soma(d, 1)) if (cf.dias[diaSemana(d)] && !estudou.has(d)) falhou++;
  const acerto = aproveitamento(o, false), t = porTempo(logs, de), por = t.semanal ? "Por semana" : "Por dia";
  const mats = c.materias.map((e) => ({ e, o: somaLogs(logs.filter(pertenceMateria(e))), p: progresso(items, e.top) }));
  const baixas = mats.filter((m) => itens(m.o) >= 5 && aproveitamento(m.o, false) < cf.minimo).sort((a, b) => aproveitamento(a.o, false) - aproveitamento(b.o, false));
  const piores = [...notasPorTopico(items, c)].filter(([k]) => itens(somaLogs(r.logs.filter((l) => `${l.a}-${l.s}` === k))) >= 5).sort((a, b) => a[1] - b[1]).slice(0, 8);
  return (
    <>
      <div className="filtro-periodo"><Segmentos valor={per} mudar={setPer} opcoes={PERIODOS} /><span className="mudo">{br(de)} a {br(h)}</span></div>
      {baixas.length > 0 && <p className="faixa-alerta"><Icone nome="aviso" /><span><b>{baixas[0].e.nome}</b> está com {aproveitamento(baixas[0].o, false)}% de acerto, abaixo do seu mínimo de {cf.minimo}%.{baixas.length > 1 && ` Outras ${baixas.length - 1} também estão abaixo.`}</span></p>}
      <div className="resumo">
        <section className="cartao r-rosca"><h2>Desempenho</h2><Ficha nome="alvo" tom="terra" />
          <Rosca o={o} centro={acerto == null ? "—" : `${acerto}%`} legenda="de acerto" />
          <p className="mudo">{itens(o) ? `${pl(itens(o), "questão resolvida", "questões resolvidas")}${c.saldo ? `, saldo de ${aproveitamento(o, true)}%` : ""}` : "Nenhuma questão neste período"}</p></section>
        <section className="cartao"><h2>Tempo de estudo</h2><Ficha nome="relogio" /><p><b>{hm(dias ? o.m / dias : 0)}</b> por dia estudado, em média</p><p className="grande">{hm(o.m)}</p></section>
        <section className="cartao"><h2>Constância</h2><Ficha nome="chama" tom="terra" /><p><b>{dias}</b> {dias === 1 ? "dia estudado" : "dias estudados"}<br /><b>{falhou}</b> sem estudo, fora as folgas</p><p className="grande">{dias + falhou ? Math.round((100 * dias) / (dias + falhou)) : 0}%</p></section>
        <section className="cartao"><h2>Questões</h2><Ficha nome="conteudo" tom="terra" /><p><b>{o.c}</b> certas, <b>{o.e}</b> erradas</p><p className="grande">{itens(o)}</p></section>
        <section className="cartao"><h2>Progresso no edital</h2><Ficha nome="livro" /><p><b>{r.prog.c1}</b> estudados, <b>{r.prog.n - r.prog.c1}</b> pendentes<br /><b>{r.prog.c2}</b> {r.prog.c2 === 1 ? "revisado" : "revisados"}</p><p className="grande">{r.prog.p1}%</p></section>
      </div>
      <div className="colunas">
        <Cartao titulo="Horas estudadas" texto={por}><GraficoHoras dados={t.dados} /></Cartao>
        <Cartao titulo="Questões resolvidas" texto={por}><GraficoQuestoes dados={t.dados} /></Cartao>
      </div>
      <Cartao titulo="Por matéria">
        {!c.materias.length ? <Vazio>Este concurso ainda não tem matérias.</Vazio> : <div className="rolar"><table>
          <thead><tr><th>Matéria</th><th>Estudado</th><th>Revisado</th><th>Horas</th><th>Questões</th><th>{nome}</th></tr></thead>
          <tbody>{mats.map(({ e, o, p }) => <tr key={e.id}><td>{e.nome}</td><td>{p.p1}%</td><td>{p.p2}%</td><td>{hm(o.m)}</td><td>{itens(o)}</td><td>{pct(aproveitamento(o, c.saldo))}</td></tr>)}</tbody>
        </table></div>}
        <p className="mudo peq">Horas e questões são do período escolhido, em qualquer concurso com o mesmo tópico.{c.saldo && " Saldo é (certas − erradas) ÷ questões, porque nesta banca cada erro desconta um acerto."}</p>
      </Cartao>
      <Cartao titulo="Tópicos para reforçar" texto="Os de menor nota, com pelo menos 5 questões feitas." acao={<button type="button" className="botao claro" onClick={() => ir("revisoes")}>Revisões</button>}>
        {piores.map(([k, v]) => <div className="linha" key={k}><span><Onde e={c.materias.find((m) => m.top.includes(k))} nome={c.materias.find((m) => m.top.includes(k))?.nome || bib.mapa.get(bib.topicos.get(k).mat).nome} />{bib.topicos.get(k).t}</span><Selo tom={v >= cf.minimo ? "ok" : "alerta"}>{v}%</Selo></div>)}
        {!piores.length && <Vazio>Lance questões por tópico para ver esta lista.</Vazio>}
      </Cartao>
    </>
  );
}

function Simulados() {
  const { items, cargo: c, avisar } = useApp();
  const zero = { d: hoje(), c: "", e: "", b: "" }, [f, setF] = useState(zero), set = (o) => setF((x) => ({ ...x, ...o }));
  // Os simulados antigos eram só da ANPD, com P1 e P2 separados.
  const l = lista(items, "sim").filter((s) => (s.g || "anpd3") === c.id).map((s) => (s.g ? s : { ...s, c: s.c1 + s.c2, e: s.e1 + s.e2, b: 0 })).sort((a, b) => (a.d < b.d ? 1 : -1));
  const salvar = (ev) => {
    ev.preventDefault();
    const s = { d: f.d || hoje(), g: c.id, c: Math.round(num(f.c)), e: Math.round(num(f.e)), b: Math.round(num(f.b)) };
    if (!itens(s)) return avisar("Preencha as questões do simulado");
    gravar({ ["sim-" + novoId()]: s }); setF(zero); avisar("Simulado salvo");
  };
  return (
    <div className="colunas">
      <Cartao titulo="Registrar simulado">
        <form className="grade" onSubmit={salvar}>
          <Campo nome="Data"><input type="date" value={f.d} onChange={(x) => set({ d: x.target.value })} /></Campo>
          {[["Certas", "c"], ["Erradas", "e"], ["Em branco", "b"]].map(([n, k]) => <Campo nome={n} key={k}><input type="number" min="0" inputMode="numeric" value={f[k]} onChange={(x) => set({ [k]: x.target.value })} /></Campo>)}
          <button className="botao largo">Salvar simulado</button>
        </form>
      </Cartao>
      <Cartao titulo="Resultados">
        {l.map((s) => <div className="linha" key={s.id}><span>{br(s.d)}<small>{s.c} certas, {s.e} erradas{c.saldo ? `, ${s.c - s.e} pontos líquidos` : ""}</small></span><Selo>{pct(aproveitamento(s, c.saldo))}</Selo><BotaoApagar aoApagar={() => gravar({ [s.id]: null })} /></div>)}
        {!l.length && <Vazio>Nenhum simulado deste cargo.</Vazio>}
      </Cartao>
    </div>
  );
}
