import { useState } from "react";
import { gravar, mudarCfg } from "../store.js";
import { DIAS, DIFICULDADE, cicloDe, ehData, f1, novaVolta, num, pularBloco, refazerCiclo, rotinaDe } from "../lib.js";
import { Campo, Cartao, Segmentos, useApp } from "../ui.jsx";

const ORDEM = [1, 2, 3, 4, 5, 6, 0];
export default function Planejamento() {
  const { items, cargo: c, cf, avisar } = useApp();
  const [f, setF] = useState({ dias: cf.dias.map(String), iph: String(cf.iph), ini: cf.ini });
  const [dia, setDia] = useState(new Date().getDay());
  const salvar = (e) => {
    e.preventDefault();
    const dias = f.dias.map((d) => Math.min(900, Math.round(num(d))));
    if (!dias.some(Boolean)) return avisar("Deixe pelo menos um dia de estudo");
    if (!ehData(f.ini)) return avisar("Escolha a data de começo");
    mudarCfg({ dias, iph: Math.round(num(f.iph)) || 20, ini: f.ini, dv: 1 }); avisar("Tempo de estudo salvo");
  };
  const rot = c ? rotinaDe(items, c, cf.dias) : [];
  const mudar = (d, id, on) => gravar({ ["rot-" + c.id]: { d: rot.map((l, i) => (i !== d ? l : on ? [...l, id] : l.filter((x) => x !== id))) } });
  return (
    <>
      <Segmentos valor={cf.modo} mudar={(v) => mudarCfg({ modo: v })} opcoes={[["ciclo", "Ciclo automático"], ["semana", "Dias fixos"]]} />
      {c.materias.length > 0 && cf.modo === "ciclo" && <Ciclo />}
      {c.materias.length > 0 && cf.modo === "semana" && <Cartao titulo="Rotina da semana" texto="Matérias de cada dia para este concurso. Toque em um dia para mudar." acao={items["rot-" + c.id] && <button type="button" className="botao claro" onClick={() => { gravar({ ["rot-" + c.id]: null }); avisar("Rotina padrão de volta"); }}>Usar a padrão</button>}>
        <div className="semana-plano">{ORDEM.map((d) => <button type="button" key={d} aria-pressed={dia === d} className={d === new Date().getDay() ? "eh-hoje" : ""} onClick={() => setDia(d)}>
          <b>{DIAS[d]}</b><small>{cf.dias[d] ? `${f1(cf.dias[d] / 60)}h` : "folga"}</small>
          {cf.dias[d] > 0 && (rot[d].length ? rot[d].map((id) => <em key={id}>{c.materias.find((e) => e.id === id).nome}</em>) : <em className="livre">Livre</em>)}
        </button>)}</div>
        <h3>Matérias de {DIAS[dia].toLowerCase()}</h3>
        <div className="opcoes">{c.materias.map((e) => <label key={e.id}><input type="checkbox" checked={rot[dia].includes(e.id)} onChange={(x) => mudar(dia, e.id, x.target.checked)} />{e.nome}</label>)}</div>
      </Cartao>}
      <Cartao titulo="Tempo de estudo" texto="Minutos por dia, para qualquer concurso. Coloque 0 nos dias de folga.">
        <form className="grade" onSubmit={salvar}>
          {ORDEM.map((d) => <Campo nome={DIAS[d]} key={d}><input type="number" min="0" max="900" step="5" inputMode="numeric" value={f.dias[d]} onChange={(x) => setF({ ...f, dias: f.dias.map((v, i) => (i === d ? x.target.value : v)) })} /></Campo>)}
          <Campo nome="Questões por hora"><input type="number" min="1" inputMode="numeric" value={f.iph} onChange={(x) => setF({ ...f, iph: x.target.value })} /></Campo>
          <Campo nome="Começo do plano"><input type="date" value={f.ini} onChange={(x) => setF({ ...f, ini: x.target.value })} /></Campo>
          <button className="botao largo">Salvar tempo</button>
        </form>
      </Cartao>
    </>
  );
}

