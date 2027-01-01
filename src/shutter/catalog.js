import bonsly from '../static/images/shutter-bonsly.png';
import dedenne from '../static/images/shutter-dedenne.png';
import pikachu from '../static/images/shutter-pikachu.png';
import raichu from '../static/images/shutter-raichu.png';
import sudowoodo from '../static/images/shutter-sudowoodo.png';

const fieldNoteTemplates = [
  (name) => `Caught ${name} just as the light changed.`,
  (name) => `One quiet frame before ${name} moved on.`,
  (name) => `I held my breath. ${name} held the pose.`,
  (name) => `I waited for ${name} to look my way. Worth it.`,
];

function generateFieldNote(id, name) {
  const seed = Array.from(id).reduce(
    (hash, character) => ((hash * 31) + character.charCodeAt(0)) % 9973,
    0,
  );
  const subject = name.length <= 36 ? name : 'the subject';
  return fieldNoteTemplates[seed % fieldNoteTemplates.length](subject);
}

export const starterCards = [
  {
    id: 'promo-a:26',
name: 'Pikachu',
set: 'Promo A',
number: '26',
image: pikachu,
    note: 'The flash went off twice. Only one of those was mine.',
  },
  {
    id: 'mythical-island:73',
name: 'Dedenne',
set: 'Mythical Island',
number: '73',
image: dedenne,
    note: 'Sat perfectly still until it heard a snack wrapper.',
  },
  {
    id: 'ruler-of-the-skies:232',
name: 'Raichu',
set: 'Ruler of the Skies',
number: '232',
image: raichu,
    note: 'A little overexposed. Comes with the territory.',
  },
  {
    id: 'triumphant-light:79',
name: 'Sudowoodo',
set: 'Triumphant Light',
number: '79',
image: sudowoodo,
    note: 'Tree detected. Tree blinked.',
  },
];

const bonslyPrinting = {
  id: 'pulsing-aura:168',
  name: 'Bonsly',
  set: 'Pulsing Aura',
  number: '168',
};

const untappedArtworkSets = new Map([
  ['dual-fusion', 'C1'],
]);
const api = 'https://api.tcgdex.net/v2/en';
const printingPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*:(?:0|[1-9][0-9]{0,5})$/;
let setsRequest;

function slug(value) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
.replace(/^-|-$/g, '');
}

function setSlug(value) {
  return slug(value).replace(/^promos-/, 'promo-');
}

function printingId(set, number) {
  return `${setSlug(set)}:${String(number).replace(/^0+(?=\d)/, '')}`;
}

function safeImage(value) {
  if (typeof value !== 'string') return '';
  return /^https:\/\/assets\.tcgdex\.net\/[a-z-]+\/tcgp\/[a-z0-9-]+\/[0-9]+(?:\/(?:low|high)\.webp)?$/i
    .test(value) ? value.replace(/(?:\/low|\/high)\.webp$/, '') : '';
}

export function parseUntapped(input) {
  const error = new Error('Paste a link to an individual card on pocket.untapped.gg.');
  let url;
  try {
    url = new URL(/^pocket\.untapped\.gg\//i.test(input) ? `https://${input}` : input);
  } catch {
    throw error;
  }
  if (url.origin !== 'https://pocket.untapped.gg' || url.username || url.password) throw error;
  const match = url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?cards\/([a-z0-9-]+)_([a-z0-9-]+)_([0-9]{1,6})\/?$/i);
  if (!match) throw error;
  const [, set, name, number] = match;
  return {
    id: printingId(set, number),
    set: setSlug(set),
    name: slug(name),
    number: number.replace(/^0+(?=\d)/, ''),
    url: `${url.origin}${url.pathname.replace(/\/$/, '')}`,
  };
}

export function normalizeCard(card) {
  if (!card || typeof card.id !== 'string' || !printingPattern.test(card.id)) return null;
  const starter = starterCards.find(({ id }) => id === card.id);
  if (starter) return starter;
  if (typeof card.name !== 'string' || !card.name.trim() || typeof card.set !== 'string'
    || !card.set.trim() || typeof card.number !== 'string'
    || printingId(card.set, card.number) !== card.id) return null;
  const name = card.name.trim().slice(0, 100);
  const catalogImage = safeImage(card.image);
  const bundledImage = card.id === bonslyPrinting.id
    && slug(card.name.trim()) === slug(bonslyPrinting.name) ? bonsly : '';
  let source = '';
  let untappedImage = '';
  if (card.source) {
    try {
      const link = parseUntapped(card.source);
      if (link.id === card.id) {
        source = link.url;
        const setCode = untappedArtworkSets.get(link.set);
        if (setCode && link.name === slug(card.name.trim())) {
          const collectorNumber = link.number.padStart(3, '0');
          untappedImage = `https://snapjson.untapped.gg/pocketjson/art/cards/${setCode}_${collectorNumber}.webp`;
        }
      }
    } catch {
      // Other URLs are never rendered as links.
    }
  }
  return {
    id: card.id,
    name,
    set: card.set.trim().slice(0, 100),
    number: card.number,
    image: bundledImage || untappedImage || (catalogImage ? `${catalogImage}/high.webp` : ''),
    source,
    note: generateFieldNote(card.id, name),
  };
}

async function request(path) {
  const response = await fetch(`${api}/${path}`);
  if (!response.ok) throw new Error('TCGdex could not complete the lookup. Try again in a moment.');
  return response.json();
}

function pocketSets() {
  if (!setsRequest) {
    setsRequest = request('series/tcgp').then(({ sets }) => sets).catch((error) => {
      setsRequest = undefined;
      throw error;
    });
  }
  return setsRequest;
}

function fromTCGdex(card, set, source = '') {
  return normalizeCard({
    id: printingId(set.name, card.localId),
    name: card.name,
    set: set.name,
    number: String(card.localId),
    image: card.image,
    source,
  });
}

export async function searchPocketCards(input) {
  const name = input.trim();
  if (name.length < 2) throw new Error('Enter at least two letters to search for a card.');

  const [sets, results] = await Promise.all([
    pocketSets(),
    request(`cards?${new URLSearchParams({ name })}`),
  ]);
  return results.flatMap((card) => {
    const set = sets.find(({ id }) => card.id === `${id}-${card.localId}`);
    const result = set && fromTCGdex(card, set);
    return result ? [result] : [];
  }).slice(0, 24);
}

function displayName(value) {
  return value.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export async function resolveUntapped(input) {
  const link = parseUntapped(input.trim());
  const starter = starterCards.find(({ id, name }) => id === link.id && slug(name) === link.name);
  if (starter) return starter;
  if (link.id === bonslyPrinting.id && link.name === slug(bonslyPrinting.name)) {
    return normalizeCard({ ...bonslyPrinting, source: link.url });
  }

  let set;
  let matchingCard;
  try {
    const sets = await pocketSets();
    set = sets.find(({ name }) => setSlug(name) === link.set);
    if (set) {
      const { cards } = await request(`sets/${encodeURIComponent(set.id)}`);
      matchingCard = cards.find(({ localId }) => printingId(set.name, localId) === link.id);
    }
  } catch {
    // The Untapped permalink still supplies the set and collector number.
  }
  if (matchingCard) {
    if (slug(matchingCard.name) !== link.name) {
      throw new Error('The card name and collector number in that link do not match TCGdex.');
    }
    return fromTCGdex(matchingCard, set, link.url);
  }

  return normalizeCard({
    id: link.id,
    name: displayName(link.name),
    set: set?.name || displayName(link.set),
    number: link.number,
    source: link.url,
  });
}
