import { useState } from "react";
import { lista, pertence, progresso, topicosDe } from "../lib.js";
import { Barras, Campo, Cartao, Segmentos, Selo, Vazio, useApp } from "../ui.jsx";
import { CartaoErro, FormErro } from "./Erros.jsx";

const CONF = { conferir: "Conferir tópicos no edital", provavel: "A confirmar no edital" };

export default function Conteudo() {
  const { items, cargo: c, ir } = useApp();
  const [parte, setParte] = useState("topicos"), erros = lista(items, "erro").filter(pertence(c)).length;
  return (
    <>
      <Segmentos valor={parte} mudar={setParte} opcoes={[["topicos", "Tópicos do edital"], ["erros", `Caderno de erros${erros ? ` (${erros})` : ""}`]]} />
      {!c.materias.length ? <Cartao><Vazio>Este concurso ainda não tem matérias. <button type="button" className="link" onClick={() => ir("radar")}>Abra o Radar e toque em Editar</button> para incluir.</Vazio></Cartao> : parte === "topicos" ? <Topicos /> : <Caderno />}
    </>
  );
}

function Topicos() {
  const { items, bib, ativos, cargo: c, marcar } = useApp();
  const [aberto, setAberto] = useState(null);
  return (
    <>
      <Cartao titulo={`${c.orgao}, ${c.cargo}`} texto={c.obs}>
        <Barras p={progresso(items, topicosDe(c))} />
        <p className="mudo peq">Um tópico marcado aqui também conta nos outros cargos que têm o mesmo tópico.</p>
      </Cartao>
      {c.materias.map((e) => {
        const on = aberto === e.id, comuns = ativos.filter((x) => x.id !== c.id && x.materias.some((y) => y.top.some((k) => e.top.includes(k)))), links = [...new Map([...new Set([e.id, ...e.top.map((k) => bib.topicos.get(k).mat)])].flatMap((id) => bib.mapa.get(id)?.links || []).map((l) => [l[1], l])).values()];
        return (
          <section className="cartao materia" key={e.id}>
            <button type="button" className="cabeca" aria-expanded={on} onClick={() => setAberto(on ? null : e.id)}>
              <span><b>{e.nome}</b><small>{[e.q ? `${e.q} questões` : "", comuns.length ? `também em ${comuns.length} ${comuns.length === 1 ? "cargo" : "cargos"}` : ""].filter(Boolean).join(", ")}</small></span>
              {CONF[e.conf] && <Selo tom={e.conf === "conferir" ? "alerta" : "info"}>{CONF[e.conf]}</Selo>}
              <i aria-hidden="true">{on ? "−" : "+"}</i>
            </button>
            <Barras p={progresso(items, e.top)} />
            {on && <div className="topicos">
              <div className="topico titulo"><span>Tópico</span><span>Estudado</span><span>Revisado</span></div>
              {e.top.map((k) => { const m = items["top-" + k] || {}, t = bib.topicos.get(k).t; return (
                <div className="topico" key={k}><span>{t}</span>{[["c1", "Estudado"], ["c2", "Revisado"]].map(([x, n]) => <label key={x}><input type="checkbox" className={x} checked={!!m[x]} aria-label={`${n}: ${t}`} onChange={(ev) => marcar(k, x, ev.target.checked)} /></label>)}</div>); })}
              {links.length > 0 && <p className="links">{links.map((l) => <a key={l[1]} href={l[1]} target="_blank" rel="noopener noreferrer">{l[0]}</a>)}</p>}
              {comuns.length > 0 && <p className="mudo peq">Compartilha tópicos com {comuns.map((x) => `${x.orgao} (${x.curto || x.cargo})`).join(", ")}.</p>}
            </div>}
          </section>
        );
      })}
    </>
  );
}

function Caderno() {
  const { items, cargo: c } = useApp();
  const [f, setF] = useState("");
  const e = c.materias.find((x) => x.id === f), tops = e && new Set(e.top);
  const l = lista(items, "erro").filter(pertence(c)).filter((x) => !e || (x.s !== "" && x.s != null ? tops.has(`${x.a}-${x.s}`) : x.a === e.id)).sort((a, b) => ((a.next || "9") < (b.next || "9") ? -1 : 1));
  return (
    <div className="colunas">
      <Cartao titulo="Registrar erro" texto="Volta para revisão em 1, 7 e 30 dias, em todos os cargos com essa matéria."><FormErro /></Cartao>
      <Cartao titulo="Erros registrados">
        <Campo nome="Matéria"><select value={f} onChange={(x) => setF(x.target.value)}><option value="">Todas</option>{c.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Campo>
        {l.map((x) => <CartaoErro key={x.id} erro={x} />)}
        {!l.length && <Vazio>Nenhum erro registrado.</Vazio>}
      </Cartao>
    </div>
  );
}
