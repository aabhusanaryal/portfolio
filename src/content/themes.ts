// The ten themes from the approved board, verbatim. Default: dusk.
export interface Theme { bg: string; panel: string; ink: string; text: string; muted: string; line: string; accent: string; hot: string; pal: string[] }

export const defaultTheme = 'dusk';

export const themes: Record<string, Theme> = {
    dusk:      { bg: '#0D0B16', panel: '#17121F', ink: '#F4EFE6', text: '#CFC6DA', muted: '#8A7F9C', line: '#2A2238', accent: '#FFD9B8', hot: '#FFFFFF', pal: ['#2B2350', '#5B3F9E', '#C2508E', '#FF7A59', '#FFD9B8'] },
    sodium:    { bg: '#0A0603', panel: '#160E07', ink: '#FFF1C2', text: '#E6D3A8', muted: '#A08660', line: '#2A1A0C', accent: '#FFC23D', hot: '#FFFFFF', pal: ['#3A1204', '#9C2F00', '#FF7A00', '#FFC23D', '#FFF1C2'] },
    seaglass:  { bg: '#061A1C', panel: '#0B2426', ink: '#F4FBEF', text: '#CFE6DD', muted: '#7FA6A0', line: '#1F4A4A', accent: '#B8F0C8', hot: '#FFFFFF', pal: ['#0F4A4A', '#1F8A8A', '#4FD1B0', '#B8F0C8', '#F4FBEF'] },
    aurora:    { bg: '#05070C', panel: '#0C111C', ink: '#D9E8FF', text: '#B9C6DE', muted: '#7A86A0', line: '#26304A', accent: '#2EE59D', hot: '#FFFFFF', pal: ['#14324A', '#2EE59D', '#22C3E6', '#5B7CFF', '#B05BFF'] },
    phosphor:  { bg: '#14110A', panel: '#1E1A10', ink: '#FFE7A0', text: '#E8C266', muted: '#9C7A3A', line: '#3A2E10', accent: '#FFB000', hot: '#FFFFFF', pal: ['#4A3300', '#B07A00', '#FFB000', '#FFE7A0'] },
    heat:      { bg: '#141312', panel: '#1E1C1A', ink: '#F4EFE6', text: '#D6D0C6', muted: '#8F877D', line: '#2E2B28', accent: '#7B5CFF', hot: '#FFFFFF', pal: ['#2E2848', '#7B5CFF', '#C9B8FF', '#FFFFFF'] },
    signal:    { bg: '#0F0F0F', panel: '#181818', ink: '#F4EFE6', text: '#D0CCC6', muted: '#8A8A8A', line: '#2A2A2A', accent: '#FF4422', hot: '#FFFFFF', pal: ['#5A2015', '#FF4422', '#FFB8A8'] },
    blueprint: { bg: '#0E2C6E', panel: '#13377F', ink: '#FFFFFF', text: '#E6EDFA', muted: '#9FB2DA', line: '#3D5A99', accent: '#E6EDFA', hot: '#FFD24A', pal: ['#2A4A8F', '#7F9AD6', '#E6EDFA'] },
    lime:      { bg: '#1B1D1B', panel: '#242724', ink: '#F2FFD0', text: '#D6DEC4', muted: '#8C9A70', line: '#343A2C', accent: '#C8F23A', hot: '#FFFFFF', pal: ['#3A4526', '#8FB02A', '#C8F23A', '#F2FFD0'] },
    bone:      { bg: '#ECE8DD', panel: '#E2DDCF', ink: '#141414', text: '#2A2824', muted: '#6E695E', line: '#CFC9BA', accent: '#141414', hot: '#FF4422', pal: ['#B9B3A5', '#6E695E', '#141414'] }
};

export const themeNames = Object.keys(themes);

/** CSS custom properties for a theme. --warm is the second-to-last palette colour (the prompt caret). */
export function themeVars(t: Theme): Record<string, string> {
  return {
    '--bg': t.bg, '--panel': t.panel, '--ink': t.ink, '--text': t.text, '--muted': t.muted,
    '--line': t.line, '--accent': t.accent, '--warm': t.pal[Math.max(0, t.pal.length - 2)],
  };
}
