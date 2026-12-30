import { useEffect, useRef, useState } from "react";
import { gravar } from "../store.js";
import { DIAS, bs, br, cronograma, chaveData, dif, ehData, emDias, hoje, itens, lista, nomeCurto, novoId, num, pertence, pl, planoDoDia, progresso, somaLogs, topicosDe } from "../lib.js";
import { Barras, Campo, Cartao, Vazio, useApp } from "../ui.jsx";
import { CartaoErro, FormErro, errosParaHoje } from "./Erros.jsx";

export default function Hoje() {
  const { items, bib, cargo: c, ir, setLancar } = useApp();
  const h = hoje(), n = ehData(c.prova) ? dif(h, c.prova) : null, p = planoDoDia(items, c, bib);
  const feito = somaLogs(lista(items, "log").filter((l) => l.d === h).filter(pertence(c)));
  const proxima = cronograma(c).find((d) => d.ate >= h && !items[chaveData(c, d.id)]?.ok);
  const { meus, outros } = errosParaHoje(items, c);
  const [novoErro, setNovoErro] = useState(false);
  const usar = (s) => { setLancar({ e: s.e.id, k: s.k, m: s.rev ? "c2" : "c1", n: Date.now() }); document.getElementById("lancar")?.scrollIntoView({ block: "start", behavior: "smooth" }); };

  return (
    <>
      <section className="contagem">
        <div>
          <p>{c.orgao}, {c.cargo || nomeCurto(c)}</p>
          <h1>{n == null ? (c.status === "aguardando" ? "Aguardando edital" : "Prova sem data") : n > 1 ? `Faltam ${n} dias` : n === 1 ? "É amanhã" : n === 0 ? "É hoje" : "Prova realizada"}</h1>
          <p>{n == null ? "A contagem começa quando você cadastrar a data da prova." : `Prova em ${br(c.prova)}, ${DIAS[new Date(c.prova + "T12:00").getDay()].toLowerCase()}. ${c.provaTxt || ""}`}</p>
          {proxima && proxima.id !== "prova" && <p className="proxima"><b>{proxima.t}:</b> {proxima.de <= h && proxima.ate > h ? `aberta até ${bs(proxima.ate)}` : `${bs(proxima.de > h ? proxima.de : proxima.ate)}, ${emDias(proxima.de > h ? proxima.de : proxima.ate)}`} <button type="button" className="link" onClick={() => ir("datas")}>Ver datas</button></p>}
        </div>
        <Barras p={progresso(items, topicosDe(c))} />
      </section>

      <div className="colunas">
        <div>
          <Cartao titulo="Meta de hoje">
            {!c.materias.length ? <Vazio>Este concurso ainda não tem matérias. <button type="button" className="link" onClick={() => ir("radar")}>Abra o Radar e toque em Editar</button> para incluir.</Vazio> : p.acabou ? <Vazio>A prova já passou. Acompanhe os resultados em Datas.</Vazio> : <>
              {p.antes ? <p className="nota">O plano começa em {br(p.dia)}. Se quiser, já adiante.</p> : null}
              {p.min ? <div className="numeros">
                <div><b>{feito.m} <small>de {p.min}</small></b><span>minutos</span></div>
                <div><b>{itens(feito)} <small>de {p.itens}</small></b><span>questões</span></div>
                {p.ritmo && <div><b>{p.ritmo.dia}</b><span>{p.ritmo.dia === 1 ? "tópico novo" : "tópicos novos"} por dia</span></div>}
              </div> : <p className="nota">Hoje é folga na sua rotina. Se quiser, faça só as revisões.</p>}
              {p.ritmo && p.min > 0 && <p className="mudo peq">Nesse passo, você fecha a 1ª passada até {bs(p.ritmo.ate)}.</p>}
              {p.sug.length > 0 && <h3>{p.sug[0].rev ? "Tópicos para revisar" : `Estudar ${p.mats.length ? "hoje: " + p.mats.map((m) => m.nome).join(" e ") : "agora"}`}</h3>}
              {p.sug.map((s) => <div className="linha" key={s.k}><span>{s.t}<small>{s.e.nome}</small></span><button type="button" className="botao claro" onClick={() => usar(s)}>Lançar</button></div>)}
              {!p.sug.length && c.materias.length > 0 && <Vazio>Você já revisou o edital inteiro.</Vazio>}
            </>}
          </Cartao>
          {c.materias.length > 0 && <Lancar />}
        </div>
        <div>
          <Cartao titulo="Revisar erros" texto="Cada erro volta em 1, 7 e 30 dias." acao={c.materias.length > 0 && <button type="button" className="botao claro" onClick={() => setNovoErro(!novoErro)}>{novoErro ? "Fechar" : "Registrar erro"}</button>}>
            {novoErro && <FormErro aoSalvar={() => setNovoErro(false)} />}
            {meus.map((e) => <CartaoErro key={e.id} erro={e} revisar />)}
            {!meus.length && !novoErro && <Vazio>Nada para revisar hoje.</Vazio>}
            {outros > 0 && <p className="mudo peq">{pl(outros, "revisão espera", "revisões esperam")} em matérias de outros cargos.</p>}
          </Cartao>
        </div>
      </div>
    </>
  );
}

