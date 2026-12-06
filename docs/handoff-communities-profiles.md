# Handoff: community pages, join flow, Sheets backend, profiles and council

Written for the next coding agent. Read `AGENTS.md` first (project rules, design system). Nothing below is committed yet; run `git status` to see the files.

## 1. Done and working

### Community pages (`/communities/[slug]`)
- `app/communities/[slug]/page.tsx` (static params, metadata) → `components/pages/CommunityDetailPage.tsx`.
- Sections: hero in the community colour (logo/patch, name, focus, line, **Join community**, Instagram, WhatsApp group, counts), **Who runs it** (head card), **Coming up**, **Events so far** (reuses the now-exported `EventCard`/`EventModal` from `components/pages/EventsPage.tsx`), **More communities**.
- Grid cards on `/communities` link to these pages. The old global navbar is hidden on `/communities/*` (`app/providers.tsx`). The sitemap lists every community.
- Logos: `public/images/communities/<slug>.png` is picked up automatically (`logoFor()` in `lib/communities.ts`; `components/communities/CommunityPatch.tsx` lays the logo over the icon once it loads, so a missing file just shows the icon).
- Head fields (`headName`, `headPhoto`, `headAbout`, `headLink`) were added to `lib/portal/communityPages.ts`, `GET /api/communities`, `PUT /api/portal/communities` and the editor at `/admin/community`.

