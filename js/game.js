/* My Berry Best Friends: the story player, panels and screens.
 * All words come from data/story.js; site settings from data/config.js. */
(function () {
  'use strict';

  var S = window.BERRY_STORY;
  var CONFIG = window.BERRY_CONFIG || {};
  var L = window.BerryLook;
  var K = window.BerryKeepsake;
  var ACTIVITIES = Object.keys(S.activities);
  var DOODLES = ['sparkle', 'hearts', 'star-smile', 'stars', 'burst', 'flower'];
  var MOOD_FACES = ['unsure', 'curious', 'smile', 'happy', 'happy'];

  var $ = function (id) { return document.getElementById(id); };
  var app = $('app');
  var el = {
    stage: $('stage'), bg: $('bg'), player: $('player'), friend: $('friend'), fx: $('fx'),
    bubble: $('bubble'), portrait: $('portrait'), speaker: $('speaker'), line: $('line'), choices: $('choices'),
    progress: $('progress'), panelWrap: $('panelWrap'), panel: $('panel'), panelTitle: $('panelTitle'),
    panelBody: $('panelBody'), panelFoot: $('panelFoot'), final: $('final'), postcard: $('postcard'),
    title: $('title'), startBtn: $('startBtn'), toast: $('toast'),
  };

  // ------------------------------------------------------------------ state
  var state;
  function freshState() {
    return {
      adjective: S.nickname.adjectives[0], fruit: S.nickname.fruits[1],
      look: { hair: 'messy', top: 'dress', bottom: 'shorts' },
      face: 'sleepy', pose: 'sit', scene: 'garden',
      friendShown: false, friendPose: 'stand',
      done: {}, affirm: 0, metFriend: false, inHub: false,
      keep: { pose: 'happy', friends: ['berry'], scene: 'picnic' },
    };
  }
  var runId = 0;            // bumps on restart, so a running script stops
  var lastFocus = null;

  function nickname() { return state.adjective + ' ' + state.fruit; }
  function fill(text) { return String(text).replace(/\{nickname\}/g, nickname()); }
  function doneCount() { return ACTIVITIES.filter(function (a) { return state.done[a]; }).length; }

  // ------------------------------------------------------------------ layout
  // The background covers the screen, anchored to the bottom. Characters are sized from
  // the screen, stand on the scene's ground line, and are placed around the centre.
  var BG_W = 1672, BG_H = 941;
  var view = { w: 0, h: 0, ch: 0, worldH: 0 };

  function layout() {
    var w = el.stage.clientWidth, h = el.stage.clientHeight;
    var scale = Math.max(w / BG_W, h / BG_H);
    view.w = w; view.h = h; view.worldH = BG_H * scale;
    view.ch = Math.round(Math.min(h * 0.56, w * 0.78, 560));
    placeActors();
  }

  function placeActor(node, offset, groundFrac) {
    var ch = view.ch, cw = ch * L.SPRITE.w / L.SPRITE.h;
    var groundY = view.h - view.worldH * groundFrac;
    node.style.width = cw + 'px';
    node.style.height = ch + 'px';
    node.style.left = (view.w / 2 + offset * ch - cw / 2) + 'px';
    node.style.top = (groundY - ch * L.SPRITE.ground / L.SPRITE.h) + 'px';
  }

  function placeCloset() {
    var ui = $('closetUI');
    if (ui.classList.contains('is-hidden')) return;
    var ch = view.ch;
    var left = parseFloat(el.player.style.left), top = parseFloat(el.player.style.top), w = parseFloat(el.player.style.width);
    var cx = left + w / 2, dx = Math.max(ch * 0.3, 52);
    var rows = { top: top + ch * 0.6, bot: top + ch * 0.76 };
    [['topPrev', -1, 'top'], ['topNext', 1, 'top'], ['botPrev', -1, 'bot'], ['botNext', 1, 'bot']].forEach(function (a) {
      var b = $(a[0]);
      b.style.left = (cx + a[1] * dx) + 'px';
      b.style.top = rows[a[2]] + 'px';
    });
    var tag = $('closetTag');
    tag.style.left = cx + 'px';
    tag.style.top = (top + ch * L.SPRITE.ground / L.SPRITE.h + 8) + 'px';
  }

  function placeActors() {
    var sc = L.SCENES[state ? state.scene : 'garden'];
    var alone = !state || !state.friendShown;
    placeActor(el.player, alone && state && state.scene !== 'closet' ? -0.05 : sc.player, sc.ground);
    placeActor(el.friend, sc.friend, sc.friendGround);
    placeCloset();
  }

  // ------------------------------------------------------------------ drawing the scene
  function setLayers(node, srcs) {
    var imgs = node.querySelectorAll('img');
    srcs.forEach(function (src, i) {
      var im = imgs[i];
      if (!im) { im = document.createElement('img'); im.alt = ''; im.draggable = false; node.appendChild(im); }
      if (im.getAttribute('src') !== src) im.src = src;
    });
    for (var j = srcs.length; j < imgs.length; j++) node.removeChild(imgs[j]);
  }

  function drawPlayer() {
    if (state.pose === 'sit') setLayers(el.player, [L.sit]);
    else if (state.pose === 'anim') return;
    else setLayers(el.player, L.playerLayers(state.look, state.face));
  }

  function drawFriend() {
    el.friend.classList.toggle('is-hidden', !state.friendShown);
    setLayers(el.friend, [L.friend('berry', state.friendPose)]);
  }

  function setScene(scene) {
    if (state.scene === scene && el.bg.getAttribute('src')) return Promise.resolve();
    state.scene = scene;
    app.classList.add('is-fading');
    return wait(220).then(function () {
      el.bg.src = L.bg(scene);
      app.dataset.scene = scene;
      placeActors();
      app.classList.remove('is-fading');
    });
  }

  function drawProgress() {
    el.progress.innerHTML = '';
    ACTIVITIES.forEach(function (a) {
      var li = document.createElement('li');
      li.className = 'berry' + (state.done[a] ? ' is-done' : '');
      li.title = S.activities[a].label + (state.done[a] ? ' ✓' : '');
      li.setAttribute('aria-label', li.title);
      el.progress.appendChild(li);
    });
    var f = document.createElement('li');
    f.className = 'flower' + (state.keepsakeMade ? ' is-done' : '');
    f.title = S.scripts.hubLines.keepsake; f.setAttribute('aria-label', f.title);
    el.progress.appendChild(f);
  }

  function sparkle(node, n) {
    var r = node.getBoundingClientRect(), s = el.stage.getBoundingClientRect();
    for (var i = 0; i < (n || 7); i++) {
      var sp = document.createElement('span');
      sp.className = 'sparkle';
      var d = document.createElement('img'); d.alt = '';
      d.src = 'assets/doodles/' + DOODLES[i % DOODLES.length] + '.svg';
      sp.appendChild(d);
      sp.style.left = (r.left - s.left + r.width * (0.3 + Math.random() * 0.4)) + 'px';
      sp.style.top = (r.top - s.top + r.height * (0.15 + Math.random() * 0.5)) + 'px';
      sp.style.animationDelay = (i * 0.09) + 's';
      el.fx.appendChild(sp);
      setTimeout(function (x) { x.remove(); }, 1800, sp);
    }
  }

  // ------------------------------------------------------------------ dialogue
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var advance = null; // resolves the bubble that is waiting for a click

  function showBubble(who, text, mood, opts) {
    opts = opts || {};
    el.choices.innerHTML = '';
    el.bubble.className = 'who-' + who + (opts.auto ? ' is-auto' : '');
    el.speaker.textContent = who === 'narrator' ? '' : fill(S.speakers[who].name);
    el.line.textContent = fill(text);
    var deco = el.bubble.querySelector('.deco-a');
    deco.style.transform = 'rotate(' + (Math.random() * 30 - 18).toFixed(0) + 'deg)';
    if (who === 'friend') { el.portrait.src = L.portrait(mood); el.portrait.hidden = false; }
    else el.portrait.hidden = true;
    // restart the little pop-in animation
    void el.bubble.offsetWidth; el.bubble.classList.add('pop');
    if (opts.auto) return Promise.resolve();
    return new Promise(function (resolve) {
      advance = function () { advance = null; resolve(); };
      if (!panelOpen()) el.bubble.focus({ preventScroll: true });
      if (opts.timeout) setTimeout(function () { if (advance) advance(); }, opts.timeout);
    });
  }

  function hideBubble() { el.bubble.className = 'is-hidden'; advance = null; }

  el.bubble.addEventListener('click', function () { if (advance) advance(); });

  function showChoices(options, noFocus) {
    return new Promise(function (resolve) {
      el.choices.innerHTML = '';
      el.bubble.classList.add('has-choices');
      options.forEach(function (opt, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn choice' + (opt.cls ? ' ' + opt.cls : '');
        if (opt.icon) {
          var ic = document.createElement('span'); ic.className = 'ico ico-' + opt.icon; ic.setAttribute('aria-hidden', 'true');
          b.appendChild(ic);
        }
        b.appendChild(document.createTextNode(fill(opt.label)));
        b.addEventListener('click', function () { el.choices.innerHTML = ''; resolve(opt); });
        el.choices.appendChild(b);
        if (i === 0 && !noFocus) setTimeout(function () { if (!panelOpen()) b.focus({ preventScroll: true }); }, 30);
      });
    });
  }

  // ------------------------------------------------------------------ the story runner
  function run(name) {
    var id = runId;
    var steps = S.scripts[name];
    var i = 0;
    function next() {
      if (id !== runId) return Promise.resolve();
      if (i >= steps.length) return Promise.resolve();
      var step = steps[i++];
      // a line followed by choices shows the choices straight away
      if ((step.say || step.narrate) && steps[i] && steps[i].choose) step = Object.assign({ auto: true }, step);
      return doStep(step).then(function (jump) {
        if (id !== runId) return;
        if (jump) return run(jump);
        return next();
      });
    }
    return next();
  }

  function doStep(st) {
    if (st.scene) return setScene(st.scene);
    if (st.player) { state.pose = st.player; drawPlayer(); placeActors(); return wait(st.player === 'stand' ? 250 : 0); }
    if (st.face) { state.face = st.face; drawPlayer(); return Promise.resolve(); }
    if (st.friend) {
      if (st.friend === 'enter') {
        state.friendShown = true; state.friendPose = st.pose || 'stand'; state.metFriend = true;
        drawFriend(); placeActors();
        el.friend.classList.remove('enter'); void el.friend.offsetWidth; el.friend.classList.add('enter');
        return wait(650);
      }
      if (st.friend === 'leave') { state.friendShown = false; drawFriend(); return Promise.resolve(); }
      state.friendPose = st.pose; drawFriend(); return Promise.resolve();
    }
    if (st.narrate) return showBubble('narrator', st.narrate, null, { auto: st.auto });
    if (st.say) return showBubble(st.say, st.text, st.mood, { auto: st.auto });
    if (st.choose) {
      return showChoices(st.choose).then(function (opt) {
        if (opt.reply) return showBubble('you', opt.label, null, { timeout: 1600 }).then(function () { return opt.go; });
        return opt.go;
      });
    }
    if (st.picker) return PICKERS[st.picker]();
    if (st.play) return play(st.play);
    if (st.done) {
      state.done[st.done] = true;
      state.face = MOOD_FACES[doneCount()];
      drawPlayer(); drawProgress(); sparkle(el.player, 9);
      return wait(500);
    }
    if (st.affirm) {
      var line = S.affirmations[state.affirm % S.affirmations.length];
      state.affirm++;
      return showBubble('friend', line, 'smile');
    }
    if (st.go) return Promise.resolve(st.go);
    if (st.hub) return hub();
    if (st.ending) return showFinal();
    return Promise.resolve();
  }

  // ------------------------------------------------------------------ activity menu
  function hub() {
    state.inHub = true;
    app.classList.add('in-story');
    return setScene(state.scene === 'closet' || state.scene === 'spa' ? 'garden' : state.scene).then(function () {
      var lines = S.scripts.hubLines;
      var n = doneCount();
      var everyday = ACTIVITIES.filter(function (a) { return !S.activities[a].last; });
      var allDone = everyday.every(function (a) { return state.done[a]; });
      var text = n === 0 ? lines.first : allDone ? lines.allDone : lines.again;
      showBubble('friend', text, allDone ? 'joy' : 'smile', { auto: true });
      // everyday activities first; the outfit is the last step and leads to the picnic
      var opts = ACTIVITIES.filter(function (a) { return !S.activities[a].last; }).map(function (a) {
        var act = S.activities[a];
        return { label: act.label + (state.done[a] ? ' ' + lines.repeat : ''), go: act.script, icon: act.icon, cls: state.done[a] ? 'is-done' : '' };
      });
      ACTIVITIES.filter(function (a) { return S.activities[a].last; }).forEach(function (a) {
        var act = S.activities[a];
        opts.push({ label: act.label, go: act.script, icon: act.icon, cls: 'choice-keepsake' });
      });
      return showChoices(opts).then(function (opt) { state.inHub = false; return opt.go; });
    });
  }

  // ------------------------------------------------------------------ sprite-sheet animations
  var ANIMS = {
    teeth: { frames: [1, 2, 3, 2, 3, 4, 5, 6], hold: 760, pause: 200 },
    wash: { frames: [1, 2, 3, 4, 5, 6], hold: 1000, pause: 260 },
  };

  function play(name) {
    var a = ANIMS[name];
    var prevPose = state.pose;
    state.pose = 'anim';
    var id = runId;
    var k = 0;
    return new Promise(function (resolve) {
      function step() {
        if (id !== runId) return resolve();
        if (k >= a.frames.length) {
          state.pose = prevPose === 'sit' ? 'stand' : prevPose; drawPlayer();
          return resolve();
        }
        setLayers(el.player, [L.frame(name, a.frames[k])]);
        el.player.classList.remove('bob'); void el.player.offsetWidth; el.player.classList.add('bob');
        k++;
        setTimeout(step, a.hold + a.pause);
      }
      step();
    });
  }

  // ------------------------------------------------------------------ panels
  var panelClose = null;
  function panelOpen() { return !el.panelWrap.classList.contains('is-hidden'); }

  /** Open a pop-up panel. buttons: [{label, cls, value}] ; returns a promise of the pressed value. */
  function openPanel(title, build, buttons, opts) {
    opts = opts || {};
    lastFocus = document.activeElement;
    el.panelTitle.textContent = fill(title);
    el.panelBody.innerHTML = '';
    el.panelFoot.innerHTML = '';
    el.panel.className = opts.cls || '';
    $('panelShell').className = 'panel-shell ' + (opts.cls || '');
    build(el.panelBody);
    el.panelWrap.classList.remove('is-hidden');
    app.classList.add('panel-open');
    return new Promise(function (resolve) {
      buttons.forEach(function (b) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'btn ' + (b.cls || '');
        btn.textContent = b.label;
        btn.addEventListener('click', function () { close(b.value); });
        el.panelFoot.appendChild(btn);
      });
      function close(v) {
        panelClose = null;
        el.panelWrap.classList.add('is-hidden');
        app.classList.remove('panel-open');
        if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
        resolve(v);
      }
      var back = buttons.filter(function (b) { return b.back; })[0];
      panelClose = function () { close(back ? back.value : undefined); };
      var first = el.panelBody.querySelector('button, [tabindex]') || el.panelFoot.querySelector('button');
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 30);
    });
  }

  function optionGrid(parent, items, current, onPick, render, label) {
    var grid = document.createElement('div');
    grid.className = 'opt-grid';
    grid.setAttribute('role', 'radiogroup');
    if (label) grid.setAttribute('aria-label', label);
    items.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'opt';
      b.setAttribute('role', 'radio');
      b.dataset.id = it.id;
      render(b, it);
      var cap = document.createElement('span'); cap.className = 'opt-label'; cap.textContent = it.label;
      b.appendChild(cap);
      b.addEventListener('click', function () {
        if (b.disabled) return;
        onPick(it.id);
        sync();
      });
      grid.appendChild(b);
    });
    function sync() {
      var cur = typeof current === 'function' ? current() : current;
      Array.prototype.forEach.call(grid.children, function (b) {
        var on = Array.isArray(cur) ? cur.indexOf(b.dataset.id) >= 0 : cur === b.dataset.id;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }
    grid.sync = sync;
    sync();
    parent.appendChild(grid);
    return grid;
  }

  function section(parent, text) {
    var h = document.createElement('h3'); h.textContent = text; parent.appendChild(h); return h;
  }

  function dollPreview(parent, look, face) {
    var box = document.createElement('div');
    box.className = 'doll-preview';
    parent.appendChild(box);
    box.update = function () { setLayers(box, L.playerLayers(look(), face())); };
    box.update();
    return box;
  }

  function thumbImg(b, src, cls) {
    var im = document.createElement('img'); im.src = src; im.alt = ''; im.className = cls || ''; b.appendChild(im); return im;
  }

  var PICKERS = {
    name: function () {
      var adj = state.adjective, fruit = state.fruit;
      var A = S.nickname.adjectives, F = S.nickname.fruits;
      var preview;
      function stepper(parent, list, get, set, label) {
        var row = document.createElement('div'); row.className = 'stepper';
        var prev = document.createElement('button'); prev.type = 'button'; prev.className = 'btn btn-round'; prev.innerHTML = '&#9664;';
        prev.setAttribute('aria-label', 'Previous ' + label);
        var val = document.createElement('output'); val.className = 'stepper-value';
        var nxt = document.createElement('button'); nxt.type = 'button'; nxt.className = 'btn btn-round'; nxt.innerHTML = '&#9654;';
        nxt.setAttribute('aria-label', 'Next ' + label);
        function show() { val.textContent = get(); preview.textContent = adj + ' ' + fruit; }
        function move(d) { var i = list.indexOf(get()); set(list[(i + d + list.length) % list.length]); show(); }
        prev.addEventListener('click', function () { move(-1); });
        nxt.addEventListener('click', function () { move(1); });
        row.appendChild(prev); row.appendChild(val); row.appendChild(nxt);
        parent.appendChild(row);
        row.show = show;
        return row;
      }
      var rows = [];
      return openPanel('Pick a berry nickname', function (body) {
        var p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Pick one word from each list. You can change them as many times as you like.';
        body.appendChild(p);
        preview = document.createElement('p'); preview.className = 'name-preview'; preview.setAttribute('aria-live', 'polite');
        body.appendChild(preview);
        rows.push(stepper(body, A, function () { return adj; }, function (v) { adj = v; }, 'word'));
        rows.push(stepper(body, F, function () { return fruit; }, function (v) { fruit = v; }, 'fruit'));
        var dice = document.createElement('button'); dice.type = 'button'; dice.className = 'btn btn-soft btn-small'; dice.textContent = 'Surprise me!';
        dice.addEventListener('click', function () {
          adj = A[Math.floor(Math.random() * A.length)]; fruit = F[Math.floor(Math.random() * F.length)];
          rows.forEach(function (r) { r.show(); });
        });
        body.appendChild(dice);
        rows.forEach(function (r) { r.show(); });
      }, [{ label: 'That’s me!', cls: 'btn-primary', value: 'ok' }], { cls: 'panel-name' }).then(function () {
        state.adjective = adj; state.fruit = fruit;
      });
    },

    hair: function () {
      var look = Object.assign({}, state.look);
      var prev;
      return openPanel('Pick a hairstyle', function (body) {
        prev = dollPreview(body, function () { return look; }, function () { return 'smile'; });
        optionGrid(body, S.hairstyles, function () { return look.hair; }, function (id) { look.hair = id; prev.update(); }, function (b, it) {
          var w = document.createElement('span'); w.className = 'head-thumb';
          thumbImg(w, 'assets/doll/head-' + it.id + '-smile.webp');
          b.appendChild(w);
        }, 'Hairstyles');
      }, [
        { label: 'Back', cls: 'btn-soft', value: 'back', back: true },
        { label: 'Looks cozy!', cls: 'btn-primary', value: 'ok' },
      ]).then(function (v) {
        if (v !== 'ok') return 'hub';
        state.look.hair = look.hair; state.face = 'smile'; drawPlayer();
      });
    },

    outfit: function () {
      // No panel here: arrows beside the player switch tops and bottoms, so the closet stays in view.
      var before = Object.assign({}, state.look);
      var ui = $('closetUI');
      if (state.pose !== 'stand') { state.pose = 'stand'; drawPlayer(); }
      function cycle(list, cur, d) {
        var ids = list.map(function (x) { return x.id; });
        return ids[(ids.indexOf(cur) + d + ids.length) % ids.length];
      }
      function label(list, id) { return list.filter(function (x) { return x.id === id; })[0].label; }
      function sync() {
        var dress = state.look.top === 'dress';
        $('botPrev').disabled = dress; $('botNext').disabled = dress;
        $('closetTag').textContent = label(S.tops, state.look.top) + (dress ? '' : ' + ' + label(S.bottoms, state.look.bottom));
        drawPlayer();
      }
      function change(part, d) {
        if (part === 'top') state.look.top = cycle(S.tops, state.look.top, d);
        else state.look.bottom = cycle(S.bottoms, state.look.bottom, d);
        sync(); sparkle(el.player, 3);
      }
      var handlers = {
        topPrev: function () { change('top', -1); }, topNext: function () { change('top', 1); },
        botPrev: function () { change('bottom', -1); }, botNext: function () { change('bottom', 1); },
      };
      Object.keys(handlers).forEach(function (k) { $(k).onclick = handlers[k]; });
      ui.classList.remove('is-hidden');
      app.classList.add('in-closet');
      sync(); placeCloset();
      setTimeout(function () { $('topNext').focus({ preventScroll: true }); }, 60);
      var lines = S.closet;
      return showChoices([
        { label: lines.back, value: 'back' },
        { label: lines.done, value: 'ok', cls: 'choice-keepsake' },
      ], true).then(function (opt) {
        ui.classList.add('is-hidden');
        app.classList.remove('in-closet');
        if (opt.value !== 'ok') { state.look = before; drawPlayer(); return 'hub'; }
      });
    },

    snack: function () {
      var pick = null;
      return openPanel('Pick a snack', function (body) {
        optionGrid(body, S.snacks, function () { return pick; }, function (id) { pick = id; }, function (b, it) {
          thumbImg(b, L.snack(it.id), 'snack-thumb');
        }, 'Snacks');
      }, [
        { label: 'Not right now', cls: 'btn-soft', value: 'skip', back: true },
        { label: 'This one!', cls: 'btn-primary', value: 'ok' },
      ]).then(function (v) {
        if (v !== 'ok' || !pick) return 'snackSkip';
        showSnack(pick);
        return 'snackAte';
      });
    },

    keepsake: function () {
      var k = { pose: state.keep.pose, friends: state.keep.friends.slice(), scene: state.keep.scene };
      var canvas = document.createElement('canvas');
      var pending = 0;
      function redraw() {
        var mine = ++pending;
        K.render(canvas, selection(k)).then(function () { if (mine === pending) canvas.classList.add('is-ready'); });
      }
      return openPanel('Make a keepsake', function (body) {
        var wrap = document.createElement('div'); wrap.className = 'keep-preview';
        canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Picture preview');
        wrap.appendChild(canvas); body.appendChild(wrap);
        var cols = document.createElement('div'); cols.className = 'keep-cols'; body.appendChild(cols);
        var c1 = document.createElement('div'), c2 = document.createElement('div'), c3 = document.createElement('div');
        cols.appendChild(c1); cols.appendChild(c2); cols.appendChild(c3);
        section(c1, 'Your pose');
        optionGrid(c1, S.poses, function () { return k.pose; }, function (id) { k.pose = id; redraw(); }, function () {}, 'Pose').classList.add('chips');
        section(c2, 'Friends');
        optionGrid(c2, S.friends, function () { return k.friends; }, function (id) {
          var i = k.friends.indexOf(id);
          if (i >= 0) k.friends.splice(i, 1); else k.friends.push(id);
          redraw();
        }, function (b, it) {
          var w = document.createElement('span'); w.className = 'friend-thumb';
          thumbImg(w, L.friend(it.id, 'stand')); b.appendChild(w);
        }, 'Friends').classList.add('multi');
        section(c3, 'Scene');
        optionGrid(c3, S.scenes, function () { return k.scene; }, function (id) { k.scene = id; redraw(); }, function (b, it) {
          thumbImg(b, L.thumb(it.id), 'scene-thumb');
        }, 'Scene');
        redraw();
      }, [
        { label: 'Back to activities', cls: 'btn-soft', value: 'back', back: true },
        { label: 'Make my picture!', cls: 'btn-primary', value: 'ok' },
      ], { cls: 'panel-wide panel-keepsake' }).then(function (v) {
        if (v !== 'ok') return 'hub';
        state.keep = k;
      });
    },
  };

  function showSnack(id) {
    var card = document.createElement('img');
    card.src = L.snack(id); card.alt = ''; card.className = 'snack-pop';
    var r = el.player.getBoundingClientRect(), s = el.stage.getBoundingClientRect();
    card.style.left = (r.left - s.left + r.width * 0.5) + 'px';
    card.style.top = (r.top - s.top + r.height * 0.7) + 'px';
    el.fx.appendChild(card);
    setTimeout(function () { card.remove(); }, 2600);
    state.face = 'happy'; drawPlayer();
  }

  // ------------------------------------------------------------------ keepsake + ending
  function selection(k) {
    return {
      scene: k.scene, pose: k.pose, friends: k.friends,
      look: state.look, caption: fill(S.ending.caption), subcaption: fill(S.ending.subcaption),
    };
  }

  function shareState() {
    return { adjective: state.adjective, fruit: state.fruit, look: state.look, pose: state.keep.pose, scene: state.keep.scene, friends: state.keep.friends };
  }

  var finalCanvas = document.createElement('canvas');

  function showFinal(shared) {
    state.keepsakeMade = true;
    drawProgress();
    hideBubble();
    el.choices.innerHTML = '';
    return K.render(finalCanvas, selection(state.keep)).then(function () {
      // the canvas itself is shown, so the picture also appears when the game is opened from a file
      if (finalCanvas.parentNode !== el.postcard) el.postcard.appendChild(finalCanvas);
      finalCanvas.setAttribute('role', 'img');
      finalCanvas.setAttribute('aria-label', fill(S.ending.caption) + ', ' + fill(S.ending.subcaption));
      app.classList.add('is-final');
      el.final.classList.remove('is-hidden');
      $('editBtn').hidden = !!shared;
      $('restartBtn').textContent = shared ? 'Play your own cozy day' : 'Restart';
      if (!shared) history.replaceState(null, '', '?' + K.encode(S, shareState()));
      var lines = shared ? [S.ending.sharedIntro] : S.ending.lines;
      var id = runId;
      return lines.reduce(function (p, line, i) {
        return p.then(function () {
          if (id !== runId) return;
          return showBubble(shared ? 'narrator' : 'friend', line, i ? 'joy' : 'smile', { auto: i === lines.length - 1 || shared });
        });
      }, Promise.resolve());
    });
  }

  function hideFinal() {
    app.classList.remove('is-final');
    el.final.classList.add('is-hidden');
  }

  function download() {
    try {
      finalCanvas.toBlob(function (blob) {
        if (!blob) return toast('Sorry, the picture could not be saved.');
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = S.ending.downloadName;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/png');
    } catch (e) {
      // Browsers block saving pictures when the game is opened straight from a file.
      toast('To save pictures, open the game from a web server (see README).');
    }
  }

  function shareLink() {
    var url = location.origin + location.pathname + '?' + K.encode(S, shareState());
    if (location.protocol === 'file:') url = location.href.split('?')[0] + '?' + K.encode(S, shareState());
    var data = { title: S.ending.shareTitle, text: S.ending.shareText, url: url };
    if (navigator.share && /^https?:/.test(location.protocol)) {
      navigator.share(data).catch(function (err) { if (err && err.name !== 'AbortError') copy(url); });
    } else copy(url);
  }

  function copy(url) {
    var done = function () { toast(S.ending.linkCopied); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url) ? done() : toast(S.ending.linkFailed + ' ' + url, 8000); });
    } else if (fallbackCopy(url)) done();
    else toast(S.ending.linkFailed + ' ' + url, 8000);
  }

  function fallbackCopy(text) {
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }

  var toastTimer;
  function toast(msg, ms) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('is-on'); }, ms || 2200);
  }

  // ------------------------------------------------------------------ start, restart, exit, menu
  function resetScene() {
    runId++;
    if (panelClose) { var c = panelClose; panelClose = null; el.panelWrap.classList.add('is-hidden'); app.classList.remove('panel-open'); }
    hideFinal(); hideBubble(); el.choices.innerHTML = '';
    el.fx.innerHTML = '';
    $('closetUI').classList.add('is-hidden'); app.classList.remove('in-closet');
    state = freshState();
    el.bg.removeAttribute('src');
    drawPlayer(); drawFriend(); drawProgress(); layout();
  }

  function start() {
    resetScene();
    history.replaceState(null, '', location.pathname);
    app.classList.remove('is-title');
    app.classList.add('in-story');
    run('intro');
  }

  function toTitle() {
    resetScene();
    history.replaceState(null, '', location.pathname);
    setScene('garden');
    app.classList.remove('in-story');
    app.classList.add('is-title');
    el.startBtn.focus({ preventScroll: true });
  }

  function exit() {
    if (CONFIG.exitUrl) { location.href = CONFIG.exitUrl; return; }
    toTitle();
  }

  function menu() {
    if (panelOpen()) return;
    var canHub = state.metFriend && !state.inHub && !app.classList.contains('is-final');
    var buttons = [];
    if (canHub) buttons.push({ label: 'Back to activities', cls: 'btn-soft', value: 'hub' });
    buttons.push({ label: 'Restart', cls: 'btn-soft', value: 'restart' });
    buttons.push({ label: CONFIG.exitLabel || 'Exit', cls: 'btn-soft', value: 'exit' });
    buttons.push({ label: 'Keep playing', cls: 'btn-primary', value: 'close', back: true });
    openPanel('Menu', function (body) {
      var p = document.createElement('p'); p.className = 'hint';
      p.textContent = 'Restart begins a brand-new cozy day. Your current choices will be cleared.';
      body.appendChild(p);
    }, buttons, { cls: 'panel-menu' }).then(function (v) {
      if (v === 'restart') start();
      else if (v === 'exit') exit();
      else if (v === 'hub') { runId++; hideFinal(); state.pose = state.pose === 'anim' ? 'stand' : state.pose; drawPlayer(); run('hub'); }
    });
  }

  $('menuBtn').addEventListener('click', menu);
  el.startBtn.addEventListener('click', start);
  $('downloadBtn').addEventListener('click', download);
  $('shareBtn').addEventListener('click', shareLink);
  $('restartBtn').addEventListener('click', start);
  $('exitBtn').addEventListener('click', exit);
  $('exitBtn').textContent = CONFIG.exitLabel || 'Exit';
  $('editBtn').addEventListener('click', function () {
    runId++; hideFinal(); state.keepsakeMade = false; drawProgress();
    run('keepsake');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panelOpen() && panelClose) { e.preventDefault(); panelClose(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && advance && !panelOpen()) {
      var t = document.activeElement;
      if (!t || t === document.body || t === el.bubble) { e.preventDefault(); advance(); }
    }
    // keep keyboard focus inside an open panel
    if (e.key === 'Tab' && panelOpen()) {
      var f = el.panel.querySelectorAll('button:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', function () { setTimeout(layout, 200); });

  // ------------------------------------------------------------------ boot
  function preload() {
    var list = L.allAssets(S);
    var loaded = 0;
    return Promise.all(list.map(function (src) {
      return K.preload(src).catch(function () { /* missing art should not block the story */ }).then(function () {
        loaded++;
        el.startBtn.textContent = 'Loading… ' + Math.round(loaded / list.length * 100) + '%';
      });
    }));
  }

  document.title = S.title;
  $('gameTitle').textContent = S.title;
  $('tagline').textContent = S.tagline;
  state = freshState();
  drawPlayer(); drawProgress();
  el.bg.src = L.bg('garden'); app.dataset.scene = 'garden';
  layout();
  if (location.protocol === 'file:') {
    $('loadNote').textContent = 'Tip: run a tiny local web server so pictures can be downloaded (see README).';
  }

  preload().then(function () {
    var shared = K.decode(S, location.search);
    el.startBtn.disabled = false;
    el.startBtn.textContent = 'Start';
    if (shared) {
      state.adjective = shared.adjective; state.fruit = shared.fruit; state.look = shared.look;
      state.keep = { pose: shared.pose, scene: shared.scene, friends: shared.friends };
      app.classList.remove('is-title');
      setScene(shared.scene);
      showFinal(true);
    } else {
      el.startBtn.focus({ preventScroll: true });
    }
  });
})();
