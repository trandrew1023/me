import PropTypes from 'prop-types';
import React, { useState } from 'react';
import CardArtwork from './CardArtwork';
import { resolveUntapped, searchPocketCards } from './catalog';

export default function CardPicker({ deck, onSelect }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const search = async (event) => {
    event.preventDefault();
    const input = query.trim();
    setBusy(true);
    setStatus('');
    setResults([]);
    try {
      const matches = /^https?:|pocket\.untapped\.gg/i.test(input)
        ? [await resolveUntapped(input)]
        : await searchPocketCards(input);
      const found = matches.filter(Boolean);
      setResults(found);
      setStatus(found.length ? '' : 'No Pocket cards matched that search.');
    } catch (error) {
      setStatus(error.message || 'Card lookup failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form className="shutter-form" onSubmit={search}>
        <div className="shutter-form-row">
          <label htmlFor="shutter-card-search">
            Card name or Untapped card link
            <input
              id="shutter-card-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Pikachu or an Untapped link"
              maxLength={500}
              required
            />
          </label>
          <button type="submit" disabled={busy}>{busy ? 'Looking up…' : 'Look up'}</button>
        </div>
      </form>
      <div role="status">{status}</div>
      <div className="shutter-search-results">
        {results.map((card) => {
          const inDeck = deck.some(({ id }) => id === card.id);
          return (
            <article className="shutter-search-result" key={card.id}>
              <CardArtwork card={card} alt="" />
              <div>
                <strong>{card.name}</strong>
                <span>{`${card.set} #${card.number}`}</span>
                {card.source && (
                  <a href={card.source} target="_blank" rel="noreferrer">View on Untapped ↗</a>
                )}
                <button
                  type="button"
                  onClick={() => onSelect(card)}
                >
                  {inDeck ? 'Use this card' : 'Add to camera'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

CardPicker.propTypes = {
  deck: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string.isRequired })).isRequired,
  onSelect: PropTypes.func.isRequired,
};
