export const STUDIO_BANNER_ASSET =
  '/assets/aistudio/file_000000008ac4821093d9437d17f5c59b_9fb35355.png';
export const STUDIO_EMBLEM_ASSET =
  '/assets/aistudio/file_00000000a494821092e9ebf7cc05556c_6a46db4f.png';
export const URBANVERSE_LOGO_ASSET =
  '/assets/aistudio/file_00000000f2cc82109ad0b1a85dca2ecf_69365056.png';

// Official 4-Screen Reference Visual Assets
export const LOADING_SCREEN_ART =
  '/assets/aistudio/file_00000000f0f8821081933d3696da62e8_02b59586.png';
export const MAIN_MENU_ART =
  '/assets/aistudio/file_00000000db548210bdf6df30c8b6dc0e_17a0a244.png';
export const INGAME_REFERENCE_ART =
  '/assets/aistudio/file_000000006f8082109b0da441383a2cff_1f482b33.png';
export const WORLD_MAP_ART =
  '/assets/aistudio/file_0000000039208210ac9238d0de1d8372_0bf2747c.png';

export type IntroScenePhase =
  | 'studio_banner'
  | 'studio_emblem'
  | 'world_flyover'
  | 'urbanverse_reveal';

export function getIntroScenePhase(progress: number): IntroScenePhase {
  if (progress < 24) return 'studio_banner';
  if (progress < 46) return 'studio_emblem';
  if (progress < 72) return 'world_flyover';
  return 'urbanverse_reveal';
}
