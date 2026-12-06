// Entry for the session page. Order matters: theme first (shaders mount in it), then stage, sections, prompt.
import type { Boot } from './state';
import { initThemes } from './themes';
import { initStage } from './stage';
import { initSections } from './sections';
import { initPrompt } from './prompt';

const boot = JSON.parse(document.getElementById('boot')!.textContent!) as Boot;
if (boot.notFound) boot.notFound = location.pathname;

initThemes(boot);
initStage(boot);
initSections(boot);
initPrompt(boot);
