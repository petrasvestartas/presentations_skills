import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { course, chapters, labels, features, loadCatalogue, readerHref } from './courseData';

export function useCourse() {
    const project = chapters.find((c) => c.steps);
    const active = ref('top');
    const menuOpen = ref(false);

    // Side menu: every section of the page, chapters in their own colour.
    const menu = [
      course.about && { id: 'about', label: course.about.title },
      { id: 'contents', label: labels.contents },
      features.map && { id: 'map', label: labels.map },
      features.timeline && { id: 'timeline', label: labels.timeline },
      ...chapters.map((c, i) => ({ id: 'ch' + c.n, n: c.study ? null : c.n, study: c.study, first: c.study && i > 0 && !chapters[i - 1].study, color: c.color, label: c.short || c.title })),
      features.lessons && { id: 'lessons', href: 'lessons.html', label: labels.lessons },
      features.notebooks && { id: 'notebooks', href: 'lessons.html#/notebooks', label: labels.notebooks },
    ].filter(Boolean);

    // Course files are addressed from the site root; the build stamp reloads a changed logo.
    const logo = (file) => `logos/${file}?v=${__BUILD__}`;
    const logos = (item) => item.logos || (item.logo ? [item.logo] : []);
    // Optional measured sizes (course.iconSizes, in px of a 1920 × 1080 slide) keep drawn proportions between
    // logos: icon = size × --u. A logo without a size takes the default share of its place (class "auto").
    const sized = (f) => !!course.iconSizes[f];
    const iconBox = (f) => { if (!sized(f)) return null; const [w, h] = course.iconSizes[f]; return { width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})` }; };

    // Timeline: chapters and project steps sit in the block that holds their first week ("Weeks 3–4" → week 3).
    const { blocks: blockCount, weeksPerBlock } = course.timeline;
    const firstWeek = (item) => { const m = String(item.weeks || '').match(/\d+/); return m ? parseInt(m[0], 10) : 0; };
    const blockOf = (item) => { const w = firstWeek(item); return w ? Math.floor((w - 1) / weeksPerBlock) : -1; };
    const teaching = chapters.filter((c) => !c.steps && !c.study && firstWeek(c));
    const blocks = Array.from({ length: blockCount }, (_, b) => teaching.filter((c) => blockOf(c) === b));
    const stepAt = (b) => project && project.steps.find((s) => blockOf(s) === b);
    const blockLabel = (b) => weeksPerBlock === 1 ? `${labels.week} ${b + 1}` : `${labels.weeks} ${b * weeksPerBlock + 1}–${(b + 1) * weeksPerBlock}`;

    // Cards of a chapter, in this order. "lessons" appears when the chapter names a unit of the lesson catalogue.
    const units = ref([]);
    const unitOf = (c) => units.value.find((u) => u.id === c.unit);
    const cardKeys = (c) => ['lessons', 'contents', 'resources', 'exercises', 'submission'].filter((k) => (k === 'lessons' ? features.lessons && unitOf(c) : c[k]));
    const lessonHref = (s) => 'lessons.html' + readerHref(s.unit, s.section);
    const notebooksOf = (card) => (card.notebooks || []).map((id) => course.notebooks.find((n) => n.id === id)).filter(Boolean);
    const meta = (c) => c.meta || (c.credits ? [`${c.credits} ${c.credits === 1 && labels.credit ? labels.credit : labels.credits}`, c.hours && `${c.hours} ${labels.hours}`].filter(Boolean).join(' · ') : c.weeks);

    // Split a card line into text and link pieces using course.links (longest names first).
    const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const names = Object.keys(course.links).sort((a, b) => b.length - a.length);
    const linkRe = names.length ? new RegExp(`(?<![\\w-])(${names.map(esc).join('|')})(?![\\w-])`, 'g') : null;
    const segments = (text) => (linkRe ? text.split(linkRe).filter(Boolean) : [text]).map((t) => ({ text: t, url: course.links[t] }));
    const external = (url) => /^https?:\/\//.test(url);

    // Hero title: one line when it is short enough, sized from its longest line.
    const titleLength = Math.max((course.short || '').length, course.title.length);
    const hero = computed(() => ({ wrap: titleLength > 34, style: { '--fit': Math.max(8, titleLength * 0.53).toFixed(2) } }));

    // Course map: thin lines joining the chapter circles in order, measured from the layout.
    const mapEl = ref(null);
    const mapLines = ref([]);
    let mapRo;
    const drawMap = () => {
      const wrap = mapEl.value;
      if (!wrap) return;
      const o = wrap.getBoundingClientRect();
      const c = [...wrap.querySelectorAll('.map-ring')].map((r) => { const b = r.getBoundingClientRect(); return [b.left + b.width / 2 - o.left, b.top + b.height / 2 - o.top]; });
      mapLines.value = c.slice(1).map((p, i) => [c[i][0], c[i][1], p[0], p[1]].map((v) => Math.round(v * 10) / 10));
    };

    // Highlight the section that crosses the middle of the screen.
    let io;
    const onKey = (e) => { if (e.key === 'Escape') menuOpen.value = false; };
    // In-page links (menu, contents, course map, timeline): bring the section's top to the top
    // of the window so it fills the screen, then keep the address in sync.
    const onLink = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const el = document.getElementById(a.getAttribute('href').slice(1));
      if (!el) return;
      e.preventDefault();
      menuOpen.value = false;
      el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
      history.replaceState(null, '', '#' + el.id);
      // keyboard and screen-reader users land in the section they chose
      if (el.tagName === 'SECTION' || el.tagName === 'MAIN') { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    };
    onMounted(() => {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) active.value = e.target.id; });
      }, { rootMargin: '-50% 0px -50% 0px' });
      document.querySelectorAll('#top, main section[id]').forEach((el) => io.observe(el));
      addEventListener('keydown', onKey);
      mapRo = new ResizeObserver(drawMap); if (mapEl.value) mapRo.observe(mapEl.value);
      document.fonts && document.fonts.ready.then(drawMap);
      document.addEventListener('click', onLink);
      if (features.lessons && chapters.some((c) => c.unit)) loadCatalogue().then((list) => { units.value = list; }).catch(() => {});
    });
    onBeforeUnmount(() => { io && io.disconnect(); mapRo && mapRo.disconnect(); removeEventListener('keydown', onKey); document.removeEventListener('click', onLink); });

    return { course, chapters, labels, features, blocks, blockCount, blockLabel, project, active, menuOpen, menu, logo, logos, sized, iconBox, stepAt,
      cardKeys, unitOf, lessonHref, notebooksOf, meta, segments, external, hero, mapEl, mapLines };
}
