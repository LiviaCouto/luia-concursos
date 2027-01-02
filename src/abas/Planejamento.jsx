import { useState } from "react";
import { gravar, mudarCfg } from "../store.js";
import { blocoDe, bs, cicloDe, DIAS, diaSemana, DIFICULDADE, ehData, hm, hoje, novaVolta, num, proximosDias, pularBloco, refazerCiclo, rotinaDe, soma } from "../lib.js";
import { Campo, Cartao, Onde, Segmentos, Tempo, useApp } from "../ui.jsx";

import { dividirDia, FASES, faseEm, fasesDe } from "../metodo.js";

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
    mudarCfg({ dias, iph: Math.round(num(f.iph)) || 20, ini: f.ini, dv: 2 }); avisar("Tempo de estudo salvo");
  };
  const rot = c ? rotinaDe(items, c, cf.dias) : [];
  const mudar = (d, id, on) => gravar({ ["rot-" + c.id]: { d: rot.map((l, i) => (i !== d ? l : on ? [...l, id] : l.filter((x) => x !== id))) } });
  return (
    <>
      <Segmentos valor={cf.modo} mudar={(v) => mudarCfg({ modo: v, bloco: cf.bloco, pl: 2 })} opcoes={[["ciclo", "Ciclo automático"], ["semana", "Dias fixos"]]} />
      <p className="modo-uso">{cf.modo === "ciclo" ? <><b>Em uso: ciclo automático, o recomendado.</b> As matérias seguem uma fila. Se você pular um dia, continua de onde parou.</> : <><b>Em uso: dias fixos.</b> Cada dia da semana tem suas matérias. Se você pular um dia, as dele só voltam na outra semana. O recomendado é o ciclo automático.</>}</p>
      {c.materias.length > 0 && <PlanoProva />}
      {c.materias.length > 0 && cf.modo === "ciclo" && <Ciclo />}
      {c.materias.length > 0 && cf.modo === "semana" && <Cartao titulo="Rotina da semana" texto={items["rot-" + c.id] ? "Você escolheu as matérias desta semana. Para alternar de novo, misturando as partes da prova, toque em Refazer a semana." : "Matérias diferentes em cada dia, misturando as partes da prova quando o edital divide. Toque em um dia para mudar."} acao={items["rot-" + c.id] && <button type="button" className="botao claro" onClick={() => { gravar({ ["rot-" + c.id]: null }); avisar("Semana refeita com matérias alternadas"); }}>Refazer a semana</button>}>
        <div className="semana-plano">{ORDEM.map((d) => <button type="button" key={d} aria-pressed={dia === d} className={d === new Date().getDay() ? "eh-hoje" : ""} onClick={() => setDia(d)}>
          <b>{DIAS[d]}</b><small>{cf.dias[d] ? hm(cf.dias[d]) : "folga"}</small>
          {cf.dias[d] > 0 && (rot[d].length ? rot[d].map((id) => { const e = c.materias.find((x) => x.id === id); return <em key={id} className={/Espec/.test(e.parte) ? "esp" : ""}>{e.parte && <small>{e.parte.replace("Conhecimentos ", "")}</small>}{e.nome}</em>; }) : <em className="livre">Livre</em>)}
        </button>)}</div>
        <h3>Matérias de {DIAS[dia].toLowerCase()}</h3>
        <div className="opcoes">{c.materias.map((e) => <label key={e.id}><input type="checkbox" checked={rot[dia].includes(e.id)} onChange={(x) => mudar(dia, e.id, x.target.checked)} />{e.nome}</label>)}</div>
      </Cartao>}
      <Cartao titulo="Tempo de estudo" texto="Horas e minutos por dia, para qualquer concurso. Deixe em branco nos dias de folga.">
        <form className="grade" onSubmit={salvar}>
          {ORDEM.map((d) => <Tempo nome={DIAS[d]} key={d} valor={f.dias[d]} mudar={(x) => setF({ ...f, dias: f.dias.map((v, i) => (i === d ? x : v)) })} />)}
          <Campo nome="Questões por hora"><input type="number" min="1" inputMode="numeric" value={f.iph} onChange={(x) => setF({ ...f, iph: x.target.value })} /></Campo>
          <Campo nome="Começo do plano"><input type="date" value={f.ini} onChange={(x) => setF({ ...f, ini: x.target.value })} /></Campo>
          <button className="botao largo">Salvar tempo</button>
        </form>
      </Cartao>
    </>
  );
}

function PlanoProva() {
  const { cargo: c, cf } = useApp();
  const fases = fasesDe(c, cf.ini), fase = faseEm(c, cf.ini), med = cf.dias[new Date().getDay()] || cf.dias.find(Boolean) || 120, v = dividirDia(med, cf.bloco);
  return (
      <Cartao titulo="Plano até a prova" icone="datas" texto={`Em ${hm(med)}: ${hm(v.rev)} de revisão, ${v.k} blocos de ${hm(v.m)} em matérias diferentes e ${hm(v.fim)} de fechamento. A cada seis dias estudados, um dia misto.`}>
        {fases.length ? <ol className="fases">{fases.map((f) => <li key={f.id} className={f.id === fase ? "agora" : ""} aria-current={f.id === fase ? "step" : undefined}><b>{FASES[f.id].nome}</b><small>{bs(f.de)} a {bs(f.ate)}{f.id === fase ? ", você está aqui" : ""}</small><span>{FASES[f.id].texto}</span></li>)}</ol>
          : <p className="mudo peq">Sem data de prova, o plano segue na primeira passada. As fases aparecem quando houver data.</p>}
        <p className="mudo peq">Depois de 10 questões em um tópico: abaixo de 60% ele volta com teoria, de 60% a 79% pede mais questões e com 80% ou mais fica só na revisão.</p>
      </Cartao>
  );
}

