import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { errori } from '../contenuti';
import { Home } from './pagine/Home';
import { Atlante, SistemaPagina } from './pagine/Atlante';
import { DiagnosiElenco, PartitaPagina } from './pagine/Diagnosi';
import { OfficinaElenco, ProceduraPagina } from './pagine/Officina';
import { Altro, DaVerificare, DatiTecnici, Fonti, Glossario } from './pagine/Altro';
import { Simulatore } from './pagine/Simulatore';

function InCima() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Barra() {
  const { pathname } = useLocation();
  if (pathname === '/simulatore') return null;
  return (
    <nav className="barra" aria-label="Sezioni">
      <NavLink to="/" end><span aria-hidden>⌂</span>Home</NavLink>
      <NavLink to="/simulatore"><span aria-hidden>▣</span>Officina 3D</NavLink>
      <NavLink to="/diagnosi"><span aria-hidden>?</span>Diagnosi</NavLink>
      <NavLink to="/atlante"><span aria-hidden>◎</span>Atlante</NavLink>
      <NavLink to="/altro"><span aria-hidden>≡</span>Altro</NavLink>
    </nav>
  );
}

function ErroriContenuti() {
  return (
    <main className="pagina">
      <h1>Contenuti non validi</h1>
      <p>Alcuni file in <code>content/</code> non rispettano lo schema. Esegui <code>npm run validate</code> per i dettagli.</p>
      <ul className="errori">{errori.map((e, i) => <li key={i}>{e}</li>)}</ul>
    </main>
  );
}

export function App() {
  if (errori.length) return <ErroriContenuti />;
  return (
    <HashRouter>
      <InCima />
      <div className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/atlante" element={<Atlante />} />
          <Route path="/atlante/:id" element={<SistemaPagina />} />
          <Route path="/diagnosi" element={<DiagnosiElenco />} />
          <Route path="/diagnosi/:id" element={<PartitaPagina />} />
          <Route path="/officina" element={<OfficinaElenco />} />
          <Route path="/officina/:id" element={<ProceduraPagina />} />
          <Route path="/simulatore" element={<Simulatore />} />
          <Route path="/altro" element={<Altro />} />
          <Route path="/dati" element={<DatiTecnici />} />
          <Route path="/da-verificare" element={<DaVerificare />} />
          <Route path="/fonti" element={<Fonti />} />
          <Route path="/glossario" element={<Glossario />} />
          <Route path="*" element={<Home />} />
        </Routes>
        <Barra />
      </div>
    </HashRouter>
  );
}
