# Game Night

Host-led game show party games that run in the browser. One person hosts, shares their screen, and clicks for everyone.

**Games:** Jeopardy, Wheel of Fortune, Deal or No Deal, Who Wants to Be a Millionaire, Family Feud, Chain Reaction, The Price Is Right and Press Your Luck.

- **Topics:** Party Mix, Pokémon, Pop Culture, Holidays, Disney & Pixar, Video Games, Sports, Superheroes, Animals, Kids, 90s & 2000s and Food, plus an 18+ After Dark topic that is off by default. Pick one topic or mix several.
- **Settings:** difficulty and timers for each game, and a look (colors and font) chosen in ⚙ Settings.
- **No repeats:** each browser remembers which questions it has played, so groups rarely see a repeat.
- **Make your own:** write your own games, and share them as files or links.

## Play

Open `index.html`. It is a plain static site with no build step, so you can host the folder anywhere (for example GitHub Pages) or download it and open it locally. Keep the whole folder together: every game loads `shared/` and `themes/`.

## Adding content

Each topic lives in `themes/<id>.js`. The format is documented at the top of `shared/gamekit.js`.

Game show names are trademarks of their owners. This is a fan-made party game.
