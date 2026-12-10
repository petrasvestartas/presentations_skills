<script setup>
// The lessons page: catalogue with search, one unit, the reader, and the optional notebook workspace.
import { useLessons } from './useLessons';

const {
  course, labels, features, state, error, units, query, route, doc, docEl, unit, hits, unitTitle, colorOf, chapterLabel, prev, next, section, position,
  readerHref, notebooks, notebook, notebookEl, notebookSrc, name,
} = useLessons();
</script>

<template>
  <a class="skip" href="#lesson-main">Skip to the lesson</a>
  <header class="lib-top" :class="{ 'workspace-top': route.view === 'notebook' }">
    <a class="back" href="index.html">← {{ labels.back }}</a>
    <span class="lib-name">{{ name }}</span>
    <nav class="lib-tabs" aria-label="Lessons and notebooks">
      <a href="#/" :class="{ on: route.view !== 'notebook' && route.view !== 'notebooks' }" :aria-current="route.view === 'list' ? 'page' : undefined">
        {{ labels.lessons }} <span class="count" v-if="state === 'ready'">{{ units.reduce((n, u) => n + u.sections.length, 0) }}</span>
      </a>
      <a v-if="features.notebooks" href="#/notebooks" :class="{ on: route.view === 'notebook' || route.view === 'notebooks' }" :aria-current="route.view === 'notebooks' ? 'page' : undefined">
        {{ labels.notebooks }} <span class="count">{{ notebooks.length }}</span>
      </a>
    </nav>
  </header>

  <main id="lesson-main" class="lib-main" :class="{ 'workspace-main': route.view === 'notebook' }">
    <!-- notebook list -->
    <section v-if="route.view === 'notebooks'" class="wrap block">
      <h1>{{ labels.notebooks }}</h1>
      <p class="note">Each notebook runs in this browser. Nothing is installed, and your edits stay on this device.</p>
      <ol class="chapters">
        <li v-for="(nb, i) in notebooks" :key="nb.id">
          <a :href="'#/notebook/' + nb.id">
            <span class="num">{{ String(i + 1).padStart(2, '0') }}</span>
            <span><b>{{ nb.title }}</b><span class="sum">{{ [nb.summary, nb.minutes && nb.minutes + ' min'].filter(Boolean).join(' · ') }}</span></span>
          </a>
        </li>
      </ol>
    </section>

    <!-- loading / error -->
    <section v-else-if="state !== 'ready' && route.view !== 'notebook'" class="wrap block">
      <p v-if="state === 'loading'" class="note" role="status">Loading the lessons…</p>
      <div v-else class="lib-error" role="alert">
        <h1>The lessons could not be loaded</h1>
        <p>{{ error }}</p>
      </div>
    </section>

    <!-- catalogue: every unit with its lessons in order -->
    <section v-else-if="route.view === 'list'" class="wrap block">
      <div class="lib-head">
        <h1>{{ labels.lessons }}</h1>
        <label class="search">
          <span class="sr">{{ labels.search }}</span>
          <input id="lib-search" v-model.trim="query" type="search" :placeholder="labels.search">
        </label>
      </div>
      <template v-if="query">
        <p class="note" role="status">{{ hits.length }} lesson{{ hits.length === 1 ? '' : 's' }} match “{{ query }}”.</p>
        <ol class="hits">
          <li v-for="h in hits" :key="h.unit + h.section">
            <a :href="readerHref(h.unit, h.section)"><b>{{ h.title }}</b></a>
            <span class="in">{{ unitTitle(h.unit) }}</span>
            <span class="sum">{{ h.summary }}</span>
          </li>
        </ol>
      </template>
      <template v-else>
        <section v-for="u in units" :key="u.id" class="unit" :style="{ '--cc': colorOf(u.id) }" :aria-labelledby="'unit-' + u.id">
          <h2 :id="'unit-' + u.id" class="unit-head"><i aria-hidden="true"></i><a :href="readerHref(u.id)">{{ u.title }}</a>
            <span>{{ [chapterLabel(u.id), u.sections.length + (u.sections.length === 1 ? ' lesson' : ' lessons')].filter(Boolean).join(' · ') }}</span></h2>
          <ol class="chapters">
            <li v-for="(s, i) in u.sections" :key="s.section">
              <a :href="readerHref(u.id, s.section)">
                <span class="num">{{ String(i + 1).padStart(2, '0') }}</span>
                <span><b>{{ s.title }}</b><span class="sum">{{ s.summary }}</span></span>
              </a>
            </li>
          </ol>
        </section>
      </template>
    </section>

    <!-- one unit -->
    <section v-else-if="route.view === 'unit' && unit" class="wrap block" :style="{ '--cc': colorOf(unit.id) }">
      <p class="crumbs"><a href="#/">{{ labels.lessons }}</a> / <span v-if="chapterLabel(unit.id)">{{ chapterLabel(unit.id) }}</span></p>
      <h1>{{ unit.title }}</h1>
      <ol class="chapters">
        <li v-for="(s, i) in unit.sections" :key="s.section">
          <a :href="readerHref(unit.id, s.section)">
            <span class="num">{{ String(i + 1).padStart(2, '0') }}</span>
            <span><b>{{ s.title }}</b><span class="sum">{{ s.summary }}</span></span>
          </a>
        </li>
      </ol>
    </section>

    <!-- reader -->
    <section v-else-if="route.view === 'read' && unit" class="reader" :style="{ '--cc': colorOf(unit.id) }">
      <nav class="toc-side" :aria-label="'Lessons of ' + unit.title">
        <a class="toc-book" :href="readerHref(unit.id)">{{ unit.title }}</a>
        <ol>
          <li v-for="s in unit.sections" :key="s.section">
            <a :href="readerHref(unit.id, s.section)" :class="{ on: s.section === route.section }" :aria-current="s.section === route.section ? 'page' : undefined">{{ s.title }}</a>
          </li>
        </ol>
      </nav>
      <article class="doc">
        <p class="crumbs"><a href="#/">{{ labels.lessons }}</a> / <a :href="readerHref(unit.id)">{{ unit.title }}</a>
          <template v-if="position"> / <span>{{ position }} of {{ unit.sections.length }}</span></template></p>
        <p v-if="doc.state === 'loading'" class="note" role="status">Loading…</p>
        <p v-else-if="doc.state === 'error'" class="lib-error" role="alert">{{ doc.error }}</p>
        <div v-else ref="docEl" class="md" tabindex="-1" v-html="doc.html"></div>
        <nav class="pager" v-if="doc.state === 'ready'" aria-label="Previous and next lesson">
          <a v-if="prev" :href="readerHref(prev.unit, prev.section)" rel="prev">← {{ prev.title }}</a><span v-else></span>
          <a v-if="next" :href="readerHref(next.unit, next.section)" rel="next">{{ next.title }} →</a>
        </nav>
      </article>
    </section>

    <section v-else-if="route.view !== 'notebook'" class="wrap block">
      <h1>Not found</h1>
      <p class="note">That unit is not in the catalogue. <a href="#/">See all lessons</a>.</p>
    </section>

    <!-- notebook workspace: hidden rather than removed, so the editor and the kernel keep their state -->
    <section v-if="features.notebooks && notebookSrc" v-show="route.view === 'notebook'" class="workspace">
      <iframe ref="notebookEl" class="notebook-frame" :src="notebookSrc" :title="'Notebook · ' + (notebook ? notebook.title : course.title)" allow="clipboard-read; clipboard-write"></iframe>
    </section>
  </main>
</template>
