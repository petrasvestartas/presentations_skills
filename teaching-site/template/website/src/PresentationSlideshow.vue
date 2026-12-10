<script setup>
// A full-screen deck opened from a chapter card. Slide kinds, chosen by the key a slide carries:
// src (picture), step, gallery, references, caseStudy. See references/course-data.md in the skill.
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps({
  label: { type: String, default: 'Presentation' },
  slides: { type: Array, required: true },
});

const dialog = ref(null);
const closeButton = ref(null);
const current = ref(0);

const open = async () => {
  current.value = 0;
  dialog.value.showModal();
  await nextTick();
  closeButton.value.focus();
};
const close = () => dialog.value.close();
const previous = () => { current.value = (current.value + props.slides.length - 1) % props.slides.length; };
const next = () => { current.value = (current.value + 1) % props.slides.length; };
// gallery: justified rows, each picture whole at its own aspect ratio, the row split whose smallest picture is largest
const galleryBox = ref(null);
const galleryRows = ref([]);
const GALLERY_GAP = 18;
const layoutGallery = () => {
  const gallery = props.slides[current.value]?.gallery;
  const box = galleryBox.value;
  if (!gallery || !box) return;
  const width = box.clientWidth;
  const height = box.clientHeight;
  const GALLERY_CAPTION = width < 600 ? 50 : 44;
  const items = gallery.items.map((item) => ({ ...item, ratio: item.width / item.height }));
  let best = null;
  // fixed rows: phoneRows on a phone-wide slide when given, rows otherwise
  const fixedRows = (width < 600 && gallery.phoneRows) || gallery.rows;
  const fixedMask = fixedRows ? fixedRows.slice(0, -1).reduce((acc, n) => ({ at: acc.at + n, mask: acc.mask | (1 << (acc.at + n - 1)) }), { at: 0, mask: 0 }).mask : null;
  for (let mask = 0; mask < 1 << (items.length - 1); mask++) {
    if (fixedMask !== null && mask !== fixedMask) continue;
    const rows = [[items[0]]];
    for (let i = 1; i < items.length; i++) {
      if (mask & (1 << (i - 1))) rows.push([items[i]]);
      else rows[rows.length - 1].push(items[i]);
    }
    // rows of one common height, a row that would get wider than the slide stays at the slide width
    const maxHeights = rows.map((row) => (width - GALLERY_GAP * (row.length - 1)) / row.reduce((sum, item) => sum + item.ratio, 0));
    const available = height - rows.length * GALLERY_CAPTION - GALLERY_GAP * (rows.length - 1);
    const rowHeights = (target) => maxHeights.map((maxHeight) => Math.min(maxHeight, target));
    let low = 0;
    let high = height;
    for (let step = 0; step < 40; step++) {
      const mid = (low + high) / 2;
      if (rowHeights(mid).reduce((sum, h) => sum + h, 0) <= available) low = mid;
      else high = mid;
    }
    const heights = rowHeights(low);
    const area = Math.min(...rows.flatMap((row, r) => row.map((item) => heights[r] ** 2 * item.ratio)));
    if (!best || area > best.area) best = { area, rows: rows.map((row, r) => row.map((item) => ({ ...item, w: Math.floor(heights[r] * item.ratio), h: Math.floor(heights[r]) }))) };
  }
  galleryRows.value = best.rows;
};
const galleryObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(layoutGallery) : null;
watch(galleryBox, (box, old) => {
  if (old) galleryObserver?.unobserve(old);
  if (box) galleryObserver?.observe(box);
  layoutGallery();
});
watch(current, () => nextTick(layoutGallery));
onBeforeUnmount(() => galleryObserver?.disconnect());

// a step video plays muted in a loop; a click pauses it or plays it on
const toggleVideo = (event) => {
  const video = event.currentTarget;
  if (video.paused) video.play();
  else video.pause();
};

const onKeydown = (event) => {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    previous();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    next();
  } else if (event.key === 'Home') {
    event.preventDefault();
    current.value = 0;
  } else if (event.key === 'End') {
    event.preventDefault();
    current.value = props.slides.length - 1;
  }
};
</script>

