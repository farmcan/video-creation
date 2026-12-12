"use strict";

const { heroes, latestClipIds, featured, effects } = globalThis.wangVoiceCatalog;
const $ = (selector) => document.querySelector(selector);
const search = $("#search");
const queue = $("#queue");
const cards = $("#cards");
const audio = new Audio();
const tabs = [...document.querySelectorAll("nav button")];
const storageKey = "wang.savedVoices";
const library = heroes.flatMap(hero => hero.variants.flatMap(variant =>
  variant.clips.map(clip => ({ hero, variant, clip, id:clip.id }))));
const byId = new Map(library.map(entry => [entry.id, entry]));
const latest = latestClipIds.map(id => byId.get(id));
const entries = [...latest, ...library.filter(entry => !latest.includes(entry))];
const sounds = effects.map(clip => ({ clip, id:clip.id }));
const collections = { all:entries, latest, short:entries, effects:sounds, saved:[...entries, ...sounds] };
const categories = ["全部", ...new Set(effects.map(clip => clip.category))];
let category = "全部";
let saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
} catch { /* Local files can have storage disabled. Keep this session usable. */ }
let mode = currentMode();
let slide = 0;
let visible = [];
let active = null;
let continuous = false;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(label, href) {
  const node = element("a", "", label);
  node.href = href;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}

function portrait(avatar, alt) {
  const image = element("img");
  image.alt = alt;
  if (avatar.width) image.width = avatar.width;
  if (avatar.height) image.height = avatar.height;
  image.loading = "eager";
  image.addEventListener("error", () => {
    image.src = avatar.source;
  }, { once: true });
  image.src = avatar.path;
  return image;
}


function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#" + name);
  svg.append(use);
  return svg;
}

function control(name, label, action) {
  const button = element("button", name);
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(icon(name));
  button.onclick = action;
  return button;
}

function normalized(value) {
  return value.normalize("NFKC").toLowerCase().replace(/[\p{P}\s~]/gu, "");
}

function title(clip) {
  return clip.text.replace(/！{2,}/g, "！");
}

function track(clip) {
  const node = element("div", "track");
  const bars = element("div", "bars");
  bars.setAttribute("aria-hidden", "true");
  for (const value of globalThis.wangWaveforms[clip.id] || "") {
    const bar = element("i");
    bar.style.height = (parseInt(value, 16) * 100 / 15) + "%";
    bars.append(bar);
  }
  node.append(bars, element("span", "", clip.durationSeconds.toFixed(2) + " s"));
  return node;
}

function status(message, error = false) {
  const node = $("#playback-status");
  node.classList.toggle("sr-only", !error);
  node.textContent = message;
}

function updatePlayers() {
  for (const node of document.querySelectorAll("[data-clip]")) {
    const playing = active?.entry.id === node.dataset.clip && !audio.paused;
    const button = node.querySelector(".play");
    if (button.getAttribute("aria-pressed") !== String(playing)) {
      button.setAttribute("aria-pressed", String(playing));
      button.replaceChildren(icon(playing ? "pause" : "play"));
    }
    if (!playing) node.querySelectorAll(".elapsed").forEach(bar => bar.classList.remove("elapsed"));
  }
  queue.setAttribute("aria-pressed", String(continuous));
  queue.title = continuous ? "停止连播" : "连续播放";
  queue.querySelector("span").textContent = queue.title;
  queue.querySelector("svg").replaceWith(icon(continuous ? "pause" : "list"));
}

function progress(request) {
  if (active !== request || audio.paused) return;
  const fraction = audio.currentTime / audio.duration;
  for (const node of active.nodes) {
    const bars = node.querySelector(".bars").children;
    for (let i = 0; i < bars.length; i++) {
      bars[i].classList.toggle("elapsed", i < fraction * bars.length);
    }
  }
  requestAnimationFrame(() => progress(request));
}

function stop() {
  audio.pause();
  active = null;
  continuous = false;
  updatePlayers();
  status("");
}

