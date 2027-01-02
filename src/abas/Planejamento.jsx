import { useState } from "react";
import { gravar, mudarCfg } from "../store.js";
import { br, DIAS, ehData, hm, num } from "../lib.js";
import { editados, editarDia, MISTO, ORDEM, previsao, semanaDe } from "../semana.js";
import { Campo, Cartao, Icone, Janela, porParteOpcoes, Tempo, Vazio, useApp } from "../ui.jsx";

const TEXTO_MISTO = "Revisões, questões misturadas e redação";
export default function Planejamento() {
  const { items, cargo: c, cf } = useApp(), [dia, setDia] = useState(null);
  const sem = semanaDe(items, c), p = previsao(items, c), hj = new Date().getDay(), misto = c.disc ? TEXTO_MISTO : "Revisões e questões misturadas";
  return (
    <>
      <Cartao titulo="Sua semana">
        {!c.materias.length ? <Vazio>Este concurso ainda não tem matérias.</Vazio> : <div className="semana-plano">{ORDEM.map((d) => <button type="button" key={d} className={d === hj ? "eh-hoje" : ""} aria-label={`Editar ${DIAS[d]}`} onClick={() => setDia(d)}>
          <b>{DIAS[d]}<Icone nome="editar" /></b>
          {!cf.dias[d] ? <em className="livre">Folga</em> : !sem[d].length ? <em className="livre">Livre</em> : sem[d].map((id) => { const e = c.materias.find((x) => x.id === id); return <em key={id} className={!e ? "livre" : /Espec/.test(e.parte) ? "esp" : ""}>{e ? e.nome : misto}</em>; })}
        </button>)}</div>}
        {p.limite && c.materias.length > 0 && <p className="prazo">{p.completo ? <b>Edital completo.</b> : p.fim ? <>Nesse ritmo, você termina o edital em <b>{br(p.fim)}</b>. A prova é em {br(c.prova)}.</> : <>Nesse ritmo, o edital não termina antes da prova, em {br(c.prova)}. Aumente o tempo ou inclua matérias nos dias.</>}</p>}
      </Cartao>
      <Horarios />
      {dia != null && <EditarDia d={dia} ids={sem[dia]} misto={misto} fechar={() => setDia(null)} />}
    </>
  );
}

function EditarDia({ d, ids, misto, fechar }) {
  const { items, cargo: c, cf } = useApp(), mudar = (l) => gravar(editarDia(items, c, d, l)), ehMisto = ids.includes(MISTO);
  return (
    <Janela titulo={DIAS[d]} fechar={fechar} rodape={<><button type="button" className="botao" onClick={fechar}>Pronto</button>{editados(items, c).has(d) && <button type="button" className="botao claro" onClick={() => mudar(null)}>Voltar ao sugerido</button>}</>}>
      {!cf.dias[d] ? <Vazio>Dia de folga. Para estudar, coloque um tempo em Horários.</Vazio> : <>
        {porParteOpcoes(c.materias).map(([parte, l]) => <div key={parte}>{parte && <h3>{parte}</h3>}<div className="opcoes">{l.map((e) => <label key={e.id}><input type="checkbox" checked={ids.includes(e.id)} onChange={(x) => mudar(x.target.checked ? [...ids.filter((i) => i !== MISTO), e.id] : ids.filter((i) => i !== e.id))} />{e.nome}</label>)}</div></div>)}
        <h3>Sem matéria nova</h3>
        <div className="opcoes"><label><input type="checkbox" checked={ehMisto} onChange={(x) => mudar(x.target.checked ? [MISTO] : [])} />{misto}</label></div>
      </>}
    </Janela>
  );
}

function Horarios() {
  const { cf, avisar } = useApp(), [f, setF] = useState({ dias: cf.dias.map(String), iph: String(cf.iph), ini: cf.ini });
  const salvar = (e) => {
    e.preventDefault();
    const dias = f.dias.map((d) => Math.min(900, Math.round(num(d))));
    if (!dias.some(Boolean)) return avisar("Deixe pelo menos um dia de estudo");
    if (!ehData(f.ini)) return avisar("Escolha a data de começo");
    mudarCfg({ dias, iph: Math.round(num(f.iph)) || 20, ini: f.ini, dv: 2 }); avisar("Horários salvos");
  };
  return (
    <details className="cartao abre"><summary><h2>Horários</h2><span className="mudo">{hm(cf.dias.reduce((a, b) => a + b, 0))} por semana</span></summary>
      <form className="grade" onSubmit={salvar}>
        {ORDEM.map((d) => <Tempo nome={DIAS[d]} key={d} valor={f.dias[d]} mudar={(x) => setF({ ...f, dias: f.dias.map((v, i) => (i === d ? x : v)) })} />)}
        <Campo nome="Questões por hora"><input type="number" min="1" inputMode="numeric" value={f.iph} onChange={(x) => setF({ ...f, iph: x.target.value })} /></Campo>
        <Campo nome="Começo do plano"><input type="date" value={f.ini} onChange={(x) => setF({ ...f, ini: x.target.value })} /></Campo>
        <button className="botao largo">Salvar horários</button>
      </form>
    </details>
  );
}
