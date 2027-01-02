import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AREAS, porParte } from "./lib.js";
import { useCamada } from "./rota.js";

// Tudo que as abas precisam: dados, biblioteca, lista de concursos, cargo selecionado e ações.
export const App = createContext(null);
export const useApp = () => useContext(App);

export function Cartao({ titulo, texto, acao, icone, tom = "", children, id }) {
  return (
    <section className="cartao" id={id}>
      {titulo && <header>{icone && <Ficha nome={icone} tom={tom} />}<div><h2>{titulo}</h2>{texto && <p className="mudo">{texto}</p>}</div>{acao}</header>}
      {children}
    </section>
  );
}
// Ícone dentro de um quadrado colorido.
export const Ficha = ({ nome, tom = "" }) => <span className={`ficha ${tom}`}><Icone nome={nome} /></span>;
export const Selo = ({ tom = "", children }) => <span className={`selo ${tom}`}>{children}</span>;
// De onde vem o tópico: a parte da prova e a matéria. Fica sempre antes do texto dele.
const TOM = (p) => (/Espec/.test(p) ? "terra" : /Compl/.test(p) ? "info" : "ok");
export const Parte = ({ nome }) => (nome ? <Selo tom={TOM(nome)}>{nome}</Selo> : null);
export const Onde = ({ e, nome = e?.nome }) => <span className="onde"><Parte nome={e?.parte} /><b>{nome}</b></span>;
export function OpcoesMateria({ mats }) {
  const op = (l) => l.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>), g = porParte(mats);
  return g.some(([p]) => p) ? g.map(([p, l]) => <optgroup key={p} label={p || "Outras matérias"}>{op(l)}</optgroup>) : op(mats);
}
// Subtópicos do edital com uma caixa para marcar em cada um.
export function Linhas({ grupos, tem, marcar }) {
  return <div className="edital">{grupos.map((g) => <div key={g.n + g.linhas[0].id}>{g.t && <p>{g.n && <b>{g.n}</b>}{g.t}</p>}
    {g.linhas.map((l) => { const on = tem.has(l.id) || (l.id === "t" && tem.size > 0); return <label key={l.id} className={on ? "ok" : ""}><input type="checkbox" checked={on} onChange={(e) => marcar(l.id, e.target.checked)} /><span>{l.n && <b>{l.n}</b>}{l.t}</span></label>; })}</div>)}</div>;
}
export const porParteOpcoes = (mats) => { const g = porParte(mats); return g.some(([p]) => p) ? g.map(([p, l]) => [p || "Outras matérias", l]) : [["", mats]]; };
export function EscolherMateria({ titulo, mats, escolher, fechar }) {
  return <Janela titulo={titulo} fechar={fechar}>{mats.length ? porParteOpcoes(mats).map(([p, l]) => <div className="troca" key={p}>{p && <h3>{p}</h3>}{l.map((e) => <button type="button" key={e.id} onClick={() => escolher(e.id)}><span><b>{e.nome}</b></span></button>)}</div>) : <Vazio>Todas as matérias já estão no dia de hoje.</Vazio>}</Janela>;
}
export const Vazio = ({ children }) => <p className="vazio">{children}</p>;
export const Campo = ({ nome, largo, children }) => <label className={largo ? "campo largo" : "campo"}><span>{nome}</span>{children}</label>;

// Campo de tempo em horas e minutos. Recebe e devolve o total em minutos, como texto.
export function Tempo({ nome, valor, mudar }) {
  const t = Math.round(+valor || 0), h = Math.floor(t / 60), m = t % 60, por = (a, b) => mudar(String(Math.max(0, Math.round(+a || 0)) * 60 + Math.max(0, Math.round(+b || 0)) || ""));
  return (
    <div className="campo" role="group" aria-label={nome}><span>{nome}</span>
      <div className="tempo"><input type="number" min="0" max="99" inputMode="numeric" aria-label="Horas" placeholder="0" value={h || ""} onChange={(e) => por(e.target.value, m)} /><i>h</i>
        <input type="number" min="0" inputMode="numeric" aria-label="Minutos" placeholder="00" value={m || ""} onChange={(e) => por(h, e.target.value)} /><i>min</i></div>
    </div>
  );
}

