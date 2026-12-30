import { createContext, useContext, useEffect, useRef, useState } from "react";

// Tudo que as abas precisam: dados, biblioteca, lista de concursos, cargo selecionado e ações.
export const App = createContext(null);
export const useApp = () => useContext(App);

export function Cartao({ titulo, texto, acao, children, id }) {
  return (
    <section className="cartao" id={id}>
      {titulo && <header><div><h2>{titulo}</h2>{texto && <p className="mudo">{texto}</p>}</div>{acao}</header>}
      {children}
    </section>
  );
}
export const Selo = ({ tom = "", children }) => <span className={`selo ${tom}`}>{children}</span>;
export const Vazio = ({ children }) => <p className="vazio">{children}</p>;
export const Campo = ({ nome, largo, children }) => <label className={largo ? "campo largo" : "campo"}><span>{nome}</span>{children}</label>;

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

export function Segmentos({ valor, mudar, opcoes }) {
  return <div className="segmentos" role="group">{opcoes.map(([v, t]) => <button key={v} type="button" aria-pressed={valor === v} onClick={() => mudar(v)}>{t}</button>)}</div>;
}
// Apagar pede um segundo toque, sem janela de confirmação.
export function BotaoApagar({ aoApagar, texto = "Excluir" }) {
  const [certo, setCerto] = useState(false), t = useRef();
  useEffect(() => () => clearTimeout(t.current), []);
  return <button type="button" className="botao claro perigo" onClick={() => { if (certo) return aoApagar(); setCerto(true); t.current = setTimeout(() => setCerto(false), 4000); }}>{certo ? "Excluir mesmo?" : texto}</button>;
}
const TRACOS = {
  hoje: "M4 5h16v15H4zM8 3v4M16 3v4M4 10h16", conteudo: "M9 11l3 3 8-8M20 12v7H4V5h10", desempenho: "M4 20V10M10 20V4M16 20v-7M21 20H3",
  datas: "M5 21V4h13l-3 4 3 4H5", radar: "M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l7-7", ajustes: "M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6",
};
export const Icone = ({ nome }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={TRACOS[nome]} /></svg>;
