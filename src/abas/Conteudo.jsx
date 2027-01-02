import { Fragment, useState } from "react";
import { aproveitamento, fraco, hm, itens, pl, porParte, porTopico, progresso, topicosDe } from "../lib.js";
import { Barras, Cartao, Parte, Segmentos, Selo, Subtopicos, temSubtopicos, Vazio, useApp } from "../ui.jsx";

const CONF = { conferir: "Conferir tópicos no edital", provavel: "A confirmar no edital" };

export default function Conteudo() {
  const { cargo: c, ir } = useApp();
  return c.materias.length ? <Topicos /> : <Cartao><Vazio>Este concurso ainda não tem matérias. <button type="button" className="link" onClick={() => ir("radar")}>Abra o Radar e toque em Editar</button> para incluir.</Vazio></Cartao>;
}

function Topicos() {
  const { items, bib, cf, ativos, cargo: c, marcar } = useApp();
  const [aberto, setAberto] = useState(null), [ver, setVer] = useState("todos");
  const est = porTopico(items), passa = (k) => (ver === "pend" ? !items["top-" + k]?.c1 : ver === "fraco" ? fraco(est.get(k), cf.minimo) : true);
  const nFracos = topicosDe(c).filter((k) => fraco(est.get(k), cf.minimo)).length, mats = c.materias.filter((e) => ver === "todos" || e.top.some(passa));
  return (
    <>
      <Cartao titulo={`${c.orgao}, ${c.cargo}`} texto={c.obs}>
        <Barras p={progresso(items, topicosDe(c))} />
        <p className="mudo peq">Um tópico marcado aqui também conta nos outros cargos que têm o mesmo tópico.</p>
      </Cartao>
      <Segmentos valor={ver} mudar={(v) => { setVer(v); setAberto(null); }} opcoes={[["todos", "Todos"], ["pend", "Pendentes"], ["fraco", `Pontos fracos${nFracos ? ` (${nFracos})` : ""}`]]} />
      {ver === "fraco" && !mats.length && <Cartao><Vazio>Nenhum tópico abaixo de {cf.minimo}% de acerto, contando os que têm 5 questões ou mais.</Vazio></Cartao>}
      {ver === "pend" && !mats.length && <Cartao><Vazio>Você já estudou todos os tópicos deste edital.</Vazio></Cartao>}
      {porParte(mats).map(([p, l]) => <Fragment key={p}>{p ? <h2 className="parte"><Parte nome={p} /><small>{pl(l.length, "matéria", "matérias")}</small></h2> : null}{l.map((e) => {
        const on = aberto === e.id || (ver === "fraco" && aberto === null), comuns = ativos.filter((x) => x.id !== c.id && x.materias.some((y) => y.top.some((k) => e.top.includes(k)))), links = [...new Map([...new Set([e.id, ...e.top.map((k) => bib.topicos.get(k).mat)])].flatMap((id) => bib.mapa.get(id)?.links || []).map((l) => [l[1], l])).values()];
        return (
          <section className="cartao materia" key={e.id}>
            <button type="button" className="cabeca" aria-expanded={on} onClick={() => setAberto(on ? "" : e.id)}>
              <span><b>{e.nome}</b><small>{[e.q ? `${e.q} questões` : "", comuns.length ? `também em ${comuns.length} ${comuns.length === 1 ? "cargo" : "cargos"}` : ""].filter(Boolean).join(", ")}</small></span>
              {CONF[e.conf] && <Selo tom={e.conf === "conferir" ? "alerta" : "info"}>{CONF[e.conf]}</Selo>}
              <i aria-hidden="true">{on ? "−" : "+"}</i>
            </button>
            <Barras p={progresso(items, e.top)} />
            {on && <div className="topicos">
              <div className="topico titulo"><span>Tópico</span><span className="est">Tempo</span><span className="est">Certas</span><span className="est">Erradas</span><span className="est">Acerto</span><span>Estudado</span><span>Revisado</span></div>
              {e.top.filter(passa).map((k) => { const m = items["top-" + k] || {}, t = bib.topicos.get(k).t, o = est.get(k), a = o ? aproveitamento(o, false) : null, tempo = o?.m ? hm(o.m) : "—"; return (
                <div className="topico" key={k}><span>{temSubtopicos(k, c) ? <details><summary>{t}</summary><Subtopicos k={k} c={c} /></details> : t}{o && <small className="est-cel">{[o.m && tempo, itens(o) && `${o.c} certas, ${o.e} erradas`, a != null && `${a}% de acerto`].filter(Boolean).join(" · ")}</small>}</span>
                  <span className="est">{tempo}</span><span className="est">{o ? o.c : "—"}</span><span className="est">{o ? o.e : "—"}</span><span className="est">{a == null ? "—" : itens(o) < 5 ? `${a}%` : <Selo tom={a >= cf.minimo ? "ok" : "alerta"}>{a}%</Selo>}</span>{[["c1", "Estudado"], ["c2", "Revisado"]].map(([x, n]) => <label key={x}><input type="checkbox" className={x} checked={!!m[x]} aria-label={`${n}: ${t}`} onChange={(ev) => marcar(k, x, ev.target.checked)} /></label>)}</div>); })}
              {links.length > 0 && <p className="links">{links.map((l) => <a key={l[1]} href={l[1]} target="_blank" rel="noopener noreferrer">{l[0]}</a>)}</p>}
              {comuns.length > 0 && <p className="mudo peq">Compartilha tópicos com {comuns.map((x) => `${x.orgao} (${x.curto || x.cargo})`).join(", ")}.</p>}
            </div>}
          </section>
        );
      })}</Fragment>)}
    </>
  );
}
