import { useState } from "react";
import { gravar } from "../store.js";
import { filaRevisao, hm, hoje, itens, lista, pertenceMateria, soma } from "../lib.js";
import { diaDeHoje, extraHoje, marcadas, marcarLinha, marcarTopico, trocarHoje } from "../semana.js";
import { subtopicosDe } from "../data/subtopicos.js";
import { Cartao, EscolherMateria, Linhas, Onde, Parte, Vazio, useApp } from "../ui.jsx";
import { CartaoCronometro } from "../casca/Registrar.jsx";
import Numeros from "./Numeros.jsx";

export default function Hoje() {
  const { items, cargo: c, ir, pedido, limparPedido, abrirRegistro, cron, avisar } = useApp();
  const [troca, setTroca] = useState("");
  if (!c.materias.length) return <Cartao><Vazio>Este concurso ainda não tem matérias. <button type="button" className="link" onClick={() => ir("radar")}>Abra o Radar e toque em Editar</button> para incluir.</Vazio></Cartao>;
  const p = diaDeHoje(items, c), noDia = new Set(p.mats.map((m) => m.e.id)), livres = c.materias.filter((e) => !noDia.has(e.id));
  // O registro entra no primeiro tópico ainda aberto do cartão.
  const registrar = (m) => abrirRegistro({ e: m.e.id, k: m.tops.find((k) => !items["top-" + k]?.c1) || m.tops[0] || "", t: m.treino ? "questoes" : "" });
  return (
    <>
      {(cron || pedido === "cron") && <CartaoCronometro sugestao={p.mats.find((m) => !m.feito.m) || p.mats[0]} fechar={limparPedido} />}
      <Numeros>
      {p.acabou ? <Cartao><Vazio>A prova já passou.</Vazio></Cartao> : <>
        {p.folga && !p.mats.length && <Cartao><Vazio>Hoje é folga.</Vazio></Cartao>}
        {p.misto && <Misto c={c} />}
        {p.mats.length > 0 && <div className="mats-dia">{p.mats.map((m) => <section className="cartao mat-dia" key={m.e.id}>
          <Parte nome={m.e.parte} />
          <h2>{m.e.nome}</h2>
          {m.tops.map((k, i) => <Topico key={k} k={k} antes={m.tops[i - 1]} />)}
          {(m.feito.m > 0 || itens(m.feito) > 0) && <p className="feito-hoje">✓ {[m.feito.m > 0 && hm(m.feito.m), itens(m.feito) > 0 && `${itens(m.feito)} questões, ${m.feito.c} acertos`].filter(Boolean).join(", ")}</p>}
          <div className="acoes"><button type="button" className="botao" onClick={() => registrar(m)}>Registrar</button>
            {m.extra ? <button type="button" className="botao claro" onClick={() => gravar(extraHoje(items, c, m.e.id, false))}>Tirar</button> : livres.length > 0 && <button type="button" className="botao claro" onClick={() => setTroca(m.e.id)}>Trocar</button>}</div>
        </section>)}</div>}
      </>}
      <Pendentes />
      </Numeros>
      {troca && <EscolherMateria titulo="Trocar só hoje" mats={livres} fechar={() => setTroca("")} escolher={(id) => { gravar(trocarHoje(items, c, troca, id)); setTroca(""); avisar("Trocado só hoje"); }} />}
      {pedido === "outra" && <EscolherMateria titulo="Estudar outra matéria" mats={livres} fechar={limparPedido} escolher={(id) => { gravar(extraHoje(items, c, id, true)); limparPedido(); avisar("Matéria incluída em hoje"); }} />}
    </>
  );
}

// "antes" é o tópico de cima: se os dois são do mesmo item do edital, o título não se repete.
function Topico({ k, antes }) {
  const { items, bib, cargo: c } = useApp(), ultimo = antes && subtopicosDe(antes, c, "").at(-1), item = ultimo && (ultimo.n || ultimo.linhas.at(-1).n);
  const grupos = subtopicosDe(k, c, bib.topicos.get(k).t).map((g, i) => (!i && item && g.n === item ? { ...g, n: "", t: "" } : g)), so = grupos.flatMap((g) => g.linhas).length === 1;
  return <Linhas grupos={grupos} tem={marcadas(items, k, c)} marcar={(id, on) => gravar(so ? marcarTopico(items, k, on, true) : marcarLinha(items, k, c, id, on))} />;
}

function Pendentes() {
  const { items, bib, cargo: c, ir } = useApp(), l = filaRevisao(items, c).hoje;
  const onde = (r) => c.materias.find((m) => (r.s !== "" && r.s != null ? m.top.includes(`${r.a}-${r.s}`) : m.id === r.a));
  return (
    <Cartao titulo={`Revisões pendentes (${l.length})`} acao={<button type="button" className="botao claro" onClick={() => ir("revisoes")}>Ver todas</button>}>
      {l.map((r) => { const e = onde(r); return <div className="linha" key={r.id}><span><Onde e={e} />{r.topico ? bib.topicos.get(`${r.a}-${r.s}`)?.t || "Matéria em geral" : r.c}</span></div>; })}
      {!l.length && <Vazio>Nada para revisar hoje.</Vazio>}
    </Cartao>
  );
}

// Domingo: as revisões ficam no cartão de baixo. Aqui entram as questões misturadas e, se a prova tiver, a redação.
function Misto({ c }) {
  const { items, abrirRegistro } = useApp(), h = hoje(), logs = lista(items, "log").filter((l) => l.d < h && l.d >= soma(h, -6));
  const vistas = c.materias.filter((e) => logs.some(pertenceMateria(e))), port = c.materias.find((e) => /portugu/i.test(e.nome));
  return (
    <div className="mats-dia">
      <section className="cartao mat-dia"><h2>Questões misturadas</h2><ul className="lista-simples">{(vistas.length ? vistas : c.materias).map((e) => <li key={e.id}>{e.nome}</li>)}</ul>
        <div className="acoes"><button type="button" className="botao" onClick={() => abrirRegistro({ caderno: true })}>Registrar</button></div></section>
      {c.disc && <section className="cartao mat-dia"><h2>Redação</h2><p>Um texto no formato da discursiva do edital.</p>
        {port && <div className="acoes"><button type="button" className="botao" onClick={() => abrirRegistro({ e: port.id, t: "redacao" })}>Registrar</button></div>}</section>}
    </div>
  );
}
