# Andrew Tran's portfolio

The site is hosted at [trandrew1023.github.io/me](https://trandrew1023.github.io/me/).

## Run locally

```sh
npm ci
npm start
```

## Shutter Logic card picker and Album

The picker searches [TCGdex](https://tcgdex.dev/tcg-pocket) or accepts an individual
Untapped Pocket card URL. Each printing is identified by its normalized set name
and collector number. The picker can use Untapped artwork for Dual Fusion
links. When artwork is unavailable, it shows a labeled card. Untapped results
include a link to the original card page. The four starter printings and
Pulsing Aura Bonsly #168 use the artwork supplied with the portfolio.

Anyone can browse the shared Album. Visitors sign in to submit a favorite card
for approval. The AND gate takes a photo that can be flipped to reveal a field note. Starter
cards have handwritten notes. Other notes are generated in the browser from
the card name and printing ID. Visitors can leave the note field blank to
use that default or write their own message for approval. To connect the shared Album, set up a Supabase project.

1. Apply the [album migration](supabase/migrations/202612310001_shutter_album.sql)
   followed by the [shared Album migration](supabase/migrations/202612310002_shutter_community.sql)
   through your project's SQL editor, or run `supabase db push` against the linked
   project.
2. Enable email sign-in in Supabase Auth. Set the production site URL to
   `https://trandrew1023.github.io/me/` and add development redirect URLs such as
   `http://127.0.0.1:3000/me/` under Authentication → URL Configuration. Configure
   [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before opening
   sign-in to visitors outside the Supabase organization.
3. Copy `.env.example` to `.env.local` and set the project URL and publishable
   key. Restart the development server. For GitHub Pages, set both values as
   GitHub repository Actions variables. The deployment workflow uses them at
   build time.
4. Choose **Write your own note** or **Album** in Shutter Logic and request a
   sign-in link. Use **Your hidden note** in the Album to write a note for
   the selected card.
   Use the newest link on the device where the app is running.

The published frontend uses only the publishable key. Supabase keeps one
catalog record per printing. Both migrations are required because shared
submissions reference that catalog.

## Album moderation

Sign in to Shutter Logic once as the person who will moderate. In Supabase
Authentication → Users, copy that person's user ID and grant moderator access
in the SQL editor.

```sql
insert into public.shutter_community_moderators (user_id)
values ('YOUR_AUTH_USER_UUID')
on conflict (user_id) do nothing;
```

Open **Album** while signed in as that user and choose **Approve**
or **Decline** in the review queue. A visitor can submit one favorite at a
time. An approved favorite stays visible until its replacement is approved.
Only the card, public display name, and approved message appear in the public
album. Sign-in email addresses stay in Supabase Auth.
