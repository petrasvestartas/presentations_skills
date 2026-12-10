<script setup>
// The course page: hero, contents, course map, timeline and one section per chapter.
// Nothing here names a course: all text comes from course/data.js through courseData.js.
import Spine from './Spine.vue';
import PresentationSlideshow from './PresentationSlideshow.vue';
import { useCourse } from './useCourse';

const {
  course, chapters, labels, features, blocks, blockCount, blockLabel, project, active, menuOpen, menu, logo, logos, sized, iconBox, stepAt,
  cardKeys, unitOf, lessonHref, notebooksOf, meta, segments, external, hero, mapEl, mapLines,
} = useCourse();
</script>

<template>
  <a class="skip" href="#main">Skip to the course content</a>
  <div class="menu" :class="{ open: menuOpen, onhero: active === 'top' }">
    <button class="menu-toggle" type="button" :aria-expanded="String(menuOpen)" aria-controls="menu-list" @click="menuOpen = !menuOpen">
      <span aria-hidden="true">{{ menuOpen ? '✕' : '☰' }}</span><span class="sr">{{ menuOpen ? 'Close menu' : 'Open menu' }}</span>
    </button>
    <nav id="menu-list" class="menu-panel" aria-label="Course sections">
      <a href="#top" class="menu-brand" :class="{ on: active === 'top' }" :aria-current="active === 'top' ? 'true' : undefined" @click="menuOpen = false">{{ course.short }} <span>{{ course.title }}</span></a>
      <a v-for="m in menu" :key="m.id" :href="m.href || '#' + m.id" :class="{ on: active === m.id, ch: m.n || m.study, out: m.href, 'study-first': m.first }"
         :style="m.color ? { '--c': m.color } : null" :aria-current="active === m.id ? 'true' : undefined" @click="menuOpen = false">
        <i v-if="m.n || m.study" class="dot" aria-hidden="true">{{ m.n }}</i><span>{{ m.label }}</span>
      </a>
    </nav>
  </div>

  <header id="top" class="hero" :class="{ plain: !course.hero }" :style="course.hero ? { backgroundImage: 'url(' + course.hero + ')' } : null">
    <div class="veil"></div>
    <div class="wrap hero-in">
      <p class="org">{{ course.org }}</p>
      <h1 :class="{ 'wrap-title': hero.wrap }" :style="hero.style"><template v-if="course.short">{{ course.short }}<br></template>{{ course.title }}</h1>
      <spine :fill="chapters.length" dark></spine>
      <ul v-if="course.facts.length" class="facts">
        <li v-for="f in course.facts" :key="f.unit"><b>{{ f.value }}</b> {{ f.unit }}</li>
      </ul>
    </div>
    <a class="cue" href="#contents">{{ labels.contents }} <span aria-hidden="true">↓</span></a>
  </header>

  <main id="main" class="main">
  <section v-if="course.about" id="about" class="wrap block" aria-labelledby="about-h">
    <h2 id="about-h">{{ course.about.title }}</h2>
    <p v-if="course.about.note" class="note">{{ course.about.note }}<template v-if="course.about.link"> · <a :href="course.about.link.url" target="_blank" rel="noopener">{{ course.about.link.label }}</a></template></p>
    <dl class="toc about">
      <div v-for="row in course.about.rows" :key="row[0]" class="about-row">
        <dt class="about-k">{{ row[0] }}</dt>
        <dd class="about-v">{{ row[1] }}</dd>
      </div>
    </dl>
  </section>

  <section id="contents" class="wrap block" aria-labelledby="contents-h">
    <h2 id="contents-h">{{ labels.contents }}</h2>
    <ol class="toc">
      <li v-for="(c, i) in chapters" :key="c.n" :style="{ '--c': c.color }">
        <a :href="'#ch' + c.n">
          <spine :fill="i + 1"></spine>
          <span class="toc-t"><span class="toc-n">{{ c.study ? labels.study : labels.chapterShort + ' ' + c.n }}</span>{{ c.title }}</span>
          <span class="toc-m">{{ meta(c) }}</span>
        </a>
      </li>
    </ol>
  </section>

  <section v-if="features.map" id="map" class="wrap block" aria-labelledby="map-h">
    <h2 id="map-h">{{ labels.map }}</h2>
    <div class="map-wrap" ref="mapEl">
    <svg class="map-lines" aria-hidden="true"><line v-for="(l, i) in mapLines" :key="i" :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]"></line></svg>
    <ol class="map">
      <li v-for="c in chapters" :key="c.n" :style="{ '--c': c.color }">
        <a :href="'#ch' + c.n">
          <span class="ring map-ring"><img v-if="c.logo" class="auto" :src="logo(c.logo)" alt=""><svg v-else class="auto ring-n" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="68" text-anchor="middle">{{ c.n }}</text></svg></span>
          <span class="label"><span class="eyebrow">{{ c.study ? labels.study : labels.chapter + ' ' + c.n }}</span><span class="name">{{ c.short || c.title }}</span></span>
        </a>
      </li>
    </ol>
    </div>
  </section>

  <section v-if="features.timeline" id="timeline" class="wrap block" aria-labelledby="timeline-h">
    <h2 id="timeline-h">{{ labels.timeline }}</h2>
    <p v-if="course.timeline.note" class="note">{{ course.timeline.note }}</p>
    <div class="tl-scroll" tabindex="0" role="group" :aria-label="labels.timeline">
      <div class="tl" :style="{ '--tl-n': blockCount }">
        <div class="tl-label">{{ labels.teaching }}</div>
        <div class="tl-row">
          <div v-for="(b, w) in blocks" :key="w" class="tl-block">
            <a v-for="c in b" :key="c.n" class="tl-cell" :href="'#ch' + c.n" :style="{ '--c': c.color }">
              <span class="ring sm"><img v-if="c.logo" class="auto" :src="logo(c.logo)" alt=""><svg v-else class="auto ring-n" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="68" text-anchor="middle">{{ c.n }}</text></svg></span>
              <span class="tl-name">{{ c.short || c.title }}</span>
            </a>
          </div>
        </div>
        <div class="tl-row weeks">
          <span v-for="w in blockCount" :key="w">{{ blockLabel(w - 1) }}</span>
        </div>
        <div class="tl-row bars">
          <span v-for="(b, w) in blocks" :key="w" class="tl-block"><i v-for="c in b" :key="c.n" :style="{ background: c.color }"></i></span>
        </div>
        <template v-if="project">
          <div class="tl-row bars" :style="{ '--c': project.color }"><i v-for="w in blockCount" :key="w" class="project"></i></div>
          <div class="tl-row">
            <template v-for="w in blockCount" :key="w">
              <span class="tl-cell" :style="{ '--c': project.color }">
                <template v-if="stepAt(w - 1)">
                  <span class="ring sm"><template v-if="logos(stepAt(w - 1)).length"><img v-for="l in logos(stepAt(w - 1))" :key="l" class="auto" :src="logo(l)" alt=""></template><svg v-else class="auto ring-n" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="68" text-anchor="middle">{{ project.steps.indexOf(stepAt(w - 1)) + 1 }}</text></svg></span>
                  <span class="tl-name">{{ stepAt(w - 1).label }}</span>
                </template>
              </span>
            </template>
          </div>
          <div class="tl-label">{{ labels.project }}</div>
        </template>
      </div>
    </div>
  </section>

  <section v-for="(c, i) in chapters" :key="c.n" :id="'ch' + c.n" class="chapter" :aria-labelledby="'ch' + c.n + '-h'"
           :style="{ '--c': c.color, '--c-soft': c.color + '1f', '--c-mid': c.color + '38' }">
    <div class="wrap block">
      <spine :fill="i + 1"></spine>
      <p class="eyebrow">{{ c.study ? labels.study + (labels.studyNote ? ' · ' + labels.studyNote : '') : labels.chapter + ' ' + c.n }}<template v-if="c.credits"> · {{ meta(c) }}</template><template v-if="c.steps && labels.projectNote"> · {{ labels.projectNote }}</template></p>
      <h2 :id="'ch' + c.n + '-h'">{{ c.title }}</h2>
      <ul v-if="(c.parts || course.parts || []).length" class="parts"><li v-for="p in c.parts || course.parts" :key="p">{{ p }}</li></ul>

      <div v-if="c.focus" class="focus" :class="'n' + c.focus.length">
        <figure v-for="f in c.focus" :key="f.label">
          <div v-if="logos(f).length" class="art"><img v-for="l in logos(f)" :key="l" :src="logo(l)" :alt="''" :class="{ auto: !sized(l) }" :style="iconBox(l)"></div>
          <figcaption>
            <b>{{ f.label }}</b>
            <span v-for="s in f.sub || []" :key="s">{{ s }}</span>
          </figcaption>
        </figure>
      </div>

      <ol v-if="c.steps" class="steps" :style="{ '--steps-n': c.steps.length }">
        <li v-for="(s, k) in c.steps" :key="s.label">
          <div v-if="logos(s).length" class="art"><img v-for="l in logos(s)" :key="l" :src="logo(l)" alt="" :class="{ auto: !sized(l) }" :style="iconBox(l)"></div>
          <span class="num">{{ String(k + 1).padStart(2, '0') }}</span>
          <b>{{ s.label }}</b>
          <span v-if="s.sub" class="sub">{{ s.sub }}</span>
        </li>
      </ol>

      <div class="cards">
        <details v-for="k in cardKeys(c)" :key="k" class="card" :class="[k, { wide: k === 'lessons' || (c[k] && c[k].notebooks) }]">
          <summary><span>{{ labels.cards[k] }}</span><i class="pm" aria-hidden="true"></i></summary>
          <!-- Lessons of this chapter, in the order of the lesson catalogue -->
          <div v-if="k === 'lessons'" class="card-body">
            <p class="lead">{{ unitOf(c).title }}</p>
            <ol class="card-list">
              <li v-for="s in unitOf(c).sections" :key="s.section"><a :href="lessonHref(s)">{{ s.title }}</a><span v-if="s.summary">{{ s.summary }}</span></li>
            </ol>
          </div>
          <div v-else class="card-body">
            <p v-if="c[k].lead" class="lead">{{ c[k].lead }}</p>
            <ol v-if="notebooksOf(c[k]).length" class="card-list" :aria-label="labels.notebooks">
              <li v-for="nb in notebooksOf(c[k])" :key="nb.id"><a :href="'lessons.html#/notebook/' + nb.id">{{ nb.title }}</a><span>{{ [nb.summary, nb.minutes && nb.minutes + ' min'].filter(Boolean).join(' · ') }}</span></li>
            </ol>
            <nav v-if="c[k].links" class="card-links" :aria-label="labels.cards[k] + ' links'">
              <a v-for="link in c[k].links" :key="link.url" :href="link.url" :target="external(link.url) ? '_blank' : null" rel="noopener">{{ link.label }}</a>
            </nav>
            <ul class="sq">
              <li v-if="c[k].presentation" class="presentation-item"><PresentationSlideshow v-bind="c[k].presentation" /></li>
              <li v-for="extra in c[k].presentations || []" :key="extra.label" class="presentation-item"><PresentationSlideshow v-bind="extra" /></li>
              <li v-for="t in c[k].items || []" :key="t"><template v-for="(seg, j) in segments(t)" :key="j"><a v-if="seg.url" :href="seg.url" :target="external(seg.url) ? '_blank' : null" rel="noopener">{{ seg.text }}</a><template v-else>{{ seg.text }}</template></template></li>
            </ul>
          </div>
        </details>
      </div>

      <details v-if="c.steps && course.grading.length" class="grading">
        <summary><span>{{ labels.grading }}</span><i class="pm" aria-hidden="true"></i></summary>
        <ol>
          <li v-for="g in course.grading" :key="g.ch" :style="{ '--c': (chapters.find((x) => x.n === g.ch) || c).color }">
            <span class="w">{{ labels.chapterShort }} {{ g.ch }} · {{ g.weight }}</span>
            <span>{{ g.what }}</span>
          </li>
        </ol>
      </details>
    </div>
  </section>

  </main>

  <footer class="wrap foot">
    <span>{{ course.org }}</span>
    <span>
      <template v-if="course.footer && course.footer.note">{{ course.footer.note }} · </template>
      <template v-if="features.lessons"><a href="lessons.html">{{ labels.lessons }}</a></template>
      <template v-if="features.notebooks"> · <a href="lessons.html#/notebooks">{{ labels.notebooks }}</a></template>
      <template v-for="link in (course.footer && course.footer.links) || []" :key="link.url"> · <a :href="link.url">{{ link.label }}</a></template>
    </span>
  </footer>
</template>