async function play(entry, sequence = false) {
  continuous = sequence;
  const resume = active?.entry === entry;
  if (!resume) {
    audio.pause();
    audio.src = entry.clip.path;
  }
  const request = { entry, nodes:document.querySelectorAll(`[data-clip="${entry.id}"]`) };
  active = request;
  try {
    await audio.play();
  } catch {
    if (active !== request) return;
    if (entry.clip.origin) {
      stop();
      status("本机未能播放此片段，请在「来源」查看原视频。", true);
      return;
    }
    try {
      audio.src = entry.clip.source;
      await audio.play();
    } catch {
      if (active !== request) return;
      stop();
      status("播放失败，请从「来源」打开官方原声。", true);
      return;
    }
  }
  if (active !== request) return;
  updatePlayers();
  status("正在播放 " + entry.clip.text);
  requestAnimationFrame(() => progress(request));
}

function toggle(entry) {
  if (active?.entry === entry && !audio.paused) {
    audio.pause();
    continuous = false;
    updatePlayers();
    status("已暂停");
  } else {
    play(entry);
  }
}

audio.onended = () => {
  if (!active || !audio.ended) return;
  const next = visible[visible.indexOf(active.entry) + 1];
  if (continuous && next) play(next, true);
  else stop();
};
queue.onclick = () => continuous ? stop() : play(visible[0], true);

function caption({ hero, variant, clip }) {
  return clip.origin ? clip.category + " · " + clip.detail : hero.name + " · " + variant.name;
}

function download(clip) {
  const save = element("a", "download");
  save.href = clip.path;
  save.download = clip.path.split("/").pop();
  save.title = "保存 " + title(clip);
  save.setAttribute("aria-label", save.title);
  save.append(icon("download"));
  return save;
}

function effectBadge(clip) {
  const badges = { "击杀播报":"K.O.", "局内提示":"CD", "英雄技能":"技", "开场音":"TiMi" };
  const badge = element("span", "badge", badges[clip.category]);
  badge.dataset.category = clip.category;
  badge.setAttribute("aria-hidden", "true");
  return badge;
}

function playButton(entry) {
  return control("play", `试听 ${caption(entry)} · ${title(entry.clip)}`, () => toggle(entry));
}

function details(entry) {
  const { hero, variant, clip } = entry;
  const box = $("#details");
  const heading = element("h2", "", title(clip));
  heading.id = "detail-title";
  const info = [caption(entry), clip.trigger, clip.durationSeconds.toFixed(2) + " 秒"];
  const cover = clip.origin ? effectBadge(clip) : portrait(variant.avatar || hero.avatar, hero.name);
  box.replaceChildren(cover, heading, element("p", "", info.filter(Boolean).join(" · ")));
  if (clip.origin) {
    const { url, title, author, startSeconds, endSeconds, note } = clip.origin;
    box.append(link(author + " · " + title, url),
      element("p", "", `社区录制 · ${startSeconds}–${endSeconds} 秒`), element("p", "", note));
  } else {
    box.append(link("官方原声", clip.source), link("英雄头像", hero.avatar.source));
    if (variant.avatar) box.append(link("皮肤头像", variant.avatar.source));
  }
  for (const item of clip.evidence || []) {
    const section = element("section");
    const count = item.comments == null ? "" : " · 作品共 " + item.comments.toLocaleString("zh-CN") + " 条评论";
    section.append(link(item.platform + count, item.url), element("p", "", item.note));
    box.append(section);
  }
  box.querySelectorAll("a").forEach(a => a.append(icon("external")));
  box.append(element("p", "path", clip.path));
  $("dialog").showModal();
}

function renderCard(entry) {
  const { hero, variant, clip, id } = entry;
  const card = element("article", "card");
  card.dataset.clip = id;
  const line = element("div", "line");
  const copy = element("div");
  copy.append(element("h3", "", title(clip)), element("p", "", caption(entry)));
  const heart = control("heart", "收藏 " + title(clip), () => {
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    if (mode === "saved") render();
    else {
      heart.setAttribute("aria-pressed", String(saved.has(id)));
      counts();
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
    } catch { status("当前浏览器仅能在本次打开期间保留收藏。", true); }
  });
  heart.className = "save";
  heart.setAttribute("aria-pressed", String(saved.has(id)));
  const avatar = clip.origin ? effectBadge(clip) : portrait(variant.avatar || hero.avatar, (variant.avatar ? variant.name : hero.name) + "头像");
  line.append(avatar, copy, heart, playButton(entry));
  const foot = element("div", "foot");
  const source = control("source", "来源 " + title(clip), () => details(entry));
  source.append("来源");
  foot.append(track(clip), download(clip), source);
  card.append(line, foot);
  return card;
}

