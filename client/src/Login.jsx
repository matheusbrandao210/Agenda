import { useState } from 'react';
import { api } from './api.js';

export default function Login({ aoEntrar }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    try {
      aoEntrar(await api.login(email, senha));
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <main className="login">
      <form onSubmit={enviar}>
        <h1>Agenda da equipe</h1>
        <label>E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        <label>Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="primario">Entrar</button>
      </form>
    </main>
  );
}
