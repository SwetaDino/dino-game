import cyrillic from './fonts/shantell-sans-cyrillic-800-normal.woff2';
import latin from './fonts/shantell-sans-latin-800-normal.woff2';

// Pictures of texts are drawn once, so the font has to be there before the first scene
export async function loadFont(): Promise<void> {
  const files: [string, string][] = [
    [latin, 'U+0000-02FF, U+2000-206F, U+20AC'],
    [cyrillic, 'U+0301, U+0400-045F, U+0490-0491, U+2116'],
  ];
  const loading = files.map(async ([url, unicodeRange]) => {
    const face = await new FontFace('Dino Sans', `url(${url})`, { weight: '100 900', unicodeRange }).load();
    document.fonts.add(face);
  });
  // The game also starts without it
  await Promise.race([Promise.allSettled(loading), new Promise((done) => setTimeout(done, 3000))]);
}
