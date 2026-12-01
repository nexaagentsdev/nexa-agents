// Nexa local agent engine — every agent really processes the input in the browser.
// Each agent returns { steps: [..], text: markdown, chart?: [{label,value}], tasks?: [text] }.
// Replies never contain digits (site content rule).
(function () {
  "use strict";

  // ---------- text helpers ----------
  const STOP = new Set((
    "a an the and or but of to in on for with about into from by at as is are was were be been being it its this that these those " +
    "my our your their his her i we you they me us them please can could would should will shall just really very some any " +
    "make create write give help need want do does did let tell show draft build plan get got have has had more most so than then " +
    "what which who how when where why there here also only not no yes up out over all new one like using use " +
    "tolong buat buatin bikin bikinin dong ya yang dan atau untuk tentang dengan di ke dari ini itu saya aku gue gw kita kami kamu lu " +
    "tulis tuliskan coba mau ingin bisa minta jadi lagi aja saja nya sih deh kak bro pls plz"
  ).split(/\s+/));

  const INTENT_WORDS = new Set((
    "tweet tweets post posts thread email emails mail caption captions headline headlines tagline taglines slogan slogans " +
    "name names naming brand campaign campaigns logo research summarize summary summarise brief plan schedule week analyze analyse " +
    "analysis data reply replies customer polish rewrite improve fix idea ideas nama kampanye ringkas ringkasan rencana jadwal analisis " +
    "balas balasan jawab rapikan perbaiki judul instagram tiktok linkedin"
  ).split(/\s+/));

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const SMALL = new Set(["a", "an", "and", "the", "of", "for", "in", "on", "to", "with", "or", "at", "by"]);
  const title = (s) => s.split(/\s+/).map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : cap(w))).join(" ");
  const tokens = (s) => (s.toLowerCase().match(/[a-zà-ÿ][a-zà-ÿ'-]*/g) || []);
  const has = (s, re) => re.test(s.toLowerCase());
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const numWord = (n) => (n >= 0 && n < WORDS.length ? WORDS[n] : "many");

  function keywords(s, n = 5) {
    const freq = new Map();
    for (const t of tokens(s)) {
      if (t.length < 3 || STOP.has(t) || INTENT_WORDS.has(t)) continue;
      freq.set(t, (freq.get(t) || 0) + 1);
    }
    return [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, n).map((e) => e[0]);
  }

  // Pull the subject out of requests like "write a tweet about remote work" / "buatin caption tentang kopi".
  // Words that, right before "for", mean "the subject comes next": "name ideas for X", "a launch for X".
  const FOR_TRIGGER = new Set([...INTENT_WORDS, "idea", "ideas", "launch", "market", "competitors", "concepts", "plan", "strategy"]);
  function topicOf(s, fallback = "your idea") {
    let t = s.replace(/[“”"']/g, " ").replace(/\s+/g, " ").trim();
    const about = t.match(/\b(?:about|regarding|tentang|soal|mengenai)\s+(.+)$/i);
    const forM = t.match(/^(.*?)\b(?:for|untuk|buat)\s+(.+)$/i);
    if (about) t = about[1];
    else if (forM && FOR_TRIGGER.has((forM[1].trim().split(/\s+/).pop() || "").toLowerCase())) t = forM[2];
    else if (t.includes(":")) t = t.split(":").slice(1).join(":");
    const junk = (w) => { const lw = w.toLowerCase().replace(/[^a-zà-ÿ'-]/g, ""); return !lw || STOP.has(lw) || INTENT_WORDS.has(lw); };
    const words = t.replace(/\d+/g, " ").split(/\s+/).map((w) => w.replace(/[.,!?;:]+$/, "")).filter(Boolean);
    while (words.length && junk(words[0])) words.shift();
    while (words.length && junk(words[words.length - 1])) words.pop();
    return words.slice(0, 6).join(" ") || fallback;
  }

  function sentences(s) {
    return (s.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []).map((x) => x.trim()).filter((x) => x.split(" ").length > 3);
  }

  const noDigits = (s) => s.replace(/\d+([.,]\d+)?%?/g, "").replace(/\s{2,}/g, " ");
  const isIndo = (s) => (s.toLowerCase().match(/\b(saya|aku|gue|gw|tidak|gak|nggak|ga|kenapa|tolong|barang|pesanan|sudah|udah|belum|banget|kok|dong|nya|sampai|bisa|mau|kirim|uang|akun)\b/g) || []).length >= 2;

  // ---------- SCOUT: summarize text or build a research brief ----------
  function scout(input) {
    const sents = sentences(input);
    if (input.length > 260 && sents.length >= 3) {
      const kw = keywords(input, 12);
      const weight = new Map(kw.map((k, i) => [k, kw.length - i]));
      const scored = sents.map((s, i) => {
        const ts = tokens(s);
        const score = ts.reduce((a, t) => a + (weight.get(t) || 0), 0) / Math.pow(ts.length || 1, 0.35);
        return { s, i, score };
      });
      const keep = Math.min(sents.length > 8 ? 4 : 3, sents.length);
      const top = scored.slice().sort((a, b) => b.score - a.score).slice(0, keep).sort((a, b) => a.i - b.i);
      const terms = kw.slice(0, 5);
      return {
        steps: ["Reading your text", "Scoring every sentence", "Picking the key points", "Writing the summary"],
        text:
          `**Summary**\n` +
          top.map((t) => `- ${noDigits(t.s)}`).join("\n") +
          `\n\n**Key terms:** ${terms.map(cap).join(", ")}` +
          `\n\n**In one line:** This is mainly about ${terms[0] || "the main idea"}${terms[1] ? ` and how it connects to ${terms[1]}` : ""}.` +
          `\n\nI condensed ${numWord(Math.min(sents.length, 13))} sentences into ${numWord(keep)} key points.`,
      };
    }
    const topic = topicOf(input, "this topic");
    const T = title(topic);
    const questions = shuffle([
      `Who cares most about ${topic}, and what are they trying to get done?`,
      `What problem does ${topic} solve better than the alternatives?`,
      `Where is ${topic} heading over the next few years?`,
      `What do people complain about most when it comes to ${topic}?`,
      `Who are the leading players in ${topic}, and how are they different?`,
      `What would make someone switch to a new option in ${topic}?`,
    ]).slice(0, 4);
    const angles = shuffle([
      `**Customer angle:** read reviews and forum threads to find the pains people repeat`,
      `**Competitor angle:** compare positioning, pricing style and onboarding of the top players`,
      `**Trend angle:** look for what changed recently and who is moving fastest`,
      `**Risk angle:** list what could slow ${topic} down, from rules to costs`,
      `**Opportunity angle:** find a group of users nobody is serving well yet`,
    ]).slice(0, 3);
    return {
      steps: ["Understanding the topic", "Mapping the key questions", "Choosing research angles", "Building the brief"],
      text:
        `**Research brief: ${T}**\n\n**Questions to answer**\n${questions.map((q) => `- ${q}`).join("\n")}` +
        `\n\n**Angles worth exploring**\n${angles.map((a) => `- ${a}`).join("\n")}` +
        `\n\n**Best places to look**\n- Industry reports and analyst notes\n- Community forums, reviews and social threads\n- Competitor websites, changelogs and job posts` +
        `\n\n**Tip:** paste an article or your notes here and I will turn them into key points.`,
    };
  }

  // ---------- QUILL: writing ----------
  function quillType(s) {
    if (has(s, /\b(polish|rewrite|improve|fix|edit|proofread|rapikan|perbaiki)\b/)) return "polish";
    if (has(s, /\b(tweet|tweets|thread|post on x|twitter)\b/)) return "tweet";
    if (has(s, /\b(e-?mail|mail|surat|newsletter)\b/)) return "email";
    if (has(s, /\b(caption|instagram|ig|tiktok|reel)\b/)) return "caption";
    if (has(s, /\b(headline|tagline|title|judul)\b/)) return "headline";
    if (has(s, /\b(announce|announcement|launch post|pengumuman)\b/)) return "announcement";
    if (has(s, /\b(linkedin|post)\b/)) return "linkedin";
    if (s.length > 220) return "polish";
    return "tweet";
  }

  function polishText(raw) {
    let text = raw.replace(/^.*?(polish|rewrite|improve|fix|edit|proofread|rapikan|perbaiki)[^:]*:\s*/i, "");
    let fillers = 0;
    text = text.replace(/\b(very|really|just|basically|actually|literally|kind of|sort of|totally|honestly)\s+/gi, () => { fillers++; return ""; });
    text = text.replace(/\s+/g, " ").replace(/\s+([,.!?])/g, "$1").replace(/\bi\b/g, "I").replace(/([,.!?])(?=[A-Za-z])/g, "$1 ");
    text = text.replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()).trim();
    if (!/[.!?]$/.test(text)) text += ".";
    return { text: noDigits(text) === text ? text : text, fillers };
  }

  function quill(input, opts = {}) {
    const type = opts.type || quillType(input);
    const topic = opts.topic || topicOf(input);
    const T = title(topic);
    const tone = has(input, /\b(formal|professional|profesional)\b/) ? "formal" : has(input, /\b(funny|playful|lucu|santai|casual)\b/) ? "playful" : "friendly";
    const tags = keywords(topic + " " + input, 3).map((k) => "#" + cap(k).replace(/[^A-Za-z]/g, "")).filter((t) => t.length > 2);
    let text;
    if (type === "polish") {
      const p = polishText(input);
      const changes = ["Fixed capitalization, spacing and punctuation", "Tightened the sentence flow"];
      if (p.fillers) changes.unshift(`Removed ${numWord(Math.min(p.fillers, 13))} filler word${p.fillers > 1 ? "s" : ""}`);
      return { steps: ["Reading your draft", "Cutting filler words", "Fixing grammar and rhythm"], text: `**Polished version**\n\n${p.text}\n\n**What I changed**\n${changes.map((c) => `- ${c}`).join("\n")}` };
    }
    if (type === "tweet") {
      const opts2 = shuffle([
        `Hot take: ${topic} is not the future. It is the present. The only question is who moves first. 🚀`,
        `Spent the week thinking about ${topic}. Biggest lesson: start small, ship fast, listen harder.`,
        `${T}, explained in one line: less busywork, more of what actually matters. ✨`,
        `If ${topic} is not on your radar yet, consider this your sign. 👀`,
        `Nobody talks about the quiet power of ${topic}. Let's change that.`,
        `The best thing about ${topic}? It rewards people who simply begin. Start today.`,
      ]).slice(0, 3);
      text = `**Tweet options: ${T}**\n\n${opts2.map((o) => `> ${o}${tags[0] ? " " + tags.slice(0, 2).join(" ") : ""}`).join("\n\n")}\n\nWant a thread version or a bolder tone?`;
    } else if (type === "email") {
      const subj = pick([`Quick idea about ${topic}`, `${T}: a better way forward`, `Can we talk about ${topic}?`, `Something new on ${topic}`]);
      const hi = tone === "formal" ? "Dear team," : "Hi there,";
      const body = tone === "formal"
        ? `I am reaching out regarding ${topic}. We have identified an opportunity that could save time and deliver clearer results for everyone involved.\n\nI would welcome a short conversation this week to walk you through the details and answer any questions.`
        : `Hope your week is going well! I have been thinking about ${topic} and found something I think you will love: a simpler way to get it done without the usual headaches.\n\nWould you be up for a quick chat this week? I can show you how it works in a few minutes.`;
      text = `**Subject:** ${subj}\n\n${hi}\n\n${body}\n\n${tone === "formal" ? "Kind regards" : "Cheers"},\n[Your name]`;
    } else if (type === "caption") {
      const caps = shuffle([
        `Small moments, big energy. ${T} done right. ✨`,
        `Plot twist: ${topic} just got a whole lot better. 👀`,
        `Save this for later: your new favorite way to enjoy ${topic}. 📌`,
        `Not just ${topic}. A whole mood. 🌙`,
        `Tag someone who needs more ${topic} in their life. 💬`,
      ]).slice(0, 3);
      text = `**Caption options**\n\n${caps.map((c) => `> ${c}\n> ${(tags.length ? tags : ["#Nexa"]).join(" ")}`).join("\n\n")}`;
    } else if (type === "headline") {
      const hs = shuffle([
        `${T}, Without the Busywork`, `The Smarter Way to Do ${T}`, `${T} That Works While You Sleep`,
        `Everything You Need for ${T}. Nothing You Don't.`, `Meet the New Standard in ${T}`, `${T}, Made Effortless`,
      ]).slice(0, 5);
      text = `**Headline options**\n\n${hs.map((h) => `- ${h}`).join("\n")}`;
    } else if (type === "announcement") {
      text = `**Announcement draft**\n\n**Introducing ${T}** 🎉\n\nToday we are excited to share something we have been building with a lot of care: ${topic}.\n\nIt was made for people who want great results without the usual friction. It is simple to start, it fits the way you already work, and it keeps getting better.\n\n**What you get**\n- A faster way to get started\n- Less manual work every single week\n- Results you can actually see and share\n\nTry it today and tell us what you think. We are listening. 💬`;
    } else {
      text = `**LinkedIn post**\n\nA lesson I keep relearning about ${topic}:\n\nThe teams that win are rarely the ones with the biggest plan. They are the ones who start, learn fast and keep showing up.\n\nWhat I am doing differently this month:\n- Starting smaller than feels comfortable\n- Sharing progress earlier\n- Asking for feedback before it is perfect\n\nWhat is one thing you would add? 👇`;
    }
    return { steps: ["Reading the brief", `Setting the tone: ${tone}`, "Drafting options", "Polishing the wording"], text };
  }

  // ---------- ATLAS: planning ----------
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  function extractTasks(input) {
    let s = input.includes(":") ? input.split(":").slice(1).join(":") : input;
    let parts = s.split(/\n|;|,|\band\b|\bdan\b|\bthen\b|\blalu\b/i).map((x) => x.replace(/^[\s\-*•]+|[\s.]+$/g, "")).filter((x) => x.split(/\s+/).length >= 1 && x.length > 2);
    parts = parts.filter((p) => !/^(plan|schedule|organize|atur|susun|rencana|jadwal)\b.*\b(week|day|minggu|hari)\b/i.test(p));
    return parts.length >= 2 ? parts.slice(0, 10) : [];
  }
  function atlas(input, opts = {}) {
    const tasks = opts.goal ? [] : extractTasks(input);
    if (tasks.length >= 2) {
      const urgent = /\b(urgent|asap|deadline|today|client|launch|important|penting|segera|hari ini|bos|boss)\b/i;
      const ranked = tasks.map((t, i) => ({ t: cap(noDigits(t).trim()), hi: urgent.test(t), i })).sort((a, b) => (b.hi - a.hi) || (a.i - b.i));
      const slots = ["Morning", "Afternoon"];
      const lines = [];
      ranked.forEach((r, i) => {
        const day = DAYS[Math.floor(i / slots.length) % DAYS.length];
        const slot = slots[i % slots.length];
        if (i % slots.length === 0) lines.push(`\n**${day}**`);
        lines.push(`- ${slot}: ${r.t}${r.hi ? " 🔥" : ""}`);
      });
      const tips = shuffle([
        "Protect your mornings for deep work and batch meetings in the afternoon.",
        "Leave Friday afternoon light so surprises do not wreck the week.",
        "Do the hardest task first while your energy is high.",
        "Group small admin tasks into one short block.",
      ]).slice(0, 2);
      return {
        steps: ["Reading your tasks", "Ranking by priority", "Building the schedule", "Syncing to your Tasks panel"],
        text: `**Your week, organized**${lines.join("\n")}\n\n**Tips**\n${tips.map((t) => `- ${t}`).join("\n")}\n\n🔥 marks priority items. I added every task to your **Tasks** panel.`,
        tasks: ranked.map((r) => r.t),
      };
    }
    const goal = opts.goal || topicOf(input, "your project");
    const G = title(goal);
    const phases = [
      ["Discover", [`Write down what success looks like for ${goal}`, "Talk to a few target users", "List the riskiest assumptions"]],
      ["Plan", ["Pick the smallest version worth shipping", "Assign an owner to every workstream", "Set check-in moments for the team"]],
      ["Build", ["Create the first rough version", "Get feedback early and often", "Cut anything that is not essential"]],
      ["Launch", [`Announce ${goal} to your audience`, "Prepare answers for common questions", "Watch the first reactions closely"]],
      ["Review", ["Collect what worked and what did not", "Celebrate the wins with the team", "Decide the next improvement"]],
    ];
    return {
      steps: ["Understanding the goal", "Breaking it into phases", "Ordering the steps", "Syncing to your Tasks panel"],
      text: `**Project plan: ${G}**\n${phases.map(([p, st]) => `\n**${p}**\n${st.map((x) => `- ${x}`).join("\n")}`).join("\n")}\n\nI added the first step of each phase to your **Tasks** panel.`,
      tasks: phases.map(([p, st]) => `${p}: ${st[0]}`),
    };
  }

  // ---------- SAGE: data analysis ----------
  function parseData(input) {
    const out = [];
    const re = /([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ .'-]{0,24}?)\s*[:=\-–]?\s*(-?\d+(?:[.,]\d+)?)\s*(k|rb|jt|m)?/g;
    let m;
    while ((m = re.exec(input))) {
      const label = m[1].trim().replace(/\s+(is|was|=|sales|revenue)$/i, "");
      let v = parseFloat(m[2].replace(",", "."));
      const mult = { k: 1e3, rb: 1e3, jt: 1e6, m: 1e6 }[(m[3] || "").toLowerCase()] || 1;
      if (!isNaN(v) && label) out.push([label, v * mult]);
    }
    return out;
  }
  function sage(input) {
    let data = parseData(input);
    if (data.length < 3) {
      return {
        steps: ["Looking for data", "Checking the format"],
        text: `I could not find enough data points yet.\n\n**Paste your data like this**\n- One item per line\n- A label, a colon, then the value\n- For example a month name followed by its sales figure\n\nOr attach a **CSV file** with the paperclip and I will read it for you.`,
      };
    }
    return analyze(data, "");
  }

  // Core analysis on [label, value] pairs. Used for typed data and dropped CSV files.
  function analyze(data, intro = "", steps) {
    const vals = data.map((d) => d[1]);
    const total = vals.reduce((a, b) => a + b, 0);
    const mean = total / vals.length;
    const sd = Math.sqrt(vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length);
    const maxI = vals.indexOf(Math.max(...vals)), minI = vals.indexOf(Math.min(...vals));
    const half = Math.floor(vals.length / 2);
    const first = vals.slice(0, half).reduce((a, b) => a + b, 0) / half;
    const second = vals.slice(half).reduce((a, b) => a + b, 0) / (vals.length - half);
    const ch = first === 0 ? 0 : (second - first) / Math.abs(first);
    const trend = ch > 0.25 ? "rising sharply 📈" : ch > 0.05 ? "rising steadily 📈" : ch < -0.25 ? "falling sharply 📉" : ch < -0.05 ? "slowly declining 📉" : "mostly flat ➖";
    const cv = mean ? sd / Math.abs(mean) : 0;
    const vol = cv < 0.12 ? "very steady" : cv < 0.3 ? "a little bumpy" : "quite volatile";
    let jumpI = 1, jump = -Infinity;
    for (let i = 1; i < vals.length; i++) if (vals[i] - vals[i - 1] > jump) { jump = vals[i] - vals[i - 1]; jumpI = i; }
    const share = total ? vals[maxI] / total : 0;
    const shareW = share > 0.5 ? "more than half" : share > 0.3 ? "about a third" : share > 0.22 ? "about a quarter" : "a fair slice";
    const rec = ch > 0.05
      ? `Momentum is on your side. Look at what changed around **${data[jumpI][0]}** and do more of it.`
      : ch < -0.05
        ? `Dig into what happened after **${data[maxI][0]}**. Something that worked then has faded.`
        : `Things are stable. A small experiment could reveal where the next growth comes from.`;
    return {
      steps: steps || ["Parsing your data", "Calculating the trend", "Checking for outliers", "Writing the insights"],
      text:
        `${intro ? intro + "\n\n" : ""}**What the data says**\n` +
        `- Trend: ${trend}\n- Strongest: **${data[maxI][0]}**, ${shareW} of the total\n- Weakest: **${data[minI][0]}**\n` +
        `- Biggest jump: going into **${data[jumpI][0]}**\n- Overall the numbers are ${vol}\n\n**Recommendation**\n${rec}`,
      chart: data.map(([label, value]) => ({ label, value })),
    };
  }

  // ---------- ECHO: customer support ----------
  const CATS = [
    ["Refund", /\b(refund|money back|return|uang kembali|balikin uang|pengembalian)\b/],
    ["Order", /\b(wrong order|order was wrong|wrong item|missing item|incomplete|salah kirim|pesanan salah|kurang|tidak lengkap|nggak lengkap)\b|\border\b.*\b(wrong|missing|incorrect)\b/],
    ["Delivery", /\b(shipping|delivery|package|parcel|arrive|arrived|late|kirim|dikirim|paket|sampai|telat|kurir|ongkir)\b/],
    ["Account", /\b(login|log in|password|account|sign in|akun|masuk|kata sandi|otp)\b/],
    ["Billing", /\b(charge|charged|invoice|billing|price|payment|bayar|tagihan|harga|pembayaran|double)\b/],
    ["Bug", /\b(error|bug|crash|broken|not working|doesn't work|rusak|gagal|nggak bisa|gak bisa|tidak bisa|error)\b/],
  ];
  function echoOne(msg) {
    const low = msg.toLowerCase();
    const cat = (CATS.find(([, re]) => re.test(low)) || ["General"])[0];
    const caps = (msg.match(/[A-Z]/g) || []).length / Math.max(1, (msg.match(/[A-Za-z]/g) || []).length);
    const angry = /\b(angry|terrible|worst|awful|unacceptable|ridiculous|scam|furious|kecewa|marah|parah|jelek|penipu|kesal|lama banget)\b/.test(low) || /!!/.test(msg) || caps > 0.5;
    const urgent = angry || /\b(urgent|asap|immediately|segera|sekarang)\b/.test(low) ||
      (cat === "Billing" && /\b(charged|twice|double|dua kali|terpotong)\b/.test(low));
    const priority = urgent ? "High" : cat === "General" ? "Low" : "Normal";
    const mood = angry ? "Frustrated 😤" : /\b(thanks|thank you|love|great|makasih|terima kasih|mantap)\b/.test(low) ? "Happy 😊" : "Neutral 🙂";
    return { cat, priority, mood, angry, indo: isIndo(msg) };
  }
  const REPLY = {
    en: {
      open: (a) => a ? "I am really sorry about this, and I completely understand your frustration." : "Thanks so much for reaching out, I am happy to help.",
      Refund: "I have started your refund request on our side. You will get a confirmation email shortly, and the money goes back to your original payment method.",
      Order: "That is not the experience we want for you. I have flagged your order and we will send the correct items right away, at no extra cost.",
      Delivery: "I checked on your order and asked our delivery team to prioritize it. I will send you the tracking update as soon as it moves.",
      Account: "Let's get you back in. I just sent a secure reset link to your email. If it does not show up, check your spam folder and let me know.",
      Billing: "I am reviewing the charge right now. If anything was billed by mistake, I will reverse it right away and confirm with you.",
      Bug: "Thanks for flagging this. I passed the details to our engineers, and in the meantime refreshing the app or updating to the newest version usually helps.",
      General: "Here is what I can do for you right away, and if anything is unclear just reply to this message.",
      close: "I will stay on this until it is fully resolved.",
      sign: "Warm regards,\nThe Support Team",
    },
    id: {
      open: (a) => a ? "Mohon maaf banget atas kejadian ini, kami paham ini bikin kesal." : "Terima kasih sudah menghubungi kami, kami siap bantu.",
      Refund: "Permintaan refund kamu sudah kami proses. Email konfirmasi akan segera dikirim, dan dana kembali ke metode pembayaran awal.",
      Order: "Maaf banget pesanannya nggak sesuai. Pesanan kamu sudah kami tandai dan barang yang benar akan segera kami kirim tanpa biaya tambahan.",
      Delivery: "Pesanan kamu sudah kami cek dan kami minta tim pengiriman untuk memprioritaskannya. Update resi akan kami kirim secepatnya.",
      Account: "Yuk kita bantu masuk lagi. Link reset sudah kami kirim ke email kamu. Kalau belum muncul, coba cek folder spam ya.",
      Billing: "Tagihannya sedang kami periksa sekarang. Kalau ada yang salah tagih, akan langsung kami kembalikan dan kami kabari.",
      Bug: "Terima kasih sudah melapor. Detailnya sudah kami teruskan ke tim teknis. Sementara itu, coba muat ulang atau perbarui aplikasinya ya.",
      General: "Ini yang bisa kami bantu sekarang, dan kalau ada yang kurang jelas cukup balas pesan ini.",
      close: "Kami akan kawal sampai masalahnya benar-benar selesai.",
      sign: "Salam hangat,\nTim Support",
    },
  };
  const NEXT = {
    Refund: "Confirm the order in the billing system and approve the refund.",
    Order: "Check the packing list for this order and ship the missing or correct items.",
    Delivery: "Ping the logistics partner and add the tracking update to the ticket.",
    Account: "Verify identity and watch for repeated failed logins.",
    Billing: "Compare the charge with the invoice history and flag duplicates.",
    Bug: "Reproduce the issue and file it with steps for the engineering team.",
    General: "Answer directly and tag the ticket for the FAQ.",
  };
  function echo(input) {
    const lines = input.split(/\n+/).map((l) => l.trim()).filter((l) => l.split(/\s+/).length >= 3);
    if (lines.length >= 3) {
      const rows = lines.map((l) => ({ l, ...echoOne(l) })).sort((a, b) => ["High", "Normal", "Low"].indexOf(a.priority) - ["High", "Normal", "Low"].indexOf(b.priority));
      const icon = { High: "🔴", Normal: "🟡", Low: "🟢" };
      return {
        steps: ["Reading every ticket", "Detecting intent and mood", "Sorting by priority"],
        text: `**Triage board**\n\n${rows.map((r) => `- ${icon[r.priority]} **${r.priority}** · ${r.cat} · ${r.mood}\n  ${noDigits(r.l).slice(0, 110)}`).join("\n")}\n\n${rows.some((r) => r.priority === "High") ? "Handle the 🔴 tickets first." : "Nothing is on fire right now. 🎉"} Send me any single message and I will draft the reply.`,
      };
    }
    if (input.split(/\s+/).length < 5 || /^(answer|reply|triage|balas|jawab)\b/i.test(input) && input.split(/\s+/).length < 6) {
      return {
        steps: ["Getting ready"],
        text: `Paste a customer message and I will draft the reply, set the priority and read the mood.\n\nGot a pile of tickets? Paste them **one per line** and I will sort them into a triage board.`,
      };
    }
    const r = echoOne(input);
    const L = REPLY[r.indo ? "id" : "en"];
    const reply = `${r.indo ? "Halo," : "Hi there,"}\n\n${L.open(r.angry)} ${L[r.cat]}\n\n${L.close}\n\n${L.sign}`;
    return {
      steps: ["Reading the message", "Detecting mood and intent", `Category: ${r.cat}`, "Drafting the reply"],
      text: `**Triage:** ${r.cat} · ${r.priority} priority · ${r.mood}\n\n**Suggested reply**${r.indo ? " (Bahasa Indonesia)" : ""}\n\n${reply.split("\n").map((l) => "> " + l).join("\n")}\n\n**Next step for the team:** ${NEXT[r.cat]}`,
    };
  }

  // ---------- NOVA: creative ----------
  const SUFFIX = ["ly", "ify", "io", "ora", "wave", "loop", "nest", "forge", "lab", "hive", "mint", "spark", "kit", "verse"];
  const PREFIX = ["Neo", "Aura", "Lumi", "Zen", "Flux", "Vio", "Kai", "Orbi", "Sol", "Hello", "Tiny", "Bright"];
  const ABSTRACT = ["Northstar", "Brightloom", "Driftwork", "Kindred", "Halo", "Ember", "Tidal", "Meadow", "Atlasy", "Quietly", "Openfield", "Firstlight"];
  // Shorten long words to a pronounceable root: "subscription" -> "sub", "coffee" -> "coffee".
  function rootOf(w) {
    if (w.length <= 6) return w;
    let r = w.slice(0, 5);
    while (r.length > 3 && /[^aeiouy]{2}$/.test(r)) r = r.slice(0, -1);
    return r;
  }
  function nameIdeas(seed) {
    const kws = keywords(seed, 3);
    const roots = (kws.length ? kws : ["nexa"]).map((k) => rootOf(k.replace(/[^a-z]/g, ""))).filter(Boolean);
    const set = new Set();
    let guard = 0;
    while (set.size < 8 && guard++ < 80) {
      const root = pick(roots);
      const kind = Math.random();
      let n;
      if (kind < 0.4) n = cap(root) + pick(SUFFIX);
      else if (kind < 0.75) n = pick(PREFIX) + root;
      else n = pick(ABSTRACT);
      set.add(cap(n.toLowerCase()).replace(/^(.)(.*)$/, (m, a, b) => a + b));
    }
    const vibe = (n) => /io|ify|ly|kit|flux|neo/i.test(n) ? "techy" : /aura|lumi|halo|zen|sol|meadow|ember/i.test(n) ? "calm, premium" : /tiny|hello|bright/i.test(n) ? "friendly" : "bold";
    return [...set].map((n) => `- **${n}** · ${vibe(n)}`);
  }
  function nova(input, opts = {}) {
    const topic = opts.topic || topicOf(input);
    const T = title(topic);
    const mode = opts.mode || (has(input, /\b(name|names|naming|nama|brand)\b/) ? "names" : has(input, /\b(slogan|tagline|motto)\b/) ? "slogans" : has(input, /\b(campaign|kampanye|marketing|promo|launch)\b/) ? "campaign" : has(input, /\blogo\b/) ? "logo" : "mix");
    const slogans = shuffle([`${T}, without the busywork.`, `Less hassle. More ${topic}.`, `Your ${topic}, on autopilot.`, `Made for people who love ${topic}.`, `${T} that just works.`, `The calm way to do ${topic}.`]);
    const campaigns = shuffle([
      [`A day with ${T}`, "Short videos following one real customer from morning to night.", "Reels and TikTok"],
      ["Before and after", `Side by side stories of life without and with ${topic}.`, "Carousel posts"],
      ["The quiet upgrade", `Teasers that reveal ${topic} one small detail at a time.`, "Email and stories"],
      ["Founders' table", `Honest conversations with people building in ${topic}.`, "Podcast clips"],
      ["Try it with a friend", "Referral challenge where both friends unlock a perk.", "Social and in app"],
    ]).slice(0, 3);
    const logos = shuffle([
      "A simple orbit shape around a single dot, hinting at a team circling one goal",
      "A rounded letter mark with a small spark in the corner",
      "Two overlapping circles that form a soft leaf, warm and friendly",
      "A bold wordmark with one letter tilted forward, suggesting momentum",
    ]).slice(0, 3);
    const palettes = shuffle(["Midnight blue and electric coral", "Warm cream and forest green", "Soft lilac and charcoal", "Sunny yellow and deep ink"]).slice(0, 2);
    let text;
    if (mode === "names") text = `**Name ideas for ${T}**\n\n${nameIdeas(topic + " " + input).join("\n")}\n\nTell me which vibe you like and I will push further.`;
    else if (mode === "slogans") text = `**Slogan ideas**\n\n${slogans.slice(0, 5).map((s) => `- ${s}`).join("\n")}`;
    else if (mode === "campaign") text = `**Campaign concepts**\n\n${campaigns.map(([n, d, c]) => `- **${n}**: ${d} _Channel: ${c}_`).join("\n")}`;
    else if (mode === "logo") text = `**Logo concepts**\n\n${logos.map((l) => `- ${l}`).join("\n")}\n\n**Palette ideas**\n${palettes.map((p) => `- ${p}`).join("\n")}`;
    else text = `**Creative starter pack: ${T}**\n\n**Names**\n${nameIdeas(topic + " " + input).slice(0, 5).join("\n")}\n\n**Slogans**\n${slogans.slice(0, 3).map((s) => `- ${s}`).join("\n")}\n\n**Campaign idea**\n- **${campaigns[0][0]}**: ${campaigns[0][1]}`;
    return { steps: ["Collecting keywords", "Exploring directions", "Mixing and matching", "Picking the best ones"], text: text.replace(/_Channel: ([^_]+)_/g, "Channel: $1") };
  }

  window.NexaEngine = {
    run(agentId, input) {
      const fn = { scout, quill, atlas, sage, echo, nova }[agentId];
      return fn ? fn(input) : { steps: [], text: "Unknown agent." };
    },
    topicOf, title, analyze, numWord,
  };
})();
