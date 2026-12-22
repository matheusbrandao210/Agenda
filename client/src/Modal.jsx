import { useState } from 'react';
import { api } from './api.js';

// Converte Date -> "YYYY-MM-DDTHH:mm" no fuso local, formato do <input type="datetime-local">.
const paraInput = (d) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

export default function Modal({ dados, usuarios, ehDiretor, aoFechar, aoSalvar }) {
  const [titulo, setTitulo] = useState(dados.titulo || '');
  const [descricao, setDescricao] = useState(dados.descricao || '');
  const [inicio, setInicio] = useState(paraInput(dados.inicio));
  const [fim, setFim] = useState(paraInput(dados.fim));
  const [donoId, setDonoId] = useState(dados.usuario_id);
  const [erro, setErro] = useState('');

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    const corpo = {
      titulo, descricao,
      inicio: new Date(inicio).toISOString(),
      fim: new Date(fim).toISOString(),
      usuario_id: donoId,
    };
    try {
      if (dados.novo) await api.criar(corpo);
      else await api.salvar(dados.id, corpo);
      aoSalvar();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function excluir() {
    if (!window.confirm('Excluir este compromisso?')) return;
    try {
      await api.excluir(dados.id);
      aoSalvar();
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <div className="fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <form className="modal" onSubmit={salvar}>
        <h2>{dados.novo ? 'Novo compromisso' : 'Editar compromisso'}</h2>
        <label>Título
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} required autoFocus />
        </label>
        <div className="linha">
          <label>Início
            <input type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} required />
          </label>
          <label>Fim
            <input type="datetime-local" value={fim} onChange={(e) => setFim(e.target.value)} required />
          </label>
        </div>
        {ehDiretor && dados.novo && (
          <label>Agenda de
            <select value={donoId} onChange={(e) => setDonoId(Number(e.target.value))}>
              {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
            </select>
          </label>
        )}
        <label>Descrição
          <textarea rows="3" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="acoes">
          {!dados.novo && <button type="button" className="perigo" onClick={excluir}>Excluir</button>}
          <span style={{ flex: 1 }} />
          <button type="button" className="secundario" onClick={aoFechar}>Cancelar</button>
          <button className="primario">Salvar</button>
        </div>
      </form>
    </div>
  );
}
