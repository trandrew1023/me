import PropTypes from 'prop-types';
import React, { useEffect, useState } from 'react';
import AlbumSignIn from './AlbumSignIn';
import CardArtwork from './CardArtwork';
import { normalizeCard } from './catalog';
import supabase from './supabase';

const pageSize = 12;

function albumNote(entry, card) {
  return entry.hidden_message?.trim() || card?.note;
}

async function communityRequest(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (!error) return data;
  if (error.code === '22023') throw new Error(error.message);
  if (error.code === 'PGRST202') throw new Error('The album has not been set up on this project yet.');
  throw new Error('The album could not complete that request. Try again.');
}

async function listEntries(lastEntry) {
  const rows = await communityRequest('list_shutter_community', lastEntry && {
    p_before_time: lastEntry.approved_at,
    p_before_id: lastEntry.id,
  });
  return {
    entries: rows.slice(0, pageSize),
    more: rows.length > pageSize,
  };
}

function CommunityPhoto({ entry }) {
  const [flipped, setFlipped] = useState(false);
  const card = normalizeCard(entry.card);
  if (!card) return null;

  return (
    <button
      className="flip-photo community-photo"
      type="button"
      aria-label={`${flipped ? 'Flip back' : 'Flip'} ${card.name} by ${entry.display_name}`}
      aria-controls={`community-note-${entry.id}`}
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
            id={`community-note-${entry.id}`}
            aria-hidden={!flipped}
          >
            <strong>{entry.hidden_message?.trim() ? entry.display_name : 'Field note'}</strong>
            <span>{albumNote(entry, card)}</span>
          </span>
        </span>
      </span>
      <span className="album-photo-meta">
        <strong>{card.name}</strong>
        <span>{`${card.set} #${card.number}`}</span>
        <span className="community-credit">{`By ${entry.display_name}`}</span>
        <span className="flip-photo-hint">{flipped ? 'Flip back' : 'Flip photo'}</span>
      </span>
    </button>
  );
}

CommunityPhoto.propTypes = {
  entry: PropTypes.shape({
    id: PropTypes.string.isRequired,
    card: PropTypes.shape({ id: PropTypes.string.isRequired }).isRequired,
    display_name: PropTypes.string.isRequired,
    hidden_message: PropTypes.string.isRequired,
  }).isRequired,
};

const submissionLabels = {
  pending: 'Your favorite is awaiting approval.',
  approved: 'Your favorite is live in the album.',
  rejected: 'Your last submission was declined. You can submit an update.',
};