export function Barra({ nome, pct, tom = "salvia", detalhe }) {
  return (
    <div className="barra">
      <div className="barra-txt"><span>{nome}</span><span>{detalhe && <small>{detalhe} </small>}<b>{pct}%</b></span></div>
      <div className="trilho" role="progressbar" aria-label={nome} aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><i className={tom} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
export const Barras = ({ p }) => (
  <div className="barras">
    <Barra nome="Estudados" pct={p.p1} detalhe={`${p.c1} de ${p.n}`} />
    <Barra nome="Revisados" pct={p.p2} detalhe={`${p.c2} de ${p.n}`} tom="terra" />
  </div>
);
export const Numeros = ({ l }) => <div className="numeros">{l.map(([v, t]) => <div key={t}><b>{v}</b><span>{t}</span></div>)}</div>;

// Só mostra as áreas que existem na lista.
export function FiltroArea({ valor, mudar, areas }) {
  const l = AREAS.filter((a) => a === valor || areas.includes(a));
  return l.length > 1 || valor ? <div className="filtro-area" role="group" aria-label="Filtrar por área">{["", ...l].map((a) => <button key={a} type="button" aria-pressed={valor === a} onClick={() => mudar(a)}>{a || "Todas as áreas"}</button>)}</div> : null;
}
export function Segmentos({ valor, mudar, opcoes }) {
  return <div className="segmentos" role="group">{opcoes.map(([v, t]) => <button key={v} type="button" aria-pressed={valor === v} onClick={() => mudar(v)}>{t}</button>)}</div>;
}
// Apagar pede um segundo toque, sem janela de confirmação.
export function BotaoApagar({ aoApagar, texto = "Excluir" }) {
  const [certo, setCerto] = useState(false), t = useRef();
  useEffect(() => () => clearTimeout(t.current), []);
  return <button type="button" className="botao claro perigo" onClick={() => { if (certo) return aoApagar(); setCerto(true); t.current = setTimeout(() => setCerto(false), 4000); }}>{certo ? "Excluir mesmo?" : texto}</button>;
}
export const Voltar = ({ para, aoTocar }) => <button type="button" className="voltar" onClick={aoTocar}><Icone nome="voltar" />{para ? `Voltar para ${para}` : "Voltar"}</button>;
export const NOMES = { hoje: "Hoje", dashboard: "o Dashboard", conteudo: "o Conteúdo", planejamento: "o Planejamento", revisoes: "as Revisões", historico: "o Histórico", desempenho: "o Desempenho", datas: "as Datas", avisos: "os Avisos", radar: "o Radar", ajustes: "as Preferências" };
// Aparece quando a pessoa tenta sair de um formulário preenchido.
export function SairSemSalvar({ camada: { pergunta, ficar } }) {
  if (!pergunta) return null;
  return <div className="faixa-alerta sair-sem" role="alertdialog" aria-label="Sair sem salvar?"><span>Você preencheu dados que ainda não foram salvos.</span><div className="acoes"><button type="button" className="botao" autoFocus onClick={ficar}>Continuar aqui</button><button type="button" className="botao claro" onClick={() => { ficar(); pergunta.acao(); }}>Sair sem salvar</button></div></div>;
}
// Janela sobre a página, com foco preso e fechamento pelo Esc (elemento dialog do navegador).
// "cuidar" pergunta antes de fechar se algum campo foi mexido.
export function Janela({ titulo, texto, fechar, rodape, cuidar, children }) {
  const { aba } = useApp(), ref = useRef(), mexeu = useRef(false), camada = useCamada({ fechar, sujo: () => cuidar && mexeu.current }), { sair, pergunta } = camada;
  useEffect(() => { if (pergunta) ref.current.scrollTop = 0; }, [pergunta]);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); document.body.classList.add("travado"); return () => { document.body.classList.remove("travado"); }; }, []);
  return (
    <dialog ref={ref} className="janela" aria-label={titulo} onClose={fechar} onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); sair(); } }} onInput={() => { mexeu.current = true; }} onClick={(e) => e.target === ref.current && sair()}>
      <div className="janela-corpo">
        <SairSemSalvar camada={camada} />
        <Voltar para={NOMES[aba]} aoTocar={sair} />
        <header><div><h2>{titulo}</h2>{texto && <p className="mudo">{texto}</p>}</div><button type="button" className="fechar" aria-label="Fechar" onClick={sair}><Icone nome="fechar" /></button></header>
        {children}
        {rodape && <footer>{rodape}</footer>}
      </div>
    </dialog>
  );
}
const TRACOS = {
  hoje: "M4 11.5L12 4l8 7.500V20h-5.500v-5.500h-5V20H4z", conteudo: "M9 6h11M9 12h11M9 18h11M4 6l1 1 1.500-2M4 12l1 1 1.500-2M4 18l1 1 1.500-2",
  planejamento: "M4 6h16v14H4zM8 3.500V8M16 3.500V8M4 11h16M8.500 15.500h3", revisoes: "M4.500 12a7.500 7.500 0 1 1 2.200 5.300M4.500 19v-4.500H9M12 8v4.500l3 1.500",
  historico: "M5 4h14v16H5zM8.500 9h7M8.500 13h7M8.500 17h4", desempenho: "M4 20h16M7 16.500v-5M12 16.500V6M17 16.500V9", datas: "M6 21V4h12l-2.500 4L18 12H6",
  radar: "M4 8h16v12H4zM9 8V5h6v3M4 13h16", ajustes: "M4 7h8M18 7h2M4 17h2M12 17h8M15 4.500v5M9 14.500v5", troca: "M8 10l4-4 4 4M8 14l4 4 4-4",
  relogio: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 1.500", alvo: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z", livro: "M12 7v13M12 7c-2-1.700-4.500-2-8-2v13c3.500 0 6 .3 8 2 2-1.700 4.500-2 8-2V5c-3.500 0-6 .3-8 2z",
  chama: "M12 3.500c.5 3.500 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.200 2-4.200.3 1.500 1 2.200 1.700 2.400C10.500 8.500 10.500 6 12 3.500z", timer: "M12 7a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM12 10.500v3.200M10 3.500h4M12 3.500V7M17.500 7.500l1.200-1.200", painel: "M4 5h16v14H4zM9.500 5v14", aviso: "M12 4.500l8.500 15h-17zM12 10v4M12 16.800v.01",
  dashboard: "M4 4h7v9H4zM14 4h6v5h-6zM14 12h6v8h-6zM4 16h7v4H4z", olho: "M3 12c2.500-4.500 5.500-6.500 9-6.500s6.500 2 9 6.500c-2.500 4.500-5.500 6.500-9 6.500S5.500 16.500 3 12zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z", olhoFechado: "M4 4l16 16M9.500 6c.8-.3 1.600-.5 2.500-.5 3.500 0 6.500 2 9 6.500-.8 1.400-1.600 2.500-2.500 3.500M15.500 18c-1.100.4-2.200.5-3.500.5-3.500 0-6.500-2-9-6.500 1-1.900 2.200-3.300 3.500-4.300",
  editar: "M5 19l1-4L16.500 4.500l3 3L9 18z", avisos: "M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4M12 5V3.500",
  mais: "M12 5v14M5 12h14", voltar: "M14.500 5.500L8 12l6.500 6.500", menu: "M4 7h16M4 12h16M4 17h16", fechar: "M6 6l12 12M18 6L6 18", tocar: "M8 5.500v13l10.500-6.500z", pausa: "M9 6v12M15 6v12", sair: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
};
export const Icone = ({ nome }) => <svg className="icone" viewBox="0 0 24 24" aria-hidden="true"><path d={TRACOS[nome]} /></svg>;
