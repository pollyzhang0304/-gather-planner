/* Gather Board module: Icebreakers
   No backend, no AI. Question decks + party games are written below.
   - Questions: pick a deck, flip cards, the app picks who answers first.
   - Games: filter by group size / table-friendly / props / length, read the rules, draw prompts.
   To add content, append to DECKS or GAMES. Keep it English and friendly for a dinner table. */
(() => {
  const { esc, ic, icons, ls, toast, shuffle, pick } = Board;
  icons.flame = '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>';
  icons.heart = '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>';
  icons.split = '<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.17-2.83L3 3"/><path d="m15 9 6-6"/>';
  icons.point = '<path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>';
  icons.sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
  icons.table = '<path d="M3 9h18"/><path d="M5 9v11"/><path d="M19 9v11"/><path d="M8 5h8"/>';

  /* ======================= content ======================= */
  const DECKS = [
    { id: 'warmup', name: 'Warm-up', icon: 'sun', hint: 'Easy, light, good for people who just met', cards: [
      "What's the best thing you've eaten this month?", "What's your go-to coffee order?", 'What was the last thing that made you laugh out loud?',
      "What's a small thing that instantly makes your day better?", 'If you could master one skill overnight, what would it be?', "What's a show you could rewatch forever?",
      'Beach vacation or city trip, and why?', "What's the best concert or live show you've been to?", 'What did you want to be when you were a kid?',
      "What's your hidden talent?", "What's a food you hated as a kid but love now?", "What's your karaoke song?",
      'If you had a free afternoon tomorrow, how would you spend it?', 'Which emoji do you use the most?', "What's a hobby you picked up and then dropped?",
      "What's your ultimate comfort food?", 'Morning person or night owl?', "What's something you're looking forward to this month?",
      "What's the most underrated snack?", 'What was your first job?', "What's the best piece of advice you've ever gotten?",
      "What's the most interesting place you've visited?", "What's on your phone's lock screen right now?", 'What was the last thing you bought that you love?'
    ] },
    { id: 'know', name: 'Get to know you', icon: 'users', hint: 'A little more personal, still easy', cards: [
      'What story do your friends always ask you to tell?', "What's something most people don't know about you?", "What's one thing on your bucket list?",
      "What's the bravest thing you've ever done?", 'What does a perfect day look like for you, start to finish?', "What's a skill you're secretly proud of?",
      "What's a hill you're willing to die on?", 'Where do you go when you need to recharge?', "What's the best decision you made in the last year?",
      "What's a tradition from your family or hometown that you love?", 'If you could live in any city for a year, where would you go?', "What's something you changed your mind about recently?",
      "What's the most spontaneous thing you've done?", "What's a book, podcast, or video that changed how you think?", 'What would your friends say is your most "you" habit?',
      'What are you nerdy about?', "What's a goal you're working toward right now?", "What's the kindest thing a stranger has done for you?",
      'If you started a business tomorrow, what would it be?', "What's a place that feels like home to you?", "What's a compliment you still think about?",
      'Who in your life has influenced you the most?'
    ] },
    { id: 'wyr', name: 'Would you rather', icon: 'split', hint: 'Pick one, then defend it', prefix: 'Would you rather', cards: [
      'always be 10 minutes late or always be 20 minutes early?', 'be able to talk to animals or speak every human language?', 'have free food for life or free flights for life?',
      'live without music or without movies?', 'give up your phone for a month or coffee for a year?', 'eat only pizza or only tacos for a year?',
      'have a rewind button or a pause button for your life?', 'explore outer space or the deep ocean?', 'be able to read minds or be invisible?',
      'live in a big city or the countryside forever?', 'never sit in traffic again or never catch a cold again?', 'have unlimited sushi or unlimited dessert?',
      'be the funniest person in the room or the smartest?', 'only be able to whisper or only be able to shout?', 'have a personal chef or a personal driver?',
      'visit the past or see the future?', 'sing everything you say or dance everywhere you walk?', 'work four 10-hour days or five 8-hour days?',
      'own a dragon or be a dragon?', 'lose your phone or your wallet on a trip?', 'have a pet that talks or a car that flies?',
      'know every language or play every instrument?', 'always win at board games or always find a parking spot?'
    ] },
    { id: 'hot', name: 'Hot takes', icon: 'flame', hint: 'Agree or disagree? Everyone votes', cards: [
      'Pineapple belongs on pizza.', 'Breakfast for dinner beats dinner for dinner.', 'A hot dog is a sandwich.', 'Texting is better than calling.',
      'Movies are always better in a theater.', 'The book is always better than the movie.', 'Brunch is overrated.', "It's fine to recline your seat on a plane.",
      'Dogs are better than cats.', 'Sweatpants are acceptable anywhere.', 'Leftovers taste better the next day.', 'New York pizza beats Chicago pizza.',
      'Mint chocolate chip is the best ice cream flavor.', 'Summer is the best season.', 'The check should always be split evenly.', 'Sparkling water tastes like TV static.',
      'Socks with sandals are a valid look.', 'Board games are better than video games.', 'The middle seat gets both armrests.', 'Napping is a skill.',
      'Cereal is a soup.', 'Group chats should have a mute-by-default rule.'
    ] },
    { id: 'deep', name: 'Deeper talk', icon: 'heart', hint: 'For later in the night', cards: [
      "What's something you're grateful for that you rarely say out loud?", 'What did you learn the hard way?', 'When do you feel most like yourself?',
      "What's a fear you've overcome?", 'What would you tell your 16-year-old self?', 'What do you want to be remembered for?',
      "What's a moment that changed the direction of your life?", 'Who do you wish you kept in touch with?', 'What does success mean to you right now?',
      "What's a belief you hold that most people around you don't?", "What's something you're still figuring out?", 'When did you last feel really proud of yourself?',
      "What's a risk you're glad you took?", 'What do people often misunderstand about you?', "What's a small moment from this year you want to remember?",
      'What makes a friendship last, in your experience?', "What's a habit you're trying to build?", 'If money were no issue for a year, what would you do with it?'
    ] },
    { id: 'likely', name: 'Most likely to', icon: 'point', hint: 'On three, everyone points', prefix: "Who's most likely to", cards: [
      'become famous?', 'survive a zombie apocalypse?', 'forget their own birthday?', 'end up living abroad?', 'adopt five pets?', 'cry at a movie?',
      'start a business?', 'win a reality show?', 'get lost with GPS on?', 'text the wrong group chat?', 'become a millionaire?', 'be late to their own wedding?',
      'befriend a stranger on the subway?', 'order the same thing every time?', 'go viral online?', 'plan the next gathering?', 'stay up until 4 a.m. for no reason?',
      'run a marathon?', 'know every lyric to every song?', 'secretly be a great dancer?', 'leave the group chat on read?', 'bring snacks for everyone?'
    ] }
  ];

  const LETTERS = 'ABCDEFGHIJKLMNOPRSTW';
  const CATS = ['Foods', 'Cities', 'Animals', 'Brands', 'Things in a kitchen', 'Songs', 'Movies', 'Desserts', 'Jobs', 'Things at the beach', 'Sports', 'Things that are red', 'TV shows', 'Things in a backpack', 'Countries', 'Drinks', 'Board games', 'Things you say to a pet'];
  const GAMES = [
    { id: 'two-truths', name: 'Two Truths and a Lie', pitch: 'Fool the table with one fake fact about yourself.', min: 3, mins: 15, props: '', table: true, steps: [
      'Everyone thinks of three statements about themselves: two true, one false.', 'Take turns saying all three in any order.', 'Everyone else votes on which one is the lie, then you reveal it.', 'You get a point for every person you fooled.'] },
    { id: 'hot-seat', name: 'Hot Seat', pitch: 'One person, sixty seconds, rapid-fire questions.', min: 3, mins: 15, props: '', table: true, steps: [
      'One person is in the hot seat for 60 seconds.', 'Everyone else fires quick questions. Answer fast; you get one pass.', 'Rotate until everyone has had a turn.'],
      draw: { label: 'Draw a starter question', items: () => DECKS[0].cards.concat(DECKS[1].cards) } },
    { id: 'never', name: 'Never Have I Ever', pitch: 'Five fingers up. Find out who has done what.', min: 4, mins: 15, props: '', table: true, steps: [
      'Everyone holds up five fingers.', 'Going around, say something you have never done.', 'Anyone who has done it puts a finger down.', 'Last person with fingers still up wins.'],
      draw: { label: 'Draw a prompt', items: () => ['been on TV', 'missed a flight', 'sung karaoke in public', 'eaten a whole pizza by myself', 'fallen asleep in a movie theater', 'been to another continent', 'dyed my hair a wild color', 'cooked dinner for more than six people', 'pretended to know a song', 'met a celebrity', 'gotten lost in a foreign city', 'broken a bone', 'won a contest', 'run a race', 'gone camping'].map(x => 'Never have I ever ' + x + '.') } },
    { id: 'categories', name: 'Categories', pitch: 'A category, a letter, five seconds each.', min: 3, mins: 10, props: '', table: true, steps: [
      'Draw a category and a letter.', 'Go around the table naming something in that category that starts with the letter.', 'Hesitate more than 5 seconds or repeat an answer and you are out.', 'Last one in picks the next round.'],
      draw: { label: 'Draw a category + letter', items: () => CATS.flatMap(c => LETTERS.split('').map(l => `${c} starting with “${l}”`)) } },
    { id: 'twenty', name: '20 Questions', pitch: 'Guess the secret thing with yes-or-no questions.', min: 2, mins: 10, props: '', table: true, steps: [
      'One person thinks of a thing (or taps Draw and peeks secretly).', 'Everyone else asks yes-or-no questions, 20 total.', 'Whoever guesses it goes next.'],
      draw: { label: 'Draw a secret thing', secret: true, items: () => ['a toaster', 'a penguin', 'a lighthouse', 'a pizza oven', 'a hot air balloon', 'a library card', 'a cactus', 'a subway map', 'a birthday cake', 'a skateboard', 'an umbrella', 'a snow globe', 'a taxi', 'a violin', 'a beach towel', 'a fortune cookie', 'a traffic cone', 'a passport'] } },
    { id: 'one-word', name: 'One-Word Story', pitch: 'Build a ridiculous story, one word at a time.', min: 3, mins: 10, props: '', table: true, steps: [
      'Draw an opening line and read it out.', 'Going around, each person adds exactly one word.', 'Keep the sentence going. The weirder the better.'],
      draw: { label: 'Draw an opening line', items: () => ['At a very fancy dinner, the waiter suddenly…', 'Nobody expected the dog to…', 'The elevator stopped, and a voice said…', 'On the first day of vacation, we found…', 'The group chat went silent when…', 'Deep in the fridge, there was…', 'The mayor announced that tomorrow…'] } },
    { id: 'wink', name: 'Wink Murder', pitch: 'A secret killer, a deadly wink, very dramatic deaths.', min: 6, mins: 10, props: 'Folded paper slips', table: true, steps: [
      'Secretly choose a murderer: fold paper slips and mark one.', 'The murderer “kills” people by winking at them. Victims wait a few seconds, then die dramatically.', 'Anyone can accuse. A wrong accusation means you are out.', 'The murderer wins if only one other person is left.'] },
    { id: 'rose', name: 'Rose, Bud, Thorn', pitch: 'A calm round to end the night.', min: 2, mins: 10, props: '', table: true, steps: [
      'Each person shares a Rose (a highlight), a Thorn (a challenge) and a Bud (something they look forward to).', 'Go around the table; no interrupting.', 'Great way to wrap up a dinner.'] },
    { id: 'contact', name: 'Contact', pitch: 'Team up to crack the word master’s secret word.', min: 4, mins: 15, props: '', table: true, steps: [
      'A word master thinks of a word and says its first letter.', 'A player hints at another word with those starting letters (e.g. “Is it a fruit?” for B → banana).', 'If someone else knows it, both shout “Contact!”, count to three and say the word together. If they match before the master guesses, the master reveals the next letter.', 'Whoever guesses the secret word becomes the next master.'] },
    { id: 'charades', name: 'Charades', pitch: 'Act it out, no talking. Two teams.', min: 4, mins: 20, props: '', table: false, steps: [
      'Split into two teams.', 'One player taps Draw, peeks, and acts it out without speaking.', 'Their team has 60 seconds to guess.', 'Alternate teams. Most correct guesses wins.'],
      draw: { label: 'Draw something to act', secret: true, items: () => ['Brushing a dog’s teeth', 'Riding a roller coaster', 'Assembling furniture', 'Surfing a big wave', 'First day at a new job', 'Parallel parking', 'Opening a stuck jar', 'Ordering coffee in a rush', 'Walking on ice', 'Catching a fly', 'A cat chasing a laser', 'A yoga class', 'Building a sandcastle', 'Running for the subway', 'Baking a cake', 'Looking for lost keys', 'Taking a selfie with a celebrity', 'Walking a very big dog'] } },
    { id: 'psychiatrist', name: 'Psychiatrist', pitch: 'One person must figure out the group’s secret rule.', min: 5, mins: 15, props: '', table: false, steps: [
      'One person (the psychiatrist) steps away.', 'Everyone else draws a secret rule for how they answer questions.', 'The psychiatrist comes back and asks anyone anything until they work out the rule.', 'Then someone else takes a turn.'],
      draw: { label: 'Draw a secret rule', secret: true, items: () => ['Answer as if you are the person on your left.', 'Every answer must mention a food.', 'Answer as if you are five years old.', 'Touch your ear before every answer.', 'Every answer starts with the last letter of the question.', 'Answer only with a question.', 'People wearing black always lie.', 'Answer as if you are on a cooking show.'] } },
    { id: 'mafia', name: 'Mafia', pitch: 'Classic social deduction. Find the Mafia before it’s too late.', min: 6, mins: 30, props: 'One narrator', table: false, steps: [
      'The narrator secretly picks one or two Mafia (tap shoulders while everyone has eyes closed).', 'Night: everyone closes their eyes; the Mafia silently choose someone to eliminate.', 'Day: the group discusses and votes someone out.', 'Town wins when all Mafia are caught; Mafia wins when they equal the town.'] },
    { id: 'fishbowl', name: 'Fishbowl', pitch: 'Three rounds, same clues: describe, one word, act.', min: 6, mins: 40, props: 'Paper, pens, a bowl', table: false, steps: [
      'Everyone writes 3–5 names or phrases on slips and drops them in the bowl.', 'Two teams take 60-second turns with one clue-giver.', 'Round 1: describe with any words. Round 2: one word only. Round 3: act it out.', 'Same slips every round. Most slips guessed wins.'] },
    { id: 'telephone', name: 'Telephone Pictionary', pitch: 'Write, draw, guess, repeat. Read the chaos at the end.', min: 5, mins: 20, props: 'Paper and pens', table: true, steps: [
      'Everyone writes a phrase at the top of a sheet and passes it left.', 'Draw the phrase you received, fold the paper to hide the phrase, pass left.', 'Write what you think the drawing shows, fold the drawing away, pass left.', 'Alternate until sheets come home, then read them out loud.'],
      draw: { label: 'Draw a starting phrase', items: () => ['A shark at a job interview', 'Grandma on a skateboard', 'A rainy day in Times Square', 'The pizza that got away', 'A robot learning to dance', 'Camping with a raccoon'] } },
    { id: 'spoons', name: 'Spoons', pitch: 'Fast card swapping, then a grab for the spoons.', min: 4, mins: 15, props: 'Deck of cards + spoons', table: true, steps: [
      'Put spoons in the middle: one fewer than the number of players.', 'Deal four cards each. Pass cards around quickly, always keeping four.', 'When you get four of a kind, quietly grab a spoon. Everyone else grabs one too.', 'Whoever is left without a spoon is out. Remove a spoon and play again.'] }
  ];

  /* ======================= style ======================= */
  if (!document.getElementById('ib-style')) document.head.insertAdjacentHTML('beforeend', `<style id="ib-style">
.ib{max-width:820px;margin:0 auto}
.ib-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
.ib-decks{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
@media(max-width:620px){.ib-decks{flex-wrap:nowrap;overflow-x:auto;margin-inline:calc(-1 * max(16px,4vw));padding:2px max(16px,4vw) 6px;scrollbar-width:none}.ib-decks::-webkit-scrollbar{display:none}.ib-decks .chip{flex:none}}
.ib-card{position:relative;overflow:hidden;border-radius:30px;background:var(--coral-xs);border:1px solid rgba(224,122,82,.25);padding:clamp(22px,5vw,40px);min-height:300px;display:flex;flex-direction:column;animation:ibIn .32s var(--pop)}
.ib-card.hot{background:var(--honey-s);border-color:rgba(242,183,102,.45)}
.ib-card::after{content:"";position:absolute;right:-30px;top:-30px;width:140px;height:140px;border-radius:50%;background:rgba(255,255,255,.55)}
.ib-card>*{position:relative;z-index:1}
.ib-meta{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:auto;padding-bottom:20px}
.ib-meta .tag{background:#fff}
.ib-q{font-size:clamp(23px,4.2vw,34px);line-height:1.25;font-weight:600;letter-spacing:-.02em;margin:0;text-wrap:balance}
.ib-pre{display:block;font-size:.95rem;font-weight:600;color:var(--coral-d);margin-bottom:6px;letter-spacing:0}
.ib-who{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:26px;padding-top:16px;border-top:1px dashed rgba(42,36,32,.15);font-size:.95rem}
.ib-av{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#fff;color:var(--coral-d);font-weight:700;font-size:.85rem;border:1px solid var(--line)}
.ib-ctrl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;margin:14px 0 22px}
.ib-ctrl .btn.primary{min-height:54px;font-size:1.05rem}
@keyframes ibIn{from{opacity:0;transform:translateY(10px) scale(.98)}}
.ib-players .chips{margin-top:10px}
.ib-players .chip[aria-pressed=false]{color:var(--muted);text-decoration:line-through;background:var(--soft)}
.ib-add{display:flex;gap:8px;margin-top:12px;max-width:360px}
.ib-add input{min-height:40px;padding:7px 14px;border-radius:999px}
.ib-x{border:0;background:none;padding:0;margin-left:2px;cursor:pointer;color:inherit;display:inline-grid;place-items:center}
.ib-x .ic{width:14px;height:14px}
.ib-filters{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px}
.ib-games{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:22px}
@media(max-width:700px){.ib-games{grid-template-columns:1fr}}
.ib-game{border:1px solid var(--line);border-radius:24px;background:#fff;padding:16px 18px;transition:border-color .12s,box-shadow .12s}
.ib-game.open{grid-column:1/-1;border:2px solid var(--coral)}
.ib-game.flash{animation:ibFlash 1.2s ease-out}
@keyframes ibFlash{0%{box-shadow:0 0 0 0 rgba(224,122,82,.6)}100%{box-shadow:0 0 0 14px rgba(224,122,82,0)}}
.ib-gh{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:start;width:100%;text-align:left;border:0;background:none;padding:0;cursor:pointer}
.ib-gh b{display:block;font-size:1.08rem}
.ib-gh .note{display:block;margin-top:2px}
.ib-gh .ic{width:20px;height:20px;color:var(--muted);transition:transform .2s;margin-top:4px}
.ib-game.open .ib-gh .ic{transform:rotate(180deg)}
.ib-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.ib-steps{margin:14px 0 0;padding-left:22px}
.ib-steps li{margin-bottom:6px}
.ib-draw{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:14px;padding:12px 14px;border-radius:18px;background:var(--soft)}
.ib-drawn{font-weight:600;font-size:1.05rem}
.ib-none{text-align:center;padding:26px;border:1px dashed var(--line);border-radius:24px;color:var(--muted);grid-column:1/-1}
</style>`);

  /* ======================= module ======================= */
  let kept = null; // keeps the deck position, view and filters when switching tabs
  Board.add({ id: 'icebreakers', mount(el, ctx) {
    const pKey = 'gather.board.players.' + (ctx.id || 'demo');
    const P = Object.assign({ added: [], off: [] }, ls.get(pKey, {}));
    const fresh = !kept;
    const S = kept || (kept = { view: 'questions', deck: 'mix', order: [], who: [], i: 0, f: { fit: true, table: false, noProps: false, short: false }, open: null, drawn: {} });

    const players = () => { const seen = new Set(), all = []; for (const n of [...ctx.people, ...P.added]) { const k = n.toLowerCase(); if (!seen.has(k)) { seen.add(k); all.push(n) } } return all };
    const active = () => players().filter(n => !P.off.includes(n.toLowerCase()));
    const saveP = () => ls.set(pKey, P);
    const initials = n => n.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

    function cardsOf(deck) { return deck === 'mix' ? DECKS.filter(d => d.id !== 'deep').flatMap(d => d.cards.map((t, k) => ({ d, t, k }))) : DECKS.find(d => d.id === deck).cards.map((t, k) => ({ d: DECKS.find(x => x.id === deck), t, k })) }
    function speaker(prev) { const a = active(); if (!a.length) return null; if (a.length === 1) return a[0]; let n; do { n = pick(a) } while (n === prev); return n }
    function deal() { S.order = shuffle(cardsOf(S.deck)); S.i = 0; S.who = [speaker(null)] }

    function vQuestions() {
      const c = S.order[S.i], d = c.d, who = S.who[S.i];
      const whoLine = d.id === 'likely' ? `<span class="tag">${ic('point')} Count to three, then everyone points</span>`
        : d.id === 'hot' ? (who ? `<span class="ib-av" aria-hidden="true">${esc(initials(who))}</span><span>Everyone votes 👍 or 👎, then <b>${esc(who)}</b> defends their side.</span>` : '<span>Everyone votes 👍 or 👎.</span>')
        : who ? `<span class="ib-av" aria-hidden="true">${esc(initials(who))}</span><span><b>${esc(who)}</b> answers first, then go around.</span>` : '<span class="muted">Add players below to pick who answers first.</span>';
      return `<div class="ib-decks" role="group" aria-label="Question deck">
          <button class="chip" data-a="deck" data-v="mix" aria-pressed="${S.deck === 'mix'}">${ic('shuffle')} Mix</button>
          ${DECKS.map(x => `<button class="chip" data-a="deck" data-v="${x.id}" aria-pressed="${S.deck === x.id}" title="${esc(x.hint)}">${ic(x.icon)} ${esc(x.name)}</button>`).join('')}
        </div>
        <article class="ib-card ${d.id === 'hot' ? 'hot' : ''}" aria-live="polite" aria-atomic="true">
          <div class="ib-meta"><span class="tag">${ic(d.icon)} ${esc(d.name)}</span><span class="note">${S.i + 1} / ${S.order.length}</span></div>
          <p class="ib-q">${d.prefix ? `<span class="ib-pre">${esc(d.prefix)}…</span>` : d.id === 'hot' ? '<span class="ib-pre">Agree or disagree?</span>' : ''}${esc(d.prefix ? c.t.charAt(0).toUpperCase() + c.t.slice(1) : c.t)}</p>
          <div class="ib-who">${whoLine}${who && d.id !== 'likely' && active().length > 1 ? `<button class="btn text sm" data-a="reroll">${ic('dice')} Someone else</button>` : ''}</div>
        </article>
        <div class="ib-ctrl"><button class="btn ghost" data-a="prev" ${S.i ? '' : 'disabled'} aria-label="Previous card">${ic('prev')}</button>
          <button class="btn primary" data-a="next">Next card ${ic('next')}</button></div>`;
    }

    function fits(g) {
      const n = active().length;
      return (!S.f.fit || !n || n >= g.min) && (!S.f.table || g.table) && (!S.f.noProps || !g.props) && (!S.f.short || g.mins <= 15);
    }
    function vGames() {
      const n = active().length, list = GAMES.filter(fits);
      return `<div class="ib-filters" role="group" aria-label="Filter games">
          ${n ? `<button class="chip" data-a="filter" data-v="fit" aria-pressed="${S.f.fit}">${ic('users')} Works for ${n}</button>` : ''}
          <button class="chip" data-a="filter" data-v="table" aria-pressed="${S.f.table}">${ic('table')} At the table</button>
          <button class="chip" data-a="filter" data-v="noProps" aria-pressed="${S.f.noProps}">${ic('box')} No props</button>
          <button class="chip" data-a="filter" data-v="short" aria-pressed="${S.f.short}">${ic('clock')} 15 min or less</button>
        </div>
        <p class="note" style="margin:0 0 14px">${list.length} of ${GAMES.length} games match.</p>
        <div class="ib-games">${list.length ? list.map(vGame).join('') : '<p class="ib-none">No games match these filters. Try turning one off.</p>'}</div>`;
    }
    function vGame(g) {
      const o = S.open === g.id, dr = S.drawn[g.id];
      return `<article class="ib-game ${o ? 'open' : ''}" id="g-${g.id}">
        <button class="ib-gh" data-a="toggle" data-v="${g.id}" aria-expanded="${o}" aria-controls="gb-${g.id}"><span><b>${esc(g.name)}</b><span class="note">${esc(g.pitch)}</span></span>${ic('down')}</button>
        <div class="ib-tags"><span class="tag">${ic('users')} ${g.min}+ players</span><span class="tag">${ic('clock')} ~${g.mins} min</span><span class="tag">${ic('box')} ${esc(g.props || 'No props')}</span>${g.table ? `<span class="tag">${ic('table')} At the table</span>` : ''}</div>
        <div id="gb-${g.id}" ${o ? '' : 'hidden'}>
          <ol class="ib-steps">${g.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
          ${g.draw ? `<div class="ib-draw"><button class="btn primary sm" data-a="draw" data-v="${g.id}">${ic('dice')} ${esc(g.draw.label)}</button>
            ${dr ? (g.draw.secret && !dr.shown ? `<button class="btn ghost sm" data-a="reveal" data-v="${g.id}">Tap to peek (keep it secret)</button>` : `<span class="ib-drawn" aria-live="polite">${esc(dr.t)}</span>`) : ''}</div>` : ''}
        </div></article>`;
    }

    function vPlayers() {
      const all = players(), n = active().length;
      return `<section class="box ib-players"><h2 style="margin:0">${ic('users')} Who’s here tonight <span class="note" style="font-weight:500">· ${n} playing</span></h2>
        <p class="note" style="margin:4px 0 0">${ctx.demo ? 'Demo names. Open the board from a gathering to load your group.' : 'Loaded from the gathering. Tap a name to sit them out; add anyone who didn’t answer.'}</p>
        <div class="chips">${all.map(p => { const on = !P.off.includes(p.toLowerCase()), mine = P.added.includes(p);
          return `<span class="chip" role="button" tabindex="0" data-a="player" data-v="${esc(p)}" aria-pressed="${on}">${esc(p)}${mine ? `<button class="ib-x" data-a="rm" data-v="${esc(p)}" aria-label="Remove ${esc(p)}">${ic('x')}</button>` : ''}</span>` }).join('')}</div>
        <form class="ib-add" data-a="add"><label class="sr" for="ib-name">Add a player</label><input id="ib-name" type="text" maxlength="30" placeholder="Add a name" autocomplete="off"><button class="btn ghost sm" type="submit">${ic('plus')} Add</button></form>
      </section>`;
    }

    function render() {
      const f = document.activeElement, fk = f && el.contains(f) ? f.dataset.a + '|' + (f.dataset.v || '') : null;
      el.innerHTML = `<div class="ib">
        <div class="ib-top"><div class="seg" role="group" aria-label="Icebreaker type">
          <button data-a="view" data-v="questions" aria-pressed="${S.view === 'questions'}">Questions</button>
          <button data-a="view" data-v="games" aria-pressed="${S.view === 'games'}">Games</button></div>
          ${S.view === 'games' ? `<button class="btn primary sm" data-a="pickgame">${ic('dice')} Pick a game for us</button>` : ''}</div>
        ${S.view === 'questions' ? vQuestions() : vGames()}
        ${vPlayers()}</div>`;
      if (fk) { const [a, v] = fk.split('|'); const t = [...el.querySelectorAll(`[data-a="${a}"]`)].find(x => (x.dataset.v || '') === v); if (t) t.focus() }
    }

    function next() { if (S.i < S.order.length - 1) { S.i++; if (!S.who[S.i]) S.who[S.i] = speaker(S.who[S.i - 1]) } else { const last = S.who[S.i]; deal(); S.who[0] = speaker(last); toast('New shuffle: all cards are back in the deck') } render() }
    function prev() { if (S.i) { S.i--; render() } }

    function onClick(e) {
      const t = e.target.closest('[data-a]'); if (!t || !el.contains(t) || t.tagName === 'FORM') return;
      const a = t.dataset.a, v = t.dataset.v;
      if (a === 'view') { S.view = v; render() }
      else if (a === 'deck') { S.deck = v; deal(); render() }
      else if (a === 'next') next();
      else if (a === 'prev') prev();
      else if (a === 'reroll') { S.who[S.i] = speaker(S.who[S.i]); render() }
      else if (a === 'filter') { S.f[v] = !S.f[v]; render() }
      else if (a === 'toggle') { S.open = S.open === v ? null : v; render() }
      else if (a === 'draw') { const g = GAMES.find(x => x.id === v), items = g.draw.items(); let n; do { n = pick(items) } while (items.length > 1 && S.drawn[v] && n === S.drawn[v].t); S.drawn[v] = { t: n, shown: !g.draw.secret }; render() }
      else if (a === 'reveal') { S.drawn[v].shown = true; render() }
      else if (a === 'pickgame') {
        const list = GAMES.filter(fits); if (!list.length) { toast('No games match your filters'); return }
        const g = list.length > 1 ? pick(list.filter(x => x.id !== S.open)) : list[0]; S.open = g.id; render();
        const card = el.querySelector('#g-' + g.id); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.classList.add('flash'); toast('Tonight’s game: ' + g.name);
      }
      else if (a === 'rm') { e.stopPropagation(); P.added = P.added.filter(x => x !== v); P.off = P.off.filter(x => x !== v.toLowerCase()); saveP(); render() }
      else if (a === 'player') { const k = v.toLowerCase(); P.off = P.off.includes(k) ? P.off.filter(x => x !== k) : [...P.off, k]; saveP(); render() }
    }
    function onSubmit(e) {
      if (!e.target.matches('[data-a="add"]')) return; e.preventDefault();
      const inp = el.querySelector('#ib-name'), n = inp.value.trim().replace(/\s+/g, ' ').slice(0, 30);
      if (!n) return;
      if (players().some(p => p.toLowerCase() === n.toLowerCase())) { toast(n + ' is already on the list'); return }
      P.added.push(n); P.off = P.off.filter(x => x !== n.toLowerCase()); saveP(); render(); el.querySelector('#ib-name').focus();
    }
    function onKey(e) {
      const t = e.target;
      if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('[data-a="player"]')) { e.preventDefault(); t.click(); return }
      if (S.view !== 'questions' || t.closest('input,textarea,select,.tabs')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next() } else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
    }

    if (fresh) deal(); render();
    el.addEventListener('click', onClick); el.addEventListener('submit', onSubmit); document.addEventListener('keydown', onKey);
    return () => { el.removeEventListener('click', onClick); el.removeEventListener('submit', onSubmit); document.removeEventListener('keydown', onKey) };
  } });
})();