const LADOS = [30, 45, 60, 90];
function Ciclo() {
  const { items, cargo: c, cf, avisar, ir } = useApp();
  const x = cicloDe(items, c), doc = items["ciclo-" + c.id], [todos, setTodos] = useState(false);
  // Muda a dificuldade ou o tamanho do bloco e já refaz o ciclo, sem perder o que foi estudado nesta volta.
  const mudar = (o) => { const cfg = { ...items.cfg, ...o }, novo = { ...items, cfg }; gravar({ cfg, ...(doc ? refazerCiclo(novo, c) : {}) }); };
  const porMat = c.materias.map((e) => ({ e, m: x.blocos.filter((b) => b.e === e.id).reduce((t, b) => t + b.m, 0), f: x.blocos.filter((b) => b.e === e.id).reduce((t, b) => t + b.f, 0) }));
  const ini = Math.max(0, x.atual - 1), vis = todos ? x.blocos.map((b, i) => [b, i]) : x.blocos.map((b, i) => [b, i]).slice(x.fim ? 0 : ini, (x.fim ? 0 : ini) + 6);
  return (
    <>
      <Cartao titulo={`Ciclo de estudos, volta ${x.v}`} icone="revisoes" texto="Uma fila de blocos sem dia marcado. Ela anda quando você registra estudo, em qualquer concurso com a mesma matéria." acao={<button type="button" className="botao claro" onClick={() => { gravar(refazerCiclo(items, c)); avisar("Ciclo refeito com o seu desempenho atual"); }}>Refazer</button>}>
        <div className="barra-txt"><span>{x.feitos} de {x.blocos.length} blocos</span><b>{f1(x.f / 60)}h de {f1(x.m / 60)}h</b></div>
        <div className="trilho"><i style={{ width: `${x.m ? (100 * x.f) / x.m : 0}%` }} /></div>
        {x.fim && <p className="nota ciclo-fim">Volta concluída. <button type="button" className="link" onClick={() => gravar(novaVolta(items, c))}>Começar a próxima</button></p>}
        {x.faltam.length > 0 && <p className="nota ciclo-fim">{x.faltam.map((e) => e.nome).join(", ")} ainda não {x.faltam.length === 1 ? "está" : "estão"} no ciclo. Toque em Refazer para incluir.</p>}
        <ol className="blocos">{vis.map(([b, i]) => <li key={i} className={b.ok ? "ok" : i === x.atual ? "agora" : ""}>
          <b className="n">{b.ok ? "✓" : i + 1}</b><span>{b.mat.nome}<small>{b.f > 0 && !b.ok ? `${Math.round(b.f)} de ${b.m} min` : `${b.m} min`}</small></span>
          {i === x.atual && <div className="acoes"><button type="button" className="botao claro" onClick={() => { gravar(pularBloco(items, c, i)); avisar("Bloco foi para o fim da volta"); }}>Deixar para depois</button><button type="button" className="botao" onClick={() => ir("hoje")}>Estudar</button></div>}
        </li>)}</ol>
        {x.blocos.length > 6 && <button type="button" className="botao claro" onClick={() => setTodos(!todos)}>{todos ? "Mostrar menos" : `Ver os ${x.blocos.length} blocos`}</button>}
      </Cartao>
      <Cartao titulo="Tempo por matéria" texto="O ciclo usa o número de questões do edital, ou a quantidade de tópicos quando o edital não divide. Também pesam a dificuldade, o que falta estudar e a data da prova." acao={<label className="campo-linha">Bloco de <select aria-label="Tamanho do bloco" value={cf.bloco} onChange={(e) => mudar({ bloco: +e.target.value })}>{LADOS.map((n) => <option key={n} value={n}>{n} min</option>)}</select></label>}>
        {porMat.map(({ e, m, f }) => <div className="linha dif" key={e.id}><span>{e.nome}<small>{Math.round(f)} de {m} min nesta volta</small></span>
          <div className="segmentos mini-seg" role="group" aria-label={`Dificuldade de ${e.nome}`}>{Object.entries(DIFICULDADE).map(([v, t]) => <button type="button" key={v} aria-pressed={(cf.dif[e.id] || 2) === +v} onClick={() => mudar({ dif: { ...cf.dif, [e.id]: +v } })}>{t}</button>)}</div></div>)}
      </Cartao>
    </>
  );
}
