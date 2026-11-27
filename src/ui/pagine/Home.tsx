import { Link } from 'react-router-dom';
import { contenuti } from '../../contenuti';

export function Home() {
  const daVer = contenuti.datiTecnici.filter((d) => d.dato.affidabilita === 'da_verificare').length;
  return (
    <main className="pagina">
      <header className="home-testa">
        <h1>Officina Fiesta</h1>
        <p className="smorzato">Ford Fiesta 2010 · 1.25 Duratec 82 CV · benzina + GPL · 260.000 km</p>
      </header>
      {/* immagine ricavata dal modello 3D del simulatore, con la configurazione dell'auto dell'utente */}
      <img
        className="auto-fiesta"
        src={`${import.meta.env.BASE_URL}immagini/fiesta-home.webp`}
        width={1223}
        height={802}
        alt="La tua Ford Fiesta: 5 porte, grigio argento, cerchi in acciaio"
      />
      <div className="scelte">
        <Link to="/simulatore" className="scelta scelta-principale">
          <strong>Officina 3D</strong>
          <span>Entra nel capannone con la tua Fiesta: esplorala pezzo per pezzo, sali alla guida e fai un giro in pista.</span>
        </Link>
        <Link to="/atlante" className="scelta">
          <strong>Atlante</strong>
          <span>Come è fatta l'auto: sistemi, componenti, cosa si rompe.</span>
        </Link>
        <Link to="/diagnosi" className="scelta">
          <strong>Diagnosi</strong>
          <span>Il gioco: un cliente racconta un sintomo, tu trovi il guasto spendendo poco.</span>
        </Link>
        <Link to="/officina" className="scelta">
          <strong>Schede delle procedure</strong>
          <span>Le procedure passo per passo, con coppie, fonti e quiz dei passaggi.</span>
        </Link>
      </div>
      <p className="piccolo smorzato">
        Ogni dato tecnico ha accanto la fonte e quanto è affidabile. {daVer} valori sono ancora{' '}
        <Link to="/da-verificare">da verificare sul manuale d'officina</Link>.
      </p>
    </main>
  );
}
