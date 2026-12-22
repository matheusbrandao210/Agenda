import { useEffect, useState } from 'react';
import { api } from './api.js';
import Login from './Login.jsx';
import Agenda from './Agenda.jsx';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(api.temToken());

  useEffect(() => {
    if (!api.temToken()) return;
    api.me().then(setUsuario).catch(() => api.sair()).finally(() => setCarregando(false));
  }, []);

  if (carregando) return <p className="centro">Carregando…</p>;
  if (!usuario) return <Login aoEntrar={setUsuario} />;
  return <Agenda usuario={usuario} aoSair={() => { api.sair(); setUsuario(null); }} />;
}
