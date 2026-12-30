import { useState } from "react";
import { gravar, mudarCfg } from "../store.js";
import { DIAS, ehData, f1, num, rotinaDe } from "../lib.js";
import { Campo, Cartao, useApp } from "../ui.jsx";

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
    mudarCfg({ dias, iph: Math.round(num(f.iph)) || 20, ini: f.ini }); avisar("Tempo de estudo salvo");
  };
  const rot = c ? rotinaDe(items, c, cf.dias) : [];
  const mudar = (d, id, on) => gravar({ ["rot-" + c.id]: { d: rot.map((l, i) => (i !== d ? l : on ? [...l, id] : l.filter((x) => x !== id))) } });
  return (
    <>
      {c.materias.length > 0 && <Cartao titulo="Rotina da semana" texto="Matérias de cada dia para este concurso. Toque em um dia para mudar." acao={items["rot-" + c.id] && <button type="button" className="botao claro" onClick={() => { gravar({ ["rot-" + c.id]: null }); avisar("Rotina padrão de volta"); }}>Usar a padrão</button>}>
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
