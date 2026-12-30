// Caminho de volta: cada tela e cada formulário ou janela aberta vira um passo no histórico do navegador.
// Assim o Voltar da página, o do navegador e o do celular fazem a mesma coisa.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const abertas = [], ouvintes = new Set();
let versao = 0, marcado = null;
const mudou = () => { versao++; ouvintes.forEach((f) => f()); };
const estado = () => { try { return history.state || {}; } catch { return {}; } };
const passo = (como, o, hash) => { try { history[como](o, "", hash); } catch { /* sem histórico, o Voltar da página continua valendo */ } };

// Deixa o histórico com um passo para cada camada aberta. Roda depois que a tela assenta.
function ajustar() {
  clearTimeout(marcado);
  marcado = setTimeout(() => {
    const n = estado().camada || 0;
    if (n > abertas.length) try { history.go(abertas.length - n); } catch { /* idem */ }
    for (let i = n + 1; i <= abertas.length; i++) passo("pushState", { ...estado(), camada: i });
  });
}

// tela: formulário que toma a página. Sem isso, é uma janela por cima.
export function useCamada({ nome = "", tela = false, fechar, sujo }) {
  const [pergunta, setPergunta] = useState(null), vivo = useRef({}), eu = useRef(null);
  Object.assign(vivo.current, { fechar, sujo });
  if (!eu.current) {
    const c = { nome, tela, sujo: () => !!vivo.current.sujo?.(), fechar: () => vivo.current.fechar(), perguntar: (acao) => { setPergunta({ acao }); scrollTo(0, 0); } };
    c.sair = () => (c.sujo() ? c.perguntar(c.fechar) : c.fechar());
    eu.current = c;
  }
  useEffect(() => {
    const c = eu.current;
    abertas.push(c); mudou(); ajustar();
    return () => { abertas.splice(abertas.indexOf(c), 1); mudou(); ajustar(); };
  }, []);
  return { sair: eu.current.sair, pergunta, ficar: () => setPergunta(null) };
}
const telaAberta = () => abertas.findLast((c) => c.tela);
export const useTelaAberta = () => { useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => versao); return telaAberta(); };
// Faz a ação, mas antes pergunta se houver formulário preenchido.
export const pedir = (acao) => { const c = telaAberta(); if (c?.sujo()) c.perguntar(acao); else acao(); };
export const fecharTela = () => telaAberta()?.sair();

export const de = () => estado().de;
export const irPara = (aba, atual) => passo(estado().camada ? "replaceState" : "pushState", { de: atual }, "#" + aba);
export function voltar() { try { history.back(); } catch { /* idem */ } }

export function useVoltar(aoMudar) {
  const f = useRef(); f.current = aoMudar;
  useEffect(() => {
    if (estado().camada) passo("replaceState", { ...estado(), camada: 0 });
    const v = () => {
      const topo = abertas.at(-1), n = estado().camada || 0;
      if (n < abertas.length && topo) {
        if (topo.sujo()) { ajustar(); topo.perguntar(topo.fechar); } else topo.fechar();
      } else ajustar();
      f.current();
    };
    const sair = (e) => { if (abertas.some((c) => c.sujo())) e.preventDefault(); };
    addEventListener("popstate", v); addEventListener("hashchange", v); addEventListener("beforeunload", sair);
    return () => { removeEventListener("popstate", v); removeEventListener("hashchange", v); removeEventListener("beforeunload", sair); };
  }, []);
}
