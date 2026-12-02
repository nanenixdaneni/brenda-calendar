

import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  Heart, Lock, Gift, Music2, Image as ImageIcon, Link as LinkIcon,
  X, LogOut, Sparkles, Crown, Star
} from 'lucide-react';
import './style.css';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

const todayBogota = () => Number(
  new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    timeZone: 'America/Bogota'
  }).format(new Date())
);

function App() {
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [session, setSession] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [blockedMessage, setBlockedMessage] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    load();

    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('calendario_dias')
      .select('*')
      .order('dia');

    if (error) setNotice(error.message);
    else setDays(data || []);

    setLoading(false);
  }

  async function signIn(e) {
    e.preventDefault();
    setBusy(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    setBusy(false);

    if (error) {
      setNotice('No se pudo iniciar sesión: ' + error.message);
    } else {
      setLoginOpen(false);
      setPassword('');
      setAdminOpen(true);
      setNotice('¡Bienvenido al editor!');
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setAdminOpen(false);
    setEditing(false);
    setNotice('Sesión cerrada.');
  }

function openDay(day) {
  if (day.dia > todayBogota() && !session) {
    // Cada día bloqueado tiene su propio mensaje, para que no se repitan entre puertas.
    const mensajes = [
      '¡No seas tramposa, preciosa! 🤭 Tu sorpresa todavía está descansando.',
      'No todavía, linda. Las cosas bonitas también saben esperar. 💗',
      '¡Epa, curiosita! Esa ventanita aún no tiene permiso de abrirse. 🎀',
      'Un poquito de paciencia, señorita. La magia llega a su hora. ✨',
      '¿Ya quieres adelantarte? ¡Qué impaciente tan adorable! 😂',
      'Todavía no, bonita. Guarda esa emoción para el día que corresponde. 💌',
      'Esa puerta sigue dormidita. Déjala soñar un poquito más. 🌙',
      '¡Alto ahí, preciosa! Aún no es el momento de descubrirlo. 🥰',
      'Las sorpresas no aceptan atajos, señorita. 🤭',
      'Hoy toca esperar con una sonrisa. Tu turno llegará. 🌷',
      'No me mires así, linda… todavía no puedo contarte ese secreto. 💕',
      '¡Ojitos curiosos! Esta sorpresa tiene fecha y piensa cumplirla. 📅',
      'Un día más de misterio también tiene su encanto, ¿no crees? 🦋',
      'Casi, casi… pero todavía no, preciosa. 🎁',
      'Esta puertita necesita un descanso antes de revelarte su secreto. 💗',
      'No hagas trampa, que el calendario tiene sus reglas. 😌',
      'Respira, sonríe y vuelve cuando llegue su día, bonita. 🌸',
      '¡Qué detective tan insistente! Hoy no hay pistas por aquí. 🕵️‍♀️',
      'La curiosidad es bienvenida; los adelantos, no tanto. 🤭',
      'Todavía falta un poquito para esta sorpresa, corazón. 💞',
      'No te me adelantes, que preparé cada detalle con su propio momento. 🎀',
      'Esta casilla está guardando algo especial para más adelante. ✨',
      'Ya casi puedes descubrirlo… pero hoy toca esperar un poquito. 🥹',
      '¡Última advertencia de este calendario! Las sorpresas se abren a su tiempo. ❤️'
    ];

    const mensaje = mensajes[day.dia - 1] || 'Todavía no, preciosa. Cada sorpresa tiene su momento. ♡';
    setBlockedMessage(mensaje);
    return;
  }

  setSelected(day);
  setForm({ ...day });
  setEditing(false);
}

  function editDay() {
    setForm({ ...selected });
    setEditing(true);
  }

  async function uploadFile(e, field) {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;

    setBusy(true);

    const ext = file.name.split('.').pop();
    const path = `dia-${form.dia}-${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from('sorpresas')
      .upload(path, file, { upsert: true });

    if (error) {
      setNotice(error.message);
    } else {
      const { data } = supabase.storage
        .from('sorpresas')
        .getPublicUrl(path);

      setForm(f => ({ ...f, [field]: data.publicUrl }));
      setNotice('Archivo cargado. Guarda los cambios.');
    }

    setBusy(false);
    e.target.value = '';
  }

  async function save() {
    setBusy(true);

    const payload = {
      ...form,
      actualizado_en: new Date().toISOString()
    };

    delete payload.id;

    const { error } = await supabase
      .from('calendario_dias')
      .upsert(payload, { onConflict: 'dia' });

    setBusy(false);

    if (error) {
      setNotice('No se pudo guardar: ' + error.message);
      return;
    }

    await load();
    setSelected({ ...payload });
    setEditing(false);
    setNotice('¡Sorpresa actualizada!');
  }

  function goTo(id) {
    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  const unlocked = day => day.dia <= todayBogota() || !!session;

  return (
    <main className="page" id="inicio">
      <div className="glow g1" />
      <div className="glow g2" />

      <div className="fairy-lights" aria-hidden="true">
        ✦　♡　✧　♡　✦　♡　✧　♡　✦
      </div>

      <nav className="top-nav">
        <button onClick={() => goTo('inicio')}>
          <Heart size={18} fill="currentColor" /> Nuestro Calendario
        </button>
        <button onClick={() => goTo('calendario')}>
          <Gift size={18} /> Sorpresas
        </button>
        <button onClick={() => goTo('mensaje-final')}>
          <Heart size={18} fill="currentColor" /> Mi Mensaje
        </button>
        <button className="private-nav" onClick={() => session ? setAdminOpen(v => !v) : setLoginOpen(true)}>
          <Crown size={18} /> Panel Privado <Lock size={14} />
        </button>
      </nav>

      <div className="hero">
        <div className="hero-decoration hero-left" aria-hidden="true">
          <span>🎀</span>
          <span>🧸</span>
          <span>🎁</span>
        </div>

        <div className="hero-center">
          <div className="crown-decoration"><Crown size={36} /></div>
          <span className="hero-small">El diciembre de</span>
          <h1>Brenda <span>♡</span></h1>
          <div className="ribbon">
            24 días, 24 razones para sonreír ♡
          </div>
          <p className="hero-subtitle">
            Con cariño... y un poquito de coqueteo ♡
          </p>
        </div>

        <div className="hero-decoration hero-right" aria-hidden="true">
          <span>🌹</span>
          <span>✨</span>
          <span>🕯️</span>
        </div>
      </div>

      <section className="calendar-section" id="calendario">
        <div className="side-note side-left">
          <span>Cada día</span>
          <span>es una nueva</span>
          <span>oportunidad para</span>
          <span>regalarte una</span>
          <span>sonrisa ♡</span>
          <Heart size={25} />
        </div>

        <div className="grid-area">
          <div className="section-heading">
            <span>✧</span> ABRE UNA SORPRESA CADA DÍA <span>✧</span>
          </div>

          {!supabase ? (
            <section className="setup">
              <h2>Falta conectar el calendario</h2>
              <p>Configura las variables de Supabase en el archivo <code>.env</code>.</p>
            </section>
          ) : loading ? (
            <p className="status">Preparando tus 24 sorpresas… ♡</p>
          ) : (
            <section className="grid">
              {Array.from({ length: 24 }, (_, i) => {
                const day = days.find(x => x.dia === i + 1) || {
                  dia: i + 1,
                  titulo: 'Una sorpresa para ti'
                };

                const open = unlocked(day);

                return (
                  <button
                    className={`door ${open ? 'open' : 'locked'}`}
                    key={i}
                    onClick={() => openDay(day)}
                    aria-label={`Día ${i + 1}${open ? ', abrir sorpresa' : ', bloqueado'}`}
                  >
                    <span className="bow">🎀</span>
                    <span className="day">{i + 1}</span>
                    <span className="gift">
                      <Gift />
                    </span>
                    {!open && <span className="door-lock"><Lock size={17} fill="currentColor" /></span>}
                    <span className="mini-heart">♡</span>
                  </button>
                );
              })}
            </section>
          )}
        </div>

        <div className="side-note side-right">
          <span>Un diciembre</span>
          <span>lleno de magia,</span>
          <span>detalles y</span>
          <span>pequeñas sorpresas</span>
          <Heart size={36} />
        </div>
      </section>

      <footer id="mensaje-final">
        <div className="footer-message">
          <span>♡</span>
          Hecho especialmente para Brenda
          <span>♡</span>
        </div>
        <small>Que diciembre te regale muchos motivos para sonreír.</small>
      </footer>

      {adminOpen && session && (
        <aside className="adminbar">
          <span>✧ Modo creador activado</span>
          <button onClick={() => setAdminOpen(false)}>Cerrar</button>
          <button onClick={signOut}><LogOut size={14} /> Salir</button>
        </aside>
      )}

      {loginOpen && (
        <div className="overlay" onClick={() => setLoginOpen(false)}>
          <div className="modal login" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setLoginOpen(false)}><X /></button>
            <Sparkles />
            <h2>Tu rincón secreto</h2>
            <p>Inicia sesión para editar las sorpresas.</p>
            <form onSubmit={signIn}>
              <input
                type="email"
                placeholder="Correo electrónico"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Contraseña"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button className="primary" disabled={busy}>
                {busy ? 'Entrando…' : 'Entrar al editor'}
              </button>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <div className="modal daymodal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}><X /></button>

            <div className="modal-kicker">
              DÍA {String(selected.dia).padStart(2, '0')} · UNA SORPRESA PARA TI
            </div>

            {editing ? (
              <>
                <h2>Editar sorpresa</h2>

                <label>Título
                  <input
                    value={form.titulo || ''}
                    onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                  />
                </label>

                <label>Mensaje
                  <textarea
                    rows="5"
                    value={form.mensaje || ''}
                    onChange={e => setForm(f => ({ ...f, mensaje: e.target.value }))}
                  />
                </label>

                <label>Imagen (URL)
                  <input
                    value={form.imagen_url || ''}
                    onChange={e => setForm(f => ({ ...f, imagen_url: e.target.value }))}
                  />
                </label>

                <label className="upload">
                  <ImageIcon /> Subir imagen
                  <input type="file" accept="image/*" onChange={e => uploadFile(e, 'imagen_url')} />
                </label>

                <label>Música (URL de audio)
                  <input
                    value={form.musica_url || ''}
                    onChange={e => setForm(f => ({ ...f, musica_url: e.target.value }))}
                  />
                </label>

                <label className="upload">
                  <Music2 /> Subir audio
                  <input type="file" accept="audio/*" onChange={e => uploadFile(e, 'musica_url')} />
                </label>

                <label>Enlace
                  <input
                    value={form.enlace_url || ''}
                    onChange={e => setForm(f => ({ ...f, enlace_url: e.target.value }))}
                  />
                </label>

                <label>Texto del enlace
                  <input
                    value={form.enlace_texto || ''}
                    onChange={e => setForm(f => ({ ...f, enlace_texto: e.target.value }))}
                  />
                </label>

                <label>Nota extra
                  <textarea
                    rows="2"
                    value={form.nota_extra || ''}
                    onChange={e => setForm(f => ({ ...f, nota_extra: e.target.value }))}
                  />
                </label>

                <button className="primary" onClick={save} disabled={busy}>
                  {busy ? 'Guardando…' : 'Guardar cambios ♡'}
                </button>
              </>
            ) : (
              <>
                <h2>{selected.titulo || 'Una sorpresa para ti'}</h2>

                {selected.imagen_url && (
                  <img className="surprise-image" src={selected.imagen_url} alt="Sorpresa" />
                )}

                {selected.mensaje && <p className="message">{selected.mensaje}</p>}

                {selected.musica_url && (
                  <audio controls src={selected.musica_url} />
                )}

                {selected.enlace_url && (
                  <a
                    className="surprise-link"
                    href={selected.enlace_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <LinkIcon size={16} />
                    {selected.enlace_texto || 'Abrir sorpresa'}
                  </a>
                )}

                {selected.nota_extra && <p className="note">{selected.nota_extra}</p>}

                {session && (
                  <button className="edit" onClick={editDay}>Editar este día ✎</button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {blockedMessage && (
        <div className="overlay blocked-overlay" onClick={() => setBlockedMessage('')}>
          <div className="modal blocked-modal" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setBlockedMessage('')} aria-label="Cerrar">
              <X />
            </button>
            <div className="blocked-heart"><Heart size={34} fill="currentColor" /></div>
            <div className="modal-kicker">UN MOMENTITO, BONITA ♡</div>
            <h2>¡Epa, preciosa!</h2>
            <p>{blockedMessage}</p>
            <button className="primary" onClick={() => setBlockedMessage('')}>
              Está bien, esperaré ♡
            </button>
          </div>
        </div>
      )}

      {notice && (
        <button className="toast" onClick={() => setNotice('')}>
          {notice}　×
        </button>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);