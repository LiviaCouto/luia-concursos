import { useState } from "react";
import logo from "../marca/logo-vertical.svg";
import { entrar } from "../nuvem.js";
import { Campo } from "../ui.jsx";

export default function Login() {
  const [f, setF] = useState({ email: "", senha: "" }), [erro, setErro] = useState(""), [indo, setIndo] = useState(false), [ver, setVer] = useState(false);
  const enviar = async (e) => {
    e.preventDefault(); setErro(""); setIndo(true);
    const m = await entrar(f.email.trim(), f.senha);
    if (m) { setErro(m); setIndo(false); }
  };
  return (
    <main className="login">
      <form onSubmit={enviar}>
        <img src={logo} alt="Luia Concursos" />
        <h1>Entrar</h1>
        <Campo nome="E-mail"><input type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Campo>
        <Campo nome="Senha"><input type={ver ? "text" : "password"} autoComplete="current-password" required value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} /></Campo>
        <label className="marca"><input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} />Mostrar senha</label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="botao" disabled={indo}>{indo ? "Entrando" : "Entrar"}</button>
      </form>
    </main>
  );
}
