/* 小证的动作。学习状态只负责触发动作，逐帧更新独立于答题、存档和对话请求。 */
(function () {
  const A = window.A;
  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
  const envelope = (t, end, attack, release) => smooth(t / attack) * smooth((end - t) / release);
  const { sin, cos, PI } = Math;
  // 15 秒没有任何操作时，小证停在当前的自然姿势，不再逐帧重绘；任意操作立即恢复。
  let lastActive = Date.now();
  const sleepers = new Set();
  const poke = () => {
    lastActive = Date.now();
    for (const wake of sleepers) wake();
  };
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) document.addEventListener(type, poke, { passive:true });

  // 一次提交可能同时生成多条作答记录。仅对本次公开的整体结果做反应。
  let previous;
  A.updatePuppet = puppet => {
    const { S, U } = A;
    const chat = U.drawer === 'chat';
    const turn = chat && A.currentChatTurn();
    const reply = turn && (turn.reply || turn.local);
    const guess = U.guess?.log.at(-1);
    const answer = A.topicProgress()?.history.at(-1);
    const before = previous;
    previous = { session:S, topicId:U.topicId, count:S.evidence.length, guess, answer, turn, answered:!!reply };
    if (turn?.pending) {
      puppet.setMode('thinking');
    } else if (reply && (turn !== before?.turn || !before.answered)) {
      puppet.setMode('speaking');
    } else if (!reply) {
      puppet.setMode('idle');
    }
    if (A.tour || U.drawer || before?.session !== S || A.quiet()) return;
    if (A.activeTopic()) {
      if (answer && before.answer !== answer && before.topicId === U.topicId)
        puppet.react(answer.ok ? 'happy' : 'encourage');
    } else if (S.stage === 'material' && guess && before.guess !== guess) {
      puppet.react(U.guess.done ? 'happy' : 'encourage');
    } else if (S.evidence.length > before.count) {
      const results = S.evidence.slice(before.count);
      puppet.react(results.every(e => e.ok === 1) ? 'happy' : 'encourage');
    }
  };

  A.createPuppet = () => {
    const host = document.createElement('div');
    host.innerHTML = A.puppetArt();
    const el = host.firstElementChild;
    const joint = Object.fromEntries(Array.from(el.querySelectorAll('[data-joint]'), node => [node.dataset.joint, node]));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let ready = false, paused = true, frame = 0, last = 0, time = 0, nextBlink = 1.65;
    let gesture = '', since = 0, mode = 'idle', modeSince = 0;
    let gazeX = 0, gazeY = 0, pointer = null, tilt = 0, chin = 0, focus = 0;

    // 只有指针实际移动时才读取一次布局。停留一会儿后回到自然的视线。
    document.addEventListener('pointermove', e => {
      if (paused || reduce.matches || e.pointerType === 'touch') return;
      pointer = { x:e.clientX, y:e.clientY, at:time };
    }, { passive:true });
    document.addEventListener('pointerleave', () => { pointer = null; });

    function attr(name, key, value) {
      const node = joint[name];
      if (node.getAttribute(key) !== value) node.setAttribute(key, value);
    }
    const set = (name, value) => attr(name, 'transform', value);
    const show = (name, visible) => attr(name, 'opacity', visible ? '1' : '0');
    const fmt = n => n.toFixed(2);
    const move = (x, y) => `translate(${fmt(x)} ${fmt(y)})`;
    const rotate = (degrees, x, y) => `rotate(${fmt(degrees)} ${x} ${y})`;

    function pose(dt) {
      const t = time, age = t - since, talkAge = t - modeSince;
      const wave = gesture === 'wave' ? envelope(age, 2.05, .22, .33) : 0;
      const cheer = gesture === 'happy' ? envelope(age, 1.45, .13, .42) : 0;
      const nod = gesture === 'encourage' ? envelope(age, 1.35, .27, .48) : 0;
      const talk = mode === 'speaking' ? envelope(talkAge, 3.6, .15, .38) : 0;
      const thinking = mode === 'thinking';
      const ease = 1 - Math.exp(-dt * 9);
      focus += (+thinking - focus) * ease;

      if (pointer && !pointer.target) {
        const r = el.getBoundingClientRect();
        const dx = pointer.x - r.left - r.width * .5, dy = pointer.y - r.top - r.height * .36;
        const range = Math.max(110, Math.hypot(dx, dy));
        pointer.target = [dx / range, dy / range];
      }
      const watching = pointer && t - pointer.at < 3.5 && !thinking && !wave && !talk;
      const [x, y] = watching ? pointer.target : [thinking ? .6 : .18 * sin(t * .9), thinking ? -.9 : .15 * cos(t)];
      gazeX += (x - gazeX) * (1 - Math.exp(-dt * 15));
      gazeY += (y - gazeY) * (1 - Math.exp(-dt * 15));

      // 前臂和手腕有不同支点，手腕略滞后。头顶呆毛、尾鳍与身体错开节奏。
      const breath = sin(t * 1.87);
      const swing = sin(11.6 * age);
      const hop = cheer * 4 * clamp((age - .12) / .48) * (1 - clamp((age - .12) / .48));
      const lean = 1.9 * gazeX + sin(t * 1.52) * 1.3 - wave * 5 + cheer * 4 - nod * 6 + focus * 7;
      tilt += (lean - tilt) * ease;
      chin += (3 * gazeY + nod * 17 * sin(8.5 * age) + talk * 7 * sin(6 * talkAge) - focus * 5 - chin) * ease;

      set('jump', move(0, -59 * hop));
      attr('shadow', 'rx', fmt(292 - 80 * hop));
      set('tail', rotate(-.5 + sin(t * 2.35) * 5 + 2 * breath - cheer * 4 - wave * 3, 754, 1049));
      set('body', move(0, -5 - 6 * breath) + rotate(.65 * sin(t * 1.63) - 1.5 * wave, 589, 1020));
      set('head', move(0, chin - 4 * breath) + rotate(tilt + 1.3 * talk * sin(talkAge * 4.4), 612, 543));
      set('tip', rotate(3.3 * sin(2.9 * t) - 4 * wave * swing + 8 * cheer * sin(age * 9), 594, 121));
      set('arm', rotate(2 * sin(t * 2) + wave * (-19 + 19 * swing) + 7 * talk * sin(7 * talkAge) + 5 * focus - 11 * cheer, 439, 701));
      set('wrist', rotate(wave * 14 * sin(11.6 * age - .62) + 2 * cos(t * 2.1), 386, 603));
      show('palm', wave > .2);
      show('finger', wave <= .2);
      set('left', move(531 + gazeX * 8, 462 + gazeY * 6));
      set('right', move(697 + gazeX * 8, 444 + gazeY * 6));
      if (t > nextBlink + .14) nextBlink = t + 2.7 + Math.random() * 2.8;
      show('lids', t >= nextBlink || (cheer > .8 && age < .92));
      // 原画是开口笑，交替切换闭口微笑、小口型以及原画。
      const syllable = sin(20 * talkAge) + .44 * sin(31 * talkAge);
      const opened = cheer > .1 || wave > .3 || (talk > .04 && syllable > .28);
      show('mouth', !opened);
      const small = talk > .04 && syllable > -.55;
      attr('smile', 'd', small ? 'M605 505 Q622 500 642 503 Q625 541 605 505Z'
        : thinking ? 'M611 515 Q624 510 637 512' : 'M594 506 Q620 537 651 501');
      attr('smile', 'fill', small ? '#ea7e78' : 'none');
    }

    const wake = () => {
      sleepers.delete(wake);
      if (!frame && ready && !paused && !reduce.matches) frame = requestAnimationFrame(animate);
    };
    function animate(now) {
      if (mode === 'idle' && time - since > 2.5 && time < nextBlink && Date.now() - lastActive > 15000) {
        frame = last = 0;
        sleepers.add(wake);
        return;
      }
      frame = requestAnimationFrame(animate);
      // 普通待机约 24 帧，挥手与说话时提高采样频率。
      if (last && now - last < (time - since < 2.1 || mode !== 'idle' ? 15 : 39)) return;
      const dt = last ? Math.min(.08, (now - last) / 1000) : 0;
      time += dt;
      last = now;
      if (mode === 'speaking' && time - modeSince > 3.6) mode = 'idle';
      pose(dt);
    }

    function refresh() {
      const still = !ready || reduce.matches;
      el.classList.toggle('xz-animated', !still);
      if (paused || still) {
        cancelAnimationFrame(frame);
        frame = last = 0;
        pointer = null;
      } else if (!frame) {
        frame = requestAnimationFrame(animate);
      }
    }
    // 原画解码前不要单独显示眼睛、手掌等前景。载入失败或减少动态效果时保留原图。
    el.querySelector('#xz-paint').addEventListener('load', () => {
      ready = true;
      refresh();
    }, { once: true });
    reduce.addEventListener('change', refresh);
    return {
      el,
      react(name) {
        if (paused || reduce.matches) return;
        gesture = name;
        since = time;
      },
      setMode(value) {
        if (mode === value && value !== 'speaking') return;
        mode = value;
        modeSince = time;
        gesture = '';
      },
      pause(value) {
        paused = value;
        refresh();
      }
    };
  };
})();
