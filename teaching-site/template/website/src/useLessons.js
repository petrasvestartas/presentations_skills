// Lessons: reads the catalogue (course/lessons/LESSONS.md) and renders units, lessons and, when the course
// has them, browser notebooks. Routes: #/  #/b/<unit>  #/b/<unit>/<lesson.md>  #/notebooks  #/notebook/<id>
import { ref, reactive, computed, watch, nextTick, onMounted } from 'vue';
import { course, chapters, labels, features, safePath, lessonUrl, loadCatalogue, readerHref, chapterOfUnit } from './courseData';

// Markdown → safe HTML with KaTeX maths; links and pictures are resolved against the lesson's own address.
// Maths: $inline$, $$display$$ and ```math fences. Code: fenced blocks, labelled with their language.
function renderMarkdown(text, docPath, unitIds) {
  const math = [];
  const keep = (tex, display) => { math.push({ tex, display }); return `@@MATH${math.length - 1}@@`; };
  // fenced code is set aside first, so a dollar sign in code is never read as maths
  const code = [];
  let src = text
    .replace(/```math\n([\s\S]*?)```/g, (_, t) => keep(t, true))
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?\n\1[ \t]*$/gm, (block) => { code.push(block); return `@@CODE${code.length - 1}@@`; })
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => keep(t, true))
    .replace(/\$`([^`]+)`\$/g, (_, t) => keep(t, false))
    .replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_, pre, t) => pre + keep(t, false))
    .replace(/@@CODE(\d+)@@/g, (_, i) => code[+i]);
  let html = DOMPurify.sanitize(marked.parse(src, { gfm: true }), { ADD_ATTR: ['target'] });
  html = html.replace(/@@MATH(\d+)@@/g, (_, i) => {
    const m = math[+i];
    try { return katex.renderToString(m.tex, { displayMode: m.display, throwOnError: false, output: 'htmlAndMathml' }); }
    catch (e) { return `<code>${m.tex.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</code>`; }
  });
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const here = new URL(lessonUrl(docPath), location.href);
  tpl.content.querySelectorAll('img[src]').forEach((img) => { img.src = new URL(img.getAttribute('src'), here).href; img.loading = 'lazy'; });
  tpl.content.querySelectorAll('a[href]').forEach((a) => {
    const raw = a.getAttribute('href');
    if (raw.startsWith('#')) return;
    const u = new URL(raw, here);
    const root = new URL(lessonUrl(''), location.href);
    if (u.origin === root.origin && u.pathname.startsWith(root.pathname) && u.pathname.endsWith('.md')) {
      const parts = decodeURIComponent(u.pathname.slice(root.pathname.length)).split('/');
      if (unitIds.has(parts[0])) { a.setAttribute('href', readerHref(parts[0], parts.slice(1).join('/'))); return; }
    }
    a.href = u.href;
    if (u.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; }
  });
  // Wide content scrolls inside its own box; a scrolling box must be reachable from the keyboard.
  tpl.content.querySelectorAll('pre').forEach((pre) => {
    const lang = (pre.querySelector('code')?.className.match(/language-([\w+#-]+)/) || [])[1];
    pre.tabIndex = 0;
    if (lang) { pre.dataset.lang = lang; pre.setAttribute('aria-label', `${lang} code`); }
  });
  tpl.content.querySelectorAll('table').forEach((table) => { table.tabIndex = 0; });
  // Exercises: a heading that starts with "Exercise" marks its block; a <details> holds a hint or solution.
  tpl.content.querySelectorAll('h2, h3, h4').forEach((h) => { if (/^(exercise|problem|task)\b/i.test(h.textContent.trim())) h.classList.add('exercise'); });
  return tpl.innerHTML;
}

const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function useLessons() {
    const state = ref('loading');
    const error = ref('');
    const units = ref([]);
    const query = ref('');
    const route = reactive({ view: 'list', unit: '', section: '', notebook: '' });
    const doc = reactive({ state: 'idle', html: '', error: '' });
    const docEl = ref(null);

    const unit = computed(() => units.value.find((u) => u.id === route.unit));
    const unitIds = computed(() => new Set(units.value.map((u) => u.id)));
    const colorOf = (id) => (chapterOfUnit(id) || {}).color || 'var(--accent)';
    const chapterLabel = (id) => { const c = chapterOfUnit(id); return c ? (c.study ? labels.study : `${labels.chapter} ${c.n}`) : ''; };
    const all = computed(() => units.value.flatMap((u) => u.sections));
    const hits = computed(() => {
      const words = plain(query.value).split(/\s+/).filter(Boolean);
      return words.length ? all.value.filter((s) => { const text = plain(s.title + ' ' + s.summary); return words.every((w) => text.includes(w)); }) : [];
    });
    const unitTitle = (id) => (units.value.find((u) => u.id === id) || {}).title || id;
    // Previous and next lesson follow the catalogue order, across units.
    const index = computed(() => all.value.findIndex((s) => s.unit === route.unit && s.section === route.section));
    const prev = computed(() => (index.value > 0 ? all.value[index.value - 1] : null));
    const next = computed(() => (index.value >= 0 && index.value < all.value.length - 1 ? all.value[index.value + 1] : null));
    const section = computed(() => all.value[index.value] || null);
    const position = computed(() => (unit.value ? unit.value.sections.findIndex((s) => s.section === route.section) + 1 : 0));

    // Notebooks (optional): JupyterLite built into jupyter/, opened in a frame that is hidden, not removed,
    // when the visitor reads a lesson, so the editor and its running kernel are kept.
    const notebooks = course.notebooks;
    const notebook = computed(() => notebooks.find((n) => n.id === route.notebook) || null);
    const notebookEl = ref(null);
    const notebookSrc = ref('');
    const openNotebook = () => {
      const file = notebook.value && notebook.value.file;
      if (!file) return;
      if (!notebookSrc.value) { notebookSrc.value = `jupyter/lab/index.html?path=${encodeURIComponent(file)}`; return; }
      try { notebookEl.value.contentWindow.jupyterapp.commands.execute('docmanager:open', { path: file }); } catch (e) { /* still starting: its own ?path opens */ }
    };

    function parseHash() {
      const [head, id, ...rest] = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
      if (head === 'notebook' && features.notebooks) Object.assign(route, { view: 'notebook', notebook: (notebooks.find((n) => n.id === id) || notebooks[0] || {}).id || '' });
      else if (head === 'notebooks' && features.notebooks) Object.assign(route, { view: 'notebooks' });
      else if (head === 'b' && id) {
        const sectionPath = rest.length ? decodeURIComponent(rest.join('/')) : '';
        Object.assign(route, { view: sectionPath ? 'read' : 'unit', unit: id, section: sectionPath });
      } else Object.assign(route, { view: 'list' });
      if (route.view === 'notebook') openNotebook();
      else scrollTo(0, 0);
    }

    const cache = new Map();
    async function getText(path) {
      if (!safePath(path)) throw new Error('That is not a lesson file path.');
      if (cache.has(path)) return cache.get(path);
      const res = await fetch(lessonUrl(path), { cache: 'no-cache' });
      if (!res.ok) throw new Error(`The lesson ${path} returned HTTP ${res.status}.`);
      const text = await res.text();
      cache.set(path, text);
      return text;
    }
    async function loadDoc() {
      if (route.view !== 'read' || state.value !== 'ready') return;
      const wanted = `${route.unit}/${route.section}`;
      doc.state = 'loading';
      try {
        if (!unit.value || !unit.value.sections.some((s) => s.section === route.section)) throw new Error('This lesson is not in the catalogue.');
        const html = renderMarkdown(await getText(wanted), wanted, unitIds.value);
        if (wanted !== `${route.unit}/${route.section}`) return;
        doc.html = html; doc.state = 'ready';
        await nextTick();
        // readers using a keyboard or a screen reader start at the lesson, not back at the navigation
        if (docEl.value) docEl.value.focus({ preventScroll: true });
      } catch (e) { doc.error = e.message; doc.state = 'error'; }
    }
    const name = [course.short, course.title].filter(Boolean).join(' ');
    watch(() => [route.view, route.unit, route.section, state.value], () => {
      loadDoc();
      const here = route.view === 'read' && section.value ? section.value.title : route.view === 'unit' && unit.value ? unit.value.title
        : route.view === 'notebook' && notebook.value ? notebook.value.title : route.view === 'notebooks' ? labels.notebooks : labels.lessons;
      document.title = `${here} · ${name}`;
    });

    addEventListener('hashchange', parseHash);
    parseHash();
    onMounted(() => loadCatalogue().then((list) => { units.value = list; state.value = 'ready'; })
      .catch((e) => { state.value = 'error'; error.value = e instanceof TypeError ? 'The browser could not reach the lesson files.' : e.message; }));

    return { course, chapters, labels, features, state, error, units, query, route, doc, docEl, unit, hits, unitTitle, colorOf, chapterLabel, prev, next, section, position,
      readerHref, notebooks, notebook, notebookEl, notebookSrc, name };
}
