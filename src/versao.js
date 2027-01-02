// Percebe quando há versão nova no ar. Só avisa: atualizar fica a cargo de quem está estudando, para não perder nada no meio.
import { useEffect, useState } from "react";

const arquivo = (d) => d.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute("src") || "";
export function useVersaoNova() {
  const [nova, setNova] = useState(false);
  useEffect(() => {
    const atual = arquivo(document);
    if (!atual || nova) return;
    const ver = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/?v=" + Date.now(), { cache: "no-store" });
        const s = r.ok && arquivo(new DOMParser().parseFromString(await r.text(), "text/html"));
        if (s && s !== atual) setNova(true);
      } catch { /* sem internet, tenta depois */ }
    };
    const i = setInterval(ver, 600000);
    document.addEventListener("visibilitychange", ver);
    return () => { clearInterval(i); document.removeEventListener("visibilitychange", ver); };
  }, [nova]);
  return nova;
}
