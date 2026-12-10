export const THEME_KEY = 'sandwright-theme';

export const THEMES = ['system', 'light', 'dark'] as const;

export type Theme = (typeof THEMES)[number];

export const isTheme = (value: unknown): value is Theme => THEMES.some((theme) => theme === value);

export const resolveTheme = (choice: Theme, prefersDark: boolean): 'light' | 'dark' => {
  if (choice === 'system') {
    return prefersDark ? 'dark' : 'light';
  }
  return choice;
};

// Runs in the head before first paint, so the page never flashes the wrong theme.
export const THEME_SCRIPT = `document.documentElement.classList.add('js');(function(){try{var c=localStorage.getItem('${THEME_KEY}');if(c!=='light'&&c!=='dark'){c='system'}var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var r=document.documentElement;r.dataset.choice=c;r.dataset.theme=c==='system'?(d?'dark':'light'):c}catch(e){}})()`;
