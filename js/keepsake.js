/* The keepsake picture: drawing it, and saving the choices in a share link. */
(function () {
  'use strict';
  var L = window.BerryLook;
  var W = 1672, H = 941;          // same size as the backgrounds
  var CH = 560;                   // character canvas height in the picture
  var SLOTS = [300, -300, 575, -575];
  var FACE = { smile: 'smile', happy: 'happy', hop: 'happy', peaceful: 'sleepy' };
  var cache = {};

  function img(src) {
    if (!cache[src]) {
      cache[src] = new Promise(function (resolve, reject) {
        var i = new Image();
        i.onload = function () { resolve(i); };
        i.onerror = function () { reject(new Error('Could not load ' + src)); };
        i.src = src;
      });
    }
    return cache[src];
  }

  function drawChar(ctx, image, cx, groundY) {
    var s = CH / L.SPRITE.h;
    ctx.drawImage(image, cx - L.SPRITE.w / 2 * s, groundY - L.SPRITE.ground * s, L.SPRITE.w * s, L.SPRITE.h * s);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  var FONT = '"Nunito", "Varela Round", ui-rounded, "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", system-ui, sans-serif';

  /** Draw the keepsake for a selection onto a canvas. sel: {scene, pose, friends[], look, caption, subcaption} */
  function render(canvas, sel) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var scene = L.SCENES[sel.scene] || L.SCENES.picnic;
    var face = FACE[sel.pose] || 'smile';
    var srcs = [L.bg(sel.scene)].concat(L.playerLayers(sel.look, face));
    var friendSrcs = sel.friends.map(function (f) { return L.friend(f, 'wave'); });
    var doodles = Promise.all(DOODLES.map(function (d) { return img('assets/doodles/' + d[0] + '.svg').catch(function () { return null; }); }));
    var fonts = document.fonts ? Promise.all([
      document.fonts.load('800 54px Sniglet'), document.fonts.load('30px "Patrick Hand"'),
    ]).catch(function () {}) : Promise.resolve();
    return Promise.all([Promise.all(srcs.concat(friendSrcs).map(img)), doodles, fonts]).then(function (both) {
      var images = both[0], stickers = both[1];
      ctx.drawImage(images[0], 0, 0, W, H);
      var layers = images.slice(1, srcs.length);
      var friends = images.slice(srcs.length);
      var ground = H * (1 - scene.ground);
      var fGround = H * (1 - (scene.friendGround || scene.ground));
      // friends further out are drawn first so nearer ones overlap them
      var order = friends.map(function (im, i) { return i; }).sort(function (a, b) { return b - a; });
      order.forEach(function (i) {
        var off = SLOTS[i % SLOTS.length];
        if (sel.scene === 'closet') off = off * 1.1 + (off > 0 ? 40 : -40);
        drawChar(ctx, friends[i], W / 2 + off, fGround);
      });
      var lift = sel.pose === 'hop' ? 46 : 0;
      if (lift) { // a soft shadow and two little bounce marks
        ctx.save();
        ctx.fillStyle = 'rgba(107, 47, 63, 0.18)';
        ctx.beginPath(); ctx.ellipse(W / 2, ground - 4, 70, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(107, 47, 63, 0.55)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        [-1, 1].forEach(function (d) {
          for (var k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.moveTo(W / 2 + d * (88 + k * 6), ground - 14 - k * 26);
            ctx.lineTo(W / 2 + d * (124 + k * 10), ground - 22 - k * 30);
            ctx.stroke();
          }
        });
        ctx.restore();
      }
      layers.forEach(function (im) { drawChar(ctx, im, W / 2, ground - lift); });
      sparkles(ctx, stickers);
      caption(ctx, sel.caption, sel.subcaption);
      frame(ctx);
      return canvas;
    });
  }

  // doodle stickers: [file, x, y (fractions of the picture), size, rotation in degrees]
  var DOODLES = [
    ['star-smile', 0.075, 0.13, 120, -14], ['sparkle', 0.93, 0.12, 110, 8], ['hearts', 0.08, 0.5, 96, -8],
    ['flower', 0.925, 0.46, 92, 12], ['stars', 0.24, 0.2, 84, 0], ['sparkle-line', 0.76, 0.2, 80, -6],
  ];

  function sparkles(ctx, stickers) {
    stickers.forEach(function (im, i) {
      if (!im) return;
      var d = DOODLES[i];
      ctx.save();
      ctx.translate(d[1] * W, d[2] * H); ctx.rotate(d[4] * Math.PI / 180);
      ctx.drawImage(im, -d[3] / 2, -d[3] / 2, d[3], d[3]);
      ctx.restore();
    });
  }

  // a hand-cut label of polka-dot card, stitched and taped onto the picture
  function caption(ctx, text, sub) {
    ctx.save();
    ctx.font = '800 56px Sniglet, ' + FONT;
    var w = Math.max(ctx.measureText(text).width, 320) + 120, h = 136;
    ctx.translate(W / 2, 52 + h / 2); ctx.rotate(-1.6 * Math.PI / 180);
    var x = -w / 2, y = -h / 2;
    ctx.shadowColor = 'rgba(107, 47, 63, 0.22)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = '#fde5ec'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save(); roundRect(ctx, x, y, w, h, 14); ctx.clip();
    ctx.fillStyle = '#f5b9cb';
    for (var dy = y + 8; dy < y + h; dy += 20) for (var dx = x + 8 + ((dy - y) % 40 ? 10 : 0); dx < x + w; dx += 20) {
      ctx.beginPath(); ctx.arc(dx, dy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.setLineDash([12, 9]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(201, 96, 130, 0.55)';
    roundRect(ctx, x + 10, y + 10, w - 20, h - 20, 9); ctx.stroke(); ctx.setLineDash([]);
    tape(ctx, x + 14, y - 6, -10, 'rgba(203, 184, 236, 0.88)');
    tape(ctx, x + w - 110, y - 8, 8, 'rgba(243, 160, 185, 0.88)');
    ctx.fillStyle = '#6b2f3f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, y + 56);
    ctx.font = '34px "Patrick Hand", ' + FONT; ctx.fillStyle = '#b0566f';
    ctx.fillText(sub, 0, y + 104);
    ctx.restore();
  }

  function tape(ctx, x, y, deg, color) {
    ctx.save(); ctx.translate(x + 48, y + 14); ctx.rotate(deg * Math.PI / 180);
    ctx.fillStyle = color; ctx.fillRect(-48, -14, 96, 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (var i = -48; i < 48; i += 14) ctx.fillRect(i, -14, 7, 28);
    ctx.restore();
  }

  function frame(ctx) {
    ctx.save();
    ctx.lineWidth = 26; ctx.strokeStyle = '#fff6e9';
    ctx.strokeRect(13, 13, W - 26, H - 26);
    ctx.lineWidth = 4; ctx.strokeStyle = '#d98ba0';
    roundRect(ctx, 30, 30, W - 60, H - 60, 18); ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------- share links
  function ids(list) { return list.map(function (x) { return x.id; }); }

  /** Selection -> URL query string. Names are stored as list positions, so links can't carry other text. */
  function encode(story, s) {
    var p = new URLSearchParams();
    p.set('keepsake', '1');
    p.set('n', story.nickname.adjectives.indexOf(s.adjective) + '-' + story.nickname.fruits.indexOf(s.fruit));
    p.set('hair', s.look.hair); p.set('top', s.look.top); p.set('bottom', s.look.bottom);
    p.set('pose', s.pose); p.set('scene', s.scene); p.set('friends', s.friends.join('.'));
    return p.toString();
  }

  /** URL query string -> selection, or null. Anything unknown falls back to a default. */
  function decode(story, query) {
    var p = new URLSearchParams(query);
    if (!p.has('keepsake')) return null;
    function pick(key, list, def) { var v = p.get(key); return ids(list).indexOf(v) >= 0 ? v : def; }
    var n = (p.get('n') || '').split('-').map(function (x) { return parseInt(x, 10); });
    var adj = story.nickname.adjectives[n[0]] || story.nickname.adjectives[0];
    var fruit = story.nickname.fruits[n[1]] || story.nickname.fruits[0];
    var friends = (p.get('friends') || '').split('.').filter(function (f, i, a) {
      return ids(story.friends).indexOf(f) >= 0 && a.indexOf(f) === i;
    });
    return {
      adjective: adj, fruit: fruit,
      look: { hair: pick('hair', story.hairstyles, 'messy'), top: pick('top', story.tops, 'dress'), bottom: pick('bottom', story.bottoms, 'shorts') },
      pose: pick('pose', story.poses, 'smile'), scene: pick('scene', story.scenes, 'picnic'), friends: friends,
    };
  }

  window.BerryKeepsake = { render: render, encode: encode, decode: decode, preload: img, W: W, H: H };
})();
