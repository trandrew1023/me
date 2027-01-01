import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import bonslyArtwork from './static/images/shutter-bonsly.png';

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  Element.prototype.scrollIntoView = jest.fn();
});

afterEach(() => {
  delete Element.prototype.scrollIntoView;
});

test('renders the portfolio sections together with direct navigation links', () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: /Andrew.*Tran/ })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Photography' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Résumé' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '#projects');
  expect(screen.getByRole('link', { name: 'Résumé' })).toHaveAttribute('href', '#resume');
  expect(screen.getByRole('link', { name: 'Photography' })).toHaveAttribute('href', '#photography');
});

test('opens the inline project details from a legacy project URL', () => {
  window.history.replaceState(null, '', '#/project/281%2B%2B');
  render(<App />);

  expect(window.location.hash).toBe('#project-0');
  expect(screen.getByLabelText('Details for 281++').closest('details')).toHaveAttribute('open');
});

const pikachuNote = 'The flash went off twice. Only one of those was mine.';

test('takes one photo each time both camera inputs go high', () => {
  render(<App />);
  const focus = screen.getByRole('button', { name: 'Focus' });
  const shutter = screen.getByRole('button', { name: 'Shutter' });
  const result = screen.getByLabelText('Gate result');

  expect(result).toHaveTextContent('0 AND 0 = 0');
  expect(screen.queryByText(pikachuNote)).not.toBeInTheDocument();

  userEvent.click(focus);
  expect(focus).toHaveAttribute('aria-pressed', 'true');
  expect(result).toHaveTextContent('1 AND 0 = 0');
  expect(screen.queryByText(pikachuNote)).not.toBeInTheDocument();

  userEvent.click(shutter);
  expect(result).toHaveTextContent('1 AND 1 = 1');
  expect(result).toHaveTextContent('Photo 1 captured');
  expect(screen.getByRole('button', { name: 'Flip Pikachu' })).toBeInTheDocument();

  userEvent.click(focus);
  expect(result).toHaveTextContent('0 AND 1 = 0');
  expect(screen.queryByText(pikachuNote)).not.toBeInTheDocument();

  userEvent.click(focus);
  expect(result).toHaveTextContent('Photo 2 captured');
});

test('flips the captured photo to reveal its note and resets on the next capture', () => {
  render(<App />);
  userEvent.click(screen.getByRole('button', { name: 'Focus' }));
  userEvent.click(screen.getByRole('button', { name: 'Shutter' }));

  const photo = screen.getByRole('button', { name: 'Flip Pikachu' });
  const back = screen.getByText(pikachuNote).closest('.album-photo-back');
  expect(back).toHaveAttribute('aria-hidden', 'true');
  userEvent.click(photo);
  expect(photo).toHaveAccessibleName('Flip back Pikachu');
  expect(back).toHaveAttribute('aria-hidden', 'false');
  userEvent.click(photo);
  expect(back).toHaveAttribute('aria-hidden', 'true');
  userEvent.click(photo);
  expect(screen.getAllByText('Album', { exact: true })).toHaveLength(1);
  expect(screen.queryByText('Photo album')).not.toBeInTheDocument();
  expect(localStorage.getItem('shutter-album-v2:guest')).toBeNull();

  userEvent.click(screen.getByRole('button', { name: 'Shutter' }));
  expect(screen.queryByText(pikachuNote)).not.toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Shutter' }));
  expect(screen.getByRole('button', { name: 'Flip Pikachu' })).toHaveAttribute('aria-expanded', 'false');
});

test('cycles cards in both directions and resets the gate when switching', () => {
  render(<App />);
  const focus = screen.getByRole('button', { name: 'Focus' });
  const shutter = screen.getByRole('button', { name: 'Shutter' });
  const next = screen.getByRole('button', { name: 'Next card' });
  const previous = screen.getByRole('button', { name: 'Prev card' });
  const result = screen.getByLabelText('Gate result');

  expect(screen.getByRole('img', { name: 'Pikachu card' })).toBeInTheDocument();
  userEvent.click(focus);
  userEvent.click(shutter);
  userEvent.click(next);
  expect(result).toHaveTextContent('0 AND 0 = 0');
  expect(screen.getByRole('img', { name: 'Dedenne card' })).toBeInTheDocument();
  expect(screen.queryByText(pikachuNote)).not.toBeInTheDocument();

  userEvent.click(next);
  expect(screen.getByRole('img', { name: 'Raichu card' })).toBeInTheDocument();
  userEvent.click(next);
  expect(screen.getByRole('img', { name: 'Sudowoodo card' })).toBeInTheDocument();
  userEvent.click(next);
  expect(screen.getByRole('img', { name: 'Pikachu card' })).toBeInTheDocument();
  userEvent.click(previous);
  expect(screen.getByRole('img', { name: 'Sudowoodo card' })).toBeInTheDocument();
  userEvent.click(previous);
  expect(screen.getByRole('img', { name: 'Raichu card' })).toBeInTheDocument();
  expect(screen.queryByText(pikachuNote)).not.toBeInTheDocument();
});

