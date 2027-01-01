import PropTypes from 'prop-types';
import React, { useState } from 'react';
import CardArtwork from './CardArtwork';

export default function FlipPhoto({
  noteId, card, note, noteTitle, credit,
}) {
  const [flipped, setFlipped] = useState(false);
  const subject = credit ? `${card.name} by ${credit}` : card.name;
  const label = flipped ? `Flip back ${subject}` : `Flip ${subject}`;

  return (
    <button
      className="flip-photo"
      type="button"
      aria-label={label}
      aria-controls={noteId}
      aria-expanded={flipped}
      onClick={() => setFlipped((previous) => !previous)}
    >
      <span className="album-photo-window">
        <span className="album-photo-turn" data-flipped={flipped}>
          <span className="album-photo-front" aria-hidden={flipped}>
            <CardArtwork card={card} alt={`${card.name} card`} />
          </span>
          <span
            className="album-photo-back"
            id={noteId}
            aria-hidden={!flipped}
          >
            <strong>{noteTitle}</strong>
            <span>{note}</span>
          </span>
        </span>
      </span>
      <span className="album-photo-meta">
        <strong>{card.name}</strong>
        <span>{`${card.set} #${card.number}`}</span>
        {credit && <span>{`By ${credit}`}</span>}
        <span className="flip-photo-hint">{flipped ? 'Flip back' : 'Flip for note'}</span>
      </span>
    </button>
  );
}

FlipPhoto.propTypes = {
  noteId: PropTypes.string.isRequired,
  card: PropTypes.shape({
    name: PropTypes.string.isRequired,
    set: PropTypes.string.isRequired,
    number: PropTypes.string.isRequired,
    image: PropTypes.string,
  }).isRequired,
  note: PropTypes.string.isRequired,
  noteTitle: PropTypes.string,
  credit: PropTypes.string,
};

FlipPhoto.defaultProps = {
  noteTitle: 'Field note',
  credit: '',
};
