const guardar = {
  get token() { return localStorage.getItem('token'); },
  set token(v) { v ? localStorage.setItem('token', v) : localStorage.removeItem('token'); },
};

async function req(caminho, opcoes = {}) {
  const r = await fetch(`/api${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(guardar.token ? { Authorization: `Bearer ${guardar.token}` } : {}),
    },
    body: opcoes.body ? JSON.stringify(opcoes.body) : undefined,
  });
  if (r.status === 204) return null;
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) {
    const erro = new Error(dados.erro || 'Algo deu errado. Tente de novo.');
    erro.status = r.status;
    throw erro;
  }
  return dados;
}

export const api = {
  temToken: () => !!guardar.token,
  sair: () => { guardar.token = null; },
  async login(email, senha) {
    const d = await req('/login', { method: 'POST', body: { email, senha } });
    guardar.token = d.token;
    return d.usuario;
  },
  me: () => req('/me'),
  usuarios: () => req('/usuarios'),
  eventos: (ids, inicio, fim) =>
    req(`/eventos?usuarios=${ids.join(',')}&inicio=${encodeURIComponent(inicio)}&fim=${encodeURIComponent(fim)}`),
  criar: (ev) => req('/eventos', { method: 'POST', body: ev }),
  salvar: (id, ev) => req(`/eventos/${id}`, { method: 'PUT', body: ev }),
  excluir: (id) => req(`/eventos/${id}`, { method: 'DELETE' }),
};