test('shows all résumé milestones in a scrollable list that can expand and collapse', () => {
  render(<App />);
  const timeline = within(screen.getByRole('region', { name: 'Timeline', exact: true }));
  const milestones = timeline.getByRole('region', { name: 'Timeline milestones' });
  const toggle = timeline.getByRole('button', { name: 'Expand timeline' });
  const entries = within(milestones).getAllByRole('listitem');

  expect(entries).toHaveLength(11);
  expect(entries[0]).toHaveTextContent('November 2026');
  expect(entries[10]).toHaveTextContent('August 2015');
  expect(milestones).toHaveAttribute('tabindex', '0');
  expect(toggle).toHaveAttribute('aria-expanded', 'false');

  userEvent.click(toggle);
  expect(toggle).toHaveAccessibleName('Collapse timeline');
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(milestones).toHaveAttribute('data-expanded', 'true');

  userEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(milestones).toHaveAttribute('data-expanded', 'false');
});

test.each(['#creative', '#/portfolio'])('redirects %s to Photography', (fragment) => {
  window.history.replaceState(null, '', fragment);
  render(<App />);

  expect(window.location.hash).toBe('#photography');
});

test('an Untapped link and a TCGdex search select the same camera printing', async () => {
  const originalFetch = global.fetch;
  const set = { id: 'A2a', name: 'Triumphant Light' };
  const card = {
    id: 'A2a-036',
    localId: '036',
    name: 'Sudowoodo',
    image: 'https://assets.tcgdex.net/en/tcgp/A2a/036',
  };
  global.fetch = jest.fn(async (url) => ({
    ok: true,
    json: async () => {
      if (url.endsWith('/series/tcgp')) return { sets: [set] };
      if (url.endsWith('/sets/A2a')) return { cards: [card] };
      return [card, { ...card, id: 'swsh1-036' }];
    },
  }));
  try {
    render(<App />);
    const findCard = screen.getByRole('button', { name: 'Find a card' });
    userEvent.click(findCard);
    const query = screen.getByLabelText('Card name or Untapped card link');
    userEvent.type(query, 'https://pocket.untapped.gg/en/cards/triumphant-light_sudowoodo_36');
    userEvent.click(screen.getByRole('button', { name: 'Look up' }));
    userEvent.click(await screen.findByRole('button', { name: 'Add to camera' }));
    expect(screen.getByText('Sudowoodo · 5 of 5')).toBeInTheDocument();
    userEvent.click(screen.getByRole('button', { name: 'Focus' }));
    userEvent.click(screen.getByRole('button', { name: 'Shutter' }));

    userEvent.click(findCard);
    userEvent.clear(query);
    userEvent.type(query, 'Sudowoodo');
    userEvent.click(screen.getByRole('button', { name: 'Look up' }));
    userEvent.click(await screen.findByRole('button', { name: 'Use this card' }));
    expect(screen.getByText('Sudowoodo · 5 of 5')).toBeInTheDocument();
  } finally {
    global.fetch = originalFetch;
  }
});

test('loads the supplied Bonsly artwork when an Untapped link is pasted', async () => {
  render(<App />);
  expect(screen.getByText('Pikachu · 1 of 4')).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'Find a card' }));
  userEvent.type(
    screen.getByLabelText('Card name or Untapped card link'),
    'https://pocket.untapped.gg/en/cards/pulsing-aura_bonsly_168',
  );
  userEvent.click(screen.getByRole('button', { name: 'Look up' }));
  userEvent.click(await screen.findByRole('button', { name: 'Add to camera' }));
  expect(screen.getByRole('img', { name: 'Bonsly card' })).toHaveAttribute('src', bonslyArtwork);
});

test('loads the Untapped artwork for Dual Fusion #18 when TCGdex lacks the set', async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockRejectedValue(new Error('TCGdex unavailable'));

  try {
    render(<App />);
    userEvent.click(screen.getByRole('button', { name: 'Find a card' }));
    userEvent.type(
      screen.getByLabelText('Card name or Untapped card link'),
      'https://pocket.untapped.gg/en/cards/dual-fusion_charizard_18',
    );
    userEvent.click(screen.getByRole('button', { name: 'Look up' }));
    userEvent.click(await screen.findByRole('button', { name: 'Add to camera' }));
    expect(screen.getByRole('img', { name: 'Charizard card' })).toHaveAttribute(
      'src',
      'https://snapjson.untapped.gg/pocketjson/art/cards/C1_018.webp',
    );
    userEvent.click(screen.getByRole('button', { name: 'Focus' }));
    userEvent.click(screen.getByRole('button', { name: 'Shutter' }));
    const panel = screen.getByRole('region', { name: 'Cards and notes' });
    const photo = within(panel).getByRole('button', { name: 'Flip Charizard' });
    userEvent.click(photo);
    expect(within(photo).getByText(/Charizard.+[.!]$/).closest('.album-photo-back'))
      .toHaveAttribute('aria-hidden', 'false');
  } finally {
    global.fetch = originalFetch;
  }
});

test('switches between the field note, card search, and note submission in one panel', () => {
  render(<App />);
  const panel = within(screen.getByRole('region', { name: 'Cards and notes' }));
  const fieldNote = panel.getByRole('button', { name: 'Field note', exact: true });
  const findCard = panel.getByRole('button', { name: 'Find a card' });
  const album = panel.getByRole('button', { name: 'Album' });

  expect(fieldNote).toHaveAttribute('aria-pressed', 'true');
  userEvent.click(findCard);
  expect(panel.getByRole('textbox', { name: 'Card name or Untapped card link' })).toBeVisible();

  userEvent.click(fieldNote);
  userEvent.click(panel.getByRole('button', { name: 'Write your own note' }));
  expect(album).toHaveFocus();
  expect(album).toHaveAttribute('aria-pressed', 'true');
  expect(panel.queryByRole('textbox', { name: 'Card name or Untapped card link' }))
    .not.toBeInTheDocument();
});