const LADOS = [30, 45, 60, 90];
function Ciclo() {
  const { items, cargo: c, cf, avisar } = useApp();
  const x = cicloDe(items, c), doc = items["ciclo-" + c.id], [todos, setTodos] = useState(false);
  // Muda a dificuldade ou o tamanho do bloco e já refaz o ciclo, sem perder o que foi estudado nesta volta.
  const mudar = (o) => { const cfg = { ...items.cfg, ...o }, novo = { ...items, cfg }; gravar({ cfg, ...(doc ? refazerCiclo(novo, c) : {}) }); };
  const porMat = c.materias.map((e) => ({ e, m: x.blocos.filter((b) => b.e === e.id).reduce((t, b) => t + b.m, 0), f: x.blocos.filter((b) => b.e === e.id).reduce((t, b) => t + b.f, 0) }));
  const dias = proximosDias(items, c), h = hoje(), rotulo = (d) => (d === h ? "Hoje" : d === soma(h, 1) ? "Amanhã" : DIAS[diaSemana(d)]);
  const depois = (id) => { const i = x.blocos.findIndex((b) => !b.ok && b.e === id); if (i >= 0) { gravar(pularBloco(items, c, i)); avisar("Matéria foi para o fim da volta"); } };
  return (
    <>
      <Cartao titulo={`Ciclo de estudos, volta ${x.v}`} icone="revisoes" texto="Cada dia tem matérias diferentes, com as partes da prova misturadas quando o edital divide. No dia seguinte entram outras, e as de maior peso voltam mais vezes. Se pular um dia, a fila espera você." acao={<button type="button" className="botao claro" onClick={() => { gravar(refazerCiclo(items, c)); avisar("Ciclo refeito com o seu desempenho atual"); }}>Refazer</button>}>
        <div className="barra-txt"><span>{x.feitos} de {x.blocos.length} blocos</span><b>{hm(x.f)} de {hm(x.m)}</b></div>
        <div className="trilho"><i style={{ width: `${x.m ? (100 * x.f) / x.m : 0}%` }} /></div>
        {x.fim && <p className="nota ciclo-fim">Volta concluída. <button type="button" className="link" onClick={() => gravar(novaVolta(items, c))}>Começar a próxima</button></p>}
        {x.faltam.length > 0 && <p className="nota ciclo-fim">{x.faltam.map((e) => e.nome).join(", ")} ainda não {x.faltam.length === 1 ? "está" : "estão"} no ciclo. Toque em Refazer para incluir.</p>}
        <h3>Próximos dias</h3>
        <ol className="dias-ciclo">{dias.map((d) => <li key={d.d}><b>{rotulo(d.d)}<small>{bs(d.d)}</small></b>
          <div>{d.misto && <div className="linha"><span><b>Dia misto</b><small>Questões misturadas, pontos fracos{c.disc ? " e redação" : ""}</small></span></div>}{d.mats.map((m) => <div className="linha" key={m.e.id}><span><Onde e={m.e} /><small>{m.ok ? "Feito" : m.f ? `${hm(m.f)} de ${hm(m.m)}` : hm(m.m)}</small></span>{d.d === h && !m.f && <button type="button" className="botao claro" onClick={() => depois(m.e.id)}>Deixar para depois</button>}</div>)}</div></li>)}</ol>
        <button type="button" className="botao claro" aria-expanded={todos} onClick={() => setTodos(!todos)}>{todos ? "Esconder a volta" : `Ver a volta completa, ${x.blocos.length} blocos`}</button>
        {todos && <ol className="blocos">{x.blocos.map((b, i) => <li key={i} className={b.ok ? "ok" : ""}>
          <b className="n">{b.ok ? "✓" : i + 1}</b><span><Onde e={b.mat} /><small>{b.f > 0 && !b.ok ? `${hm(b.f)} de ${hm(b.m)}` : hm(b.m)}</small></span>
        </li>)}</ol>}
      </Cartao>
      <Cartao titulo="Tempo por matéria" texto="O ciclo usa o número de questões do edital, ou a quantidade de tópicos quando o edital não divide. Também pesam a dificuldade, o que falta estudar e a data da prova." acao={<label className="campo-linha">Bloco de <select aria-label="Tamanho do bloco" value={cf.bloco} onChange={(e) => mudar({ bloco: +e.target.value, modo: cf.modo, pl: 2 })}><option value={0}>Automático, {hm(blocoDe({ ...cf, bloco: 0 }))}</option>{LADOS.map((n) => <option key={n} value={n}>{hm(n)}</option>)}</select></label>}>
        {porMat.map(({ e, m, f }) => <div className="linha dif" key={e.id}><span><Onde e={e} /><small>{hm(f)} de {hm(m)} nesta volta</small></span>
          <div className="segmentos mini-seg" role="group" aria-label={`Dificuldade de ${e.nome}`}>{Object.entries(DIFICULDADE).map(([v, t]) => <button type="button" key={v} aria-pressed={(cf.dif[e.id] || 2) === +v} onClick={() => mudar({ dif: { ...cf.dif, [e.id]: +v } })}>{t}</button>)}</div></div>)}
      </Cartao>
    </>
  );
}
