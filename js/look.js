/* Character looks: which image layers make up the player, and where things stand. */
(function () {
  'use strict';
  var A = 'assets/';

  // Every character image shares one 640x480 canvas: feet at y=462, centred at x=320.
  var SPRITE = { w: 640, h: 480, ground: 462 };

  // Ground line for each background, as a fraction of the picture height from the bottom,
  // and where the player and friend stand (in character-heights from the centre).
  var SCENES = {
    garden: { ground: 0.13, player: -0.32, friend: 0.34, friendGround: 0.13 },
    picnic: { ground: 0.10, player: -0.34, friend: 0.34, friendGround: 0.10 },
    spa: { ground: 0.06, player: -0.30, friend: 0.36, friendGround: 0.06 },
    closet: { ground: 0.235, player: 0.0, friend: 0.62, friendGround: 0.07 },
  };

  function bg(scene) { return A + 'bg/' + scene + '.jpg'; }

  function playerLayers(look, face) {
    var layers = [];
    if (look.top === 'dress') {
      layers.push(A + 'doll/body-dress.webp');
    } else {
      layers.push(A + 'doll/body-base.webp');
      layers.push(A + 'doll/bottom-' + look.bottom + '.webp');
      if (look.top !== 'tank') layers.push(A + 'doll/top-' + look.top + '.webp');
    }
    layers.push(A + 'doll/head-' + look.hair + '-' + face + '.webp');
    return layers;
  }

  function friend(id, pose) { return A + 'friends/' + id + '-' + (pose || 'stand') + '.webp'; }
  function portrait(id, mood) { return A + 'friends/' + (id || 'berry') + '-face-' + (mood || 'smile') + '.webp'; }
  function frame(anim, i) { return A + 'anim/' + anim + '-' + i + '.webp'; }

  function allAssets(story) {
    var list = [];
    ['garden', 'picnic', 'spa', 'closet'].forEach(function (s) { list.push(bg(s), A + 'bg/' + s + '-thumb.jpg'); });
    ['dress', 'base'].forEach(function (b) { list.push(A + 'doll/body-' + b + '.webp'); });
    story.bottoms.forEach(function (b) { list.push(A + 'doll/bottom-' + b.id + '.webp', A + 'ui/cloth-' + b.id + '.webp'); });
    story.tops.forEach(function (t) {
      if (t.id !== 'dress' && t.id !== 'tank') list.push(A + 'doll/top-' + t.id + '.webp', A + 'ui/cloth-' + t.id + '.webp');
    });
    story.hairstyles.forEach(function (h) {
      ['sleepy', 'unsure', 'curious', 'smile', 'happy'].forEach(function (f) { list.push(A + 'doll/head-' + h.id + '-' + f + '.webp'); });
    });
    story.friends.forEach(function (f) {
      list.push(friend(f.id, 'stand'), friend(f.id, 'wave'));
      ['calm', 'think', 'smile', 'joy'].forEach(function (m) { list.push(portrait(f.id, m)); });
    });
    for (var i = 1; i <= 6; i++) list.push(frame('teeth', i), frame('wash', i));
    story.snacks.forEach(function (s) { list.push(A + 'snacks/' + s.id + '.jpg'); });
    list.push(A + 'sprites/player-sit.webp');
    ['star-smile', 'sparkle', 'stars', 'hearts', 'flower', 'burst', 'sparkle-line', 'flower-line'].forEach(function (d) { list.push(A + 'doodles/' + d + '.svg'); });
    ['bubble', 'bubble-you', 'tail', 'tail-you', 'tag', 'tag-on', 'tag-done', 'tag-gold', 'tag-rose', 'scallop', 'scallop-cream', 'grain'].forEach(function (u) { list.push(A + 'ui/' + u + '.svg'); });
    return list;
  }

  window.BerryLook = {
    SPRITE: SPRITE, SCENES: SCENES, bg: bg, playerLayers: playerLayers,
    friend: friend, portrait: portrait, frame: frame, allAssets: allAssets,
    sit: A + 'sprites/player-sit.webp', snack: function (id) { return A + 'snacks/' + id + '.jpg'; },
    cloth: function (id) { return A + 'ui/cloth-' + id + '.webp'; },
    thumb: function (scene) { return A + 'bg/' + scene + '-thumb.jpg'; },
  };
})();