<template>
  <button type="button" class="presentation-link" @click="open">{{ label }}</button>
  <Teleport to="body">
    <dialog ref="dialog" class="presentation-dialog" :aria-label="label" @close="current = 0" @keydown="onKeydown">
      <header class="presentation-header">
        <strong>{{ label }}</strong>
        <span aria-live="polite">{{ current + 1 }} / {{ slides.length }}</span>
        <button ref="closeButton" type="button" class="presentation-close" aria-label="Close presentation" @click="close">×</button>
      </header>
      <div class="presentation-stage">
        <!-- Case study: a built project with its credit, beside the points of the method it shows -->
        <div v-if="slides[current].caseStudy" class="case-slide" :class="{ 'with-code': slides[current].caseStudy.code }" :aria-label="slides[current].alt">
          <figure class="case-figure">
            <img :src="slides[current].caseStudy.image" :alt="slides[current].caseStudy.imageAlt" :style="slides[current].caseStudy.imageMax ? { maxWidth: slides[current].caseStudy.imageMax + 'px', margin: '0 auto' } : null">
            <figcaption>{{ slides[current].caseStudy.credit }}</figcaption>
          </figure>
          <div class="case-points">
            <h3>{{ slides[current].caseStudy.title }}</h3>
            <component :is="slides[current].caseStudy.numbered ? 'ol' : 'ul'" v-if="slides[current].caseStudy.points">
              <li v-for="point in slides[current].caseStudy.points" :key="point">{{ point }}</li>
            </component>
            <div v-if="slides[current].caseStudy.code" class="case-code">
              <a class="case-code-head" :href="slides[current].caseStudy.codeUrl" target="_blank" rel="noopener">{{ slides[current].caseStudy.codeTitle }} ↗</a>
              <pre>{{ slides[current].caseStudy.code }}</pre>
            </div>
          </div>
        </div>

        <!-- Gallery: several pictures in justified rows, each whole at its own aspect ratio -->
        <div v-else-if="slides[current].gallery" class="gallery-slide" :aria-label="slides[current].alt">
          <h3>{{ slides[current].gallery.title }}</h3>
          <div ref="galleryBox" class="gallery-box">
            <div v-for="(row, r) in galleryRows" :key="r" class="gallery-row">
              <figure v-for="item in row" :key="item.image" :style="{ width: item.w + 'px' }">
                <img :src="item.image" :alt="item.caption" :width="item.w" :height="item.h" :style="{ width: item.w + 'px', height: item.h + 'px' }">
                <figcaption :style="{ height: (galleryBox && galleryBox.clientWidth < 600 ? 50 : 44) + 'px' }">{{ item.caption }}</figcaption>
              </figure>
            </div>
          </div>
          <p class="gallery-credit">{{ slides[current].gallery.credit }}</p>
        </div>
        <!-- References: grouped links -->
        <div v-else-if="slides[current].references" class="references-slide" :aria-label="slides[current].alt">
          <h3>{{ slides[current].references.title }}</h3>
          <div class="references-columns">
            <section v-for="group in slides[current].references.groups" :key="group.title">
              <h4>{{ group.title }}</h4>
              <ul>
                <li v-for="item in group.items" :key="item.url">
                  <a :href="item.url" target="_blank" rel="noopener">{{ item.title }}</a>
                  <span>{{ item.source }}</span>
                </li>
              </ul>
            </section>
          </div>
        </div>
        <!-- Step: one picture or looping video under a one-line title -->
        <figure v-else-if="slides[current].step" class="step-slide" :aria-label="slides[current].alt">
          <figcaption>
            {{ slides[current].step.title }}
            <a v-if="slides[current].step.link" :href="slides[current].step.link.url" target="_blank" rel="noopener">{{ slides[current].step.link.label }} ↗</a>
          </figcaption>
          <picture v-if="slides[current].step.imagePortrait">
            <source media="(max-aspect-ratio: 1/1)" :srcset="slides[current].step.imagePortrait">
            <img :src="slides[current].step.image" :alt="slides[current].alt">
          </picture>
          <video v-else-if="slides[current].step.video" :key="slides[current].step.video" :src="slides[current].step.video"
                 :poster="slides[current].step.image" :aria-label="slides[current].alt" autoplay loop muted playsinline
                 @click="toggleVideo"></video>
          <img v-else :src="slides[current].step.image" :alt="slides[current].alt">
        </figure>

        <!-- Plain slide: one exported picture -->
        <img v-else :src="slides[current].src" :alt="slides[current].alt">
      </div>
      <footer class="presentation-controls">
        <button type="button" aria-label="Previous slide" @click="previous">← <span>Previous</span></button>
        <div class="presentation-dots" aria-label="Choose slide">
          <button v-for="(slide, index) in slides" :key="slide.src || slide.key || index" type="button" :class="{ active: current === index }"
                  :aria-label="`Go to slide ${index + 1}`" :aria-current="current === index ? 'true' : undefined" @click="current = index"></button>
        </div>
        <button type="button" aria-label="Next slide" @click="next"><span>Next</span> →</button>
      </footer>
    </dialog>
  </Teleport>
</template>