### Join community (portal sign-in required)
- `components/communities/JoinCommunity.tsx`. Signed out → `/login?redirect=/communities/<slug>?join=1` → the form opens by itself after login.
- One common form on every page (`lib/communityJoin.ts`): all the house Google Form questions (name, region, WhatsApp, communities checklist with the page's community pre-ticked, every interest section: esports, chess, technicals, debate, music, photography, plus the 3 declarations). Prefilled from the portal profile.
- `POST /api/communities/join` (`app/api/communities/join/route.ts`): verifies the Firebase token, validates with `checkAnswers`, stores `communityJoins/{slug}_{uid}` in Firestore (one per chosen community), then appends a row to the Join requests sheet. `GET ?slug=` says whether this member already asked.
- Demo mode (`NEXT_PUBLIC_USE_MOCK_FIREBASE=true`) fakes success.

### Google Sheets backend (owner: the user's IITM Google account)
- Apps Script project **"Kaziranga Communities Backend"** (script.google.com). Its source is mirrored in `scripts/community-sheets.gs` (the live copy has one fix applied: `doPost` accepts `body.tabs` as an array; the repo file matches).
- `setup()` has already been run. It created:
  - **Kaziranga Communities - Workspace**: https://docs.google.com/spreadsheets/d/1Nk-ee3-gDGS-FyITg0zwGNzYhlYged5iKD-w8CJHK0M/edit . The `About` tab has one row per community (head, photo, note, profile link, WhatsApp link, Instagram). There is also one events tab per community. Heads use this as their admin panel.
  - **Kaziranga Communities - Join requests**: https://docs.google.com/spreadsheets/d/16a4XDDspVTWVV1GYLAoJ31hnoqknK8Bbi6DLRhBr4tc/edit . It has `All requests` plus one tab per community.
- Deployed as a web app (Execute as me, access Anyone). The URL and secret are in `.env.local` as `COMMUNITY_SHEET_URL` / `COMMUNITY_SHEET_SECRET` (the secret is also in the script's Script properties). **They still need adding on Vercel.**
- The website reads it through `lib/communitySheet.ts` (5 min cache): `GET /api/communities` merges the About tab (the sheet wins for head and links), and `GET /api/communities/events` serves the per-community events, which the community page merges with the main events feed (deduplicated by title and day).
- Verified: GET returns data, and a POST with the wrong secret returns "Not allowed". A real join POST has **not** been tested end to end (no test row was written).

### Portal top bar
- The account menu has moved from the sidebar foot to the **top right of the navbar** (`TopAccountMenu` in `components/portal/layout/AccountMenu.tsx`, used in `Navbar.tsx`; the sidebar footer now only holds the expand button). The menu gained a **My communities** link to `/dashboard/communities`. **That page does not exist yet** (see 2a).

### Checks run
- `npm run typecheck` passes with everything in this file. The last `next build` (demo mode) passed before the final navbar, communities-grid and rangoli changes, so re-run it.
- Note: the local `.next` holds a demo-mode production build from testing. Run `npm run build` again before using `npm start` locally.

## 2. Still to do (the user's latest request, in order)

### 2a. My communities: DONE (only the optional item below is left)
- The join route now saves `form` (raw answers) on each `communityJoins` doc, and `GET /api/communities/join?mine=1` lists the member's joins.
- `app/dashboard/communities/page.tsx`: one card per joined community (answers, dates, WhatsApp group button, **Edit answers** opens the same form in a sheet). It's linked from the member nav ("Communities") and the account menu.
- `JoinForm` (exported) prefills from the member's last answers. After sending: with exactly one WhatsApp link, it says "Taking you to the WhatsApp group…" and redirects after 1.8 s (with "Open WhatsApp now" / "Stay here"); with several links, one button per community.
- The form is now **3 steps** (About you + communities / Your interests / Check and send, with a summary and the declarations), validated per step with Back/Next and a progress bar. It's phone-friendly: compact header, chip-style community picks, full-width buttons, 92svh sheet. Checked at 375px with no horizontal scroll.
- Resubmits are marked `Source: "Website (updated answers)"` in the sheet. Optional: make the Apps Script upsert by Email instead of appending (edit `append()` in the live script and in `scripts/community-sheets.gs`).

### Also done in the last pass
- Join form: step 1 is required to move on; step 2 is fully optional (Next never blocks; a malformed link is flagged only at Send, which jumps back to it).
- Notifications: removed the japi (hat) drawing, the rangoli medallion and the jaali lattice from `components/portal/fx/NotificationStack.tsx`. The empty state is now a plain bell-off icon with "All caught up". The user disliked those ornaments, so **don't add decorative SVGs back there**.
- Member pass (`AccountCard.tsx`): the photo is a plain circle with a marigold ring (no jharokha/temple frame).
- Account avatar (top bar, menu header, phone button): a plain circle with a soft brand ring and a small green dot, no region medallion. The user wants it "more nice"; further polish of the dropdown is welcome.
- Still check: any other place that shows the Google photo inside a frame (e.g. `components/portal/home/MemberCard.tsx`, `getRegionArt().Medallion` usages) should become a plain circle too.

- Council page: the dark "Every council so far" block (stamp year tabs + "Built by" name-tag grid) was replaced with a quiet **Past councils** year switcher (pills), shown only when there is more than one tenure.
- Community page **Join community** button: colour from `lib/contrastCta.ts` (complementary hue of the community colour, lightness chosen for at least 3:1 against the background, ink/white label for at least 11:1).

### 2b + 2c: DONE (latest pass)
- **Rank-based member pass** (`components/portal/fx/AccountCard.tsx`, `Face` + `rankOf`). Member: green pass with mekhela/gamosa. Community head: community colour plus its drawn motif (`components/communities/CommunityMotif.tsx`: binary for Binary Minds, circuits for Thunder, chessboard, film strip…) and cropped badge. RC: the region's poster. Leadership (council "Upper" tier, or ADMIN/SUPER_ADMIN): black and gold with a guilloche. The photo is always a plain circle. Checked in demo mode with View as.
- The profile page finds the member's **council seat by email** (`fetchCouncil`) to set title, tenure and leadership.
- **Public profile fields** (`lib/portal/publicProfile.ts`, `GET/PUT /api/portal/profile/public`, Firestore `publicProfiles/{uid}` with `email` and `nameKey`), edited in `components/portal/home/PublicProfileForm.tsx` on the profile page.
- **Council profiles open as a bottom panel, not a page** (the user asked for no extra page): `components/council/CouncilProfileSheet.tsx`, data from `GET /api/council/person?slug=` (`lib/councilProfile.ts`: council rows by `personSlug(name)`, public profile matched by email then name, the portal photo used when the council row has none). "View profile" on every council card; the home page cards link to `/council?person=<slug>`, which opens the panel.
- The council **year switcher is now postage stamps at the top** of the council page (the bottom block is removed).
- **Community heads**: the community page shows every head. They come from the council list (tier heads + community in the role) or, automatically, from portal users with role COMMUNITY_HEAD and that community slug (`GET /api/communities` → `heads`), falling back to the sheet/portal single head. Several heads per community are allowed.
- **One RC per region** is enforced in `app/api/super-admin/users/role/route.ts` (409 with the current RC's name).
- Data notes for the user: the live council list has **no community-head rows yet** and **two "RC Chennai" rows**.

### Latest pass (council, cards, contributors, navbar)
- **RC seats**: `RC_SEATS` in `lib/portal/regions.ts` (Chennai 2, others 1), enforced in the role route.
- **Council cards don't flip any more.** The whole card opens the profile drawer. Pictures are designed posters with lettering on them, so they are shown **whole, uncropped and never written over** (`Poster` in `CouncilPage.tsx`); name and role go below. No gold frame, no dark fade; hovering shows a small "See full profile" chip. Taglines are only in the drawer.
- House leadership is a **podium** (`LeadershipPodium`): Secretary centre and larger with a sunburst, Deputy Secretary and Web Admin lower on either side.
- Drawer: "Need help? Message {name}." with WhatsApp and Email only (no Call). In "Years on the council" the current year has a red pointer and red rule, with no words.
- Home council cards are plain stamps linking to `/council?person=<slug>`, with whole posters.
- **Member card** is now the gamosa pass (ivory handloom, red gamosa hems, red ring).
- **Contributors**: Firestore `contributors`; public `GET /api/contributors`; admin/RC management `app/api/portal/contributors` + page `/admin/contributors` (Organise tabs); members on the list upload their own photo from the profile (`ContributorPhoto`, `POST /api/portal/contributors/me`, Cloudinary via `lib/portal/cloudinary.ts`); public page `/contributors` with a marigold toran.
- **Website navbar** order (user's choice): The house ▾ (Council, Contributors, Kaziranga Tak), Study ▾, then a hairline, then Events, Communities, Meetups. Phone menu items in Yatra One.
- Contributors are members who help **from outside the council** (take part in every event, win flagship events like Paradox, guide people, take sessions). They don't edit anything; the copy says so. Keep it that way.

### Latest pass (home, navbar, communities grid)
- Home "Meet the people" fixed: roles in the sheet are spelt "Secratary"; `rankOf` in `KzCouncil.tsx` matches both. Shown as a podium; a seat missing this year falls back to the latest earlier holder (not shown twice); missing posters fall back to the person's earlier poster (also on the council page and in the drawer). Home cards open the profile drawer in place.
- Navbar: "Log in"/"My portal" is a filled pill; the phone menu has the three places large, The house and Study as two columns, a full-width portal button, then socials.
- Scrollbar: one thin themed scrollbar in `app/globals.css` (forest thumb on cream, red on hover; dark mode marigold).
- Communities grid: **sharp corners** (the user wants cards sharp, not rounded), community motif behind, a dashed label frame, and a stub in a deeper shade of the card's own colour (**no contrasting colour**). There are no Join buttons on cards; one **Join community** button sits beside the "Find your people" title (`JoinCommunity` with no community: the form opens with nothing pre-ticked). Council and community-page head cards are sharp too.
- Open question: the user mentioned the "Put your city on the map" band (bottom of the Meetups page, `HostBand` in `MeetupsPage.tsx`) and the events page; it's unclear whether they want it changed or removed.

### 2d. Finish
- Copy pass (sentence case, plain verbs, AGENTS.md section 6.7), a design critique of the new screens, `npm run typecheck`, `npm run build`, browser check at 375px and desktop, then update `AGENTS.md`.

### Last pass: hero rangoli powder (written, NOT checked in the browser)
- `components/home/RangoliLayer.tsx`: grains are finer (2 px cells instead of 4; most drawn 1 px, 18% drawn 2 px, 35% semi-transparent "dust") so a sweep reads as a spray of powder.
- Real physics added: a touch flicks grains up (`LIFT`), `GRAVITY` brings them down, a hard landing bounces (`BOUNCE_MIN`, `BOUNCE`), and on the floor they skid and stop by sliding friction (`FRICTION`). Airborne grains draw 1 px bigger. Grains already loose are flicked up again by the hand. After `HOLD_MS` each grain returns home in a small arc (`HOP`).
- **To check next:** sweep the pointer over the lower rangoli petals on `/` (desktop and phone tap). Look at feel, frame rate (more grains per touch now), and that the picture is whole again afterwards. Tune `KICK`, `LIFT`, `GRAVITY`, `FRICTION`, `HOP` if needed. The rangoli image itself is unchanged (`scripts/draw-rangoli.cjs`, see the hero-rangoli rules below).

## 2e. Remaining work (consolidated)
1. Verify the rangoli powder physics in the browser (above).
2. Decide with the user what to do with the "Put your city on the map" band (bottom of the Meetups page, `HostBand` in `components/pages/MeetupsPage.tsx`): remove it, or add something similar to the Events page. **Ask first.**
3. Add `COMMUNITY_SHEET_URL` and `COMMUNITY_SHEET_SECRET` on Vercel (values are in `.env.local`), then test one real join end to end (row appears in "All requests" and the community tab of the Join requests sheet).
4. Test the contributors flow with real Firebase: add someone at `/admin/contributors`, they upload a photo from their profile (needs Cloudinary env vars), it shows on `/contributors`.
5. Optional: make the Apps Script upsert join rows by Email instead of appending (resubmits are currently marked "Website (updated answers)").
6. Data the user should fix in the council editor: the 2026–27 council has only 2 entries (no Web Admin yet), there are no community-head rows, and roles are spelt "Secratary" (the code copes with it).
7. Logos: drop `public/images/communities/<slug>.png` files; they're picked up automatically.
8. Run `npm run build` (the last full build passed before the latest navbar, communities-grid and rangoli changes; typecheck passes now). Re-check 375px and desktop. The local `.next` may hold a demo-mode build from testing: rebuild before `npm start`.
9. Nothing is committed. Review `git status` (about 75 changed or new files), then commit.
10. Update `AGENTS.md` with the contributors feature, the council profile drawer, the rank cards and the navbar order (section 5 already has communities and Sheets).

## The user's design rules (learned this session; keep following them)
- **No eyebrow labels anywhere** (no small text above a title). Put supporting text below.
- **Cards have sharp corners** on the public site (community grid, council cards, head cards). Don't round them.
- **Never crop or write over posters.** Council pictures are designed posters with the name and role on them: show them whole and put text below.
- No contrasting accent colours on card strips; keep a card in its own colour. The contrasting colour is used only for the Join button on a community page (`lib/contrastCta.ts`).
- No separate pages when a drawer will do: council profiles open as a bottom drawer (`CouncilProfileSheet`), from the council page and the home page.
- Contact in the drawer: WhatsApp and Email only, under "Need help? Message {name}." No Call button.
- Photos are plain circles in the portal (no temple or jharokha frames). No hat (japi) or lattice ornaments in notifications.
- Hero rangoli: must look like real floor powder, never vector, **no diyas ever**, slow spin approved.
- Navbar order: The house ▾, Study ▾, then Events, Communities, Meetups.
- Contributors are members who help **from outside the council** (events, flagship wins, guiding, sessions). They don't edit anything.
- Chennai may have 2 RCs; every other region has 1 (`RC_SEATS`). Communities may have several heads.
- Copy: sentence case, plain words, friendly; see `AGENTS.md` section 6.

## 3. Open questions for the user
- The house Google Form lists Abhivyakti, Operation Decode and Srijan (Poetry), which aren't in `lib/communities.ts`. Should they be added?
- Share the Workspace sheet with community heads (edit) and the Join requests sheet as needed.
