import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { starterCards } from './catalog';
import CommunityAlbum from './CommunityAlbum';
import bonslyArtwork from '../static/images/shutter-bonsly.png';
import supabase from './supabase';

jest.mock('./supabase', () => ({
  rpc: jest.fn(),
  auth: {
    onAuthStateChange: jest.fn(),
    signInWithOtp: jest.fn(),
  },
}));

const card = starterCards[0];

beforeEach(() => {
  supabase.rpc.mockReset();
  supabase.auth.onAuthStateChange.mockImplementation((callback) => {
    callback('INITIAL_SESSION', { user: { id: 'visitor' } });
    return { data: { subscription: { unsubscribe: jest.fn() } } };
  });
});

test('a visitor submits a display name and note without sending their email', async () => {
  supabase.rpc.mockImplementation(async (name) => ({
    data: name === 'list_shutter_community' ? [] : null,
    error: null,
  }));
  render(<CommunityAlbum card={card} expiredLink={false} />);
  expect(await screen.findByText('No approved cards yet.')).toBeInTheDocument();

  userEvent.type(screen.getByLabelText('Public display name'), 'Fern');
  userEvent.type(screen.getByLabelText('Your hidden note (optional)'), 'Caught during golden hour.');
  userEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));

  expect(await screen.findByText('Submitted for review.')).toBeInTheDocument();
  expect(supabase.rpc).toHaveBeenCalledWith('submit_shutter_community', {
    p_card: expect.objectContaining({ id: card.id }),
    p_display_name: 'Fern',
    p_hidden_message: 'Caught during golden hour.',
  });
  expect(screen.queryByRole('button', { name: 'Flip Pikachu by Fern' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
});

test('a moderator approves a submission and visitors can flip the published card', async () => {
  const entry = {
    id: 'card-one',
    card,
    display_name: 'Fern',
    hidden_message: 'Caught during golden hour.',
    approved_at: '2026-12-31T00:00:00Z',
  };
  let approved = false;
  supabase.rpc.mockImplementation(async (name) => {
    if (name === 'review_shutter_community') approved = true;
    if (name === 'list_shutter_community') return { data: approved ? [entry] : [] };
    if (name === 'get_shutter_community_queue') return { data: approved ? [] : [entry] };
    return { data: null };
  });
  render(<CommunityAlbum card={card} expiredLink={false} />);
  userEvent.click(await screen.findByRole('button', { name: 'Approve' }));
  expect(supabase.rpc).toHaveBeenCalledWith('review_shutter_community', {
    p_submission_id: entry.id, p_approve: true,
  });

  const button = await screen.findByRole('button', { name: 'Flip Pikachu by Fern' });
  const message = within(button).getByText(entry.hidden_message);
  expect(message.closest('.album-photo-back')).toHaveAttribute('aria-hidden', 'true');
  userEvent.click(button);
  expect(message.closest('.album-photo-back')).toHaveAttribute('aria-hidden', 'false');
});

test('a guest can browse the album and request a sign-in link there', async () => {
  supabase.auth.onAuthStateChange.mockImplementationOnce((callback) => {
    callback('INITIAL_SESSION', null);
    return { data: { subscription: { unsubscribe: jest.fn() } } };
  });
  supabase.rpc.mockResolvedValue({ data: [] });
  supabase.auth.signInWithOtp.mockResolvedValue({ error: null });
  render(<CommunityAlbum card={card} expiredLink={false} />);
  expect(await screen.findByText('No approved cards yet.')).toBeInTheDocument();
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
  userEvent.type(screen.getByLabelText('Email'), 'visitor@example.com');
  userEvent.click(screen.getByRole('button', { name: 'Send sign-in link' }));
  expect(await screen.findByText(/open the newest sign-in link/)).toBeInTheDocument();
  expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith({
    email: 'visitor@example.com',
    options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` },
  });
});

test('reports the email sending limit without promising a one-minute retry', async () => {
  supabase.auth.onAuthStateChange.mockImplementationOnce((callback) => {
    callback('INITIAL_SESSION', null);
    return { data: { subscription: { unsubscribe: jest.fn() } } };
  });
  supabase.rpc.mockResolvedValue({ data: [] });
  supabase.auth.signInWithOtp.mockResolvedValueOnce({
    error: { code: 'over_email_send_rate_limit' },
  });
  render(<CommunityAlbum card={card} expiredLink={false} />);
  userEvent.type(screen.getByLabelText('Email'), 'visitor@example.com');
  userEvent.click(screen.getByRole('button', { name: 'Send sign-in link' }));
  expect(await screen.findByText(/the email sending limit was reached/i)).toBeInTheDocument();
});

test('the shared album renders bundled artwork for an approved Bonsly printing', async () => {
  supabase.rpc.mockImplementation(async (name) => ({
    data: name === 'list_shutter_community' ? [{
      id: 'bonsly-entry',
      card: { id: 'pulsing-aura:168', name: 'Bonsly', set: 'Pulsing Aura', number: '168' },
      display_name: 'Fern',
      hidden_message: '',
    }] : null,
  }));
  render(<CommunityAlbum card={card} expiredLink={false} />);
  const photo = await screen.findByRole('button', { name: 'Flip Bonsly by Fern' });
  expect(within(photo).getByRole('img', { name: 'Bonsly card' })).toHaveAttribute('src', bonslyArtwork);
  userEvent.click(photo);
  const note = within(photo).getByText(/Bonsly.*[.!]$/);
  expect(note.closest('.album-photo-back')).toHaveAttribute('aria-hidden', 'false');
  expect(within(photo).getByText('Field note')).toBeInTheDocument();
});

test('a visitor can leave the note blank to use the displayed default', async () => {
  supabase.rpc.mockImplementation(async (name) => ({
    data: name === 'list_shutter_community' ? [] : null,
  }));
  render(<CommunityAlbum card={card} expiredLink={false} />);
  expect(await screen.findByText(/Leave blank to use the field note/)).toHaveTextContent(card.note);
  userEvent.type(screen.getByLabelText('Public display name'), 'Fern');
  userEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));
  expect(await screen.findByText('Submitted for review.')).toBeInTheDocument();
  expect(supabase.rpc).toHaveBeenCalledWith('submit_shutter_community', expect.objectContaining({
    p_hidden_message: '',
  }));
});
