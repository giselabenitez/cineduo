import { useEffect, useMemo, useState } from 'react';
import {
  createSession, listenToPreferences, listenToVotes, resetSession,
  resetVotes, savePreferences, saveVotes, sessionExists,
} from './lib/sessions'
import type { Person, Preferences } from './lib/sessions'

type Movie = {
  id: number
  title: string
  release_date?: string
  vote_average: number
  overview: string
  poster_path?: string
  genre_ids: number[]
}

const GENRES = [
  [28, 'Acción'],
  [12, 'Aventura'],
  [16, 'Animación'],
  [35, 'Comedia'],
  [80, 'Crimen'],
  [99, 'Documental'],
  [18, 'Drama'],
  [10751, 'Familiar'],
  [14, 'Fantasía'],
  [36, 'Historia'],
  [27, 'Terror'],
  [10402, 'Música'],
  [9648, 'Misterio'],
  [10749, 'Romance'],
  [878, 'Ciencia ficción'],
  [53, 'Suspense'],
  [10752, 'Bélica'],
  [37, 'Western'],
] as const

const PROVIDERS = [
  [8, 'Netflix', '#e50914', 'N'],
  [337, 'Disney+', '#113ccf', 'D+'],
  [119, 'Prime Video', '#19a3db', 'P'],
  [1899, 'Max', '#6038ff', 'M'],
  [2, 'Apple TV', '#f4f4f4', 'A'],
  [531, 'Paramount+', '#176bea', 'P+'],
] as const

const COUNTRIES = [
  ['AR', 'Argentina'],
  ['ES', 'España'],
  ['MX', 'México'],
  ['CL', 'Chile'],
  ['CO', 'Colombia'],
  ['UY', 'Uruguay'],
  ['US', 'Estados Unidos'],
] as const

const initialPreferences: Preferences = {
  liked: [],
  vetoed: [],
  yearMin: 1980,
  yearMax: new Date().getFullYear(),
  score: 6,
  providers: [],
  scoreMax: 10
}

const steps = ['Géneros', 'Vetos', 'Años', 'Puntaje', 'Plataformas']

