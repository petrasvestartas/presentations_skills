// Shared build configuration. Course content is never bundled: it lives in COURSE_DIR (default ../course)
// and is served as-is in development and copied as-is into the deployment.
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve, join, extname, sep } from 'node:path';
import { cpSync, existsSync, statSync, createReadStream, readFileSync } from 'node:fs';
import vm from 'node:vm';

const here = import.meta.dirname;
const courseDir = resolve(here, process.env.COURSE_DIR || '../course');
const outDir = resolve(here, process.env.SITE_OUT || '../docs');
const stamp = process.env.VITE_BUILD_VERSION || Date.now().toString(36);

// course/data.js sets window.COURSE; read it here for the page title, language and optional features.
function readCourse() {
  const file = join(courseDir, 'data.js');
  if (!existsSync(file)) throw new Error(`No course data at ${file}. Set COURSE_DIR or create course/data.js.`);
  const window = {};
  vm.runInNewContext(readFileSync(file, 'utf8'), { window });
  if (!window.COURSE) throw new Error(`${file} must set window.COURSE.`);
  return window.COURSE;
}

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.md': 'text/markdown; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.json': 'application/json', '.pdf': 'application/pdf', '.html': 'text/html; charset=utf-8', '.ipynb': 'application/json', '.woff2': 'font/woff2' };
const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function coursePlugin() {
  return {
    name: 'teaching-site-course',
    // Development: answer requests for course files (data.js, theme.css, lessons/, logos/, …) from COURSE_DIR.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url || '').split('?')[0]);
        const file = join(courseDir, path);
        if (path === '/' || !file.startsWith(courseDir + sep) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader('Content-Type', TYPES[extname(file).toLowerCase()] || 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-cache');
        createReadStream(file).pipe(res);
      });
    },
    // Both pages: title, description and language from the course data; the course's own files are added
    // after Vite has processed the page, so they stay plain files an instructor can edit without a rebuild.
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const course = readCourse();
        const lessons = /lessons\.html$/.test(ctx.path || ctx.filename || '');
        const name = [course.short, course.title].filter(Boolean).join(' ');
        const title = lessons ? `${course.labels?.lessons || 'Lessons'} · ${name}` : name;
        const v = `?v=${stamp}`;
        const letter = esc((course.short || course.title || '?').trim()[0]);
        const colour = course.chapters?.[0]?.color || course.ramp?.[0] || '#3057b1';
        const icon = course.favicon ? `./${course.favicon}${v}` : 'data:image/svg+xml,' + encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${colour}"/><text x="16" y="23" font-family="Helvetica,Arial,sans-serif" font-size="20" font-weight="700" text-anchor="middle" fill="#fff">${letter}</text></svg>`);
        const head = [
          `<title>${esc(title)}</title>`,
          `<link rel="icon" href="${icon}">`,
          course.description ? `<meta name="description" content="${esc(course.description)}">` : '',
          `<link rel="stylesheet" href="./theme.css${v}">`,
          `<script src="./data.js${v}"></script>`,
          course.gate?.hash ? `<script src="./gate.js${v}"></script>` : '',
        ].filter(Boolean).join('\n');
        const classes = course.features?.snap === false ? ' class="no-snap"' : '';
        return html
          .replace(/<html lang="[^"]*"/, `<html lang="${esc(course.lang || 'en')}"${classes}`)
          .replace(/<title>[^<]*<\/title>/, '')
          .replace(/(href|src)="\.\/((?:style|lessons)\.css|vendor\/[^"]+)"/g, `$1="./$2${v}"`)
          .replace('</head>', `${head}\n</head>`);
      },
    },
    // Build: copy the course folder beside the built pages. notebooks/ and jupyter/ are JupyterLite's sources:
    // tools/build_site.py builds them into jupyter/ of the deployment.
    closeBundle() {
      if (process.env.VITE_SKIP_COURSE_COPY) return;
      cpSync(courseDir, outDir, { recursive: true, filter: (source) => !/(^|[\\/])(notebooks|jupyter|\.DS_Store|__pycache__)$/.test(source.slice(courseDir.length)) });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [vue(), coursePlugin()],
  define: { __BUILD__: JSON.stringify(stamp) },
  build: {
    outDir,
    emptyOutDir: false,
    rollupOptions: {
      input: {
        index: resolve(here, 'index.html'),
        lessons: resolve(here, 'lessons.html'),
      },
    },
  },
});
