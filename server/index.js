import express from 'express';
import cors from 'cors';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const PORTA = process.env.PORT || 3001;
const SEGREDO = process.env.JWT_SECRET || 'troque-este-segredo-em-producao';

// ---------- Banco ----------
const db = new DatabaseSync('agenda.db');
db.exec('PRAGMA foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    papel TEXT NOT NULL CHECK (papel IN ('diretor', 'funcionario'))
  );
  CREATE TABLE IF NOT EXISTS eventos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descricao TEXT DEFAULT '',
    inicio TEXT NOT NULL,
    fim TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_eventos_usuario_inicio ON eventos (usuario_id, inicio);
`);

// Dados de exemplo (só na primeira execução). Senha de todos: 123456
if (db.prepare('SELECT COUNT(*) AS n FROM usuarios').get().n === 0) {
  const hash = bcrypt.hashSync('123456', 10);
  const ins = db.prepare('INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES (?, ?, ?, ?)');
  ins.run('Diretor Silva', 'diretor@exemplo.com', hash, 'diretor');
  ins.run('Ana Souza', 'ana@exemplo.com', hash, 'funcionario');
  ins.run('Bruno Lima', 'bruno@exemplo.com', hash, 'funcionario');
}

// ---------- App ----------
const app = express();
app.use(cors());
app.use(express.json());

const publico = (u) => ({ id: u.id, nome: u.nome, email: u.email, papel: u.papel });

function autenticar(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const { id } = jwt.verify(token, SEGREDO);
    const usuario = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);
    if (!usuario) throw new Error('usuário não existe');
    req.usuario = usuario;
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão inválida ou expirada. Entre novamente.' });
  }
}

// Regra central de permissão: o diretor acessa qualquer agenda;
// o funcionário acessa somente a própria.
const podeAcessar = (usuario, donoId) => usuario.papel === 'diretor' || usuario.id === donoId;

app.post('/api/login', (req, res) => {
  const { email, senha } = req.body || {};
  const u = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(String(email || '').toLowerCase());
  if (!u || !bcrypt.compareSync(String(senha || ''), u.senha_hash)) {
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
  }
  const token = jwt.sign({ id: u.id }, SEGREDO, { expiresIn: '12h' });
  res.json({ token, usuario: publico(u) });
});

app.get('/api/me', autenticar, (req, res) => res.json(publico(req.usuario)));

// Diretor: todos os usuários. Funcionário: apenas ele mesmo.
app.get('/api/usuarios', autenticar, (req, res) => {
  const linhas = req.usuario.papel === 'diretor'
    ? db.prepare('SELECT * FROM usuarios ORDER BY papel DESC, nome').all()
    : [req.usuario];
  res.json(linhas.map(publico));
});

// GET /api/eventos?usuarios=1,2&inicio=ISO&fim=ISO
app.get('/api/eventos', autenticar, (req, res) => {
  const pedidos = String(req.query.usuarios || req.usuario.id)
    .split(',').map(Number).filter(Number.isInteger);
  const ids = pedidos.filter((id) => podeAcessar(req.usuario, id));
  if (ids.length === 0) return res.json([]);

  const marcas = ids.map(() => '?').join(',');
  let sql = `SELECT * FROM eventos WHERE usuario_id IN (${marcas})`;
  const params = [...ids];
  if (req.query.inicio && req.query.fim) {
    sql += ' AND inicio < ? AND fim > ?';
    params.push(new Date(req.query.fim).toISOString(), new Date(req.query.inicio).toISOString());
  }
  res.json(db.prepare(sql + ' ORDER BY inicio').all(...params));
});

function validar(corpo) {
  const titulo = String(corpo.titulo || '').trim();
  const inicio = new Date(corpo.inicio);
  const fim = new Date(corpo.fim);
  if (!titulo) return { erro: 'Informe o título do compromisso.' };
  if (isNaN(inicio) || isNaN(fim)) return { erro: 'Datas inválidas.' };
  if (fim <= inicio) return { erro: 'O fim deve ser depois do início.' };
  return {
    titulo,
    descricao: String(corpo.descricao || '').trim(),
    inicio: inicio.toISOString(),
    fim: fim.toISOString(),
  };
}

app.post('/api/eventos', autenticar, (req, res) => {
  const dados = validar(req.body || {});
  if (dados.erro) return res.status(400).json(dados);
  // Funcionário sempre cria na própria agenda; diretor pode escolher o dono.
  const donoId = req.usuario.papel === 'diretor' && req.body.usuario_id
    ? Number(req.body.usuario_id) : req.usuario.id;
  if (!db.prepare('SELECT 1 FROM usuarios WHERE id = ?').get(donoId)) {
    return res.status(400).json({ erro: 'Usuário não encontrado.' });
  }
  const r = db.prepare(
    'INSERT INTO eventos (usuario_id, titulo, descricao, inicio, fim) VALUES (?, ?, ?, ?, ?)'
  ).run(donoId, dados.titulo, dados.descricao, dados.inicio, dados.fim);
  res.status(201).json(db.prepare('SELECT * FROM eventos WHERE id = ?').get(r.lastInsertRowid));
});

function carregarEvento(req, res, next) {
  const ev = db.prepare('SELECT * FROM eventos WHERE id = ?').get(req.params.id);
  if (!ev) return res.status(404).json({ erro: 'Compromisso não encontrado.' });
  if (!podeAcessar(req.usuario, ev.usuario_id)) {
    return res.status(403).json({ erro: 'Você não tem acesso a este compromisso.' });
  }
  req.evento = ev;
  next();
}

app.put('/api/eventos/:id', autenticar, carregarEvento, (req, res) => {
  const dados = validar(req.body || {});
  if (dados.erro) return res.status(400).json(dados);
  db.prepare('UPDATE eventos SET titulo = ?, descricao = ?, inicio = ?, fim = ? WHERE id = ?')
    .run(dados.titulo, dados.descricao, dados.inicio, dados.fim, req.evento.id);
  res.json(db.prepare('SELECT * FROM eventos WHERE id = ?').get(req.evento.id));
});

app.delete('/api/eventos/:id', autenticar, carregarEvento, (req, res) => {
  db.prepare('DELETE FROM eventos WHERE id = ?').run(req.evento.id);
  res.status(204).end();
});

app.listen(PORTA, () => console.log(`API da agenda em http://localhost:${PORTA}`));
