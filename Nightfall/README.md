# Nightfall

Someone in your family opened the village gate. Vampires and werewolves got in. Find three clues and catch the traitor before sunrise. Play alone or with up to seven friends.

## Run it locally

Use Node.js 24 and npm. Extract the entire Nightfall folder, open a terminal in it, and run these commands.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_tiny_warhawk.sql
npm start
```

Open the local URL printed by the server. Run the database command once per fresh local database. It creates the rooms table. The game needs a server for the private roles, saved room state and votes, including in solo mode.

For development, run `npm run dev` after the initial build and database setup. To try multiplayer locally, open separate browser profiles or separate tabs from the home URL, create a room in one and join with the code in the others. Use the hosted game link for friends on other networks.

## How to play

1. Tap **Play alone**, **Make a room** or **Join a room**. Pick your name, family and role. Choose **Random** to get a surprise role.
2. To play together, share your room code or invite link. Each friend uses a separate phone. The host can start with 2 to 8 players. The game fills any empty places up to five family members.
3. Tap the purple flowers on the map. Each one stops a vampire bite.
4. Win each level. Use your prize to get a clue. A vampire can drink blood for a heart. A human can give two people a shield.
5. Read your clues. Talk to your friends. The person who opened the gate gets fake clues. When only one or two people play, a computer player did it.
6. Vote for the person who opened the gate. Only real players vote. If the right person gets the most votes, the family wins. If the vote is tied, that person gets away.

## Action levels

Your hero runs on their own. Tap the button that turns gold. On a keyboard, use **A** for the left button and **D** for the right one. **P** pauses or resumes the game. **Slow** gives you more time. Pick **Fast** before you start for a harder game.

| Level | Left button | Right button | Goal |
| --- | --- | --- | --- |
| Run to the bell | Jump over a box | Slide under a bat | Reach the bell |
| Fight the wolf | Hit after a block | Block the bite | Hit the wolf 3 times |
| Chase the thief | Jump over a box | Dash to go faster | Catch the vampire before time runs out |

Vampires and hybrids must knock and wait for the owner to let them into the big house before the chase. If you miss three times or run out of time, tap **Try again**. You can lose at most one family heart per level. Each try gives you three fresh chances.

## Game state and music

- Open Stories to read the pages you’ve earned on this device. The three tasks unlock seven stories. Pick all three flowers in one game to unlock the last story.
- Sound starts with the first interaction on supported browsers. Tap the speaker to mute or resume. The scenes have six original music cues plus a lakeshore ambience track.
- Keep your tab open during play. Refreshing the same tab restores your seat. The host can remove a disconnected player from the Family panel. A new host is assigned when the current host leaves through the game.
- The game has no account system. Anyone with the game link can create a room. Only people with a room code can join an open lobby. Treat the invite link as a code. Use nicknames and keep personal information out of chat.
- The latest 60 room messages and player state live in the database. Inactive rooms become inaccessible after six hours without a move, and are removed when another room is created. The host can reopen a finished room for another round.

## Project map

| Path | Contents |
| --- | --- |
| app/page.tsx | Game screens, navigation, per-tab session and room synchronization |
| app/common.tsx | Main menu, setup, audio playback and guides |
| app/family.tsx | Lobby, village, private role, chat, council and ending |
| app/tasks.tsx | Rewards and clues |
| app/arena.tsx | Touch controls, keyboard, timing and pause |
| app/paint.ts | Scenery, characters and animation |
| app/extras.tsx | House invitation, plants and collectible book |
| app/globals.css | Desktop and phone styling |
| lib/lore.ts | Role definitions, level text and client types |
| lib/action.ts | Level rules, movement and server replay checks |
| lib/engine.ts | Server-side rules, evidence generation and private player views |
| lib/history.ts | Server-only history entries |
| app/api/game/route.ts | Room API with optimistic concurrency checks |
| db, drizzle | Schema and initial SQL migration |
| public | Original artwork and music, ambience, fonts and font licenses |
| tests/game.test.mjs | Automated game and room tests |

## Verification

```sh
node --test tests/game.test.mjs
npx tsc --noEmit
```

The tests use Node’s built-in SQLite and a local adapter for the D1 calls. Hosting uses a Cloudflare Worker with a D1 binding named DB. Source dependencies are pinned in package-lock.json. Build output, installed dependencies, credentials and live game data are excluded from the source ZIP.

For a large public launch, conduct device testing, accessibility review, moderation planning, and server load testing.
