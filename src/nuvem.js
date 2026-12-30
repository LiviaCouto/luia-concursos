// Login e progresso na nuvem com o Supabase. A URL e a chave ficam em .env.production. Sem a chave, o app funciona só neste aparelho, sem login.
// A chave daqui é a pública (sb_publishable_...). Quem protege os dados são as regras em supabase/preparar.sql.
// NUNCA coloque aqui a chave secreta (sb_secret_... ou service_role).
import { useSyncExternalStore } from "react";
import { abrirConta, fecharConta } from "./store.js";

const URL_ = import.meta.env.VITE_SUPABASE_URL || "";
const CHAVE = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
export const comLogin = !!(URL_ && CHAVE);

// O link de "Esqueci minha senha" volta para o site com estes avisos no endereço.
const volta = comLogin ? location.hash : "";
let trocando = /type=recovery/.test(volta);
export const linkVencido = /error_code=/.test(volta);
let sb = null, sessao = comLogin ? "abrindo" : "livre"; // abrindo, fora, nova (criar senha), dentro ou livre
const ouvintes = new Set(), mudar = (s) => { sessao = s; ouvintes.forEach((f) => f()); };
export const useSessao = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => sessao);

// Uma linha por chave do app: { chave, valor }.
const tabela = {
  async ler() {
    const tudo = {};
    for (let de = 0; ; de += 1000) {
      const { data, error } = await sb.from("luia_dados").select("chave,valor").order("chave").range(de, de + 999);
      if (error) throw error;
      data.forEach((l) => { tudo[l.chave] = l.valor; });
      if (data.length < 1000) return tudo;
    }
  },
  async gravar(chave, valor) {
    const { error } = valor ? await sb.from("luia_dados").upsert({ chave, valor, atualizado_em: new Date().toISOString() }, { onConflict: "user_id,chave" }) : await sb.from("luia_dados").delete().eq("chave", chave);
    if (error) throw error;
  },
};

export async function iniciar() {
  if (!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || !comLogin || sb) return;
  const { createClient } = await import("@supabase/supabase-js");
  sb = createClient(URL_, CHAVE);
  sb.auth.onAuthStateChange((_, s) => {
    // O setTimeout evita travar: o Supabase não aceita outra chamada dentro deste aviso.
    if (s) setTimeout(() => { abrirConta(s.user.id, tabela); const s2 = trocando ? "nova" : "dentro"; if (sessao !== s2) mudar(s2); });
    else mudar("fora");
  });
}
export async function entrar(email, password) {
  try {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (!error) return "";
    if (error.code === "invalid_credentials") return "E-mail ou senha incorretos.";
    if (error.status === 429) return "Muitas tentativas. Espere alguns minutos e tente de novo.";
  } catch { /* sem conexão */ }
  return "Não foi possível entrar. Confira a internet e tente de novo.";
}
export async function recuperar(email) {
  try {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/" });
    if (!error) return "";
    if (error.status === 429) return "Muitos pedidos seguidos. Espere uma hora e tente de novo.";
  } catch { /* sem conexão */ }
  return "Não foi possível enviar o link. Tente de novo mais tarde.";
}
export async function novaSenha(password) {
  try {
    const { error } = await sb.auth.updateUser({ password });
    if (!error) { trocando = false; mudar("dentro"); return ""; }
    if (error.code === "same_password") return "Essa já é a sua senha atual. Escolha outra.";
    if (error.code === "weak_password") return "Senha fraca. Misture letras, números e símbolos.";
  } catch { /* sem conexão */ }
  return "Não foi possível salvar. Confira a internet e tente de novo.";
}
// Só sai depois de enviar o que falta. Devolve false se ainda há dados presos no aparelho.
export async function sair() {
  if (!(await fecharConta())) return false;
  await sb.auth.signOut({ scope: "local" });
  return true;
}
