import { Footer } from './footer';
import { Hero } from './hero';
import { Nav } from './nav';
import { How, Sandbox, Statement } from './sections-flow';
import { Install, Setup } from './sections-setup';
import { Dashboard, Review } from './sections-watch';

export function Page() {
  return (
    <>
      <Nav />
      <main id="top">
        <Hero />
        <How />
        <Statement />
        <Sandbox />
        <Dashboard />
        <Review />
        <Setup />
        <Install />
      </main>
      <Footer />
      <nav className="actionbar" aria-label="Quick actions">
        <a className="btn btn--primary" href="#install">
          Install sandwright
        </a>
      </nav>
    </>
  );
}
