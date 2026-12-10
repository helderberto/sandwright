import { Factory } from './factory';
import { GitGraph } from './git-graph';
import { Hero } from './hero';
import { Install } from './install';
import { Walls } from './walls';

export function HomeMain() {
  return (
    <main id="main">
      <Hero />
      <GitGraph />
      <Walls />
      <Factory />
      <Install />
    </main>
  );
}