function feature(index) {
  stop();
  slide = (index + featured.length) % featured.length;
  const cover = featured[slide];
  const entry = byId.get(cover.id);
  const poster = portrait(cover, "");
  if (cover.id === "ganjiang-sword") poster.className = "duo";
  poster.style.setProperty("--focus", cover.position);
  $("#art").replaceChildren(poster);
  const quote = title(entry.clip);
  const split = quote.indexOf("，") + 1;
  if (split && quote.length <= 9) {
    $("#quote").replaceChildren(quote.slice(0, split), element("span", "phrase", quote.slice(split)));
  } else {
    $("#quote").textContent = quote;
  }
  $("#quote").classList.toggle("long", title(entry.clip).length > 5);
  $("#credit").textContent = entry.hero.name + "  ·  " + entry.variant.name;
  const player = $("#audition");
  player.dataset.clip = entry.id;
  player.replaceChildren(playButton(entry), track(entry.clip));
  $("#pages").replaceChildren(...featured.map((_, i) => element("i", i === slide ? "current" : "")));
  updatePlayers();
}

function filtered(key) {
  const query = normalized(search.value);
  return collections[key].filter(({ hero, variant, clip, id }) => {
    if (key === "short" && !/^\p{Script=Han}{1,2}$/u.test(normalized(clip.text))) return false;
    if (key === "saved" && !saved.has(id)) return false;
    if (clip.origin) {
      if (key === "effects" && category !== "全部" && clip.category !== category) return false;
      return [clip.category, clip.detail, clip.text, clip.origin.title].some(field => normalized(field).includes(query));
    }
    return [hero.name, variant.name, clip.text, ...(hero.aliases ?? []), ...(clip.aliases ?? [])]
      .some(field => normalized(field).includes(query));
  });
}

function counts() {
  for (const tab of tabs) {
    tab.setAttribute("aria-pressed", String(mode === tab.dataset.mode));
    tab.querySelector("small").textContent = filtered(tab.dataset.mode).length;
  }
}

function currentMode() {
  const key = location.hash.slice(1);
  return tabs.some(tab => tab.dataset.mode === key) ? key : "all";
}

function render() {
  stop();
  counts();
  visible = filtered(mode);
  cards.replaceChildren(...visible.map(renderCard));
  $(".feature").hidden = mode === "effects";
  $("#sound-panel").hidden = mode !== "effects";
  for (const button of $("#categories").children) {
    button.setAttribute("aria-pressed", String(button.textContent === category));
  }
  const voices = visible.filter(entry => entry.hero);
  const n = new Set(voices.map(entry => entry.hero.id)).size;
  const soundCount = visible.length - voices.length;
  $("#result-count").textContent = [
    voices.length && `${n} 位英雄 · ${voices.length} 条官方原声`,
    soundCount && `${soundCount} 条音效`,
  ].filter(Boolean).join(" · ") || "没有匹配的声音";
  $("#empty").hidden = !!visible.length;
  $("#empty").textContent = mode === "saved" && !saved.size
    ? "点声音旁的爱心，把常用原声放在这里。" : "没有匹配的声音，试试切换分类或关键词。";
  queue.disabled = !visible.length;
  updatePlayers();
}

$("#prev").onclick = () => feature(slide - 1);
$("#next").onclick = () => feature(slide + 1);
$("#close").onclick = () => $("dialog").close();
$("dialog").onclick = event => {
  if (event.target === $("dialog")) $("dialog").close();
};
for (const name of categories) {
  const button = element("button", "", name);
  button.onclick = () => {
    category = name;
    render();
  };
  $("#categories").append(button);
}
tabs.forEach(tab => tab.onclick = () => {
  if (tab.dataset.mode !== mode) location.hash = tab.dataset.mode;
});
window.onhashchange = () => {
  mode = currentMode();
  category = "全部";
  render();
};
search.oninput = render;
feature(0);
render();
