import { useEffect, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import ptBr from '@fullcalendar/core/locales/pt-br';
import { api } from './api.js';
import Modal from './Modal.jsx';

const CORES = ['#0f766e', '#b45309', '#4338ca', '#be123c', '#4d7c0f', '#0369a1', '#7e22ce'];

export default function Agenda({ usuario, aoSair }) {
  const ehDiretor = usuario.papel === 'diretor';
  const [usuarios, setUsuarios] = useState([]);
  const [visiveis, setVisiveis] = useState([usuario.id]);
  const [modal, setModal] = useState(null);
  const calRef = useRef(null);
  const visiveisRef = useRef(visiveis);
  const usuariosRef = useRef(usuarios);

  useEffect(() => {
    api.usuarios().then((lista) => {
      setUsuarios(lista);
      // O diretor começa vendo todas as agendas.
      if (ehDiretor) setVisiveis(lista.map((u) => u.id));
    });
  }, [ehDiretor]);

  useEffect(() => {
    visiveisRef.current = visiveis;
    usuariosRef.current = usuarios;
    calRef.current?.getApi().refetchEvents();
  }, [visiveis, usuarios]);

  const corDe = (id) => CORES[usuarios.findIndex((u) => u.id === id) % CORES.length] || CORES[0];
  const nomeDe = (id) => usuarios.find((u) => u.id === id)?.nome || '';

  function buscarEventos(info, ok, falha) {
    const ids = visiveisRef.current;
    if (ids.length === 0) return ok([]);
    const varios = ids.length > 1;
    api.eventos(ids, info.startStr, info.endStr)
      .then((lista) => ok(lista.map((e) => ({
        id: String(e.id),
        title: varios ? `${nomeDe(e.usuario_id)}: ${e.titulo}` : e.titulo,
        start: e.inicio,
        end: e.fim,
        color: corDe(e.usuario_id),
        extendedProps: { titulo: e.titulo, descricao: e.descricao, usuario_id: e.usuario_id },
      }))))
      .catch((err) => { if (err.status === 401) aoSair(); falha(err); });
  }

  const recarregar = () => calRef.current?.getApi().refetchEvents();

  function alternar(id) {
    setVisiveis((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  }

  function abrirNovo(info) {
    setModal({
      novo: true,
      usuario_id: visiveis.length === 1 ? visiveis[0] : usuario.id,
      inicio: info.start,
      fim: info.allDay ? new Date(info.start.getTime() + 3600e3) : info.end,
    });
  }

  function abrirExistente({ event }) {
    setModal({
      id: event.id,
      titulo: event.extendedProps.titulo,
      descricao: event.extendedProps.descricao,
      usuario_id: event.extendedProps.usuario_id,
      inicio: event.start,
      fim: event.end || new Date(event.start.getTime() + 3600e3),
    });
  }

  // Arrastar ou redimensionar um compromisso salva a nova data.
  async function mover({ event, revert }) {
    try {
      await api.salvar(event.id, {
        titulo: event.extendedProps.titulo,
        descricao: event.extendedProps.descricao,
        inicio: event.start.toISOString(),
        fim: (event.end || new Date(event.start.getTime() + 3600e3)).toISOString(),
      });
    } catch {
      revert();
    }
  }

  return (
    <div className="layout">
      <aside>
        <h2>Agenda da equipe</h2>
        <p className="quem">{usuario.nome}<br /><span>{ehDiretor ? 'Diretor' : 'Funcionário'}</span></p>

        <h3>{ehDiretor ? 'Agendas' : 'Minha agenda'}</h3>
        <ul className="agendas">
          {usuarios.map((u) => (
            <li key={u.id}>
              <label>
                <input
                  type="checkbox"
                  checked={visiveis.includes(u.id)}
                  disabled={!ehDiretor}
                  onChange={() => alternar(u.id)}
                  style={{ accentColor: corDe(u.id) }}
                />
                {u.id === usuario.id ? `${u.nome} (você)` : u.nome}
              </label>
            </li>
          ))}
        </ul>
        <button className="secundario" onClick={aoSair}>Sair</button>
      </aside>

      <main>
        <FullCalendar
          ref={calRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          locale={ptBr}
          initialView="timeGridWeek"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay' }}
          height="100%"
          nowIndicator
          selectable
          editable
          slotMinTime="06:00:00"
          slotMaxTime="22:00:00"
          events={buscarEventos}
          select={abrirNovo}
          eventClick={abrirExistente}
          eventDrop={mover}
          eventResize={mover}
        />
      </main>

      {modal && (
        <Modal
          dados={modal}
          usuarios={usuarios}
          ehDiretor={ehDiretor}
          aoFechar={() => setModal(null)}
          aoSalvar={() => { setModal(null); recarregar(); }}
        />
      )}
    </div>
  );
}
