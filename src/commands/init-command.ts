import { initProject } from '#/init';
import { offerRepoLabels } from './labels-command.ts';

export const initCommand = async () => {
  const written = await initProject(process.cwd());
  for (const file of written) {
    console.log(`created  ${file}`);
  }
  console.log(
    'Add setup commands to .sandwright/config.json, write briefs, then run: sandwright run',
  );
  await offerRepoLabels(process.cwd());
  return 0;
};
