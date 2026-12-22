// Entry of the single-file GitHub Pages build (../vite.config.ts): the normal
// app without a server. The dashboard's data is inside the page; api/ calls
// go to the mockup (mock-api.ts).
import { mountGuide } from './guide.ts';
import { mockFetch, mockImage } from './mock-api.ts';
import { mockOn, sampleProfile } from './session.ts';
import { say } from './texts.ts';

const network = globalThis.fetch.bind(globalThis);
globalThis.fetch = async (input, init) => {
  if (input === './data/lie-language.json') return new Response(document.getElementById('lie-language')!.textContent, { headers: { 'content-type': 'application/json' } });
  if (typeof input === 'string' && input.startsWith('./api/')) return mockFetch(input.slice(6), init);
  return network(input, init);
};
// Used by the changes in ../vite.config.ts.
Object.assign(globalThis, { __mockImage: mockImage, __storyNote: () => say('storyNote'), __mockProfile: sampleProfile, __mockText: (v: string) => (mockOn() ? v : '') });

mountGuide();
// Loaded after the lines above have run.
void import('../../src/main.tsx');
