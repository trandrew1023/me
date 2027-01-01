import PropTypes from 'prop-types';
import React, { useState } from 'react';

export default function CardArtwork({ card, alt }) {
  const [failed, setFailed] = useState(false);
  if (card.image && !failed) {
    return <img src={card.image} alt={alt} onError={() => setFailed(true)} />;
  }

  return (
    <span
      className="shutter-card-placeholder"
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={!alt}
    >
      <strong>{card.name}</strong>
      <span>{`${card.set} #${card.number}`}</span>
    </span>
  );
}

CardArtwork.propTypes = {
  card: PropTypes.shape({
    image: PropTypes.string,
    name: PropTypes.string.isRequired,
    set: PropTypes.string.isRequired,
    number: PropTypes.string.isRequired,
  }).isRequired,
  alt: PropTypes.string.isRequired,
};
