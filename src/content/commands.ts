// The command registry. Scroll order, routes, the menu, /help, llms.txt and the MCP tools are derived from this.
// Add a command here (plus its content and stage) and nothing in the session logic changes.

export interface Command {
  name: string;          // without the slash
  description: string;   // shown in the menu and /help
  listed: boolean;       // false = easter egg, never shown anywhere
  section: boolean;      // true = a scroll section with its own page(s) and URL
}

export const commands: Command[] = [
  { name: 'whoami', description: 'who i am', listed: true, section: true },
  { name: 'experience', description: 'where i have worked', listed: true, section: true },
  { name: 'contact', description: 'build something together', listed: true, section: true },
  { name: 'theme', description: 'change the colours', listed: true, section: false },
  { name: 'help', description: 'this list', listed: false, section: false },   // still works, just not in the menu
  { name: 'clear', description: 'clear the screen', listed: true, section: false },
  { name: 'fall', description: '', listed: false, section: false },
  { name: 'gravity', description: '', listed: false, section: false },
  { name: 'explode', description: '', listed: false, section: false },
  { name: '3d', description: '', listed: false, section: false },
  { name: 'github', description: '', listed: false, section: false },   // alias: jumps to /contact, where the commit city lives
];

export const listed = commands.filter((c) => c.listed);
export const sections = commands.filter((c) => c.section).map((c) => c.name);
