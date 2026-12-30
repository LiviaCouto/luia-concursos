import { useState } from "react";
import { gravar } from "../store.js";
import { aproveitamento, br, bs, diaSemana, dif, f1, hoje, itens, lista, notasPorTopico, novoId, num, pertenceMateria, progresso, resumo, soma, somaLogs } from "../lib.js";
import { Barras, BotaoApagar, Campo, Cartao, Numeros, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";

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

function Evolucao() {
  const { items, bib, cargo: c, cf, avisar } = useApp();
  const [mais, setMais] = useState(false), h = hoje(), r = resumo(items, c);
  let plano = 0, dias = 0;
  for (let i = 6; i >= 0; i--) { const d = soma(h, -i); if (d >= cf.ini) { plano += cf.dias[diaSemana(d)]; dias++; } }
  const nome = c.saldo ? "Saldo" : "Acerto";
  const piores = [...notasPorTopico(items, c)].filter(([k]) => itens(somaLogs(r.logs.filter((l) => `${l.a}-${l.s}` === k))) >= 5).sort((a, b) => a[1] - b[1]).slice(0, 8);
  const hist = lista(items, "log").sort((a, b) => (a.d === b.d ? (a.id < b.id ? 1 : -1) : a.d < b.d ? 1 : -1));
  return (
    <>
      <Cartao titulo="Edital coberto" texto={`${c.orgao}, ${c.cargo}`}><Barras p={r.prog} /></Cartao>
      <Cartao titulo="Ritmo">
        <Numeros l={[[f1(r.total.m / 60) + "h", "estudadas no total"], [f1(r.semana.m / 60) + "h", "nos últimos 7 dias"], [itens(r.total), "questões feitas"], [pct(aproveitamento(r.total, c.saldo)), nome.toLowerCase() + " geral"]]} />
        <Semana logs={r.logs} />
        {dias > 0 && plano > 0 && <p className="mudo peq">{r.semana.m >= plano ? `Você cumpriu as ${f1(plano / 60)}h previstas na rotina para esse período.` : `Sua rotina previa ${f1(plano / 60)}h ${dias < 7 ? "desde o começo do plano" : "nesses 7 dias"}. Faltaram ${f1((plano - r.semana.m) / 60)}h.`}</p>}
        <p className="mudo peq">Conta o estudo em qualquer cargo, desde que o tópico também esteja neste edital.</p>
      </Cartao>
      <Cartao titulo="Por matéria">
        {!c.materias.length ? <Vazio>Este concurso ainda não tem matérias.</Vazio> : <div className="rolar"><table>
          <thead><tr><th>Matéria</th><th>Estudado</th><th>Revisado</th><th>Horas</th><th>Questões</th><th>{nome}</th></tr></thead>
          <tbody>{c.materias.map((e) => { const o = somaLogs(r.logs.filter(pertenceMateria(e))), p = progresso(items, e.top); return <tr key={e.id}><td>{e.nome}</td><td>{p.p1}%</td><td>{p.p2}%</td><td>{f1(o.m / 60)}h</td><td>{itens(o)}</td><td>{pct(aproveitamento(o, c.saldo))}</td></tr>; })}</tbody>
        </table></div>}
        {c.saldo && <p className="mudo peq">Saldo é (certas − erradas) ÷ questões, porque nesta banca cada erro desconta um acerto.</p>}
      </Cartao>
      <div className="colunas">
        <Cartao titulo="Piores tópicos" texto="Com pelo menos 5 questões feitas.">
          {piores.map(([k, v]) => <div className="linha" key={k}><span>{bib.topicos.get(k).t}<small>{bib.mapa.get(bib.topicos.get(k).mat).nome}</small></span><Selo tom={v >= 60 ? "ok" : "alerta"}>{v}%</Selo></div>)}
          {!piores.length && <Vazio>Lance questões por tópico para ver esta lista.</Vazio>}
        </Cartao>
        <Cartao titulo="Histórico de estudos" texto="De todos os cargos.">
          {hist.slice(0, mais ? undefined : 6).map((l) => <div className="linha" key={l.id}><span>{bib.topicos.get(`${l.a}-${l.s}`)?.t || bib.mapa.get(l.a)?.nome || "Outra matéria"}<small>{br(l.d)}, {l.m || 0} min{itens(somaLogs([l])) ? `, ${l.c || 0} certas, ${l.e || 0} erradas, ${l.b || 0} em branco` : ""}</small></span><BotaoApagar aoApagar={() => { gravar({ [l.id]: null }); avisar("Estudo excluído"); }} /></div>)}
          {!hist.length && <Vazio>Nenhum estudo lançado.</Vazio>}
          {hist.length > 6 && <button type="button" className="botao claro" onClick={() => setMais(!mais)}>{mais ? "Mostrar menos" : `Ver todos (${hist.length})`}</button>}
        </Cartao>
      </div>
    </>
  );
}

// Minutos por dia na última semana.
function Semana({ logs }) {
  const h = hoje(), d = Array.from({ length: 7 }, (_, i) => soma(h, i - 6)), v = d.map((x) => somaLogs(logs.filter((l) => l.d === x)).m), max = Math.max(60, ...v);
  return <div className="semana" role="img" aria-label={"Minutos por dia: " + d.map((x, i) => `${bs(x)} ${v[i]}`).join(", ")}>{d.map((x, i) => <div key={x}><small>{v[i] || ""}</small><i style={{ height: `${Math.max(2, (90 * v[i]) / max)}px` }} /><span>{dif(x, h) === 0 ? "hoje" : bs(x)}</span></div>)}</div>;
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
