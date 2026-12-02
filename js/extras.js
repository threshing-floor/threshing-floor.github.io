/* Threshing Floor — extra details:
   Let It Go winnowing, cursor chaff trail, scroll progress, chapter nav,
   card tilt, verse for today, back to top. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  const TF = (window.TF = window.TF || {});
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- scroll progress + turning nav emblem ---------- */
  const bar = document.querySelector(".progress span");
  const brandImg = document.querySelector(".brand img");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    if (bar) bar.style.transform = `scaleX(${p})`;
    if (brandImg && !reduce) brandImg.style.transform = `rotate(${scrollY * 0.12}deg)`;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- back to top ---------- */
  document.querySelectorAll("[data-top]").forEach((b) =>
    b.addEventListener("click", () => {
      if (TF.lenis) TF.lenis.scrollTo(0, { duration: 2 });
      else scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    })
  );

  /* ---------- verse for today (changes daily, KJV) ---------- */
  const verses = [
    ["Whose fan is in his hand, and he will throughly purge his floor, and gather his wheat into the garner.", "Matthew 3:12"],
    ["But he knoweth the way that I take: when he hath tried me, I shall come forth as gold.", "Job 23:10"],
    ["And the floors shall be full of wheat, and the fats shall overflow with wine and oil.", "Joel 2:24"],
    ["But I have prayed for thee, that thy faith fail not: and when thou art converted, strengthen thy brethren.", "Luke 22:32"],
    ["Neither will I offer burnt offerings unto the LORD my God of that which doth cost me nothing.", "2 Samuel 24:24"],
    ["Being confident of this very thing, that he which hath begun a good work in you will perform it until the day of Jesus Christ.", "Philippians 1:6"],
    ["Draw nigh to God, and he will draw nigh to you.", "James 4:8"],
    ["Casting all your care upon him; for he careth for you.", "1 Peter 5:7"],
    ["And I will restore to you the years that the locust hath eaten.", "Joel 2:25"],
    ["Pray without ceasing.", "1 Thessalonians 5:17"],
  ];
  const day = Math.floor(Date.now() / 86400000);
  const [vText, vRef] = verses[day % verses.length];
  document.querySelectorAll("[data-verse]").forEach((el) => (el.textContent = `“${vText}”`));
  document.querySelectorAll("[data-verse-ref]").forEach((el) => (el.textContent = vRef));

  /* ---------- toast + "coming soon" store buttons ---------- */
  let toastEl = null, toastT = 0;
  const toast = (msg) => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast"; toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 3200);
  };
  document.querySelectorAll("[data-soon]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      toast("The app is coming soon. Follow us on social media to hear first.");
    })
  );

  /* ---------- copy buttons (bank details) ---------- */
  document.querySelectorAll("[data-copy]").forEach((b) =>
    b.addEventListener("click", async () => {
      const text = b.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta);
        ta.select(); try { ok = document.execCommand("copy"); } catch {} ta.remove();
      }
      toast(ok ? `${b.dataset.copyMsg || "Copied"} ✓` : "Couldn't copy. Please select the text and copy it.");
      if (ok && b.classList.contains("copy")) {
        const old = b.textContent; b.textContent = "Copied"; b.classList.add("done");
        setTimeout(() => { b.textContent = old; b.classList.remove("done"); }, 1800);
      }
    })
  );

  /* ---------- support with prayer ---------- */
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  };
  const points = document.querySelector(".points");
  if (points) {
    const amens = [...points.querySelectorAll(".amen")];
    const total = amens.length;
    let tally = points.parentElement.querySelector(".pray-tally");
    if (!tally) {
      tally = document.createElement("p");
      tally.className = "pray-tally"; tally.setAttribute("aria-live", "polite");
      points.after(tally);
    }
    const update = () => {
      const n = amens.filter((b) => b.getAttribute("aria-pressed") === "true").length;
      tally.innerHTML = n === total
        ? `<strong>You've prayed through all ${total} points.</strong> Thank you for standing with us.`
        : n ? `You've prayed <strong>${n} of ${total}</strong> points. Keep going.` : `Tap <strong>Amen</strong> as you pray through each point.`;
    };
    amens.forEach((b) => b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "Amen ✓" : "Amen";
      b.closest("li").classList.toggle("prayed", on);
      if (on && !reduce) b.animate([{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 400, easing: "ease-out" });
      update();
    }));
    update();
  }

  const commit = document.querySelector(".commit");
  if (commit) {
    const DAYS = { MO: "Monday", TU: "Tuesday", WE: "Wednesday", TH: "Thursday", FR: "Friday", SA: "Saturday", SU: "Sunday" };
    const done = commit.querySelector(".commit-done");
    const nameEl = commit.querySelector("[data-day-name]");
    const mail = commit.querySelector("[data-partner-mail]");
    let day = null;
    const pick = (d, quiet) => {
      day = d;
      commit.querySelectorAll("[data-day]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.day === d)));
      nameEl.textContent = DAYS[d];
      mail.href = `mailto:threshingfloor01@gmail.com?subject=${encodeURIComponent("New prayer partner")}&body=${encodeURIComponent(`Hello Threshing Floor,\n\nI'd like to stand with you in prayer every ${DAYS[d]}.\n\nName: \n`)}`;
      done.hidden = false;
      store.set("tf-prayer-day", d);
      if (!quiet && !reduce) done.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "ease-out" });
    };
    commit.querySelectorAll("[data-day]").forEach((b) => b.addEventListener("click", () => pick(b.dataset.day)));
    const saved = store.get("tf-prayer-day");
    if (saved && DAYS[saved]) pick(saved, true);

    // weekly calendar reminder (.ics), made on the visitor's device
    commit.querySelector("[data-ics]").addEventListener("click", () => {
      if (!day) return;
      const order = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 0, 0);
      start.setDate(start.getDate() + ((order.indexOf(day) - start.getDay() + 7) % 7 || 7));
      const p = (n) => String(n).padStart(2, "0");
      const local = (d) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
      const end = new Date(start.getTime() + 15 * 60000);
      const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
      const ics = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Threshing Floor//Prayer Partner//EN", "BEGIN:VEVENT",
        `UID:tf-prayer-${day}-${Date.now()}@threshingfloor`, `DTSTAMP:${stamp}`,
        `DTSTART:${local(start)}`, `DTEND:${local(end)}`, `RRULE:FREQ=WEEKLY;BYDAY=${day}`,
        "SUMMARY:Pray for Threshing Floor",
        "DESCRIPTION:Pray for the harvest\\, our leaders\\, the altar\\, those in the sifting\\, open doors and provision. \"The fire shall ever be burning upon the altar\" (Leviticus 6:13).",
        "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Time to pray for Threshing Floor", "END:VALARM",
        "END:VEVENT", "END:VCALENDAR",
      ].join("\r\n");
      const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "pray-for-threshing-floor.ics" });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast(`Weekly reminder created for ${DAYS[day]}s at 7:00 am ✓`);
    });
  }

  /* ---------- support by volunteering ---------- */
  const serveForm = document.querySelector("[data-serve]");
  if (serveForm) {
    const teams = [...document.querySelectorAll(".team")];
    const chosenEl = serveForm.querySelector("[data-chosen]");
    const errEl = serveForm.querySelector("[data-serve-error]");
    const chosen = () => teams.filter((t) => t.getAttribute("aria-pressed") === "true").map((t) => t.dataset.team.replace(/&amp;/g, "&"));
    const render = () => {
      const c = chosen();
      chosenEl.innerHTML = c.length ? c.map((n) => `<span>${n.replace(/&/g, "&amp;")}</span>`).join("") : "None yet. Tap the teams on the left.";
      chosenEl.classList.toggle("has", !!c.length);
    };
    teams.forEach((t) => t.addEventListener("click", () => {
      t.setAttribute("aria-pressed", String(t.getAttribute("aria-pressed") !== "true"));
      errEl.hidden = true;
      render();
    }));
    render();
    serveForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = serveForm.elements;
      const name = f.name.value.trim();
      const c = chosen();
      const missing = [];
      if (!name) missing.push("your name");
      if (!c.length) missing.push("at least one team");
      if (!f.phone.value.trim() && !f.email.value.trim()) missing.push("a phone number or email");
      if (missing.length) {
        errEl.textContent = `Please add ${missing.join(", ")}.`;
        errEl.hidden = false;
        if (!name) f.name.focus();
        return;
      }
      errEl.hidden = true;
      const body = [
        "Hello Threshing Floor,", "", "I'd like to volunteer.", "",
        `Name: ${name}`, `Phone / WhatsApp: ${f.phone.value.trim() || "-"}`, `Email: ${f.email.value.trim() || "-"}`,
        `Teams: ${c.join(", ")}`, `Availability: ${f.when.value}`, "", `About me: ${f.message.value.trim() || "-"}`,
      ].join("\n");
      location.href = `mailto:threshingfloor01@gmail.com?subject=${encodeURIComponent(`Volunteer sign-up: ${name}`)}&body=${encodeURIComponent(body)}`;
      toast("Opening your email app with your sign-up ✓");
    });
  }

  /* ---------- giving: naira / dollars (unused now that giving is by bank transfer) ---------- */
  const give = document.querySelector("[data-give]");
  if (give) {
    const CUR = {
      NGN: { sym: "₦", code: "NGN", locale: "en-NG", presets: [5000, 10000, 20000, 50000, 100000], def: 10000 },
      USD: { sym: "$", code: "USD", locale: "en-US", presets: [10, 25, 50, 100, 250], def: 50 },
    };
    const state = { cur: "NGN", freq: "one-time", amount: 10000 };
    const amountsEl = give.querySelector(".amounts");
    const input = give.querySelector("#amount");
    const symEl = give.querySelector(".cur-sym");
    const codeEl = give.querySelector(".cur-code");
    const fund = give.querySelector("#fund");
    const summary = give.querySelector("#give-summary");
    const fmt = (n) => n.toLocaleString(CUR[state.cur].locale, { maximumFractionDigits: 0 });

    const renderPresets = () => {
      const c = CUR[state.cur];
      amountsEl.innerHTML =
        c.presets.map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === state.amount}">${c.sym}${fmt(v)}</button>`).join("") +
        `<button type="button" data-v="" aria-pressed="false">Other</button>`;
    };
    const renderSummary = () => {
      const c = CUR[state.cur];
      const amt = state.amount ? `${c.sym}${fmt(state.amount)}` : `${c.sym}…`;
      const kind = state.freq === "monthly" ? "monthly gift" : "one-time gift";
      summary.innerHTML = `You're giving a <strong>${kind} of ${amt}</strong> (${c.code}) to ${fund.value.replace(/&/g, "&amp;")}.`;
    };
    const setCur = (cur) => {
      state.cur = cur;
      state.amount = CUR[cur].def;
      symEl.textContent = CUR[cur].sym;
      codeEl.textContent = CUR[cur].code;
      input.value = fmt(state.amount);
      give.querySelectorAll("[data-cur]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cur === cur)));
      renderPresets(); renderSummary();
      if (!reduce) amountsEl.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "ease-out" });
    };

    give.querySelectorAll("[data-cur]").forEach((b) => b.addEventListener("click", () => setCur(b.dataset.cur)));
    give.querySelectorAll("[data-freq]").forEach((b) =>
      b.addEventListener("click", () => {
        state.freq = b.dataset.freq;
        give.querySelectorAll("[data-freq]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        renderSummary();
      })
    );
    amountsEl.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      amountsEl.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (b.dataset.v) { state.amount = +b.dataset.v; input.value = fmt(state.amount); }
      else { state.amount = 0; input.value = ""; input.focus(); }
      renderSummary();
    });
    input.addEventListener("input", () => {
      const digits = input.value.replace(/\D/g, "").slice(0, 9);
      state.amount = digits ? +digits : 0;
      input.value = digits ? fmt(state.amount) : "";
      amountsEl.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.v === state.amount && !!x.dataset.v)));
      renderSummary();
    });
    fund.addEventListener("change", renderSummary);
    renderPresets(); renderSummary();
  }

  /* ---------- card tilt ---------- */
  if (fine && !reduce) {
    document.querySelectorAll(".step, .verse-card, .way, .s-card, .value, .bank-card, .season").forEach((card) => {
      card.style.transformStyle = "preserve-3d";
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateZ(0)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transition = "transform .7s cubic-bezier(.22,1,.36,1)";
        card.style.transform = "";
        setTimeout(() => (card.style.transition = ""), 700);
      });
    });
  }

  /* ---------- chapter nav (home) ---------- */
  const chapters = [
    ["welcome", "Welcome"], ["name", "Our Name"], ["journey", "The Journey"], ["letgo", "Let It Go"],
    ["values", "Values"], ["ministries", "Ministries"], ["support", "Support"], ["visit", "Join Us"], ["app", "The App"],
  ].filter(([id]) => document.getElementById(id));
  if (chapters.length > 4) {
    const nav = document.createElement("nav");
    nav.className = "chapters";
    nav.setAttribute("aria-label", "Page sections");
    nav.innerHTML = chapters.map(([id, label], i) =>
      `<a href="#${id}" data-ch="${id}"><span class="lbl">${label}</span><span class="num">${String(i + 1).padStart(2, "0")}</span><i></i></a>`).join("");
    document.body.appendChild(nav);
    const links = [...nav.querySelectorAll("a")];
    const hero = document.querySelector(".hero");
    const update = () => {
      nav.classList.toggle("on", hero ? hero.getBoundingClientRect().bottom < innerHeight * 0.4 : true);
      const footer = document.querySelector(".footer");
      if (footer && footer.getBoundingClientRect().top < innerHeight * 0.6) nav.classList.remove("on");
      let active = null;
      for (const [id] of chapters) {
        const r = document.getElementById(id).getBoundingClientRect();
        if (r.top < innerHeight * 0.5) active = id;
      }
      links.forEach((a) => a.classList.toggle("active", a.dataset.ch === active));
    };
    addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ---------- cursor chaff trail ---------- */
  if (fine && !reduce) {
    const cv = document.createElement("canvas");
    cv.className = "chaff-trail";
    cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = Math.min(devicePixelRatio, 2);
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    const flakes = [];
    let lx = null, ly = null, acc = 0, running = false;
    addEventListener("pointermove", (e) => {
      if (lx !== null) {
        const d = Math.hypot(e.clientX - lx, e.clientY - ly);
        acc += d;
        while (acc > 14 && flakes.length < 90) {
          acc -= 14;
          flakes.push({
            x: e.clientX + rand(-4, 4), y: e.clientY + rand(-4, 4),
            vx: rand(0.2, 1.2) + (e.clientX - lx) * 0.02, vy: rand(-0.6, 0.2),
            r: rand(0, Math.PI * 2), vr: rand(-0.08, 0.08), len: rand(4, 9), life: 1,
            gold: Math.random() < 0.3,
          });
        }
      }
      lx = e.clientX; ly = e.clientY;
      if (!running) { running = true; requestAnimationFrame(tick); }
    }, { passive: true });
    function tick() {
      ctx.clearRect(0, 0, W, H);
      const wind = 0.04 + Math.min(Math.abs(TF.velocity || 0) * 0.01, 0.3);
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        f.vx += wind; f.vy += f.gold ? 0.03 : -0.004;
        f.x += f.vx; f.y += f.vy; f.r += f.vr; f.life -= f.gold ? 0.012 : 0.016;
        if (f.life <= 0) { flakes.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(f.x, f.y); ctx.rotate(f.r);
        ctx.globalAlpha = f.life * (f.gold ? 0.9 : 0.55);
        ctx.fillStyle = f.gold ? "#f2b24f" : "#f4e1bf";
        if (f.gold) { ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-f.len / 2, -0.6, f.len, 1.2);
        ctx.restore();
      }
      if (flakes.length) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, W, H); }
    }
  }

  /* ---------- LET IT GO: type it, release it, watch it blow away ---------- */
  const lg = document.getElementById("letgo");
  if (lg) {
    const form = lg.querySelector(".letgo-form");
    const input = lg.querySelector("#letgo-input");
    const chars = lg.querySelector(".letgo-chars");
    const after = lg.querySelector(".letgo-after");
    const chaffLayer = lg.querySelector(".letgo-chaff");
    const grains = [...lg.querySelectorAll(".grain-words span")];
    let busy = false;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) { input.focus(); form.classList.remove("nudge"); void form.offsetWidth; form.classList.add("nudge"); return; }
      if (busy) return;
      busy = true;

      // lay the typed letters over the input, then blow them away
      const field = input.getBoundingClientRect();
      chars.innerHTML = "";
      [...text].forEach((ch) => {
        const s = document.createElement("span");
        s.textContent = ch === " " ? " " : ch;
        chars.appendChild(s);
      });
      chars.classList.add("show");
      input.classList.add("ghost");
      input.value = "";
      input.blur();

      const letters = [...chars.children];
      const shake = 380; // a short threshing shudder first
      letters.forEach((s, i) => {
        s.animate(
          [{ transform: "translate(0,0)" }, { transform: `translate(${rand(-2, 2)}px,${rand(-2, 2)}px)` }, { transform: "translate(0,0)" }],
          { duration: 90, iterations: 4, easing: "linear" }
        );
        const dx = rand(220, 620) + i * 6, dy = rand(-260, -60), rot = rand(-260, 260);
        s.animate(
          [
            { transform: "translate(0,0) rotate(0)", opacity: 1, filter: "blur(0)" },
            { transform: `translate(${dx * 0.35}px,${dy * 0.2}px) rotate(${rot * 0.3}deg)`, opacity: 0.9, offset: 0.35 },
            { transform: `translate(${dx}px,${dy}px) rotate(${rot}deg)`, opacity: 0, filter: "blur(3px)" },
          ],
          { duration: reduce ? 400 : rand(1500, 2300), delay: reduce ? 0 : shake + i * 45, easing: "cubic-bezier(.3,.1,.2,1)", fill: "forwards" }
        );
      });

      // extra chaff bursting off the field
      if (!reduce) {
        const box = lg.getBoundingClientRect();
        for (let i = 0; i < 46; i++) {
          const c = document.createElement("i");
          c.style.left = `${field.left - box.left + rand(0, field.width)}px`;
          c.style.top = `${field.top - box.top + rand(0, field.height)}px`;
          c.style.width = `${rand(4, 11)}px`;
          chaffLayer.appendChild(c);
          c.animate(
            [
              { transform: "translate(0,0) rotate(0)", opacity: 0 },
              { opacity: 0.9, offset: 0.15 },
              { transform: `translate(${rand(250, 800)}px,${rand(-320, -40)}px) rotate(${rand(-540, 540)}deg)`, opacity: 0 },
            ],
            { duration: rand(1400, 2600), delay: shake + rand(0, 500), easing: "cubic-bezier(.25,.1,.2,1)", fill: "forwards" }
          ).onfinish = () => c.remove();
        }
      }
      TF.gust = (TF.gust || 0) + 6; // stir the hero wind too, if it is running

      const total = reduce ? 450 : shake + letters.length * 45 + 1900;
      setTimeout(() => {
        form.hidden = true;
        chars.classList.remove("show");
        input.classList.remove("ghost");
        after.hidden = false;
        grains.forEach((g, i) => {
          g.animate(
            [{ transform: "translateY(-60px) scale(.9)", opacity: 0 }, { transform: "translateY(6px)", opacity: 1, offset: 0.7 }, { transform: "translateY(0)", opacity: 1 }],
            { duration: reduce ? 1 : 900, delay: reduce ? 0 : 200 + i * 220, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" }
          );
        });
        after.querySelector(".letgo-msg").focus?.();
        busy = false;
      }, total);
    });

    lg.querySelector("[data-letgo-reset]").addEventListener("click", () => {
      after.hidden = true;
      form.hidden = false;
      chars.innerHTML = "";
      input.focus();
    });
  }
})();
