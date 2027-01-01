import PropTypes from 'prop-types';
import React, { useState } from 'react';
import supabase from './supabase';

export default function AlbumSignIn({ signedIn, expiredLink }) {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(expiredLink
    ? 'That sign-in link is invalid or expired. Request a fresh link and open it on this device.'
    : '');
  const [pending, setPending] = useState(false);

  const sendLink = async (event) => {
    event.preventDefault();
    setPending(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
      });
      if (error) throw error;
      setMessage('Check your email and open the newest sign-in link on this device.');
    } catch (error) {
      setMessage(error.code === 'over_email_send_rate_limit'
        ? 'The email sending limit was reached. Check your inbox for the latest link, or try again later.'
        : 'Could not send a sign-in link. Try again in a moment.');
    } finally {
      setPending(false);
    }
  };

  const signOut = async () => {
    setMessage('');
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) setMessage('Could not sign out. Try again.');
  };

  return (
    <>
      {signedIn ? (
        <button type="button" onClick={signOut}>Sign out</button>
      ) : (
        <form className="shutter-form" onSubmit={sendLink}>
          <p>Sign in to submit a favorite card with your own note.</p>
          <div className="shutter-form-row">
            <label htmlFor="shutter-album-email">
              Email
              <input
                id="shutter-album-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <button type="submit" disabled={pending}>
              {pending ? 'Sending…' : 'Send sign-in link'}
            </button>
          </div>
        </form>
      )}
      <div role="status">{message}</div>
    </>
  );
}

AlbumSignIn.propTypes = {
  signedIn: PropTypes.bool.isRequired,
  expiredLink: PropTypes.bool.isRequired,
};