function Lancar() {
  const { items, bib, cargo: c, lancar, avisar } = useApp();
  const zero = { d: hoje(), e: c.materias[0].id, k: "", c: "", er: "", b: "", m: "", marca: "" };
  const [f, setF] = useState(zero), certos = useRef();
  const set = (o) => setF((x) => ({ ...x, ...o }));
  useEffect(() => { if (lancar) { set({ e: lancar.e, k: lancar.k, marca: lancar.m }); certos.current?.focus({ preventScroll: true }); } }, [lancar]);
  const e = c.materias.find((x) => x.id === f.e) || c.materias[0];
  const salvar = (ev) => {
    ev.preventDefault();
    const v = (x) => Math.round(num(x)), i = f.k.indexOf("-");
    const l = { d: f.d || hoje(), a: f.k ? f.k.slice(0, i) : e.id, s: f.k ? f.k.slice(i + 1) : "", c: v(f.c), e: v(f.er), b: v(f.b), m: v(f.m) };
    if (!itens(l) && !l.m && !f.marca) return avisar("Preencha os minutos ou as questões");
    if (l.d > hoje()) return avisar("A data está no futuro");
    if (f.marca && !f.k) return avisar("Escolha o tópico que quer marcar");
    const m = {};
    if (itens(l) || l.m) m["log-" + novoId()] = l;
    if (f.marca) m["top-" + f.k] = { ...items["top-" + f.k], [f.marca]: true };
    gravar(m); setF({ ...zero, e: f.e }); avisar("Estudo salvo");
  };
  const n = (nome, k, ref) => <Campo nome={nome}><input ref={ref} type="number" min="0" inputMode="numeric" value={f[k]} onChange={(x) => set({ [k]: x.target.value })} /></Campo>;
  return (
    <Cartao titulo="Lançar estudo" id="lancar">
      <form className="grade" onSubmit={salvar}>
        <Campo nome="Matéria" largo><select value={e.id} onChange={(x) => set({ e: x.target.value, k: "", marca: "" })}>{c.materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Campo>
        <Campo nome="Tópico" largo><select value={f.k} onChange={(x) => set({ k: x.target.value, marca: x.target.value ? f.marca : "" })}><option value="">Matéria em geral</option>{e.top.map((k) => <option key={k} value={k}>{bib.topicos.get(k).t}</option>)}</select></Campo>
        {n("Minutos", "m")}{n("Certas", "c", certos)}{n("Erradas", "er")}{n("Em branco", "b")}
        <Campo nome="Data"><input type="date" value={f.d} max={hoje()} onChange={(x) => set({ d: x.target.value })} /></Campo>
        <Campo nome="Marcar o tópico como"><select value={f.marca} onChange={(x) => set({ marca: x.target.value })}><option value="">Não marcar</option><option value="c1">Estudado</option><option value="c2">Revisado</option></select></Campo>
        <button className="botao largo">Salvar estudo</button>
      </form>
    </Cartao>
  );
}
