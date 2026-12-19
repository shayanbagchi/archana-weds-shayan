(() => {
  const data = window.INVITE;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const get = (path) => path.split(".").reduce((value, key) => value[key], data);
  const make = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };

  /* ---------- fill in the text ---------- */
  const wedding = new Date(data.date);
  // Show the date and time as written in config.js, whatever the guest's time zone.
  const offset = data.date.match(/([+-])(\d\d):(\d\d)$/);
  const minutes = offset ? (offset[1] === "-" ? -1 : 1) * (Number(offset[2]) * 60 + Number(offset[3])) : null;
  const local = minutes === null ? wedding : new Date(wedding.getTime() + minutes * 60000);
  const format = (options) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: minutes === null ? undefined : "UTC" }).format(local);

  const dates = {
    day: format({ day: "numeric" }),
    month: format({ month: "long" }),
    year: format({ year: "numeric" }),
    long: format({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    short: format({ day: "numeric", month: "long", year: "numeric" }),
    time: format({ hour: "numeric", minute: "2-digit", hour12: true }),
  };

  // A celebration over two days reads "8 & 9 March 2027".
  if (data.startDate) {
    const start = new Date(new Date(data.startDate).getTime() + (minutes ?? 0) * 60000);
    const first = (options) =>
      new Intl.DateTimeFormat("en-GB", { ...options, timeZone: minutes === null ? undefined : "UTC" }).format(start);
    const sameMonth = first({ month: "long", year: "numeric" }) === format({ month: "long", year: "numeric" });
    const from = sameMonth ? first({ day: "numeric" }) : first({ day: "numeric", month: "long" });
    dates.short = dates.long = `${from} & ${dates.short}`;
    if (sameMonth) dates.day = `${first({ day: "numeric" })} & ${dates.day}`;
    dates.time = `${first({ weekday: "long" })} & ${format({ weekday: "long" })}`;
  }

  $$("[data-bind]").forEach((el) => (el.textContent = get(el.dataset.bind)));
  $$("[data-lines]").forEach((el) => (el.textContent = get(el.dataset.lines).join("\n")));
  $$("[data-date]").forEach((el) => (el.textContent = dates[el.dataset.date]));
  $$("[data-paragraphs]").forEach((el) => el.append(...get(el.dataset.paragraphs).map((text) => make("p", text))));
  document.title = `${data.bride} & ${data.groom} are getting married`;

  // What moves on each drawing, chosen by the picture's file name. Each bit is [kind, left %, top %, delay ms, size or colour].
  const LIFE = {
    mehandi: ["sway", [["spark", 22, 22, 0, 12], ["spark", 78, 34, 800, 10], ["spark", 46, 10, 1600, 9]]],
    engagement: ["float", [["spark", 39, 29, 0, 20], ["spark", 72, 46, 900, 13], ["spark", 28, 60, 1500, 11], ["spark", 60, 24, 500, 9]]],
    haldi: ["float", [["lift", 34, 40, 0, "#f0a22c"], ["lift", 50, 34, 900, "#e2841c"], ["lift", 63, 42, 1700, "#f5c64a"], ["lift", 43, 38, 2300, "#e2841c"]]],
    wedding: ["float", [["glow", 50, 74, 0, 52], ["drop", 30, 18, 0, "#8a2634"], ["drop", 66, 10, 1300, "#a5414c"], ["drop", 50, 22, 2500, "#c27a7c"]]],
  };

  function drawing(path) {
    const [move, bits] = LIFE[Object.keys(LIFE).find((name) => path.includes(name))] ?? ["float", []];
    const pic = document.createElement("div");
    const live = document.createElement("div");
    pic.className = "pic";
    live.className = `live ${move}`;
    live.append(Object.assign(new Image(), { src: path, alt: "" }));
    for (const [kind, x, y, delay, look] of bits) {
      const bit = document.createElement("i");
      bit.className = kind;
      bit.style.left = `${x}%`;
      bit.style.top = `${y}%`;
      bit.style.setProperty("--d", delay);
      if (typeof look === "number") bit.style.setProperty("--size", look);
      else bit.style.background = look;
      live.append(bit);
    }
    pic.append(live);
    return pic;
  }

  $("#timeline").append(
    ...data.events.flatMap((event, index) => {
      const li = document.createElement("li");
      li.className = index % 2 ? "event flip" : "event";
      const words = document.createElement("div");
      words.className = "words";
      words.append(make("b", event.time), make("strong", event.title), make("em", event.note));
      if (event.picture) li.append(drawing(event.picture));
      li.append(words);
      if (!event.day || event.day === data.events[index - 1]?.day) return [li];
      const heading = make("li", event.day);
      heading.className = "day";
      return [heading, li];
    }),
  );

  $("#directions").href = /^https?:\/\//.test(data.venue.map)
    ? data.venue.map
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.venue.map)}`;

  /* ---------- music ---------- */
  const soundButton = $("#sound");
  let player;

  // A soft drone with slow plucked notes, used when no music file is given.
  function synth() {
    const Context = window.AudioContext || window.webkitAudioContext;
    const ctx = new Context();
    const master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);

    const tone = (frequency, at, length, volume, type = "sine") => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.04, length / 4));
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(gain).connect(master);
      osc.start(at);
      osc.stop(at + length + 0.05);
    };

    for (const frequency of [130.81, 196]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = frequency;
      gain.gain.value = 0.035;
      osc.connect(gain).connect(master);
      osc.start();
    }

    const notes = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 587.33];
    let index = 0;
    let next = ctx.currentTime + 0.1;
    const schedule = () => {
      while (next < ctx.currentTime + 1.5) {
        const note = notes[index++ % notes.length];
        tone(note, next, 2.2, 0.11, "triangle");
        tone(note * 2, next, 1, 0.018);
        next += index % 4 === 0 ? 1.4 : 0.7;
      }
    };
    schedule();
    setInterval(schedule, 500);

    return { play: () => ctx.resume(), pause: () => ctx.suspend() };
  }

  // The song is downloaded while the envelope is on screen and then played from the phone.
  // A guest who taps before it has arrived hears it straight from the site instead.
  const say = (text) => ($("#test-note").textContent = `Test page · ${text}`);
  const download = new AbortController();
  let saved = "";

  function fetchSong() {
    if (!data.music || player) return;
    fetch(data.music, { signal: download.signal })
      .then((response) => {
        if (!response.ok) throw new Error(response.status);
        return response.arrayBuffer();
      })
      .then((bytes) => {
        saved = URL.createObjectURL(new Blob([bytes], { type: "audio/mp4" }));
        if (!player) say("song ready");
      })
      .catch(() => {});
  }

  // The song begins at musicStart, and returns there rather than to the very beginning.
  function song() {
    if (!saved) download.abort();
    const from = data.musicStart || 0;
    const audio = new Audio(saved || data.music);
    if (from) audio.currentTime = from;
    say("starting");
    audio.addEventListener("playing", () => say(audio.src.startsWith("blob:") ? "playing from this phone" : "playing from the site"));
    audio.addEventListener("error", () => {
      if (!audio.src.startsWith("blob:")) return say(`song failed, code ${audio.error?.code}`);
      // the saved copy would not play, so use the one on the site
      audio.src = data.music;
      setTimeout(() => setMusic(true));
    });
    audio.addEventListener("ended", () => {
      audio.currentTime = from;
      audio.play();
    });
    return audio;
  }

  function setMusic(on) {
    try {
      if (!player) {
        if (!on) return;
        player = data.music ? song() : synth();
      }
      if (on)
        Promise.resolve(player.play()).catch((error) => {
          say(`could not play, ${error.name}`);
          setMusic(false);
        });
      else player.pause();
    } catch {
      on = false;
    }
    soundButton.setAttribute("aria-pressed", String(on));
    soundButton.setAttribute("aria-label", on ? "Pause music" : "Play music");
  }

  soundButton.addEventListener("click", () => setMusic(soundButton.getAttribute("aria-pressed") !== "true"));
  document.addEventListener("visibilitychange", () => {
    if (!player || soundButton.getAttribute("aria-pressed") !== "true") return;
    if (document.hidden) player.pause();
    else player.play();
  });

  /* ---------- opening ---------- */
  // The opening is 60 pictures on five sheets, 4 across and 3 down, drawn one after another.
  const opening = $("#opening");
  const film = $("#film");
  const FRAMES = 60;
  const LENGTH = 3050;
  const sheets = Array.from({ length: 5 }, (_, i) => Object.assign(new Image(), { src: `assets/open${i}.webp` }));
  const loaded = Promise.all(sheets.map((sheet) => sheet.decode())).then(() => true, () => false);
  // the opening comes first; the song follows it
  loaded.then(fetchSong);

  function drawFrame(index) {
    const sheet = sheets[Math.floor(index / 12)];
    const width = sheet.naturalWidth / 4;
    const height = sheet.naturalHeight / 3;
    // same crop as "object-fit: cover" on the still picture
    const scale = Math.max(film.width / width, film.height / height);
    const cropWidth = film.width / scale;
    const cropHeight = film.height / scale;
    film.getContext("2d").drawImage(
      sheet,
      (index % 4) * width + (width - cropWidth) / 2,
      Math.floor((index % 12) / 4) * height + (height - cropHeight) / 2,
      cropWidth,
      cropHeight,
      0,
      0,
      film.width,
      film.height,
    );
  }

  function finish(wait) {
    const fade = opening.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.14)" }], { duration: 1100, easing: "ease-in-out", fill: "forwards" });
    setTimeout(welcome, wait);
    fade.onfinish = () => {
      opening.remove();
      document.body.classList.remove("sealed");
    };
  }

  let opened = false;
  async function open() {
    if (opened) return;
    opened = true;
    setMusic(true);
    opening.classList.add("waiting");
    // On a very slow connection, go to the invitation without the opening.
    const ready = await Promise.race([loaded, new Promise((done) => setTimeout(done, 6000, false))]);
    opening.classList.add("playing");
    if (!ready) return finish(0);

    const density = Math.min(window.devicePixelRatio || 1, 2);
    film.width = film.clientWidth * density;
    film.height = film.clientHeight * density;
    drawFrame(0);
    $("#envelope").remove();
    const began = performance.now();
    let shown = 0;
    const step = (now) => {
      const index = Math.min(FRAMES - 1, Math.max(0, Math.floor(((now - began) / LENGTH) * FRAMES)));
      if (index !== shown) drawFrame((shown = index));
      if (index < FRAMES - 1) requestAnimationFrame(step);
      else finish(0);
    };
    requestAnimationFrame(step);
  }
  // The button is the only control, but a tap on the seal or the paper opens it too.
  opening.addEventListener("click", open);

  /* ---------- entrances ---------- */
  const rise = (el) =>
    el.animate([{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], {
      duration: 1100,
      delay: Number(el.dataset.rise),
      easing: "cubic-bezier(.2, .7, .3, 1)",
      fill: "backwards",
    });

  function welcome() {
    const settle = { duration: 4200, easing: "cubic-bezier(.2, .6, .3, 1)" };
    $(".scene").animate([{ transform: "scale(1.16)" }, { transform: "none" }], settle);
    $(".frame").animate([{ opacity: 0, transform: "scale(1.22)" }, { opacity: 1, transform: "none" }], { ...settle, duration: 2200 });
    $$(".welcome [data-rise]").forEach(rise);
    petals($("#drift"), 14, true);
    // the fire and lanterns light up once the picture has settled into place
    $(".glows").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 3600, fill: "backwards" });
    setTimeout(() => scrollY < 40 && cue.classList.add("show"), 2600);
  }

  /* ---------- scroll cue ---------- */
  const cue = $("#scroll-cue");
  cue.addEventListener("click", () => $("#date").scrollIntoView({ behavior: "smooth" }));
  addEventListener("scroll", () => scrollY > 40 && cue.classList.remove("show"), { passive: true });

  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (!("letter" in target.dataset)) return rise(target);
        // the letter slides up out of its envelope
        target.animate([{ transform: "translateY(78%)" }, { transform: "none" }], { duration: 2600, delay: 250, easing: "cubic-bezier(.3, .1, .2, 1)", fill: "backwards" });
      }),
    { threshold: 0.01 },
  );
  $$("[data-rise], [data-letter]").forEach((el) => el.closest(".welcome") || observer.observe(el));

  /* ---------- celebrations: in from the sides, one at a time ---------- */
  const steps = $$("#timeline > li");
  const parts = (step) => (step.classList.contains("day") ? [step] : [...step.children]);
  steps.forEach((step) => parts(step).forEach((el) => (el.style.opacity = "0")));
  let upNext = 0;
  let due = 0;
  let busy = false;

  function arrive() {
    if (busy || upNext >= due) return;
    const step = steps[upNext++];
    const heading = step.classList.contains("day");
    // anything already scrolled past is simply shown, so nobody waits for it
    const passed = step.getBoundingClientRect().bottom < 0;
    const time = passed ? 0 : heading ? 900 : 1800;
    parts(step).forEach((el) => {
      el.style.opacity = "";
      if (!time) return;
      const fromLeft = el.classList.contains("pic") !== step.classList.contains("flip");
      const from = heading ? "scaleX(0.2)" : `translateX(${fromLeft ? -125 : 125}%)`;
      el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: time, easing: "cubic-bezier(.3, .6, .25, 1)", fill: "backwards" });
    });
    step.classList.add("here");
    busy = true;
    setTimeout(() => {
      busy = false;
      arrive();
    }, passed ? 0 : time + (heading ? 300 : 700));
  }

  const sides = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        sides.unobserve(target);
        due = Math.max(due, steps.indexOf(target) + 1);
      });
      arrive();
    },
    { threshold: 0.3 },
  );
  steps.forEach((step) => sides.observe(step));

  /* ---------- petals ---------- */
  function petals(box, count, forever) {
    const colours = ["#8a2634", "#a5414c", "#6c1823", "#c27a7c"];
    for (let i = 0; i < count; i++) {
      const petal = document.createElement("i");
      petal.style.left = `${Math.random() * 98}%`;
      petal.style.background = colours[i % colours.length];
      petal.style.animationDuration = `${forever ? 13 + Math.random() * 8 : 2.6 + Math.random() * 2.4}s`;
      petal.style.animationDelay = `${Math.random() * (forever ? 12 : 1)}s`;
      petal.style.animationIterationCount = forever ? "infinite" : "1";
      petal.style.setProperty("--drift", `${Math.random() * 120 - 60}px`);
      petal.style.setProperty("--spin", `${Math.random() * 900 - 450}deg`);
      if (!forever) petal.addEventListener("animationend", () => petal.remove());
      box.append(petal);
    }
  }

  petals($("#closing-petals"), 9, true);

  /* ---------- scratch cards ---------- */
  const board = $(".cards");
  const COLUMNS = 9;
  const ROWS = 11;
  const foil = Object.assign(new Image(), { src: "assets/foil.webp" });
  const cards = $$(".date-card").map((el) => ({ el, canvas: $("canvas", el), cleared: new Set(), done: false }));

  foil.onload = () =>
    cards.forEach(({ el, canvas }) => {
      canvas.width = foil.naturalWidth;
      canvas.height = foil.naturalHeight;
      canvas.getContext("2d").drawImage(foil, 0, 0);
      el.classList.add("ready");
    });
  // Without the gold picture there is nothing to scratch, so show the date.
  foil.onerror = () => cards.forEach((card) => (card.el.classList.add("ready"), reveal(card)));

  function reveal(card) {
    if (card.done) return;
    card.done = true;
    board.classList.add("touched");
    card.canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease-out" }).onfinish = () => card.canvas.remove();
    if (!cards.every((other) => other.done)) return;
    board.classList.add("over");
    setTimeout(() => {
      petals($("#petals"), 50, false);
      $("#card-hint").textContent = "A day for love, laughter and blessings";
    }, 500);
  }

  // Rub out a line between two points on the screen. One stroke can run across all three cards.
  function scratch(from, to) {
    for (const card of cards) {
      if (card.done || !card.canvas.width) continue;
      const box = card.canvas.getBoundingClientRect();
      const brush = box.width * 0.15;
      const scale = card.canvas.width / box.width;
      const ctx = card.canvas.getContext("2d");
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.lineWidth = brush * 2 * scale;
      ctx.beginPath();
      ctx.moveTo((from.x - box.left) * scale, (from.y - box.top) * scale);
      ctx.lineTo((to.x - box.left) * scale + 0.01, (to.y - box.top) * scale);
      ctx.stroke();
      // keep count of how much is gone
      const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 5) || 1;
      for (let i = 0; i <= steps; i++) {
        const x = from.x + ((to.x - from.x) * i) / steps - box.left;
        const y = from.y + ((to.y - from.y) * i) / steps - box.top;
        for (let cell = 0; cell < COLUMNS * ROWS; cell++) {
          const cx = (((cell % COLUMNS) + 0.5) / COLUMNS) * box.width;
          const cy = ((Math.floor(cell / COLUMNS) + 0.5) / ROWS) * box.height;
          if (Math.hypot(cx - x, cy - y) < brush) card.cleared.add(cell);
        }
      }
      if (card.cleared.size > COLUMNS * ROWS * 0.5) reveal(card);
    }
  }

  function fleck({ x, y }) {
    const bit = document.createElement("i");
    bit.className = "fleck";
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    document.body.append(bit);
    bit.animate(
      [{ transform: "none", opacity: 1 }, { transform: `translate(${Math.random() * 70 - 35}px, ${50 + Math.random() * 60}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
      { duration: 600 + Math.random() * 400, easing: "cubic-bezier(.3, 0, .8, .6)" },
    ).onfinish = () => bit.remove();
  }

  let last = null;
  const point = (event) => ({ x: event.clientX, y: event.clientY });
  board.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button || board.classList.contains("over")) return;
    board.setPointerCapture(event.pointerId);
    board.classList.add("touched");
    last = point(event);
    scratch(last, last);
  });
  board.addEventListener("pointermove", (event) => {
    if (!last || !event.isPrimary) return;
    const moves = event.getCoalescedEvents?.() ?? [];
    for (const move of moves.length ? moves : [event]) {
      const next = point(move);
      scratch(last, next);
      last = next;
    }
    const over = document.elementFromPoint(last.x, last.y);
    if (over?.matches(".date-card canvas") && Math.random() < 0.6) fleck(last);
  });
  for (const type of ["pointerup", "pointercancel"]) board.addEventListener(type, () => (last = null));
  cards.forEach((card) =>
    card.canvas.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      reveal(card);
    }),
  );

  /* ---------- save the date ---------- */
  $("#save-date").addEventListener("click", () => {
    const stamp = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const escape = (text) => text.replace(/[\\;,]/g, "\\$&");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Wedding invite//EN",
      "BEGIN:VEVENT",
      `UID:${wedding.getTime()}@wedding-invite`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(new Date(data.startDate || data.date))}`,
      `DTEND:${stamp(new Date(wedding.getTime() + 5 * 3600000))}`,
      `SUMMARY:${escape(`${data.bride} & ${data.groom}'s wedding`)}`,
      `LOCATION:${escape(`${data.venue.name}, ${data.venue.city}`)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    link.download = "wedding.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  /* ---------- countdown ---------- */
  function tick() {
    const left = Math.max(0, Math.floor((wedding - Date.now()) / 1000));
    const parts = {
      days: Math.floor(left / 86400),
      hours: Math.floor(left / 3600) % 24,
      minutes: Math.floor(left / 60) % 60,
      seconds: left % 60,
    };
    for (const [key, value] of Object.entries(parts)) $(`#cd-${key}`).textContent = String(value).padStart(2, "0");
    if (left === 0) $("#countdown-title").textContent = "Our forever has begun";
  }
  tick();
  setInterval(tick, 1000);
})();
