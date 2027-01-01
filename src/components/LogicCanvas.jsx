import React, { useRef, useState } from 'react';
import CardArtwork from '../shutter/CardArtwork';
import CardPicker from '../shutter/CardPicker';
import CommunityAlbum from '../shutter/CommunityAlbum';
import FlipPhoto from '../shutter/FlipPhoto';
import { starterCards } from '../shutter/catalog';

const panels = [
  { id: 'field-note', label: 'Field note' },
  { id: 'find-card', label: 'Find a card' },
  { id: 'album', label: 'Album' },
];

export default function LogicCanvas() {
  const [camera, setCamera] = useState({
    cardId: starterCards[0].id, focus: false, shutter: false, shots: 0,
  });
  const [deck, setDeck] = useState(starterCards);
  const [expiredLink] = useState(() => (
    new URLSearchParams(window.location.hash.slice(1)).get('error_code') === 'otp_expired'
  ));
  const [activePanel, setActivePanel] = useState(expiredLink ? 'album' : 'field-note');
  const [albumVisited, setAlbumVisited] = useState(expiredLink);
  const panelButtons = useRef({});
  const { focus, shutter, shots } = camera;
  const cardIndex = deck.findIndex(({ id }) => id === camera.cardId);
  const card = deck[cardIndex];
  const outputHigh = focus && shutter;

  const selectCard = (cardId) => {
    setCamera((previous) => ({ ...previous, cardId, focus: false, shutter: false }));
  };

  const toggleInput = (input) => {
    setCamera((previous) => {
      const next = { ...previous, [input]: !previous[input] };
      if (next.focus && next.shutter) next.shots += 1;
      return next;
    });
  };

  const changeCard = (step) => {
    selectCard(deck[(cardIndex + step + deck.length) % deck.length].id);
  };

  const showPanel = (id) => {
    setActivePanel(id);
    if (id === 'album') setAlbumVisited(true);
  };

  const pickCard = (printing) => {
    setDeck((previous) => {
      const existing = previous.find(({ id }) => id === printing.id);
      if (!existing) return [...previous, printing];
      if (!printing.image || existing.image === printing.image) return previous;
      return previous.map((entry) => (entry === existing ? printing : entry));
    });
    selectCard(printing.id);
    showPanel('field-note');
    panelButtons.current['field-note'].focus();
  };

  return (
    <div
      className="hero-visual"
      role="group"
      aria-labelledby="logic-title"
      aria-describedby="logic-help"
    >
      <div className="visual-top">
        <span id="logic-title">
          <i aria-hidden="true" />
          {' '}
          Shutter logic
        </span>
        <span>AND gate</span>
      </div>
      <div className="viewfinder" data-focused={focus}>
        <div className="viewfinder-card">
          <CardArtwork key={`${card.id}:${card.image}`} card={card} alt={`${card.name} card`} />
          <div className="viewfinder-target" aria-hidden="true" />
        </div>
        <span className="viewfinder-status" aria-hidden="true">
          {focus ? 'Focus locked' : 'Soft focus'}
        </span>
        {outputHigh && (
          <div className="viewfinder-flash" key={shots} aria-hidden="true" />
        )}
      </div>
      <div className="viewfinder-controls">
        <button type="button" onClick={() => changeCard(-1)}>Prev card</button>
        <span role="status">{`${card.name} · ${cardIndex + 1} of ${deck.length}`}</span>
        <button type="button" onClick={() => changeCard(1)}>Next card</button>
      </div>
      <div className="circuit">
        <div className="wire wire-a" data-high={focus} aria-hidden="true" />
        <div className="wire wire-b" data-high={shutter} aria-hidden="true" />
        <div className="wire wire-out" data-high={outputHigh} aria-hidden="true" />
        <button
          className="terminal terminal-a"
          type="button"
          aria-label="Focus"
          aria-pressed={focus}
          data-high={focus}
          data-label="Focus"
          onClick={() => toggleInput('focus')}
        >
          {Number(focus)}
        </button>
        <button
          className="terminal terminal-b"
          type="button"
          aria-label="Shutter"
          aria-pressed={shutter}
          data-high={shutter}
          data-label="Shutter"
          onClick={() => toggleInput('shutter')}
        >
          {Number(shutter)}
        </button>
        <div className="logic-gate" aria-hidden="true">&amp;</div>
        <div
          className="terminal terminal-out"
          data-high={outputHigh}
          data-label="Capture"
          aria-hidden="true"
        >
          {Number(outputHigh)}
        </div>
      </div>
      <div className="visual-bottom">
        <p id="logic-help">Turn on Focus and Shutter to take a photo.</p>
        <output aria-label="Gate result" aria-live="polite" aria-atomic="true" data-high={outputHigh}>
          <span>{outputHigh ? `Photo ${shots} captured` : 'Capture off'}</span>
          <span>{`${Number(focus)} AND ${Number(shutter)} = ${Number(outputHigh)}`}</span>
        </output>
        <section className="shutter-panel" aria-label="Cards and notes">
          <div className="shutter-panel-nav" role="group" aria-label="Cards and notes views">
            {panels.map(({ id, label }) => (
              <button
                key={id}
                ref={(button) => { panelButtons.current[id] = button; }}
                type="button"
                aria-controls={`shutter-${id}`}
                aria-pressed={activePanel === id}
                onClick={() => showPanel(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div
            id="shutter-field-note"
            className="shutter-panel-content"
            hidden={activePanel !== 'field-note'}
          >
            {outputHigh ? (
              <FlipPhoto key={shots} noteId="shutter-captured-note" card={card} note={card.note} />
            ) : <p>Take a photo to reveal its field note.</p>}
            <button
              type="button"
              onClick={() => {
                showPanel('album');
                panelButtons.current.album.focus();
              }}
            >
              Write your own note
            </button>
          </div>
          <div
            id="shutter-find-card"
            className="shutter-panel-content"
            hidden={activePanel !== 'find-card'}
          >
            <CardPicker deck={deck} onSelect={pickCard} />
          </div>
          <div
            id="shutter-album"
            className="shutter-panel-content"
            hidden={activePanel !== 'album'}
          >
            {albumVisited && <CommunityAlbum card={card} expiredLink={expiredLink} />}
          </div>
        </section>
      </div>
    </div>
  );
}