function Icon({ name, size = 20, filled }: { name: 'arrow' | 'link' | 'shuffle' | 'star' | 'check' | 'back' | 'duo' | 'heart'; size?: number; filled?: boolean }) {
  const paths = {
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    back: <><path d="M19 12H5M11 18l-6-6 6-6" /></>,
    link: <><path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1" /></>,
    shuffle: <><path d="M16 3h5v5M4 20l16-16M21 16v5h-5M15 15l5 5M4 4l5 5" /></>,
    star: <path d="m12 2 3 6.1 6.7 1-4.8 4.7 1.1 6.7-6-3.2-6 3.2 1.1-6.7-4.8-4.7 6.7-1L12 2Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    duo: <><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></>,
    heart: <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />,

  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={name === 'star' || filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function Progress({ step, partner }: { step: number; partner: 'A' | 'B' }) {
  return (
    <header className="progress-wrap">
      <div className="brand-small"><span className="brand-mark"><Icon name="duo" size={20} /></span><span>Cineduo</span></div>
      <div className="progress-meta"><span>Persona {partner}</span><span>{step + 1} de {steps.length}</span></div>
      <div className="progress-track"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
    </header>
  )
}

function Chip({ selected, disabled, onClick, children, veto }: { selected: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode; veto?: boolean }) {
  return (
    <button className={`chip ${selected ? (veto ? 'selected-veto' : 'selected') : ''}`} disabled={disabled} onClick={onClick}>
      {selected && <Icon name={veto ? 'check' : 'star'} size={15} />}{children}
    </button>
  )
}

function PreferenceFlow({ partner, initial, onComplete }: { partner: 'A' | 'B'; initial?: Preferences; onComplete: (p: Preferences) => void }) {
  const [step, setStep] = useState(0)
  const [prefs, setPrefs] = useState<Preferences>(initial ?? initialPreferences)
  const [error, setError] = useState('')

  const toggle = (field: 'liked' | 'vetoed' | 'providers', id: number) => {
    setError('')
    setPrefs(current => ({
      ...current,
      [field]: current[field].includes(id) ? current[field].filter(item => item !== id) : [...current[field], id],
    }))
  }

  const allProvidersSelected = prefs.providers.length === PROVIDERS.length
  const toggleAllProviders = () => {
    setPrefs(current => ({
      ...current,
      providers: current.providers.length === PROVIDERS.length ? [] : PROVIDERS.map(([id]) => id),
    }))
  }

  const next = () => {
    if (step === 0 && (prefs.liked.length < 3 || prefs.liked.length > 5)) {
      setError('Elegí entre 3 y 5 géneros para continuar.')
      return
    }
    setError('')
    if (step === steps.length - 1) onComplete(prefs)
    else setStep(s => s + 1)
  }

  return (
    <main className="flow-shell">
      <Progress step={step} partner={partner} />
      <section className="step-card" key={step}>
        {step === 0 && <>
          <p className="step-kicker">Empecemos por lo bueno</p>
          <h1>¿Qué tenés ganas de ver?</h1>
          <p className="step-copy">Elegí de 3 a 5 géneros. No hace falta que tu pareja elija los mismos.</p>
          <div className="counter">{prefs.liked.length} de 3–5 elegidos</div>
          <div className="chips">
            {GENRES.map(([id, label]) => <Chip key={id} selected={prefs.liked.includes(id)} disabled={!prefs.liked.includes(id) && prefs.liked.length === 5} onClick={() => toggle('liked', id)}>{label}</Chip>)}
          </div>
        </>}
        {step === 1 && <>
          <p className="step-kicker">Límites claros</p>
          <h1>¿Qué no querés ver?</h1>
          <p className="step-copy">Opcional. Si cualquiera lo veta, queda fuera de los resultados.</p>
          <div className="chips">
            {GENRES.map(([id, label]) => <Chip key={id} veto selected={prefs.vetoed.includes(id)} disabled={prefs.liked.includes(id)} onClick={() => toggle('vetoed', id)}>{label}</Chip>)}
          </div>
          <p className="small-note">Los géneros que ya elegiste aparecen bloqueados.</p>
        </>}
        {step === 2 && <>
          <p className="step-kicker">Una época para esta noche</p>
          <h1>¿De qué años?</h1>
          <p className="step-copy">Buscaremos dentro del rango que coincida con el de tu pareja.</p>
          <div className="range-values"><strong>{prefs.yearMin}</strong><span>hasta</span><strong>{prefs.yearMax}</strong></div>
          <div className="dual-range">
            <div className="range-line" />
            <div className="range-fill" style={{ left: `${((prefs.yearMin - 1950) / (new Date().getFullYear() - 1950)) * 100}%`, right: `${100 - ((prefs.yearMax - 1950) / (new Date().getFullYear() - 1950)) * 100}%` }} />
            <input aria-label="Año mínimo" type="range" min="1950" max={new Date().getFullYear()} value={prefs.yearMin} onChange={e => setPrefs({ ...prefs, yearMin: Math.min(Number(e.target.value), prefs.yearMax - 1) })} />
            <input aria-label="Año máximo" type="range" min="1950" max={new Date().getFullYear()} value={prefs.yearMax} onChange={e => setPrefs({ ...prefs, yearMax: Math.max(Number(e.target.value), prefs.yearMin + 1) })} />
          </div>
          <div className="range-ends"><span>1950</span><span>{new Date().getFullYear()}</span></div>
        </>}
        {step === 3 && <>
          <p className="step-kicker">El listón</p>
          <h1>¿Qué puntaje buscás?</h1>
          <p className="step-copy">Usaremos el rango que tengan en común.</p>
          <div className="range-values"><strong>{prefs.score.toFixed(1)}</strong><span>hasta</span><strong>{prefs.scoreMax.toFixed(1)}</strong></div>
          <div className="dual-range">
            <div className="range-line" />
            <div className="range-fill" style={{ left: `${(prefs.score / 10) * 100}%`, right: `${100 - (prefs.scoreMax / 10) * 100}%` }} />
            <input aria-label="Puntaje mínimo" type="range" min="0" max="10" step=".5" value={prefs.score} onChange={e => setPrefs({ ...prefs, score: Math.min(Number(e.target.value), prefs.scoreMax - 0.5) })} />
            <input aria-label="Puntaje máximo" type="range" min="0" max="10" step=".5" value={prefs.scoreMax} onChange={e => setPrefs({ ...prefs, scoreMax: Math.max(Number(e.target.value), prefs.score + 0.5) })} />
          </div>
          <div className="range-ends"><span>0</span><span>10</span></div>
          <p className="small-note">Un máximo más bajo deja afuera a las más aclamadas.</p>
        </>}
        {step === 4 && <>
          <p className="step-kicker">Dónde verla</p>
          <h1>¿Qué plataformas tenés?</h1>
          <p className="step-copy">Es opcional. Uniremos las plataformas disponibles entre ambos.</p>
          <div className="providers">
            <button className={`provider provider-all ${allProvidersSelected ? 'selected' : ''}`} onClick={toggleAllProviders}>
              <span className="provider-logo provider-all-icon"><Icon name="check" size={18} /></span>
              <span>Todas</span>
              <span className="provider-check">{allProvidersSelected && <Icon name="check" size={16} />}</span>
            </button>
            {PROVIDERS.map(([id, name, color, initial]) => (
              <button key={id} className={`provider ${prefs.providers.includes(id) ? 'selected' : ''}`} onClick={() => toggle('providers', id)}>
                <span className="provider-logo" style={{ background: color, color: id === 2 ? '#050507' : 'white' }}>{initial}</span>
                <span>{name}</span>
                <span className="provider-check">{prefs.providers.includes(id) && <Icon name="check" size={16} />}</span>
              </button>
            ))}
          </div>
          <p className="platform-help">Si elegís Todas, no filtramos por plataforma.</p>
        </>}
        {error && <p className="error-message">{error}</p>}
      </section>
      <footer className="flow-actions">
        {step > 0 && <button className="back-button" onClick={() => { setStep(s => s - 1); setError('') }} aria-label="Volver"><Icon name="back" /></button>}
        <button className="primary-button" onClick={next}>{step === steps.length - 1 ? (partner === 'A' ? 'Crear enlace' : 'Ver coincidencias') : 'Continuar'}<Icon name="arrow" /></button>
      </footer>
    </main>
  )
}

function MovieCard({ movie, position, featured, voted, onVote, voteLocked }: {
  movie: Movie; position: number; featured?: boolean
  voted?: boolean; onVote?: () => void; voteLocked?: boolean
}) {
  const genres = movie.genre_ids.map(id => GENRES.find(g => g[0] === id)?.[1]).filter(Boolean).slice(0, 3)
  return (
    <article className={`movie-card ${featured ? 'featured' : ''}`}>
      <div className="poster-wrap">
        {movie.poster_path ? <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} alt={`Póster de ${movie.title}`} /> : <div className="poster-fallback">Sin póster</div>}
        <span className="position">{String(position).padStart(2, '0')}</span>
      </div>
      <div className="movie-info">
        {featured && <span className="surprise-label">La elección de esta noche</span>}
        <div className="movie-heading"><h2>{movie.title}</h2><span className="rating"><Icon name="star" size={14} />{movie.vote_average.toFixed(1)}</span></div>
        <div className="movie-meta"><span>{movie.release_date?.slice(0, 4) || '—'}</span>{genres.map(genre => <span key={genre}>{genre}</span>)}</div>
        <p>{movie.overview || 'TMDB no dispone de una sinopsis en español para esta película.'}</p>
        {onVote && (
          <button className={`vote-button ${voted ? 'voted' : ''}`} onClick={onVote} disabled={voteLocked} aria-pressed={voted}>
            <Icon name="heart" size={16} filled={voted} />{voted ? 'Me gusta' : 'Votar'}
          </button>
        )}
      </div>
    </article>
  )
}

function Results({ a, b, role, votes, onAdjust, onRestart, onSubmitVotes, onResetVotes }: {
  a: Preferences; b: Preferences; role: Person | null
  votes: Partial<Record<Person, number[]>>
  onAdjust: () => void; onRestart: () => void
  onSubmitVotes: (ids: number[]) => void; onResetVotes: () => void
}) {
  const [movies, setMovies] = useState<Movie[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [count, setCount] = useState(3)
  const [surprise, setSurprise] = useState<Movie | null>(null)
  const [region, setRegion] = useState('AR')
  const [picked, setPicked] = useState<number[]>([])
  const myVotes = role ? votes[role] : undefined
  const otherVotes = role ? votes[role === 'A' ? 'B' : 'A'] : undefined
  const bothVoted = Boolean(myVotes && otherVotes)
  const matches = myVotes && otherVotes ? movies.filter(m => myVotes.includes(m.id) && otherVotes.includes(m.id)) : []
  useEffect(() => { if (!myVotes) setPicked([]) }, [myVotes])
  const togglePick = (id: number) => setPicked(cur => cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id])

  const combined = useMemo(() => {
    const providerIds = PROVIDERS.map(([id]) => id)
    const unrestricted = (selection: number[]) => selection.length === 0 || providerIds.every(id => selection.includes(id))
    const aProviders = unrestricted(a.providers) ? null : a.providers
    const bProviders = unrestricted(b.providers) ? null : b.providers
    const providers = aProviders && bProviders
      ? aProviders.filter(id => bProviders.includes(id))
      : (aProviders ?? bProviders ?? [])

    return {
      vetoed: [...new Set([...a.vetoed, ...b.vetoed])],
      liked: [...new Set([...a.liked, ...b.liked])],
      yearMin: Math.max(a.yearMin, b.yearMin),
      yearMax: Math.min(a.yearMax, b.yearMax),
      score: Math.max(a.score, b.score),
      providers,
      providerConflict: Boolean(aProviders && bProviders && providers.length === 0),
      scoreMax: Math.min(a.scoreMax, b.scoreMax),
      scoreConflict: Math.max(a.score, b.score) > Math.min(a.scoreMax, b.scoreMax),
    }
  }, [a, b])

  useEffect(() => {
    if (combined.yearMin > combined.yearMax || combined.providerConflict || combined.scoreConflict) { setLoading(false); return }
    setLoading(true)
    setApiError('')
    setSurprise(null)
    const key = import.meta.env.VITE_TMDB_API_KEY
    if (!key) {
      setApiError('Falta configurar la clave de TMDB para buscar películas.')
      setLoading(false)
      return
    }
    const params = new URLSearchParams({
      api_key: key,
      language: 'es-ES',
      region,
      watch_region: region,
      sort_by: 'popularity.desc',
      'primary_release_date.gte': `${combined.yearMin}-01-01`,
      'primary_release_date.lte': `${combined.yearMax}-12-31`,
      'vote_average.gte': String(combined.score),
      'vote_count.gte': '100',
      'vote_average.lte': String(combined.scoreMax),
      with_genres: combined.liked.join('|'),
      without_genres: combined.vetoed.join(','),
      include_adult: 'false',
      page: '1',
    })
    if (combined.providers.length) {
      params.set('with_watch_providers', combined.providers.join('|'))
    }

    fetch(`https://api.themoviedb.org/3/discover/movie?${params}`)
      .then(response => {
        if (!response.ok) throw new Error('No se pudo consultar TMDB')
        return response.json()
      })
      .then(data => {
        const ranked = (data.results as Movie[]).sort((x, y) => {
          const xScore = x.genre_ids.filter(id => a.liked.includes(id)).length + x.genre_ids.filter(id => b.liked.includes(id)).length
          const yScore = y.genre_ids.filter(id => a.liked.includes(id)).length + y.genre_ids.filter(id => b.liked.includes(id)).length
          return yScore - xScore || y.vote_average - x.vote_average
        })
        setMovies(ranked)
      })
      .catch(() => setApiError('No pudimos conectar con TMDB. Revisá la conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }, [a, b, combined, region])

  useEffect(() => {
    if (bothVoted) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [bothVoted])

  if (combined.yearMin > combined.yearMax) return (
    <main className="status-page">
      <div className="status-icon">!</div>
      <p className="step-kicker">Los años no coinciden</p>
      <h1>Sus épocas no se cruzan</h1>
      <p>La persona A eligió {a.yearMin}–{a.yearMax} y la persona B {b.yearMin}–{b.yearMax}. Ajustá tu rango para que compartan al menos un año.</p>
      <button className="primary-button" onClick={onAdjust}>Ajustar mis años<Icon name="arrow" /></button>
    </main>
  )

  if (combined.scoreConflict) return (
    <main className="status-page">
      <div className="status-icon">!</div>
      <p className="step-kicker">Los puntajes no coinciden</p>
      <h1>Sus gustos no se cruzan</h1>
      <p>La persona A eligió {a.score}–{a.scoreMax} y la persona B {b.score}–{b.scoreMax}. Ajustá tu rango para que compartan al menos un punto.</p>
      <button className="primary-button" onClick={onAdjust}>Ajustar puntaje<Icon name="arrow" /></button>
    </main>
  )

  if (combined.providerConflict) return (
    <main className="status-page">
      <div className="status-icon">!</div>
      <p className="step-kicker">Las plataformas no coinciden</p>
      <h1>No tienen una plataforma en común</h1>
      <p>Para encontrar películas disponibles para ambos, volvé atrás y elegí “Todas” o sumá alguna plataforma compartida.</p>
      <button className="primary-button" onClick={onAdjust}>Ampliar plataformas<Icon name="arrow" /></button>
    </main>
  )

  if (loading) return <main className="loading-page"><div className="reel-loader"><span /><span /><span /></div><h1>Buscando el punto medio…</h1><p>Cruzando gustos sin revelar secretos.</p></main>

  return (
    <main className="results-page">
      <header className="results-header">
        <div className="brand-small"><span className="brand-mark"><Icon name="duo" size={20} /></span><span>Cineduo</span></div>
        <p className="step-kicker">Ya hay plan</p>
        <h1>{movies.length ? `${movies.length} películas encajan` : 'Ninguna encaja todavía'}</h1>
        <p>{movies.length ? `Entre ${combined.yearMin} y ${combined.yearMax}, con ${combined.score.toFixed(1)} o más.` : 'Los filtros juntos quedaron demasiado estrechos.'}</p>
        <label className="region-selector header-region-selector">
          <span>Disponibilidad en</span>
          <select value={region} onChange={event => setRegion(event.target.value)} aria-label="País para disponibilidad de streaming">
            {COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      </header>

      {apiError && <div className="empty-state"><h2>No pudimos buscar</h2><p>{apiError}</p></div>}
      {!apiError && movies.length === 0 && <div className="empty-state"><h2>Prueben abriendo un poco el foco</h2><p>{combined.providers.length ? 'Empiecen por quitar el filtro de plataformas; suele ser el que más reduce las opciones.' : `Prueben bajando el puntaje mínimo de ${combined.score.toFixed(1)} o ampliando el rango de años.`}</p><button className="secondary-button" onClick={onAdjust}>Cambiar mis preferencias</button></div>}

      {movies.length > 0 && <>
        {bothVoted && (
          <section className="match-panel">
            <p className="step-kicker">{matches.length === 1 ? '¡Es un match!' : matches.length > 1 ? `${matches.length} coincidencias` : 'Sin coincidencias'}</p>
            {matches.length > 0
              ? matches.map(m => <MovieCard key={m.id} movie={m} position={movies.indexOf(m) + 1} featured />)
              : <p>No coincidieron en ninguna. Prueben votar de nuevo o abrir un poco los filtros.</p>}
            <button className="secondary-button" onClick={onResetVotes}>Votar de nuevo</button>
          </section>
        )}
        <div className="result-tools">
          <div className="count-selector" aria-label="Cantidad de resultados">
            {[1, 3, 5, 10].map(value => <button key={value} className={count === value ? 'active' : ''} onClick={() => { setCount(value); setSurprise(null) }}>{value}</button>)}
          </div>
          <button className="surprise-button" onClick={() => setSurprise(movies[Math.floor(Math.random() * movies.length)])}><Icon name="shuffle" />Sorprendenos</button>
        </div>
        <section className="movies-list">
          {surprise ? <MovieCard movie={surprise} position={movies.indexOf(surprise) + 1} featured /> : movies.slice(0, count).map((movie, index) => <MovieCard
            key={movie.id}
            movie={movie}
            position={index + 1}
            voted={(myVotes ?? picked).includes(movie.id)}
            voteLocked={Boolean(myVotes)}
            onVote={() => togglePick(movie.id)}
          />)}
        </section>
        {!surprise && (
          <div className="vote-bar">
            {myVotes ? (
              <p>{otherVotes ? 'Los dos ya votaron.' : 'Tu voto está guardado. Esperando a la otra persona…'}</p>
            ) : (
              <>
                <p>{otherVotes ? 'La otra persona ya votó.' : 'Marcá las que te gustan y confirmá.'}</p>
                <button className="primary-button" onClick={() => onSubmitVotes(picked)}>
                  {picked.length ? `Ya voté (${picked.length})` : 'Ninguna me gusta'}
                </button>
              </>
            )}
          </div>
        )}
      </>}
      <div className="restart-wrap">
        <button className="secondary-button" onClick={onRestart}>Empezar de nuevo</button>
      </div>
      <footer className="tmdb-credit">
        <div className="tmdb-logo">TMDB</div>
        <p>Este producto utiliza la API de TMDB, pero no está respaldado ni certificado por TMDB.</p>
      </footer>
    </main>
  )
}

const withTimeout = <T,>(promise: Promise<T>, ms = 8000) =>
  Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);

type Mode = 'loading' | 'home' | 'a' | 'share' | 'b' | 'waiting' | 'results'
type SessionStatus = 'none' | 'checking' | 'ok' | 'missing' | 'error'

const ROLES_KEY = 'cineduo:roles'

function readRoles(): Record<string, Person> {
  try {
    return JSON.parse(localStorage.getItem(ROLES_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function saveRole(sessionId: string, role: Person) {
  try {
    localStorage.setItem(ROLES_KEY, JSON.stringify({ ...readRoles(), [sessionId]: role }))
  } catch {
    // storage bloqueado (modo privado, por ejemplo): la app sigue funcionando
  }
}

export default function App() {
  const initialSessionId = useMemo(() => new URLSearchParams(window.location.search).get('s'), [])
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId)
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>(initialSessionId ? 'checking' : 'none')
  const [role, setRole] = useState<Person | null>(() => (initialSessionId ? (readRoles()[initialSessionId] ?? 'B') : null))
  const [mode, setMode] = useState<Mode>(initialSessionId ? 'loading' : 'home')
  const [saved, setSaved] = useState<Partial<Record<Person, Preferences>>>({})
  const [votes, setVotes] = useState<Partial<Record<Person, number[]>>>({})
  const [loaded, setLoaded] = useState(false)
  const [copied, setCopied] = useState(false)

  // 1. Verifica que la sesión del enlace exista
  useEffect(() => {
    if (!initialSessionId) return
    let cancelled = false
    withTimeout(sessionExists(initialSessionId))
      .then(exists => { if (!cancelled) setSessionStatus(exists ? 'ok' : 'missing') })
      .catch(() => { if (!cancelled) setSessionStatus('error') })
    return () => { cancelled = true }
  }, [initialSessionId])

  // 2. Escucha en vivo preferencias y votos
  useEffect(() => {
    if (!sessionId || sessionStatus !== 'ok') return
    const stopPrefs = listenToPreferences(sessionId, next => {
      setSaved(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
      setLoaded(true)
    })
    const stopVotes = listenToVotes(sessionId, next => {
      setVotes(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    })
    return () => { stopPrefs(); stopVotes() }
  }, [sessionId, sessionStatus])

  // 3. Al volver a una sesión, retoma donde estaba
  useEffect(() => {
    if (mode !== 'loading' || sessionStatus !== 'ok' || !loaded || !role) return
    if (saved.A && saved.B) setMode('results')
    else if (saved[role]) setMode(role === 'A' ? 'share' : 'waiting')
    else setMode(role === 'A' ? 'a' : 'b')
  }, [mode, sessionStatus, loaded, role, saved])

  // 4. Cuando están las dos selecciones, pasa a resultados
  const bothReady = Boolean(saved.A && saved.B)
  useEffect(() => {
    if (bothReady && (mode === 'share' || mode === 'waiting')) setMode('results')
  }, [bothReady, mode])

  // 5. Si se reinicia la sesión, cada uno vuelve a su pantalla de elección
  useEffect(() => {
    if (mode === 'results' && !bothReady) setMode(role === 'A' ? 'a' : 'b')
  }, [mode, bothReady, role])

  const handleComplete = async (person: Person, prefs: Preferences) => {
    try {
      let id = sessionId
      if (!id) {
        id = await withTimeout(createSession())
        setSessionId(id)
        setSessionStatus('ok')
        window.history.replaceState(null, '', `${window.location.pathname}?s=${id}`)
      }
      const isEdit = Boolean(saved[person])
      await withTimeout(savePreferences(id, person, prefs))
      if (isEdit) await withTimeout(resetVotes(id))
      saveRole(id, person)
      setRole(person)
      setMode(person === 'A' ? 'share' : 'waiting')
    } catch (error) {
      console.error(error)
      window.alert('No pudimos guardar tus respuestas. Intentá de nuevo.')
    }
  }

  const handleRestart = async () => {
    if (!sessionId) return
    if (!window.confirm('Se borran las respuestas de los dos y cada uno vuelve a elegir. ¿Seguimos?')) return
    try {
      await withTimeout(resetSession(sessionId))
    } catch (error) {
      console.error(error)
      window.alert('No pudimos reiniciar la sesión. Intentá de nuevo.')
    }
  }

  const handleSubmitVotes = async (ids: number[]) => {
    if (!sessionId || !role) return
    try {
      await withTimeout(saveVotes(sessionId, role, ids))
    } catch (error) {
      console.error(error)
      window.alert('No pudimos guardar tu voto. Intentá de nuevo.')
    }
  }

  const handleResetVotes = async () => {
    if (!sessionId) return
    try {
      await withTimeout(resetVotes(sessionId))
    } catch (error) {
      console.error(error)
      window.alert('No pudimos reiniciar la votación. Intentá de nuevo.')
    }
  }

  const shareUrl = sessionId ? `${window.location.origin}${window.location.pathname}?s=${sessionId}` : ''
  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }
  const shareLink = async () => {
    if (navigator.share) {
      await navigator.share({
        title: 'Elegí peli conmigo',
        text: 'Ya elegí mis preferencias. Ahora te toca a vos.',
        url: shareUrl,
      })
      return
    }
    await copyLink()
  }

  if (sessionStatus === 'missing') return (
    <main className="status-page">
      <div className="status-icon">!</div>
      <p className="step-kicker">Sesión no encontrada</p>
      <h1>Este enlace ya no sirve</h1>
      <p>La sesión no existe o el enlace está incompleto. Pedí uno nuevo o creá otra sesión.</p>
      <button className="primary-button" onClick={() => window.location.assign(window.location.pathname)}>Crear una sesión nueva<Icon name="arrow" /></button>
    </main>
  )
  if (sessionStatus === 'error') return (
    <main className="status-page">
      <div className="status-icon">!</div>
      <p className="step-kicker">Sin conexión</p>
      <h1>No pudimos abrir la sesión</h1>
      <p>Revisá la conexión e intentá de nuevo.</p>
      <button className="primary-button" onClick={() => window.location.reload()}>Reintentar<Icon name="arrow" /></button>
    </main>
  )
  if (mode === 'loading') return (
    <main className="loading-page">
      <div className="reel-loader"><span /><span /><span /></div>
      <h1>Abriendo la sesión…</h1>
    </main>
  )
  if (mode === 'a') return <PreferenceFlow partner="A" initial={saved.A} onComplete={prefs => handleComplete('A', prefs)} />
  if (mode === 'b' && sessionId) return <PreferenceFlow partner="B" initial={saved.B} onComplete={prefs => handleComplete('B', prefs)} />
  if (mode === 'waiting') return (
    <main className="loading-page">
      <div className="reel-loader"><span /><span /><span /></div>
      <h1>Cruzando gustos…</h1>
      <p>Un segundo, estamos juntando las dos selecciones.</p>
    </main>
  )
  if (mode === 'results' && saved.A && saved.B) return (
    <Results
      a={saved.A}
      b={saved.B}
      role={role}
      votes={votes}
      onAdjust={() => setMode(role === 'A' ? 'a' : 'b')}
      onRestart={handleRestart}
      onSubmitVotes={handleSubmitVotes}
      onResetVotes={handleResetVotes}
    />
  )
  if (mode === 'share') return (
    <main className="share-page">
      <div className="ticket">
        <div className="ticket-stub"><span className="brand-mark"><Icon name="duo" size={20} /></span><span>SESIÓN LISTA</span></div>
        <div className="ticket-main">
          <div className="success-check"><Icon name="check" size={30} /></div>
          <p className="step-kicker">Primera parte completa</p>
          <h1>Ahora pasale el turno</h1>
          <p>Tus respuestas quedan guardadas en la sesión y el enlace solo lleva su código. La otra persona no verá tus respuestas, solo el resultado.</p>
          <div className="link-box">
            <Icon name="link" />
            <span>{shareUrl}</span>
            <button onClick={copyLink} aria-label="Copiar enlace">{copied ? 'Copiado' : 'Copiar'}</button>
          </div>
          <button className="primary-button share-button" onClick={shareLink}>
            {copied ? 'Copiado' : navigator.share ? 'Compartir enlace' : 'Copiar enlace'}
            <Icon name={copied ? 'check' : navigator.share ? 'arrow' : 'link'} />
          </button>
          <p className="small-note">Cuando la otra persona termine, el resultado aparece acá solo.</p>
        </div>
      </div>
    </main>
  )

  return (
    <main className="home-page">
      <nav className="home-nav"><div className="brand-small"><span className="brand-mark"><Icon name="duo" size={20} /></span><span>Cineduo</span></div><span>2 personas · 1 película</span></nav>
      <section className="hero">
        <div className="hero-copy">
          <p className="step-kicker">Decidan sin discutir</p>
          <h1>Dos gustos.<br />Una buena película.</h1>
          <p>Cada persona elige en privado. Cruzamos sus preferencias y encontramos el plan de esta noche.</p>
          <button className="primary-button hero-button" onClick={() => setMode('a')}>Crear sesión<Icon name="arrow" /></button>
          <span className="privacy-note">Sin registro. Cada uno elige desde su celular.</span>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="film-strip film-one"><div /><div /><div /></div>
          <div className="film-strip film-two"><div /><div /><div /></div>
          <div className="match-circle"><span>Es un</span><strong>match</strong><Icon name="star" size={22} /></div>
        </div>
      </section>
      <section className="how-it-works">
        <div><span>1</span><h2>Vos elegís</h2><p>Géneros, años, puntaje y plataformas.</p></div>
        <div><span>2</span><h2>Pasás el enlace</h2><p>Tu selección sigue siendo privada.</p></div>
        <div><span>3</span><h2>Sale el plan</h2><p>Solo películas que funcionan para ambos.</p></div>
      </section>
    </main>
  )
}