function AlbumContents({ signedIn, expiredLink, card }) {
  const [page, setPage] = useState({ entries: [], more: false });
  const [submission, setSubmission] = useState(null);
  const [queue, setQueue] = useState(null);
  const [displayName, setDisplayName] = useState('');
  const [noteDraft, setNoteDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [feedError, setFeedError] = useState('');
  const [accountError, setAccountError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const reload = () => setRevision((previous) => previous + 1);
  const savedNote = submission?.card?.id === card.id ? submission.hidden_message : '';
  const message = noteDraft?.cardId === card.id ? noteDraft.text : (savedNote || '');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFeedError('');
    listEntries().then((result) => {
      if (active) setPage(result);
    }).catch((error) => {
      if (active) setFeedError(error.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    if (!signedIn) return undefined;
    let active = true;
    setAccountError('');
    Promise.all([
      communityRequest('get_shutter_community_submission'),
      communityRequest('get_shutter_community_queue'),
    ]).then(([ownSubmission, pending]) => {
      if (!active) return;
      setSubmission(ownSubmission);
      setQueue(pending);
      setDisplayName((current) => current || ownSubmission?.display_name || '');
    }).catch((error) => {
      if (active) setAccountError(error.message);
    });
    return () => { active = false; };
  }, [signedIn, revision]);

  const loadMore = async () => {
    const last = page.entries[page.entries.length - 1];
    setLoading(true);
    setFeedError('');
    try {
      const result = await listEntries(last);
      setPage((previous) => (
        previous.entries[previous.entries.length - 1] === last
          ? { entries: [...previous.entries, ...result.entries], more: result.more }
          : previous
      ));
    } catch (error) {
      setFeedError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const submitFavorite = async (event) => {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      await communityRequest('submit_shutter_community', {
        p_card: {
          id: card.id,
          name: card.name,
          set: card.set,
          number: card.number,
          image: card.image || '',
          source: card.source || '',
        },
        p_display_name: displayName.trim(),
        p_hidden_message: message.trim(),
      });
      setSubmission({ card, status: 'pending', hidden_message: message.trim() });
      setNotice('Submitted for review.');
      reload();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  };

  const review = async (id, approve) => {
    setBusy(true);
    setNotice('');
    try {
      await communityRequest('review_shutter_community', {
        p_submission_id: id,
        p_approve: approve,
      });
      setQueue((previous) => previous.filter((entry) => entry.id !== id));
      setNotice(approve ? 'Approved and published.' : 'Submission declined.');
    } catch (error) {
      setNotice(error.message);
    } finally {
      reload();
      setBusy(false);
    }
  };

  return (
    <>
      <AlbumSignIn signedIn={signedIn} expiredLink={expiredLink} />
      {signedIn && (
        <form className="community-form shutter-form" onSubmit={submitFavorite}>
          <h3>Submit your favorite card</h3>
          <p>{`Selected card · ${card.name} · ${card.set} #${card.number}`}</p>
          <label htmlFor="community-display-name">
            Public display name
            <input
              id="community-display-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              minLength={2}
              maxLength={32}
              required
            />
          </label>
          <label htmlFor="community-hidden-message">
            Your hidden note (optional)
            <textarea
              id="community-hidden-message"
              value={message}
              onChange={(event) => setNoteDraft({ cardId: card.id, text: event.target.value })}
              aria-describedby="community-default-note"
              maxLength={160}
              rows={3}
            />
          </label>
          <p id="community-default-note">
            {`Leave blank to use the field note: “${card.note}”`}
          </p>
          <p>Your email stays private. Your display name and note appear after approval.</p>
          <button type="submit" disabled={busy}>Submit for approval</button>
          {submission && <p>{submissionLabels[submission.status]}</p>}
        </form>
      )}

      <div className="community-heading">
        <h3>Approved cards</h3>
        <button type="button" onClick={reload} disabled={loading || busy}>Refresh</button>
      </div>
      {page.entries.map((entry) => <CommunityPhoto key={entry.id} entry={entry} />)}
      {!loading && !feedError && !page.entries.length && <p>No approved cards yet.</p>}
      <p role="status">{feedError || (loading && 'Loading cards…')}</p>
      {page.more && <button type="button" onClick={loadMore} disabled={loading}>Load more cards</button>}

      {queue && (
        <section className="community-review" aria-label="Community review queue">
          <h3>Review submissions</h3>
          {!queue.length && <p>No pending submissions.</p>}
          {queue.map((entry) => (
            <article className="community-review-entry" key={entry.id}>
              <strong>{`${entry.display_name} · ${entry.card.name}`}</strong>
              <p>{`${entry.card.set} #${entry.card.number}`}</p>
              <p>{albumNote(entry, normalizeCard(entry.card))}</p>
              <div className="shutter-actions">
                <button type="button" onClick={() => review(entry.id, true)} disabled={busy}>Approve</button>
                <button type="button" onClick={() => review(entry.id, false)} disabled={busy}>Decline</button>
              </div>
            </article>
          ))}
        </section>
      )}
      {signedIn && <p role="status">{notice || accountError}</p>}
    </>
  );
}

const albumCardProps = {
  card: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    set: PropTypes.string.isRequired,
    number: PropTypes.string.isRequired,
    image: PropTypes.string,
    source: PropTypes.string,
    note: PropTypes.string.isRequired,
  }).isRequired,
};

AlbumContents.propTypes = {
  signedIn: PropTypes.bool.isRequired,
  expiredLink: PropTypes.bool.isRequired,
  ...albumCardProps,
};

export default function CommunityAlbum({ card, expiredLink }) {
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    if (!supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUserId(session?.user.id || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  return supabase ? (
    <AlbumContents
      key={userId}
      signedIn={Boolean(userId)}
      expiredLink={expiredLink && !userId}
      card={card}
    />
  ) : <p>The shared album is unavailable right now.</p>;
}

CommunityAlbum.propTypes = {
  ...albumCardProps,
  expiredLink: PropTypes.bool.isRequired,
};
