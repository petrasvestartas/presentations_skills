// Content of the example course. Everything a visitor reads is here or in lessons/; the page layout is
// shared and lives in website/. This course is invented, to show the template with a second subject.
window.COURSE = {
  short: 'AE 240',
  title: 'Orbital Mechanics',
  org: 'Example course · Department of Aerospace Engineering',
  description: 'An example ten-week course in orbital mechanics: two-body motion, orbital elements, manoeuvres and interplanetary transfers.',
  lang: 'en',
  hero: 'images/hero.svg',
  facts: [
    { value: '6', unit: 'credits' },
    { value: '10', unit: 'weeks' },
    { value: '8', unit: 'lessons' },
    { value: '180 h', unit: 'of work, 40 h in class' },
  ],

  // Optional parts of the site. Leave one out, or set it to false, to remove it everywhere.
  features: { map: true, timeline: true, lessons: true, notebooks: true },
  // Words that differ between institutions.
  labels: { credit: 'credit', credits: 'credits', study: 'Case study', project: 'Mission project', grading: 'How the course is graded' },
  // The three kinds of work in every chapter, shown under its title.
  parts: ['Lessons', 'Worked examples', 'Exercises'],

  about: {
    title: 'About this course',
    note: 'For third-year students who know vector calculus and can write a short Python script.',
    rows: [
      ['Aim', 'Predict where a spacecraft will be, and compute what it costs to send it somewhere else'],
      ['Format', 'Two 2-hour sessions a week: one lecture, one problem class at the computer'],
      ['You need', 'A laptop with a browser; the notebooks run without installing anything'],
      ['Assessment', 'Four problem sets (40 %) and one mission project (60 %)'],
    ],
  },

  // Five blocks of two weeks. A chapter sits in the block of its first week.
  timeline: { blocks: 5, weeksPerBlock: 2, note: 'Ten teaching weeks · each block = 2 weeks · the mission project runs beside the chapters' },

  chapters: [
    {
      color: '#0b6e8f', credits: 1, hours: 30, weeks: 'Weeks 1–2',
      title: 'The Two-Body Problem',
      short: 'Two-Body Problem',
      logo: 'two-body.svg',
      unit: 'two-body',
      focus: [
        { logo: 'focus-gravity.svg', label: 'Gravity', sub: ['Inverse-square law', 'Equation of motion'] },
        { logo: 'focus-energy.svg', label: 'Energy', sub: ['Specific energy', 'Vis-viva equation'] },
        { logo: 'focus-conics.svg', label: 'Conic sections', sub: ['Circle, ellipse', 'Parabola, hyperbola'] },
      ],
      contents: {
        lead: 'One small body, one large body, and the three laws that follow.',
        items: [
          'Newton’s law of gravitation and the gravitational parameter μ',
          'What is conserved: energy and angular momentum',
          'The vis-viva equation, and what it answers at once',
          'Kepler’s laws as consequences, not as axioms',
        ],
      },
      resources: {
        lead: 'Read one, keep the other open.',
        items: ['Curtis, Orbital Mechanics for Engineering Students, chapters 1–2', 'Bate, Mueller and White, Fundamentals of Astrodynamics, chapter 1', 'JPL Horizons for real positions and velocities'],
      },
      exercises: {
        lead: 'Problem set 1 · due at the end of week 2.',
        notebooks: ['vis-viva'],
        items: ['Speed and period of five real satellites from their altitudes', 'Radius of the geostationary orbit from the length of a sidereal day', 'Escape speed from the Moon, Earth and Mars'],
      },
    },
    {
      color: '#2a6398', credits: 1, hours: 30, weeks: 'Weeks 3–4',
      title: 'Orbital Elements',
      logo: 'elements.svg',
      unit: 'elements',
      focus: [
        { logo: 'focus-shape.svg', label: 'Size and shape', sub: ['Semi-major axis a', 'Eccentricity e'] },
        { logo: 'focus-orientation.svg', label: 'Orientation', sub: ['Inclination i', 'Node Ω, periapsis ω'] },
        { logo: 'focus-time.svg', label: 'Position in time', sub: ['True anomaly ν', 'Kepler’s equation'] },
      ],
      contents: {
        lead: 'Six numbers that say where an orbit is and where the spacecraft is on it.',
        items: ['From a position and a velocity to six elements', 'Mean, eccentric and true anomaly', 'Solving Kepler’s equation with Newton’s method'],
      },
      resources: {
        lead: 'Tools used in the problem class.',
        items: ['NumPy for the vector algebra', 'CelesTrak for current two-line element sets'],
      },
      exercises: {
        lead: 'Problem set 2 · due at the end of week 4.',
        items: ['Elements of a satellite from one radar fix', 'Where is it 40 minutes later? Kepler’s equation both ways'],
      },
    },
    {
      color: '#5b55a0', credits: 1, hours: 30, weeks: 'Weeks 5–6',
      title: 'Orbital Manoeuvres',
      short: 'Manoeuvres',
      logo: 'manoeuvres.svg',
      unit: 'manoeuvres',
      focus: [
        { logo: 'focus-hohmann.svg', label: 'Hohmann transfer', sub: ['Two burns', 'Half an ellipse'] },
        { logo: 'focus-plane.svg', label: 'Plane change', sub: ['Why it is expensive', 'Where to do it'] },
        { logo: 'focus-budget.svg', label: 'Δv budget', sub: ['Adding up a mission', 'The rocket equation'] },
      ],
      contents: {
        lead: 'Changing an orbit costs velocity. How much, and where to spend it.',
        presentation: {
          label: 'Presentation: the Hohmann transfer',
          slides: [
            { key: 'start', alt: 'A spacecraft on a small circular orbit of radius r1 around a planet, with the larger target orbit of radius r2 dashed.',
              step: { title: 'Start: a circular orbit of radius r₁', image: 'presentations/hohmann/hohmann-1.svg' } },
            { key: 'burn-1', alt: 'A first burn along the direction of travel puts the spacecraft on an ellipse that reaches the target orbit on the opposite side.',
              step: { title: 'Burn 1: speed up, and the far side of the orbit rises', image: 'presentations/hohmann/hohmann-2.svg' } },
            { key: 'burn-2', alt: 'A second burn at the far point of the ellipse makes the orbit circular at radius r2.',
              step: { title: 'Burn 2: speed up again at the top to stay there', image: 'presentations/hohmann/hohmann-3.svg', link: { label: 'Lesson', url: 'lessons.html#/b/manoeuvres/01-hohmann.md' } } },
            { key: 'numbers', alt: 'The finished Hohmann transfer drawing beside the Python function that computes both burns.',
              caseStudy: {
                title: 'From 400 km to geostationary orbit',
                image: 'presentations/hohmann/hohmann-square.svg',
                imageAlt: 'Hohmann transfer between two circular orbits with both burns marked.',
                credit: 'Drawing: course material',
                points: ['Burn 1: 2.40 km/s', 'Burn 2: 1.46 km/s', 'Coast: 5 h 17 min'],
                codeTitle: 'hohmann.py',
                codeUrl: 'lessons.html#/b/manoeuvres/01-hohmann.md',
                code: 'from math import sqrt, pi\n\nMU = 398600.4418  # km^3/s^2\n\ndef hohmann(r1, r2, mu=MU):\n    a = (r1 + r2) / 2\n    dv1 = sqrt(mu * (2 / r1 - 1 / a)) - sqrt(mu / r1)\n    dv2 = sqrt(mu / r2) - sqrt(mu * (2 / r2 - 1 / a))\n    return dv1, dv2, pi * sqrt(a**3 / mu)\n\nprint(hohmann(6778.137, 42164.17))',
              } },
            { key: 'references', alt: 'Reading list for orbital manoeuvres in two groups: textbooks and tools.',
              references: {
                title: 'Read and try',
                groups: [
                  { title: 'Textbooks', items: [
                    { title: 'Orbital Mechanics for Engineering Students', source: 'H. D. Curtis · chapter 6', url: 'https://www.sciencedirect.com/book/9780128240250/orbital-mechanics-for-engineering-students' },
                    { title: 'Fundamentals of Astrodynamics', source: 'Bate, Mueller, White · chapter 3', url: 'https://store.doverpublications.com/products/9780486497044' },
                  ] },
                  { title: 'Tools', items: [
                    { title: 'JPL Horizons', source: 'Positions and velocities of solar-system bodies', url: 'https://ssd.jpl.nasa.gov/horizons/' },
                    { title: 'CelesTrak', source: 'Current orbital elements of satellites', url: 'https://celestrak.org/' },
                  ] },
                ],
              } },
          ],
        },
        items: ['The Hohmann transfer between two circular orbits', 'Plane changes, and why they wait for apoapsis', 'A Δv budget from launch pad to final orbit'],
      },
      resources: {
        lead: 'For the problem class.',
        items: ['The transfer drawing above, as an SVG you may reuse', 'CelesTrak for the orbits of real transfer stages'],
      },
      exercises: {
        lead: 'Problem set 3 · due at the end of week 6.',
        items: ['Low Earth orbit to GPS altitude: burns and coasting time', 'One combined burn or two separate ones? Compare the cost'],
      },
    },
    {
      color: '#8a4a8c', credits: 1, hours: 30, weeks: 'Weeks 7–8',
      title: 'Interplanetary Transfers',
      short: 'Interplanetary',
      logo: 'transfers.svg',
      unit: 'transfers',
      focus: [
        { logo: 'focus-soi.svg', label: 'Patched conics', sub: ['Sphere of influence', 'Hyperbolic excess speed'] },
        { logo: 'focus-window.svg', label: 'Launch windows', sub: ['Phase angle', 'Synodic period'] },
      ],
      contents: {
        lead: 'Three two-body problems, joined at the edges.',
        items: ['Spheres of influence, and when the Sun takes over', 'From a parking orbit to an escape hyperbola', 'Why Mars missions leave every 26 months'],
      },
      resources: {
        lead: 'Mission data to check your numbers against.',
        items: ['JPL Horizons for planetary positions', 'Published launch energies (C3) of past Mars missions'],
      },
      exercises: {
        lead: 'Problem set 4 · due at the end of week 8.',
        items: ['Departure burn for Mars from a 400 km parking orbit', 'Phase angle and next two launch dates'],
      },
    },
    {
      color: '#b8500f', credits: 2, hours: 60, weeks: 'Runs across the full course',
      title: 'Mission Project',
      logo: 'project.svg',
      steps: [
        { logo: 'step-question.svg', label: 'Mission question', sub: 'One page', weeks: 'Weeks 1–2' },
        { logo: 'step-orbit.svg', label: 'Target orbit', sub: 'Six elements, justified', weeks: 'Weeks 3–4' },
        { logo: 'step-budget.svg', label: 'Δv budget', sub: 'Every burn, with margins', weeks: 'Weeks 5–6' },
        { logo: 'step-code.svg', label: 'Notebook', sub: 'Runs from top to bottom', weeks: 'Weeks 7–8' },
        { logo: 'step-review.svg', label: 'Review', sub: '10-minute talk', weeks: 'Weeks 9–10' },
      ],
      contents: {
        lead: 'Design one mission from a question to a Δv budget, alone or in pairs.',
        items: ['Choose a destination and say what the mission must observe', 'Every number in the report is computed in the notebook you hand in'],
      },
      resources: {
        lead: 'Start from these.',
        notebooks: ['vis-viva'],
        items: ['Your four problem sets: each one is a piece of the project'],
      },
    },
    {
      color: '#b8500f', weeks: 'Case study', study: true,
      title: 'The GPS Constellation',
      short: 'GPS',
      logo: 'gps.svg',
      contents: {
        lead: 'Why 20,200 km, why 55°, and why six planes.',
        items: ['A period of half a sidereal day: the same ground track every day', 'Four satellites in view from anywhere: the geometry behind the count'],
      },
      exercises: {
        lead: 'Not graded.',
        items: ['Semi-major axis and speed of a GPS satellite from its period', 'Δv to raise a satellite from 400 km to GPS altitude'],
      },
    },
  ],

  // Names that become links wherever they appear in a card line.
  links: {
    'JPL Horizons': 'https://ssd.jpl.nasa.gov/horizons/',
    'CelesTrak': 'https://celestrak.org/',
    'NumPy': 'https://numpy.org/doc/stable/',
  },

  grading: [
    { ch: 1, weight: '10 %', what: 'Problem set 1' },
    { ch: 2, weight: '10 %', what: 'Problem set 2' },
    { ch: 3, weight: '10 %', what: 'Problem set 3' },
    { ch: 4, weight: '10 %', what: 'Problem set 4' },
    { ch: 5, weight: '60 %', what: 'Report, notebook and talk' },
  ],

  // Notebooks that run in the browser (JupyterLite). Files are in notebooks/.
  notebooks: [
    { id: 'vis-viva', file: '01-vis-viva.ipynb', title: 'Speed along an orbit', summary: 'The vis-viva equation, from one function to a plot.', minutes: 30 },
  ],

  footer: { note: 'Example course made with the teaching-site skill' },
};
