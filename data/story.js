/*
 * My Berry Best Friends: story and dialogue.
 *
 * All of the words in the game live here, apart from button labels in index.html.
 * Edit lines freely; the game reads this file at start-up. {nickname} is replaced
 * with the player's chosen berry nickname.
 *
 * Step types used in the scripts below:
 *   { scene: 'garden' }                     change the background (garden, picnic, spa, closet)
 *   { friend: 'enter' | 'leave', pose }     show or hide the berry friend ('stand' or 'wave')
 *   { player: 'sit' | 'stand' }             player pose
 *   { face: 'sleepy' }                      set the player's expression for the next lines
 *   { narrate: '...' }                      a narrator bubble (click to continue)
 *   { say: 'friend' | 'you', text, mood }   a speech bubble; mood picks the friend's portrait
 *   { choose: [ { label, reply, go } ] }    response buttons; reply is said by the player,
 *                                           go jumps to another script by name
 *   { picker: 'name' | 'hair' | 'outfit' | 'snack' | 'keepsake' }   open a pop-up panel
 *   { play: 'teeth' | 'wash' }              play a sprite-sheet animation slowly
 *   { done: 'teeth' }                       mark an activity as cared for (moves a progress berry)
 *   { go: 'hair' }                           jump to another script
 */
window.BERRY_STORY = {
  title: 'My Berry Best Friends',

  speakers: {
    berry: { name: 'Berry' },
    bunny: { name: 'Bunny' },
    kitty: { name: 'Kitty' },
    squirrel: { name: 'Squirrel' },
    you: { name: '{nickname}' },
  },

  // Nickname game: one word from each list.
  nickname: {
    adjectives: ['Sleepy', 'Cozy', 'Shy', 'Sunny', 'Dreamy', 'Gentle', 'Fluffy', 'Sparkly', 'Quiet', 'Giggly', 'Snuggly', 'Brave'],
    fruits: ['Strawberry', 'Peach', 'Blueberry', 'Raspberry', 'Cherry', 'Plum', 'Kiwi', 'Melon', 'Lemon', 'Blackberry', 'Mango', 'Grape'],
  },

  // The cozy moments, in story order. Each fills a progress berry when it's done.
  activities: {
    teeth: { label: 'Brush teeth' },
    hair: { label: 'Wash & style hair' },
    snack: { label: 'Snack pause' },
    outfit: { label: 'Get dressed for the picnic' },
  },

  hairstyles: [
    { id: 'messy', label: 'Fluffy & free' },
    { id: 'bob', label: 'Neat bob' },
    { id: 'bow', label: 'Bow & waves' },
    { id: 'pony', label: 'Side pony' },
    { id: 'buns', label: 'Cozy buns' },
  ],
  tops: [
    { id: 'dress', label: 'Comfy dress' },
    { id: 'tank', label: 'Tank top' },
    { id: 'cardigan', label: 'Cardigan' },
    { id: 'blouse', label: 'Blouse' },
    { id: 'hoodie', label: 'Hoodie' },
  ],
  bottoms: [
    { id: 'shorts', label: 'Leafy shorts' },
    { id: 'skirt', label: 'Twirly skirt' },
    { id: 'gingham', label: 'Gingham shorts' },
  ],
  // Closet buttons (the arrows beside the character switch tops and bottoms).
  closet: { done: 'Feels like me!', back: 'Keep what I have on' },

  snacks: [
    { id: 'berries', label: 'Berry bowl' },
    { id: 'apples', label: 'Apple slices' },
    { id: 'sandwich', label: 'Little sandwiches' },
    { id: 'water', label: 'A cool sip of water' },
  ],
  scenes: [
    { id: 'picnic', label: 'Picnic' },
    { id: 'garden', label: 'Garden' },
    { id: 'spa', label: 'Mini spa' },
    { id: 'closet', label: 'Closet' },
  ],
  poses: [
    { id: 'smile', label: 'Smile' },
    { id: 'happy', label: 'Happy' },
    { id: 'hop', label: 'Hop' },
    { id: 'peaceful', label: 'Peaceful' },
  ],
  friends: [
    { id: 'berry', label: 'Berry' },
    { id: 'bunny', label: 'Bunny' },
    { id: 'kitty', label: 'Kitty' },
    { id: 'squirrel', label: 'Squirrel' },
  ],

  // Said after an activity, one at a time, in order.
  affirmations: [
    'You showed up for yourself, even in a small way.',
    'I’m glad we got to do this together.',
    'You don’t have to do everything at once.',
    'That little smile looks like it belongs to you.',
  ],

  scripts: {
    intro: [
      { scene: 'garden' },
      { player: 'sit' },
      { face: 'sleepy' },
      { narrate: 'It’s a droopy kind of day in the berry garden.' },
      { narrate: 'Someone is sitting quietly in the grass, feeling sleepy and a little unsure.' },
      { friend: 'enter', pose: 'wave' },
      { player: 'stand' },
      { face: 'curious' },
      { say: 'friend', mood: 'joy', text: 'Oh! Hi there! Who berry might you be?' },
      { picker: 'name' },
      { friend: 'pose', pose: 'stand' },
      { say: 'friend', mood: 'smile', text: 'Ooh, {nickname}! That’s berry cute. It’s nice to meet you!' },
      { say: 'friend', mood: 'smile', text: 'I’m Berry. I was out for a little stroll.' },
      { face: 'unsure' },
      { say: 'friend', mood: 'think', text: 'You seem a little droopy today. Would you like some company?' },
      { choose: [
        { label: 'Maybe a little… I’m feeling kind of droopy.', reply: true },
        { label: 'I’m not sure yet.', reply: true },
        { label: 'Okay, I’d like that!', reply: true },
      ] },
      { say: 'friend', mood: 'smile', text: 'That’s okay. We’ll have a sweet little day together.' },
      { say: 'friend', mood: 'joy', text: 'Come on, let\u2019s go meet my friends! They\u2019re all so nice.' },
      { go: 'teeth' },
    ],

    // The story goes through the scenes in this order:
    // intro (garden) -> teeth (spa, Bunny) -> hair (spa, Kitty) -> snack (picnic, Squirrel)
    // -> outfit (closet, Berry) -> keepsake (picnic, everyone).
    hubLines: { keepsake: 'Keepsake picture' },

    teeth: [
      { scene: 'spa' },
      { friend: 'enter', who: 'bunny', pose: 'wave' },
      { say: 'friend', mood: 'joy', text: 'Hi hi! I\u2019m Bunny, Berry\u2019s friend. I\u2019ll keep you company!' },
      { say: 'friend', mood: 'smile', text: 'A little fresh-and-clean moment. Want to give it a try?' },
      { choose: [
        { label: 'Okay, let’s try.', go: 'teethPlay' },
        { label: 'Maybe not today.', go: 'teethSkip' },
      ] },
    ],
    teethPlay: [
      { narrate: 'Brush, brush… a minty little moment.' , auto: true },
      { play: 'teeth' },
      { done: 'teeth' },
      { say: 'friend', mood: 'joy', text: 'You took a moment to care for yourself. That counts, {nickname}!' },
      { affirm: true },
      { say: 'friend', mood: 'smile', text: 'My friend Kitty is just next door. Let\u2019s say hi!' },
      { go: 'hair' },
    ],
    teethSkip: [
      { say: 'friend', mood: 'smile', text: 'That\u2019s okay! My friend Kitty is just next door. Let\u2019s say hi!' },
      { go: 'hair' },
    ],

    hair: [
      { scene: 'spa' },
      { friend: 'enter', who: 'kitty', pose: 'wave' },
      { say: 'friend', mood: 'joy', text: 'Mew! I\u2019m Kitty. Bubbles and brushing are my favorite things!' },
      { say: 'friend', mood: 'smile', text: 'Your hair can be messy, neat, fluffy, or anything in between. What sounds fun today?' },
      { choose: [
        { label: 'A warm, bubbly wash.', go: 'hairWash' },
        { label: 'Just try a new style.', go: 'hairStyle' },
        { label: 'I like it fluffy as it is.', go: 'hairKeep' },
      ] },
    ],
    hairWash: [
      { narrate: 'Warm water, soft bubbles… splish, splash.', auto: true },
      { play: 'wash' },
      { say: 'friend', mood: 'joy', text: 'Ahh, all fresh and cozy! Want to pick a style?' },
      { go: 'hairStyle' },
    ],
    hairStyle: [
      { picker: 'hair' },
      { done: 'hair' },
      { say: 'friend', mood: 'joy', text: 'That style feels so you!' },
      { affirm: true },
      { go: 'toSnack' },
    ],
    hairKeep: [
      { done: 'hair' },
      { say: 'friend', mood: 'smile', text: 'Fluffy and free is a lovely way to be.' },
      { affirm: true },
      { go: 'toSnack' },
    ],
    toSnack: [
      { say: 'friend', mood: 'joy', text: 'I think I smell snacks outside. Squirrel must be here!' },
      { go: 'snack' },
    ],

    outfit: [
      { scene: 'closet' },
      { friend: 'enter', who: 'berry', pose: 'stand' },
      { say: 'friend', mood: 'smile', text: 'Pick whatever feels comfy or makes you smile. Tap the arrows to try things on!', auto: true },
      { picker: 'outfit' },
      { done: 'outfit' },
      { say: 'friend', mood: 'joy', text: 'I love seeing you choose what feels like you.' },
      { say: 'friend', mood: 'joy', text: 'Now let\u2019s go have our picnic!' },
      { go: 'keepsake' },
    ],

    snack: [
      { scene: 'picnic' },
      { friend: 'enter', who: 'squirrel', pose: 'wave' },
      { say: 'friend', mood: 'joy', text: 'Oh, hello! I\u2019m Squirrel. I brought some snacks to share!' },
      { say: 'friend', mood: 'smile', text: 'A snack can give your body a little fuel. Which one sounds cozy to you?' },
      { picker: 'snack' },
    ],
    snackAte: [
      { narrate: 'Nibble, nibble. Yum!', auto: true },
      { done: 'snack' },
      { say: 'friend', mood: 'joy', text: 'You listened to what sounded good to you. That was a kind choice.' },
      { affirm: true },
      { go: 'toOutfit' },
    ],
    snackSkip: [
      { say: 'friend', mood: 'smile', text: 'That\u2019s okay! Listening to your body is a kind choice too.' },
      { go: 'toOutfit' },
    ],
    toOutfit: [
      { say: 'friend', mood: 'joy', text: 'Let\u2019s all have a picnic together! Berry has the comfiest closet for getting ready.' },
      { go: 'outfit' },
    ],
    outfitKeep: [
      { say: 'friend', mood: 'smile', text: 'What you have on is perfect. Comfy is always in style!' },
      { done: 'outfit' },
      { go: 'keepsake' },
    ],

    keepsake: [
      { scene: 'picnic' },
      { friend: 'enter', who: 'berry', pose: 'wave' },
      { crew: true },
      { say: 'friend', mood: 'joy', text: 'Look, Bunny, Kitty and Squirrel all came to our picnic!' },
      { say: 'friend', mood: 'smile', text: 'Let\u2019s make a little picture to remember today!' },
      { picker: 'keepsake' },
      { ending: true },
    ],
  },

  ending: {
    lines: [
      'Look at us! A little picture of a day we spent being kind to ourselves.',
      'You were berry brave today, {nickname}. Come back whenever you want another cozy day together!',
    ],
    caption: '{nickname} & friends',
    subcaption: 'a cozy berry day',
    downloadName: 'my-berry-best-friends.png',
    // Share sends only the picture, plus this invite and a link to the game's start.
    shareTitle: 'My Berry Best Friends',
    shareText: 'Spend a day with your very own berry best friends!',
    shareFallback: 'Picture saved! The invite and game link are copied, ready to paste.',
    linkFailed: 'Picture saved! Share it with this invite:',
    sharedIntro: 'Someone shared a cozy berry keepsake with you!',
  },
};
