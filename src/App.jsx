import { useEffect, useMemo, useRef, useState } from "react";
import { App as Contexto, Icone } from "./ui.jsx";
import logo from "./marca/logo.svg";
import { conectar, gravar, mudarCfg, useDados } from "./store.js";
import { biblioteca, concursos, configuracao, dif, ehData, hoje, nomeCurto } from "./lib.js";
import Hoje from "./abas/Hoje.jsx";
import Conteudo from "./abas/Conteudo.jsx";
import Desempenho from "./abas/Desempenho.jsx";
import Datas from "./abas/Datas.jsx";
import Radar from "./abas/Radar.jsx";
import Ajustes from "./abas/Ajustes.jsx";

const ABAS = [["hoje", "Hoje", Hoje], ["conteudo", "Conteúdo", Conteudo], ["desempenho", "Desempenho", Desempenho], ["datas", "Datas", Datas], ["ajustes", "Ajustes", Ajustes], ["radar", "Radar", Radar]];
const abaDoLink = () => { const h = location.hash.slice(1); return ABAS.some((a) => a[0] === h) ? h : "hoje"; };

function Seletor({ lista, sel, trocar }) {
  const faixa = useRef();
  useEffect(() => {
    const f = faixa.current, b = f?.querySelector("[aria-pressed=true]");
    if (b) f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [sel, lista.length]);
  return (
    <div className="seletor" ref={faixa} role="group" aria-label="Escolher o cargo">
      {lista.map((c) => {
        const n = ehData(c.prova) ? dif(hoje(), c.prova) : null;
        return (
          <button key={c.id} type="button" aria-pressed={c.id === sel} onClick={() => trocar(c.id)}>
            <b>{c.orgao}</b><span>{nomeCurto(c)}</span>
            <small>{n == null ? (c.status === "aguardando" ? "aguardando" : "sem data") : n < 0 ? "realizada" : n === 0 ? "é hoje" : `${n} d`}</small>
          </button>
        );
      })}
    </div>
  );
}

export default function Sistema() {
  const { items, estado } = useDados();
  const [aba, setAba] = useState(abaDoLink), [aviso, setAviso] = useState(""), [dia, setDia] = useState(hoje), [lancar, setLancar] = useState(null);
  const t = useRef();
  useEffect(() => { conectar(); }, []);
  useEffect(() => { const f = () => setAba(abaDoLink()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  // Vira o dia mesmo com o app aberto.
  useEffect(() => { const i = setInterval(() => setDia(hoje()), 60000); return () => clearInterval(i); }, []);

  const bib = useMemo(() => biblioteca(items), [items]);
  const todos = useMemo(() => concursos(items, bib), [items, bib, dia]);
  const cf = configuracao(items), ativos = todos.filter((c) => !c.arq);
  const cargo = ativos.find((c) => c.id === cf.sel) || ativos[0] || null;

  const avisar = (m) => { setAviso(m); clearTimeout(t.current); t.current = setTimeout(() => setAviso(""), 2800); };
  const ir = (v) => { setAba(v); try { history.replaceState(null, "", "#" + v); } catch { /* sem histórico */ } scrollTo(0, 0); };
  const trocar = (id) => { setLancar(null); mudarCfg({ sel: id }); };
  const marcar = (k, x, v) => gravar({ ["top-" + k]: { ...items["top-" + k], [x]: v } });
  const Tela = ABAS.find((a) => a[0] === aba)[2];

  return (
    <Contexto.Provider value={{ items, estado, bib, todos, ativos, cargo, cf, avisar, ir, trocar, marcar, lancar, setLancar }}>
      <div className="marca-topo"><img src={logo} alt="" />Luia Concursos</div>
      <div className="topo">
        <Seletor lista={ativos} sel={cargo?.id} trocar={trocar} />
        <nav aria-label="Abas">
          {ABAS.map(([id, nome]) => <button key={id} type="button" aria-current={aba === id ? "page" : undefined} onClick={() => ir(id)}><Icone nome={id} /><span>{nome}</span></button>)}
        </nav>
      </div>
      <main>
        {cargo || aba === "radar" || aba === "ajustes" ? <Tela key={aba === "radar" ? aba : `${aba}-${cargo?.id}`} /> : <p className="vazio">Todos os concursos estão arquivados. Abra o Radar para trazer um de volta.</p>}
      </main>
      <div className={aviso ? "aviso on" : "aviso"} role="status">{aviso}</div>
    </Contexto.Provider>
  );
}
