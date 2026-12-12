"use strict";

const { heroes } = globalThis.wangVoiceCatalog;
const search = document.querySelector("#search");
const cards = document.querySelector("#cards");
const count = document.querySelector("#result-count");
const playbackStatus = document.querySelector("#playback-status");
const audio = new Audio();
let active = null;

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
  image.width = avatar.width;
  image.height = avatar.height;
  image.loading = "lazy";
  image.addEventListener("error", () => {
    image.src = avatar.source;
  }, { once: true });
  image.src = avatar.path;
  return image;
}

function setPlaying(button, playing) {
  if (!button) return;
  button.textContent = playing ? "暂停" : "试听";
  button.setAttribute("aria-pressed", String(playing));
}

function stopPlayback() {
  audio.pause();
  setPlaying(active?.button, false);
  active = null;
}

audio.addEventListener("ended", stopPlayback);

async function playClip(clip, button) {
  if (active?.button === button) {
    stopPlayback();
    playbackStatus.textContent = "已暂停";
    return;
  }

  stopPlayback();
  const selection = { button };
  active = selection;
  playbackStatus.classList.add("sr-only");
  audio.src = clip.path;
  setPlaying(button, true);
  try {
    await audio.play();
  } catch {
    if (active !== selection) return;
    try {
      audio.src = clip.source;
      await audio.play();
    } catch {
      if (active !== selection) return;
      stopPlayback();
      playbackStatus.classList.remove("sr-only");
      playbackStatus.textContent = "播放失败，可打开这条台词的官方原声链接。";
      return;
    }
  }
  if (active === selection) {
    playbackStatus.classList.add("sr-only");
    playbackStatus.textContent = `正在播放 ${clip.text}`;
  }
}

function renderClip(hero, variant, clip) {
  const row = element("div", "clip");
  const button = element("button", "", "试听");
  button.type = "button";
  button.setAttribute("aria-label", `试听 ${hero.name} · ${variant.name} · ${clip.text}`);
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => playClip(clip, button));

  const links = element("div", "clip-links");
  links.append(
    element("span", "", `${clip.durationSeconds.toFixed(2)} 秒`),
    link("原声", clip.source),
  );
  const evidence = clip.evidence?.[0];
  if (evidence) {
    const label = evidence.comments === undefined
      ? `${evidence.platform}参考`
      : `${evidence.platform} · ${evidence.comments.toLocaleString("zh-CN")} 条评论`;
    const reference = link(label, evidence.url);
    reference.title = evidence.note;
    links.append(reference);
  }
  row.append(element("p", "", clip.text), button, links);
  return row;
}

function renderHero(hero, variants, references) {
  const card = element("article", "card");
  const title = element("div", "hero");
  title.append(portrait(hero.avatar, `${hero.name}头像`), element("h2", "", hero.name));
  card.append(title);

  for (const variant of variants) {
    const group = element("section", "group");
    const name = element("div", "variant");
    if (variant.avatar) name.append(portrait(variant.avatar, `${variant.name}头像`));
    name.append(element("span", "", variant.name));
    group.append(name, ...variant.clips.map((clip) => renderClip(hero, variant, clip)));
    card.append(group);
  }

  for (const reference of references) {
    const context = element("p", "community");
    context.append(link(reference.text, reference.url), document.createTextNode(` · ${reference.note}`));
    card.append(context);
  }
  return card;
}

function normalized(value) {
  return value.normalize("NFKC").toLocaleLowerCase("zh-CN").replace(/[\p{P}\s]/gu, "");
}

function render() {
  stopPlayback();
  const query = normalized(search.value);
  const matches = (...fields) => fields.some((field) => normalized(field).includes(query));
  const visible = [];
  let visibleClips = 0;
  for (const hero of heroes) {
    const nameMatches = matches(hero.name, ...(hero.aliases ?? []));
    const variants = hero.variants.map((variant) => ({
      ...variant,
      clips: variant.clips.filter((clip) => nameMatches || matches(variant.name, clip.text)),
    })).filter((variant) => variant.clips.length);
    const references = (hero.communityReferences ?? []).filter((reference) =>
      nameMatches || matches(reference.text));
    if (variants.length || references.length) {
      visible.push(renderHero(hero, variants, references));
      visibleClips += variants.reduce((sum, variant) => sum + variant.clips.length, 0);
    }
  }
  cards.replaceChildren(...visible);
  count.textContent = visible.length
    ? `${visible.length} 位英雄 · ${visibleClips} 条官方原声`
    : "没有找到匹配的英雄或台词";
}

document.querySelector("#search-form").addEventListener("submit", (event) => event.preventDefault());
search.addEventListener("input", render);
render();
