import { useState } from "react";
import { gravar } from "../store.js";
import { DIAS, br, diaSemana, f1, hoje, itens, lista, pertence, semEstudo, soma, somaLogs } from "../lib.js";
import { BotaoApagar, Campo, Cartao, Numeros, Segmentos, Vazio, useApp } from "../ui.jsx";
import { TIPOS } from "../casca/Registrar.jsx";

const PERIODOS = [["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"], ["", "Desde o começo"]];
export default function Historico() {
  const { items, bib, cargo: c, abrirRegistro, avisar } = useApp();
  const [tudo, setTudo] = useState(false), [per, setPer] = useState("30"), [mat, setMat] = useState(""), [n, setN] = useState(14);
  const meu = pertence(c), topico = (l) => bib.topicos.get(`${l.a}-${l.s}`)?.t;
  // Matéria do edital deste concurso em que o estudo entra. Só ali dá para corrigir.
  const onde = (l) => { const k = l.s !== "" && l.s != null ? `${l.a}-${l.s}` : ""; return c.materias.find((e) => (k ? e.top.includes(k) : e.id === l.a)); };
  const nomeMat = (l) => (!tudo && onde(l)?.nome) || bib.mapa.get(l.a)?.nome || "Outra matéria";
  const base = lista(items, "log").filter((l) => (tudo || meu(l)) && (!per || l.d > soma(hoje(), -per))), mats = [...new Set(base.map(nomeMat))].sort();
  const l = base.filter((x) => !mats.includes(mat) || nomeMat(x) === mat), t = somaLogs(l);
  const dias = [...l.reduce((m, x) => m.set(x.d, [...(m.get(x.d) || []), x]), new Map())].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const quest = (x) => (itens(somaLogs([x])) ? `${x.c || 0} certas, ${x.e || 0} erradas${x.b ? `, ${x.b} em branco` : ""}` : "");
  return (
    <>
      <Segmentos valor={tudo} mudar={setTudo} opcoes={[[false, "Deste concurso"], [true, "De todos"]]} />
      <Cartao>
        <div className="grade filtros">
          <Campo nome="Período"><select value={per} onChange={(e) => setPer(e.target.value)}>{PERIODOS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
          <Campo nome="Matéria"><select value={mats.includes(mat) ? mat : ""} onChange={(e) => setMat(e.target.value)}><option value="">Todas</option>{mats.map((m) => <option key={m}>{m}</option>)}</select></Campo>
        </div>
        <Numeros l={[[f1(t.m / 60) + "h", "estudadas"], [itens(t), "questões"], [dias.length, dias.length === 1 ? "dia com estudo" : "dias com estudo"]]} />
      </Cartao>
      {dias.slice(0, n).map(([d, ls]) => <Cartao key={d} titulo={`${DIAS[diaSemana(d)]}, ${br(d)}`} acao={<b className="total">{f1(somaLogs(ls).m / 60)}h</b>}>
        {ls.sort((a, b) => (a.id < b.id ? 1 : -1)).map((x) => { const e = onde(x); return (
          <div className="linha estudo" key={x.id}>
            <span>{topico(x) || nomeMat(x)}<small>{[topico(x) && nomeMat(x), TIPOS[x.t], `${x.m || 0} min`, quest(x)].filter(Boolean).join(" · ")}</small></span>
            <div className="acoes">{e && <button type="button" className="botao claro" onClick={() => abrirRegistro({ id: x.id, e: e.id, k: topico(x) ? `${x.a}-${x.s}` : "" })}>Corrigir</button>}<BotaoApagar aoApagar={() => { gravar({ [x.id]: null, ...semEstudo(items, x.id) }); avisar("Estudo excluído"); }} /></div>
          </div>); })}
      </Cartao>)}
      {!l.length && <Cartao><Vazio>Nenhum estudo registrado neste período.</Vazio></Cartao>}
      {dias.length > n && <button type="button" className="botao claro" onClick={() => setN(n + 30)}>Mostrar mais dias</button>}
    </>
  );
}
