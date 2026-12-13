// @ts-nocheck
import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Clock,
  Trophy,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Unlock,
  QrCode,
  Sparkles,
  Upload,
  Plus,
  Trash2,
  User,
  ShieldCheck,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Flag,
  Send,
  Copy,
  Check,
  Wallet,
  RefreshCw,
  FileJson,
  LayoutDashboard,
  Tag,
  Play,
  Eye,
  BrainCircuit,
  Zap,
  Lightbulb,
  Filter,
  BookMarked,
  Info,
  Image as ImageIcon,
  ZoomIn,
  Wand2,
  Layers,
  Award,
  Settings2,
  CheckSquare,
  Sliders,
  X,
} from 'lucide-react';

// ==========================================
// 1. HELPER PEMANGGILAN GEMINI API (EXPONENTIAL BACKOFF)
// ==========================================
async function callGeminiAPI(
  prompt,
  systemInstruction = '',
  jsonSchema = null
) {
  const apiKey = '';
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  };

  if (systemInstruction) {
    payload.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  if (jsonSchema) {
    payload.generationConfig = {
      responseMimeType: 'application/json',
      responseSchema: jsonSchema,
    };
  }

  const delays = [1000, 2000, 4000];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Respons AI kosong');
      return jsonSchema ? JSON.parse(text) : text;
    } catch (err) {
      if (attempt === delays.length) throw err;
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
}

// ==========================================
// 2. MESIN GENERATOR SVG VEKTOR TIU FIGURAL (TAJAM & RESPONSIF)
// ==========================================
const svgWrap = (inner, w = 120, h = 120) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">
    <rect x="2" y="2" width="${w - 4}" height="${
    h - 4
  }" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
    ${inner}
  </svg>`;

// Helper bentuk-bentuk geometris untuk menyusun soal Figural asli
const drawArrowMarker = (
  angle = 0,
  dotAngle = 90,
  filledDot = true,
  extraLine = false
) => {
  return svgWrap(`
    <g transform="translate(60,60) rotate(${angle})">
      <line x1="0" y1="30" x2="0" y2="-28" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
      <polygon points="0,-38 -11,-20 11,-20" fill="#0f172a"/>
      ${
        extraLine
          ? '<line x1="-14" y1="12" x2="14" y2="12" stroke="#0f172a" stroke-width="3.5"/>'
          : '<line x1="-10" y1="28" x2="10" y2="28" stroke="#0f172a" stroke-width="3.5"/>'
      }
    </g>
    <g transform="translate(60,60) rotate(${dotAngle})">
      <circle cx="0" cy="-42" r="7" fill="${
        filledDot ? '#2563eb' : '#ffffff'
      }" stroke="#0f172a" stroke-width="3"/>
    </g>
  `);
};

const drawPolygonWithDots = (
  sides = 3,
  dots = 1,
  shaded = false,
  innerShape = 'none'
) => {
  const r = 36;
  const cx = 60,
    cy = 60;
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((i * 360) / sides - 90) * (Math.PI / 180);
    pts.push(
      `${(cx + r * Math.cos(rad)).toFixed(1)},${(
        cy +
        r * Math.sin(rad)
      ).toFixed(1)}`
    );
  }
  const dotPositions = [
    [60, 60],
    [49, 52],
    [71, 52],
    [49, 69],
    [71, 69],
    [60, 44],
    [60, 75],
  ];
  let dotsSvg = '';
  if (dots === 1) {
    dotsSvg = `<circle cx="60" cy="60" r="5" fill="#0f172a"/>`;
  } else {
    const coords = dotPositions.slice(1, 1 + dots);
    dotsSvg = coords
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#0f172a"/>`)
      .join('');
  }
  let extra = '';
  if (innerShape === 'circle')
    extra = `<circle cx="60" cy="60" r="17" fill="none" stroke="#2563eb" stroke-width="2.5"/>`;
  if (innerShape === 'cross')
    extra = `<line x1="45" y1="60" x2="75" y2="60" stroke="#2563eb" stroke-width="2.5"/><line x1="60" y1="45" x2="60" y2="75" stroke="#2563eb" stroke-width="2.5"/>`;

  return svgWrap(`
    <polygon points="${pts.join(' ')}" fill="${
    shaded ? '#dbeafe' : '#ffffff'
  }" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>
    ${extra}
    ${dotsSvg}
  `);
};

const drawQuadrantCell = (activeIdx = 0, diagMode = 'slash', cornerDot = 0) => {
  const quads = [
    [20, 20, 40, 40], // 0: Top-Left
    [60, 20, 40, 40], // 1: Top-Right
    [60, 60, 40, 40], // 2: Bottom-Right
    [20, 60, 40, 40], // 3: Bottom-Left
  ];
  const dotCorners = [
    [30, 30],
    [90, 30],
    [90, 90],
    [30, 90],
  ];
  const [qx, qy, qw, qh] = quads[activeIdx % 4];
  const [dx, dy] = dotCorners[cornerDot % 4];

  return svgWrap(`
    <rect x="20" y="20" width="80" height="80" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <rect x="${qx}" y="${qy}" width="${qw}" height="${qh}" fill="#1e293b"/>
    <line x1="60" y1="20" x2="60" y2="100" stroke="#0f172a" stroke-width="2"/>
    <line x1="20" y1="60" x2="100" y2="60" stroke="#0f172a" stroke-width="2"/>
    ${
      diagMode === 'slash'
        ? '<line x1="20" y1="100" x2="100" y2="20" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/>'
        : ''
    }
    ${
      diagMode === 'backslash'
        ? '<line x1="20" y1="20" x2="100" y2="100" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/>'
        : ''
    }
    <circle cx="${dx}" cy="${dy}" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
  `);
};

const drawFlagMirror = (
  flipX = false,
  flipY = false,
  triFilled = true,
  flagBars = 2
) => {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  return svgWrap(`
    <g transform="translate(60,60) scale(${sx},${sy})">
      <line x1="-18" y1="36" x2="-18" y2="-34" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
      <polygon points="-18,-34 26,-18 -18,-2" fill="${
        triFilled ? '#0f172a' : '#ffffff'
      }" stroke="#0f172a" stroke-width="3"/>
      ${
        flagBars >= 1
          ? '<line x1="-18" y1="12" x2="12" y2="12" stroke="#2563eb" stroke-width="3.5"/>'
          : ''
      }
      ${
        flagBars >= 2
          ? '<line x1="-18" y1="23" x2="4" y2="23" stroke="#2563eb" stroke-width="3.5"/>'
          : ''
      }
      <circle cx="-30" cy="-26" r="5.5" fill="${
        triFilled ? '#ffffff' : '#0f172a'
      }" stroke="#0f172a" stroke-width="2.5"/>
    </g>
  `);
};

// Banner Strip Soal Serial 4 Kotak -> "?"
const buildStrip4Svg = (cellsInner) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 124" width="100%" height="100%">
    <rect x="2" y="2" width="556" height="120" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    ${cellsInner
      .map(
        (cell, idx) => `
      <g transform="translate(${12 + idx * 108}, 10)">
        <rect x="0" y="0" width="96" height="96" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>
        <g transform="scale(0.8)">${cell}</g>
        <text x="48" y="110" text-anchor="middle" font-size="11" font-weight="bold" fill="#475569">Gambar ${
          idx + 1
        }</text>
      </g>
    `
      )
      .join('')}
    <g transform="translate(448, 10)">
      <rect x="0" y="0" width="98" height="96" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="6 4"/>
      <text x="49" y="58" text-anchor="middle" font-size="34" font-weight="900" fill="#2563eb">?</text>
      <text x="49" y="110" text-anchor="middle" font-size="11" font-weight="bold" fill="#1d4ed8">Gambar 5</text>
    </g>
  </svg>`;
};

// Banner Analogi Gambar A : B = C : ?
const buildAnalogySvg = (innerA, innerB, innerC) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 130" width="100%" height="100%">
    <rect x="2" y="2" width="556" height="126" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <g transform="translate(16,14)">
      <rect width="96" height="96" rx="8" fill="#fff" stroke="#64748b" stroke-width="2"/>
      <g transform="scale(0.8)">${innerA}</g>
    </g>
    <text x="130" y="68" text-anchor="middle" font-size="24" font-weight="900" fill="#0f172a">→</text>
    <g transform="translate(148,14)">
      <rect width="96" height="96" rx="8" fill="#fff" stroke="#64748b" stroke-width="2"/>
      <g transform="scale(0.8)">${innerB}</g>
    </g>
    <text x="276" y="70" text-anchor="middle" font-size="26" font-weight="900" fill="#2563eb">::</text>
    <g transform="translate(306,14)">
      <rect width="96" height="96" rx="8" fill="#fff" stroke="#64748b" stroke-width="2"/>
      <g transform="scale(0.8)">${innerC}</g>
    </g>
    <text x="422" y="68" text-anchor="middle" font-size="24" font-weight="900" fill="#0f172a">→</text>
    <g transform="translate(442,14)">
      <rect width="100" height="96" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="6 4"/>
      <text x="50" y="58" text-anchor="middle" font-size="34" font-weight="900" fill="#2563eb">?</text>
    </g>
  </svg>`;
};

// Banner Matriks 3x3 Gambar
const buildMatrix3x3Svg = (cells8Inner) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="100%" height="100%">
    <rect x="2" y="2" width="316" height="316" rx="14" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    ${[0, 1, 2]
      .map((row) =>
        [0, 1, 2]
          .map((col) => {
            const idx = row * 3 + col;
            const x = 14 + col * 100;
            const y = 14 + row * 100;
            if (idx === 8) {
              return `<g transform="translate(${x},${y})">
            <rect width="92" height="92" rx="8" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="6 4"/>
            <text x="46" y="58" text-anchor="middle" font-size="34" font-weight="900" fill="#2563eb">?</text>
          </g>`;
            }
            return `<g transform="translate(${x},${y})">
          <rect width="92" height="92" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>
          <g transform="scale(0.766)">${cells8Inner[idx]}</g>
        </g>`;
          })
          .join('')
      )
      .join('')}
  </svg>`;
};

// Helper ekstrak inner SVG untuk komposisi strip/matriks
const rawArrowInner = (angle, dotAngle, filledDot = true) => `
  <g transform="translate(60,60) rotate(${angle})">
    <line x1="0" y1="30" x2="0" y2="-28" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
    <polygon points="0,-38 -11,-20 11,-20" fill="#0f172a"/>
    <line x1="-10" y1="28" x2="10" y2="28" stroke="#0f172a" stroke-width="3.5"/>
  </g>
  <g transform="translate(60,60) rotate(${dotAngle})">
    <circle cx="0" cy="-42" r="7" fill="${
      filledDot ? '#2563eb' : '#ffffff'
    }" stroke="#0f172a" stroke-width="3"/>
  </g>
`;

const rawPolyInner = (sides, dots, shaded = false) => {
  const r = 36,
    cx = 60,
    cy = 60;
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((i * 360) / sides - 90) * (Math.PI / 180);
    pts.push(
      `${(cx + r * Math.cos(rad)).toFixed(1)},${(
        cy +
        r * Math.sin(rad)
      ).toFixed(1)}`
    );
  }
  const coords = [
    [60, 60],
    [49, 52],
    [71, 52],
    [49, 69],
    [71, 69],
    [60, 44],
    [60, 75],
  ];
  const used = dots === 1 ? [coords[0]] : coords.slice(1, 1 + dots);
  return `
    <polygon points="${pts.join(' ')}" fill="${
    shaded ? '#dbeafe' : '#ffffff'
  }" stroke="#0f172a" stroke-width="3.5"/>
    ${used
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#0f172a"/>`)
      .join('')}
  `;
};

const rawMatrixCell = (shape = 'circle', count = 1, shaded = false) => {
  const fill = shaded ? '#1e293b' : '#ffffff';
  const offsets =
    count === 1
      ? [[60, 60]]
      : count === 2
      ? [
          [42, 60],
          [78, 60],
        ]
      : [
          [40, 72],
          [80, 72],
          [60, 42],
        ];
  return offsets
    .map(([x, y]) => {
      if (shape === 'circle')
        return `<circle cx="${x}" cy="${y}" r="13" fill="${fill}" stroke="#0f172a" stroke-width="3"/>`;
      if (shape === 'square')
        return `<rect x="${x - 12}" y="${
          y - 12
        }" width="24" height="24" fill="${fill}" stroke="#0f172a" stroke-width="3"/>`;
      return `<polygon points="${x},${y - 14} ${x - 14},${y + 12} ${x + 14},${
        y + 12
      }" fill="${fill}" stroke="#0f172a" stroke-width="3"/>`;
    })
    .join('');
};

const drawMatrixOption = (shape, count, shaded) =>
  svgWrap(rawMatrixCell(shape, count, shaded));

const drawClockHandSvg = (hAngle = 0, mAngle = 90, triCorner = 0) => {
  const corners = [
    [24, 24],
    [96, 24],
    [96, 96],
    [24, 96],
  ];
  const [tx, ty] = corners[triCorner % 4];
  return svgWrap(`
    <circle cx="60" cy="60" r="36" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <g transform="translate(60,60) rotate(${hAngle})">
      <line x1="0" y1="0" x2="0" y2="-22" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
    </g>
    <g transform="translate(60,60) rotate(${mAngle})">
      <line x1="0" y1="0" x2="0" y2="-31" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>
    </g>
    <circle cx="60" cy="60" r="4" fill="#0f172a"/>
    <rect x="${tx - 6}" y="${
    ty - 6
  }" width="12" height="12" rx="2" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
  `);
};

const rawClockInner = (hAngle, mAngle, triCorner) => {
  const corners = [
    [24, 24],
    [96, 24],
    [96, 96],
    [24, 96],
  ];
  const [tx, ty] = corners[triCorner % 4];
  return `
    <circle cx="60" cy="60" r="36" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <g transform="translate(60,60) rotate(${hAngle})"><line x1="0" y1="0" x2="0" y2="-22" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/></g>
    <g transform="translate(60,60) rotate(${mAngle})"><line x1="0" y1="0" x2="0" y2="-31" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/></g>
    <circle cx="60" cy="60" r="4" fill="#0f172a"/>
    <rect x="${tx - 6}" y="${
    ty - 6
  }" width="12" height="12" rx="2" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
  `;
};

const drawSymmetryShape = (type) => {
  // Odd one out: 4 bentuk simetris / rotasi konsisten vs 1 terbalik cermin
  const shapes = {
    L_0: `<g transform="translate(60,60) rotate(0)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_90: `<g transform="translate(60,60) rotate(90)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_180: `<g transform="translate(60,60) rotate(180)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_270: `<g transform="translate(60,60) rotate(270)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_MIRROR: `<g transform="translate(60,60) scale(-1,1) rotate(90)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
  };
  return svgWrap(shapes[type] || shapes.L_0);
};

// ==========================================
// 3. 10 SOAL TIU FIGURAL ASLI BERBASIS SVG VEKTOR (SOAL & OPSI A-E BERGAMBAR)
// ==========================================
const TIU_FIGURAL_QUESTIONS = [
  {
    id: 'fig_1',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Serial Rotasi 45° & Pergeseran Titik',
    text: 'Perhatikan pola perubahan arah panah utama dan posisi lingkaran kecil dari Gambar 1 hingga Gambar 4 berikut! Tentukan gambar yang paling tepat untuk mengisi Gambar 5 (tanda tanya).',
    questionSvg: buildStrip4Svg([
      rawArrowInner(0, 0, true),
      rawArrowInner(45, 270, false),
      rawArrowInner(90, 180, true),
      rawArrowInner(135, 90, false),
    ]),
    options: [
      {
        key: 'A',
        text: 'Panah 180°, titik biru penuh di atas (0°)',
        svg: drawArrowMarker(180, 0, true),
        score: 5,
      },
      {
        key: 'B',
        text: 'Panah 180°, titik putih kosong di atas (0°)',
        svg: drawArrowMarker(180, 0, false),
        score: 0,
      },
      {
        key: 'C',
        text: 'Panah 225°, titik biru penuh di atas (0°)',
        svg: drawArrowMarker(225, 0, true),
        score: 0,
      },
      {
        key: 'D',
        text: 'Panah 180°, titik biru penuh di bawah (180°)',
        svg: drawArrowMarker(180, 180, true),
        score: 0,
      },
      {
        key: 'E',
        text: 'Panah 90°, titik biru penuh di kanan (90°)',
        svg: drawArrowMarker(90, 90, true),
        score: 0,
      },
    ],
    keyConcept:
      'Trik Figural Serial Multi-Elemen: Amati SATU elemen per langkah! (1) Panah berputar +45° searah jarum jam, (2) Titik berputar -90° berlawanan jarum jam, (3) Warna titik selang-seling Penuh–Kosong.',
    correctReason:
      'Opsi A benar karena memenuhi ketiga aturan perubahan secara simultan:\n1. Panah berputar 45° searah jarum jam (0° → 45° → 90° → 135° → 180°/menunjuk lurus ke bawah).\n2. Lingkaran kecil bergerak 90° berlawanan arah jarum jam (Atas/0° → Kiri/270° → Bawah/180° → Kanan/90° → kembali ke Atas/0°).\n3. Warna lingkaran bergantian: Biru Penuh (1) → Putih Kosong (2) → Biru Penuh (3) → Putih Kosong (4) → Biru Penuh (5).',
    optionExplanations: {
      A: 'Benar (Skor 5): Panah 180° (bawah), posisi titik kembali di 0° (atas), dan warna titik biru penuh.',
      B: 'Salah (Jebakan Warna): Arah panah dan posisi titik benar, tetapi warna titik seharusnya biru penuh, bukan putih kosong.',
      C: 'Salah (Kelebihan Rotasi): Panah berputar terlalu jauh ke 225° (seharusnya 180°).',
      D: 'Salah (Arah Putar Titik Terbalik): Titik diletakkan di bawah (180°), padahal dari kanan (90°) berputar berlawanan jarum jam ke atas (0°).',
      E: 'Salah: Mengulang posisi Gambar 3 yang tidak sesuai kelanjutan deret.',
    },
  },
  {
    id: 'fig_2',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Deret Penambahan Sisi Poligon & Titik Dalam',
    text: 'Amati perubahan jumlah sisi bangun datar, arsiran warna latar, dan jumlah titik di bagian dalam dari Gambar 1 sampai Gambar 4. Pilihlah Gambar 5 yang tepat!',
    questionSvg: buildStrip4Svg([
      rawPolyInner(3, 1, false),
      rawPolyInner(4, 2, true),
      rawPolyInner(5, 3, false),
      rawPolyInner(6, 4, true),
    ]),
    options: [
      {
        key: 'A',
        text: 'Segi-6 putih dengan 5 titik',
        svg: drawPolygonWithDots(6, 5, false),
        score: 0,
      },
      {
        key: 'B',
        text: 'Segi-7 biru arsir dengan 5 titik',
        svg: drawPolygonWithDots(7, 5, true),
        score: 0,
      },
      {
        key: 'C',
        text: 'Segi-7 putih tanpa arsir dengan 5 titik',
        svg: drawPolygonWithDots(7, 5, false),
        score: 5,
      },
      {
        key: 'D',
        text: 'Segi-8 putih tanpa arsir dengan 5 titik',
        svg: drawPolygonWithDots(8, 5, false),
        score: 0,
      },
      {
        key: 'E',
        text: 'Segi-7 putih tanpa arsir dengan 4 titik',
        svg: drawPolygonWithDots(7, 4, false),
        score: 0,
      },
    ],
    keyConcept:
      'Deret Hitung Elemen Visual: Hitung jumlah sisi bangun luar (n + 1), jumlah noktah/titik di dalam (k + 1), serta pola selang-seling warna latar (Putih - Biru - Putih - Biru).',
    correctReason:
      'Opsi C benar:\n• Jumlah sisi poligon bertambah +1 setiap langkah: Segitiga (3) → Persegi (4) → Segilima (5) → Segienam (6) → Segitujuh/Heptagon (7).\n• Jumlah titik hitam di dalam bertambah +1: 1 → 2 → 3 → 4 → 5 titik.\n• Arsiran bangun berselang-seling: Putih (1) → Biru (2) → Putih (3) → Biru (4) → Putih tanpa arsir (5).',
    optionExplanations: {
      A: 'Salah: Jumlah sisi masih tertahan di segi-6, padahal harus bertambah menjadi segi-7.',
      B: 'Salah (Jebakan Arsiran): Jumlah sisi (7) dan titik (5) sudah benar, namun warnanya biru arsir (seharusnya putih tanpa arsir).',
      C: 'Benar (Skor 5): Bangun segi-7 berwarna dasar putih dengan tepat 5 titik hitam di dalamnya.',
      D: 'Salah: Melompat langsung ke segi-8 (melewati segi-7).',
      E: 'Salah: Jumlah titik di dalam tidak bertambah (masih 4 titik, seharusnya 5 titik).',
    },
  },
  {
    id: 'fig_3',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Analogi Pencerminan & Inversi Warna',
    text: 'Perhatikan hubungan perubahan dari gambar pertama ke gambar kedua di ruas kiri tanda (::). Terapkan pola transformasi yang SAMA pada gambar ketiga untuk menemukan pasangan keempat!',
    questionSvg: buildAnalogySvg(
      `<g transform="translate(60,60) scale(1,1)">
        <line x1="-18" y1="36" x2="-18" y2="-34" stroke="#0f172a" stroke-width="4"/>
        <polygon points="-18,-34 26,-18 -18,-2" fill="#0f172a" stroke="#0f172a" stroke-width="3"/>
        <line x1="-18" y1="14" x2="12" y2="14" stroke="#2563eb" stroke-width="3.5"/>
        <circle cx="-30" cy="-26" r="5.5" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
      </g>`,
      `<g transform="translate(60,60) scale(-1,1)">
        <line x1="-18" y1="36" x2="-18" y2="-34" stroke="#0f172a" stroke-width="4"/>
        <polygon points="-18,-34 26,-18 -18,-2" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
        <line x1="-18" y1="14" x2="12" y2="14" stroke="#2563eb" stroke-width="3.5"/>
        <line x1="-18" y1="25" x2="4" y2="25" stroke="#2563eb" stroke-width="3.5"/>
        <circle cx="-30" cy="-26" r="5.5" fill="#0f172a" stroke="#0f172a" stroke-width="2.5"/>
      </g>`,
      `<g transform="translate(60,60) scale(1,-1)">
        <line x1="-18" y1="36" x2="-18" y2="-34" stroke="#0f172a" stroke-width="4"/>
        <polygon points="-18,-34 26,-18 -18,-2" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
        <line x1="-18" y1="14" x2="12" y2="14" stroke="#2563eb" stroke-width="3.5"/>
        <circle cx="-30" cy="-26" r="5.5" fill="#0f172a" stroke="#0f172a" stroke-width="2.5"/>
      </g>`
    ),
    options: [
      {
        key: 'A',
        text: 'Cermin vertikal, bendera bawah hitam penuh, 2 garis biru',
        svg: drawFlagMirror(true, true, true, 2),
        score: 5,
      },
      {
        key: 'B',
        text: 'Cermin vertikal, bendera bawah putih kosong, 2 garis biru',
        svg: drawFlagMirror(true, true, false, 2),
        score: 0,
      },
      {
        key: 'C',
        text: 'Tanpa cermin horizontal, bendera bawah hitam, 2 garis biru',
        svg: drawFlagMirror(false, true, true, 2),
        score: 0,
      },
      {
        key: 'D',
        text: 'Cermin vertikal, bendera bawah hitam penuh, 1 garis biru',
        svg: drawFlagMirror(true, true, true, 1),
        score: 0,
      },
      {
        key: 'E',
        text: 'Cermin ke atas, bendera atas hitam penuh, 2 garis biru',
        svg: drawFlagMirror(true, false, true, 2),
        score: 0,
      },
    ],
    keyConcept:
      'Analogi Figural (A → B :: C → D): Catat 3 perubahan eksak dari A ke B: (1) Pencerminan sumbu vertikal/kiri-kanan, (2) Inversi warna hitam ↔ putih pada bendera & lingkaran, (3) Penambahan +1 garis biru.',
    correctReason:
      'Opsi A adalah jawaban yang tepat.\nTransformasi dari Gambar 1 ke Gambar 2 memiliki 3 kaidah:\n1. Dicerminkan secara horizontal (hadap kanan menjadi hadap kiri).\n2. Warna bendera segitiga dan lingkaran kecil mengalami inversi (hitam ↔ putih).\n3. Garis strip biru pada tiang bertambah +1 (dari 1 strip menjadi 2 strip).\n\nMaka Gambar 3 (bendera di bawah menghadap kanan, segitiga putih, lingkaran hitam, 1 strip biru) berubah menjadi: bendera tetap di bawah namun menghadap kiri, segitiga menjadi HITAM penuh, lingkaran menjadi PUTIH, dan strip biru menjadi 2 buah (Opsi A).',
    optionExplanations: {
      A: 'Benar (Skor 5): Dicerminkan kiri-kanan, warna segitiga terinversi jadi hitam penuh, lingkaran jadi putih, dan strip biru bertambah jadi 2.',
      B: 'Salah: Lupa melakukan inversi warna pada segitiga bendera (masih putih seperti Gambar 3).',
      C: 'Salah: Tidak dicerminkan kiri-kanan (arah bendera masih menghadap kanan).',
      D: 'Salah: Jumlah garis strip biru tidak bertambah (masih 1 garis).',
      E: 'Salah: Ikut mencerminkan sumbu atas-bawah sehingga bendera berpindah ke atas.',
    },
  },
  {
    id: 'fig_4',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Matriks Gambar 3x3 (Pola Baris & Kolom)',
    text: 'Perhatikan matriks gambar 3×3 berikut! Setiap baris dan kolom mengikuti aturan bentuk bangun, jumlah elemen, dan warna arsiran yang konsisten. Tentukan gambar yang tepat untuk mengisi kotak tanda tanya (?) di pojok kanan bawah!',
    questionSvg: buildMatrix3x3Svg([
      rawMatrixCell('circle', 1, false),
      rawMatrixCell('square', 2, true),
      rawMatrixCell('triangle', 3, false),
      rawMatrixCell('square', 3, false),
      rawMatrixCell('triangle', 1, false),
      rawMatrixCell('circle', 2, true),
      rawMatrixCell('triangle', 2, true),
      rawMatrixCell('circle', 3, false),
    ]),
    options: [
      {
        key: 'A',
        text: '1 Persegi putih (tanpa arsir)',
        svg: drawMatrixOption('square', 1, false),
        score: 5,
      },
      {
        key: 'B',
        text: '1 Persegi hitam (diarsir gelap)',
        svg: drawMatrixOption('square', 1, true),
        score: 0,
      },
      {
        key: 'C',
        text: '2 Persegi putih (tanpa arsir)',
        svg: drawMatrixOption('square', 2, false),
        score: 0,
      },
      {
        key: 'D',
        text: '1 Lingkaran putih (tanpa arsir)',
        svg: drawMatrixOption('circle', 1, false),
        score: 0,
      },
      {
        key: 'E',
        text: '1 Segitiga putih (tanpa arsir)',
        svg: drawMatrixOption('triangle', 1, false),
        score: 0,
      },
    ],
    keyConcept:
      'Rumus Matriks Latin 3×3 CAT BKN: Pada setiap baris (dan kolom), setiap jenis bangun {Lingkaran, Persegi, Segitiga} dan jumlah elemen {1, 2, 3} harus muncul tepat SATU kali!',
    correctReason:
      'Opsi A (1 Persegi putih tanpa arsir) benar.\nMari cek Baris ke-3:\n• Kolom 1: 2 Segitiga Hitam\n• Kolom 2: 3 Lingkaran Putih\n• Kolom 3 (?):\n  - Bentuk yang belum muncul di Baris 3 adalah PERSEGI.\n  - Jumlah elemen yang belum muncul di Baris 3 (sudah ada 2 dan 3) adalah 1 BUAH.\n  - Arsiran pada setiap baris selalu terdiri dari 2 kotak putih dan 1 kotak hitam (pada Baris 1 hitam di tengah, Baris 2 hitam di kanan, Baris 3 sudah ada hitam di kiri, sehingga kotak ke-3 wajib PUTIH tanpa arsir).',
    optionExplanations: {
      A: 'Benar (Skor 5): Melengkapi Baris 3 dan Kolom 3 secara sempurna (Bentuk Persegi, Jumlah 1, Warna Putih).',
      B: 'Salah (Jebakan Arsiran): Jika memilih hitam, maka Baris 3 akan memiliki 2 kotak hitam (melanggar pola 1 kotak hitam per baris).',
      C: 'Salah: Jumlah 2 sudah dipakai oleh 2 Segitiga di baris yang sama.',
      D: 'Salah: Bentuk Lingkaran sudah muncul di Baris 3 Kolom 2.',
      E: 'Salah: Bentuk Segitiga sudah muncul di Baris 3 Kolom 1.',
    },
  },
  {
    id: 'fig_5',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Ketidaksamaan Gambar (Odd-One-Out / Rotasi vs Cermin)',
    text: 'Empat dari lima gambar di bawah ini merupakan bangun yang IDENTIK dan hanya diputar (dirotasi) pada bidang datar. Manakah SATU gambar yang BERBEDA (merupakan hasil pencerminan/terbalik) dari keempat gambar lainnya?',
    options: [
      {
        key: 'A',
        text: 'Posisi Tegak 0°',
        svg: drawSymmetryShape('L_0'),
        score: 0,
      },
      {
        key: 'B',
        text: 'Rotasi 90° Searah Jarum Jam',
        svg: drawSymmetryShape('L_90'),
        score: 0,
      },
      {
        key: 'C',
        text: 'Rotasi 180°',
        svg: drawSymmetryShape('L_180'),
        score: 0,
      },
      {
        key: 'D',
        text: 'Hasil Pencerminan (Chiral/Terbalik)',
        svg: drawSymmetryShape('L_MIRROR'),
        score: 5,
      },
      {
        key: 'E',
        text: 'Rotasi 270° Searah Jarum Jam',
        svg: drawSymmetryShape('L_270'),
        score: 0,
      },
    ],
    keyConcept:
      'Trik Cepat Figural Ketidaksamaan (Rotasi vs Refleksi): Bayangkan Anda berjalan dari ujung batang panjang menuju kaki pendek huruf "L". Pada bentuk normal, belokan kaki pendek dan titik biru berada di sisi KANAN. Jika berbelok ke KIRI, berarti gambar tersebut hasil CERMIN!',
    correctReason:
      'Opsi D adalah satu-satunya gambar yang berbeda (anomali). Opsi A, B, C, dan E adalah bangun huruf L dengan titik biru di ruang cekungan dalam yang sama persis dan hanya diputar sebesar 0°, 90°, 180°, dan 270° searah jarum jam. Sebaliknya, Opsi D merupakan hasil pencerminan (refleksi) sehingga bagaimanapun diputar di bidang datar tidak akan pernah berimpit dengan keempat opsi lainnya.',
    optionExplanations: {
      A: 'Salah: Bangun acuan standar (rotasi 0°), kaki L mengarah ke kanan dengan titik biru di cekungan.',
      B: 'Salah: Sama persis dengan Opsi A yang diputar 90° searah jarum jam.',
      C: 'Salah: Sama persis dengan Opsi A yang diputar 180°.',
      D: 'Benar (Skor 5 — Gambar Berbeda): Merupakan bayangan cermin (orientasi kaki L berlawanan arah putaran).',
      E: 'Salah: Sama persis dengan Opsi A yang diputar 270° searah jarum jam.',
    },
  },
  {
    id: 'fig_6',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Pergeseran Kuadran Hitam & Titik Sudut',
    text: 'Amati perpindahan blok hitam pada keempat kuadran persegi, perubahan garis diagonal putus-putus, serta pergeseran lingkaran kuning dari Gambar 1 hingga Gambar 4. Manakah Gambar 5 yang benar?',
    questionSvg: buildStrip4Svg([
      `<rect x="20" y="20" width="80" height="80" fill="#fff" stroke="#0f172a" stroke-width="3"/><rect x="20" y="20" width="40" height="40" fill="#1e293b"/><line x1="60" y1="20" x2="60" y2="100" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="60" x2="100" y2="60" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="100" x2="100" y2="20" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="90" cy="30" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>`,
      `<rect x="20" y="20" width="80" height="80" fill="#fff" stroke="#0f172a" stroke-width="3"/><rect x="60" y="20" width="40" height="40" fill="#1e293b"/><line x1="60" y1="20" x2="60" y2="100" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="60" x2="100" y2="60" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="20" x2="100" y2="100" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="30" cy="30" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>`,
      `<rect x="20" y="20" width="80" height="80" fill="#fff" stroke="#0f172a" stroke-width="3"/><rect x="60" y="60" width="40" height="40" fill="#1e293b"/><line x1="60" y1="20" x2="60" y2="100" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="60" x2="100" y2="60" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="100" x2="100" y2="20" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="30" cy="90" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>`,
      `<rect x="20" y="20" width="80" height="80" fill="#fff" stroke="#0f172a" stroke-width="3"/><rect x="20" y="60" width="40" height="40" fill="#1e293b"/><line x1="60" y1="20" x2="60" y2="100" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="60" x2="100" y2="60" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="20" x2="100" y2="100" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="90" cy="90" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>`,
    ]),
    options: [
      {
        key: 'A',
        text: 'Blok hitam Kiri-Atas, diagonal (/), titik kuning Kanan-Atas',
        svg: drawQuadrantCell(0, 'slash', 1),
        score: 5,
      },
      {
        key: 'B',
        text: 'Blok hitam Kiri-Atas, diagonal (\\), titik kuning Kanan-Atas',
        svg: drawQuadrantCell(0, 'backslash', 1),
        score: 0,
      },
      {
        key: 'C',
        text: 'Blok hitam Kanan-Atas, diagonal (/), titik kuning Kiri-Atas',
        svg: drawQuadrantCell(1, 'slash', 0),
        score: 0,
      },
      {
        key: 'D',
        text: 'Blok hitam Kiri-Atas, diagonal (/), titik kuning Kiri-Bawah',
        svg: drawQuadrantCell(0, 'slash', 3),
        score: 0,
      },
      {
        key: 'E',
        text: 'Blok hitam Kanan-Bawah, diagonal (/), titik kuning Kanan-Atas',
        svg: drawQuadrantCell(2, 'slash', 1),
        score: 0,
      },
    ],
    keyConcept:
      'Siklus Periodik 4 Langkah: Jika elemen bergerak memutar 1 petak per langkah pada persegi 2×2, maka Gambar ke-5 pasti KEMBALI SAMA PERSIS dengan Gambar ke-1!',
    correctReason:
      'Opsi A benar (identik dengan Gambar 1):\n1. Blok persegi hitam berpindah 1 kuadran searah jarum jam: Kiri-Atas (1) → Kanan-Atas (2) → Kanan-Bawah (3) → Kiri-Bawah (4) → kembali ke Kiri-Atas (5).\n2. Titik kuning berpindah 1 kuadran berlawanan jarum jam: Kanan-Atas (1) → Kiri-Atas (2) → Kiri-Bawah (3) → Kanan-Bawah (4) → kembali ke Kanan-Atas (5).\n3. Garis diagonal biru bergantian (/) lalu (\\), sehingga urutan ganjil ke-5 adalah (/).',
    optionExplanations: {
      A: 'Benar (Skor 5): Semua siklus 4 kuadran dan diagonal ganjil kembali tepat ke konfigurasi Gambar 1.',
      B: 'Salah: Arah garis diagonal terbalik menggunakan (\\), seharusnya (/).',
      C: 'Salah: Blok hitam melompat 2 kuadran ke Kanan-Atas.',
      D: 'Salah: Titik kuning berada di Kiri-Bawah, seharusnya di Kanan-Atas.',
      E: 'Salah: Posisi blok hitam salah di Kanan-Bawah.',
    },
  },
  {
    id: 'fig_7',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Serial Sudut Dua Jarum & Persegi Sudut',
    text: 'Perhatikan pergerakan jarum pendek hitam, jarum panjang biru, dan kotak kuning di pojok bingkai dari Gambar 1 hingga Gambar 4. Tentukan Gambar 5!',
    questionSvg: buildStrip4Svg([
      rawClockInner(0, 0, 0),
      rawClockInner(90, 45, 1),
      rawClockInner(180, 90, 2),
      rawClockInner(270, 135, 3),
    ]),
    options: [
      {
        key: 'A',
        text: 'Jarum hitam 0°, jarum biru 135°, kotak Kiri-Atas',
        svg: drawClockHandSvg(0, 135, 0),
        score: 0,
      },
      {
        key: 'B',
        text: 'Jarum hitam 0°, jarum biru 180°, kotak Kiri-Atas',
        svg: drawClockHandSvg(0, 180, 0),
        score: 5,
      },
      {
        key: 'C',
        text: 'Jarum hitam 90°, jarum biru 180°, kotak Kiri-Atas',
        svg: drawClockHandSvg(90, 180, 0),
        score: 0,
      },
      {
        key: 'D',
        text: 'Jarum hitam 0°, jarum biru 180°, kotak Kanan-Atas',
        svg: drawClockHandSvg(0, 180, 1),
        score: 0,
      },
      {
        key: 'E',
        text: 'Jarum hitam 0°, jarum biru 225°, kotak Kiri-Atas',
        svg: drawClockHandSvg(0, 225, 0),
        score: 0,
      },
    ],
    keyConcept:
      'Beda Kecepatan Sudut Dua Jarum: Jarum hitam berputar +90° per langkah, sedangkan jarum biru berputar +45° per langkah.',
    correctReason:
      'Opsi B benar:\n• Jarum pendek hitam berputar +90° searah jarum jam setiap tahap: 0° → 90° → 180° → 270° → 360°/0° (tegak lurus ke atas).\n• Jarum panjang biru berputar +45° searah jarum jam setiap tahap: 0° → 45° → 90° → 135° → 180° (lurus ke bawah) sehingga membentuk garis lurus vertikal dengan jarum hitam.\n• Kotak kuning berpindah pojok searah jarum jam: Kiri-Atas → Kanan-Atas → Kanan-Bawah → Kiri-Bawah → kembali ke Kiri-Atas.',
    optionExplanations: {
      A: 'Salah: Jarum biru tidak ikut bergerak dari posisi Gambar 4 (masih 135°).',
      B: 'Benar (Skor 5): Jarum hitam di 0° (atas), jarum biru di 180° (bawah), dan kotak kuning di pojok Kiri-Atas.',
      C: 'Salah: Jarum hitam kelebihan putaran ke 90°.',
      D: 'Salah: Kotak kuning melompat ke Kanan-Atas (seharusnya Kiri-Atas).',
      E: 'Salah: Jarum biru berputar terlalu jauh ke 225°.',
    },
  },
  {
    id: 'fig_8',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Ketidaksamaan Komposisi Bangun & Titik (Odd-One-Out)',
    text: 'Perhatikan kelima gambar poligon berikut dengan saksama! Empat gambar memiliki hubungan matematis yang konsisten antara JUMLAH SISI bangun dengan JUMLAH TITIK di dalamnya. Manakah SATU gambar yang menyimpang dari aturan tersebut?',
    options: [
      {
        key: 'A',
        text: 'Segitiga dengan 2 titik di dalam',
        svg: drawPolygonWithDots(3, 2, false, 'none'),
        score: 0,
      },
      {
        key: 'B',
        text: 'Persegi dengan 3 titik di dalam',
        svg: drawPolygonWithDots(4, 3, true, 'none'),
        score: 0,
      },
      {
        key: 'C',
        text: 'Segilima dengan 4 titik di dalam',
        svg: drawPolygonWithDots(5, 4, false, 'none'),
        score: 0,
      },
      {
        key: 'D',
        text: 'Segienam dengan 6 titik di dalam',
        svg: drawPolygonWithDots(6, 6, true, 'none'),
        score: 5,
      },
      {
        key: 'E',
        text: 'Segitujuh dengan 6 titik di dalam',
        svg: drawPolygonWithDots(7, 6, false, 'none'),
        score: 0,
      },
    ],
    keyConcept:
      'Klasifikasi Hubungan Numerik Figural: Selalu cek selisih atau rasio antara Jumlah Sisi Luar (S) dengan Jumlah Elemen Dalam (T).',
    correctReason:
      'Opsi D benar (menyimpang sendiri). Pada keempat opsi lainnya (A, B, C, dan E), berlaku rumus tetap: Jumlah Titik = Jumlah Sisi dikurangi 1 (T = S - 1):\n• Opsi A: 3 sisi → 2 titik (3 - 1 = 2)\n• Opsi B: 4 sisi → 3 titik (4 - 1 = 3)\n• Opsi C: 5 sisi → 4 titik (5 - 1 = 4)\n• Opsi E: 7 sisi → 6 titik (7 - 1 = 6)\nSedangkan pada Opsi D, bangun segienam (6 sisi) justru berisi 6 titik (seharusnya 5 titik). Warna arsiran putih/biru hanyalah pengecoh visual!',
    optionExplanations: {
      A: 'Salah: Konsisten mengikuti aturan T = S - 1 (3 sisi, 2 titik).',
      B: 'Salah: Konsisten mengikuti aturan T = S - 1 (4 sisi, 3 titik).',
      C: 'Salah: Konsisten mengikuti aturan T = S - 1 (5 sisi, 4 titik).',
      D: 'Benar (Skor 5 — Paling Berbeda): Segienam memiliki 6 titik (T = S), melanggar pola T = S - 1.',
      E: 'Salah: Konsisten mengikuti aturan T = S - 1 (7 sisi, 6 titik).',
    },
  },
  {
    id: 'fig_9',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Analogi Subtraksi & Ekspansi Bangun Bersarang',
    text: 'Perhatikan perubahan pasangan bangun bersarang pada ruas kiri tanda (::), lalu pilihlah gambar yang tepat untuk melengkapi pasangan di ruas kanan!',
    questionSvg: buildAnalogySvg(
      rawPolyInner(4, 1, true) +
        `<circle cx="60" cy="60" r="18" fill="none" stroke="#2563eb" stroke-width="3"/>`,
      rawPolyInner(5, 2, false),
      rawPolyInner(5, 3, true) +
        `<circle cx="60" cy="60" r="18" fill="none" stroke="#2563eb" stroke-width="3"/>`
    ),
    options: [
      {
        key: 'A',
        text: 'Segienam putih tanpa lingkaran biru dalam, 4 titik',
        svg: drawPolygonWithDots(6, 4, false, 'none'),
        score: 5,
      },
      {
        key: 'B',
        text: 'Segienam biru arsir tanpa lingkaran dalam, 4 titik',
        svg: drawPolygonWithDots(6, 4, true, 'none'),
        score: 0,
      },
      {
        key: 'C',
        text: 'Segienam putih dengan lingkaran biru dalam, 4 titik',
        svg: drawPolygonWithDots(6, 4, false, 'circle'),
        score: 0,
      },
      {
        key: 'D',
        text: 'Segilima putih tanpa lingkaran biru dalam, 4 titik',
        svg: drawPolygonWithDots(5, 4, false, 'none'),
        score: 0,
      },
      {
        key: 'E',
        text: 'Segienam putih tanpa lingkaran biru dalam, 3 titik',
        svg: drawPolygonWithDots(6, 3, false, 'none'),
        score: 0,
      },
    ],
    keyConcept:
      'Analogi Transformasi Komposit: Identifikasi apa yang BERTAMBAH (+1 sisi, +1 titik) dan apa yang DIHILANGKAN (arsiran biru & lingkaran cincin dalam dihapus).',
    correctReason:
      'Opsi A benar.\nDari gambar kiri ke kanan pada pasangan pertama berlaku aturan:\n1. Sisi poligon luar bertambah +1 (Persegi 4 sisi → Segilima 5 sisi).\n2. Arsiran biru dihapus menjadi putih polos.\n3. Cincin lingkaran biru di dalam dihilangkan.\n4. Jumlah titik hitam di tengah bertambah +1 (1 titik → 2 titik).\n\nMenerapkan aturan yang sama pada Segilima berarsir biru dengan cincin dalam & 3 titik menghasilkan: Segienam (5+1=6 sisi) berwarna putih polos, tanpa cincin lingkaran dalam, dengan 4 titik hitam (3+1=4).',
    optionExplanations: {
      A: 'Benar (Skor 5): Segienam putih polos, tanpa cincin biru dalam, dengan 4 titik hitam.',
      B: 'Salah: Arsiran biru belum dihilangkan.',
      C: 'Salah: Cincin lingkaran biru di bagian dalam masih ada.',
      D: 'Salah: Jumlah sisi bangun luar belum bertambah +1 (masih segilima).',
      E: 'Salah: Jumlah titik hitam belum ditambah +1 (masih 3 titik).',
    },
  },
  {
    id: 'fig_10',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Matriks Kombinasi Superposisi (XOR Garis & Arah)',
    text: 'Pada matriks 3×3 berikut, gambar pada kolom ke-3 merupakan hasil aturan penggabungan/rotasi sistematis dari kolom ke-1 dan kolom ke-2 pada tiap baris. Tentukan gambar untuk kotak tanda tanya (?)!',
    questionSvg: buildMatrix3x3Svg([
      rawArrowInner(0, 90, true),
      rawArrowInner(90, 180, true),
      rawArrowInner(180, 270, false),
      rawArrowInner(90, 0, true),
      rawArrowInner(180, 90, true),
      rawArrowInner(270, 180, false),
      rawArrowInner(180, 270, true),
      rawArrowInner(270, 0, true),
    ]),
    options: [
      {
        key: 'A',
        text: 'Panah 0° (atas), titik putih kosong di kanan (90°)',
        svg: drawArrowMarker(0, 90, false),
        score: 5,
      },
      {
        key: 'B',
        text: 'Panah 0° (atas), titik biru penuh di kanan (90°)',
        svg: drawArrowMarker(0, 90, true),
        score: 0,
      },
      {
        key: 'C',
        text: 'Panah 90° (kanan), titik putih kosong di kanan (90°)',
        svg: drawArrowMarker(90, 90, false),
        score: 0,
      },
      {
        key: 'D',
        text: 'Panah 0° (atas), titik putih kosong di bawah (180°)',
        svg: drawArrowMarker(0, 180, false),
        score: 0,
      },
      {
        key: 'E',
        text: 'Panah 180° (bawah), titik putih kosong di atas (0°)',
        svg: drawArrowMarker(180, 0, false),
        score: 0,
      },
    ],
    keyConcept:
      'Matriks Rotasi Progresif per Baris: Cek perubahan dari Kolom 1 → Kolom 2 → Kolom 3! Panah bertambah +90°, titik bertambah +90°, dan pada Kolom ke-3 titik berubah menjadi putih kosong.',
    correctReason:
      'Opsi A benar.\nPada Baris 1 dan Baris 2 terlihat aturan baku dari kiri ke kanan:\n• Arah panah selalu berputar +90° searah jarum jam per kolom. Di Baris 3: 180° → 270° → 0° (menunjuk lurus ke atas).\n• Posisi titik selalu bergeser +90° searah jarum jam per kolom. Di Baris 3: 270° (kiri) → 0° (atas) → 90° (kanan).\n• Warna titik: Kolom 1 Biru Penuh + Kolom 2 Biru Penuh menghasilkan Kolom 3 Putih Kosong.',
    optionExplanations: {
      A: 'Benar (Skor 5): Panah menghadap atas (0°), titik berada di kanan (90°), dan titik berwarna putih kosong.',
      B: 'Salah: Titik masih berwarna biru penuh, padahal seluruh elemen Kolom 3 menggunakan titik putih kosong.',
      C: 'Salah: Panah berputar kelebihan menjadi 90° (seharusnya 0°).',
      D: 'Salah: Posisi titik kelebihan putaran ke 180° (bawah), seharusnya di 90° (kanan).',
      E: 'Salah: Arah panah justru mundur kembali ke 180°.',
    },
  },
];

// ==========================================
// 4. GENERATOR PAKET RESMI 110 SOAL CAT BKN (30 TWK + 35 TIU [10 FIGURAL] + 45 TKP)
// ==========================================
function buildOfficial110Questions() {
  // --- A. 6 SOAL INTI TWK KURASI MENDALAM + 24 SKENARIO HOTS VARIATIF = 30 TWK ---
  const coreTWK = [
    {
      subtopic: 'Nasionalisme & Ekonomi Konstitusi (Pasal 33 UUD 1945)',
      text: 'Di era perdagangan bebas digital, produk impor murah membanjiri lokapasar (e-commerce) nasional sehingga banyak pengrajin dan pelaku UMKM lokal kehilangan pangsa pasar di negeri sendiri. Sikap nasionalisme ekonomi paling tepat dan konstruktif yang mencerminkan semangat Pasal 33 UUD NRI Tahun 1945 adalah...',
      options: [
        {
          key: 'A',
          text: 'Mendesak pemerintah memutus seluruh hubungan dagang internasional dan menutup total keran impor barang asing selamanya.',
          score: 0,
        },
        {
          key: 'B',
          text: 'Memboikot seluruh aplikasi digital buatan luar negeri dan mewajibkan warga hanya berbelanja di pasar tradisional.',
          score: 0,
        },
        {
          key: 'C',
          text: 'Mengutamakan pembelian produk UMKM dalam negeri yang berkualitas sembari mendorong peningkatan daya saing dan digitalisasi produk lokal.',
          score: 5,
        },
        {
          key: 'D',
          text: 'Membiarkan mekanisme pasar bebas berjalan murni tanpa intervensi karena konsumen berhak memilih barang termurah.',
          score: 0,
        },
        {
          key: 'E',
          text: 'Menggelar aksi demonstrasi menolak kebudayaan asing agar generasi muda tidak bersikap konsumtif.',
          score: 0,
        },
      ],
      keyConcept:
        'Nasionalisme Ekonomi Modern & Pasal 33 UUD 1945: Keberpihakan pada UMKM domestik + peningkatan daya saing digital, BUKAN isolasionisme ekstrem.',
      correctReason:
        'Opsi C memadukan tindakan nyata cinta produk dalam negeri dengan penguatan kapasitas (digitalisasi & kualitas) UMKM agar berdaya saing sehat sesuai demokrasi ekonomi Pasal 33 ayat (4) UUD 1945.',
      optionExplanations: {
        A: 'Salah (Isolasionisme Ekstrem): Menutup hubungan dagang merugikan rantai pasok industri nasional.',
        B: 'Salah (Anti-Teknologi): Menolak transformasi digital membuat UMKM semakin tertinggal.',
        C: 'Benar (Skor 5): Solusi konstruktif, konstitusional, dan memberdayakan ekonomi kerakyatan.',
        D: 'Salah (Free Fight Liberalism): Bertentangan langsung dengan asas kekeluargaan Pasal 33 UUD 1945.',
        E: 'Salah: Reaktif di permukaan tanpa menyentuh akar daya saing produk lokal.',
      },
    },
    {
      subtopic: 'Integritas & Pengamalan Pancasila',
      text: 'Seorang Pejabat Pembuat Komitmen (PPK) menolak bingkisan hari raya bernilai puluhan juta rupiah dari vendor pemenang tender meskipun proyek telah selesai 100% sesuai spesifikasi dan diberikan secara tertutup di rumah pribadinya. Sikap tersebut mencerminkan nilai integritas sekaligus pengamalan Pancasila, khususnya...',
      options: [
        {
          key: 'A',
          text: 'Sila ke-1 (Ketuhanan Yang Maha Esa) dan Sila ke-5 (Keadilan Sosial bagi Seluruh Rakyat Indonesia)',
          score: 5,
        },
        {
          key: 'B',
          text: 'Sila ke-2 semata karena menjaga perasaan vendor lain yang kalah tender',
          score: 0,
        },
        {
          key: 'C',
          text: 'Sila ke-3 karena menjaga nama baik kementerian di forum internasional',
          score: 0,
        },
        {
          key: 'D',
          text: 'Sila ke-4 karena penolakan hadiah wajib melalui musyawarah mufakat',
          score: 0,
        },
        {
          key: 'E',
          text: 'Sila ke-3 dan Sila ke-4 karena diputuskan bersama keluarga',
          score: 0,
        },
      ],
      keyConcept:
        'Gratifikasi Jabatan (UU Tipikor) & Pancasila: Kejujuran tanpa diawasi manusia = kesadaran ketuhanan (Sila 1); mencegah konflik kepentingan tender publik = keadilan sosial (Sila 5).',
      correctReason:
        'Opsi A benar karena menolak gratifikasi di ruang tertutup lahir dari integritas moral-spiritual di hadapan Tuhan YME (Sila 1) sekaligus mencegah konflik kepentingan pada pengadaan berikutnya demi keadilan publik (Sila 5).',
      optionExplanations: {
        A: 'Benar (Skor 5): Mencakup dimensi kejujuran transendental (Sila 1) dan keadilan akses publik (Sila 5).',
        B: 'Salah: Penolakan gratifikasi adalah kewajiban hukum jabatan, bukan sekadar menjaga perasaan.',
        C: 'Salah: Tidak berkaitan langsung dengan isu persatuan wilayah atau diplomasi global.',
        D: 'Salah: Menolak gratifikasi adalah prinsip mutlak, bukan objek musyawarah.',
        E: 'Salah: Pengecoh narasi musyawarah keluarga.',
      },
    },
    {
      subtopic: 'Pilar Negara — Kewenangan Mahkamah Konstitusi (UUD 1945)',
      text: 'Apabila terjadi sengketa kewenangan konstitusional antara Komisi Pemilihan Umum (KPU) dengan Dewan Perwakilan Rakyat (DPR) yang kewenangannya sama-sama diberikan oleh UUD NRI Tahun 1945, maka lembaga yang berwenang memutus sengketa tersebut pada tingkat pertama dan terakhir yang putusannya bersifat final adalah...',
      options: [
        { key: 'A', text: 'Mahkamah Agung (MA)', score: 0 },
        { key: 'B', text: 'Mahkamah Konstitusi (MK)', score: 5 },
        { key: 'C', text: 'Majelis Permusyawaratan Rakyat (MPR)', score: 0 },
        { key: 'D', text: 'Pengadilan Tata Usaha Negara (PTUN)', score: 0 },
        {
          key: 'E',
          text: 'Dewan Kehormatan Penyelenggara Pemilu (DKPP)',
          score: 0,
        },
      ],
      keyConcept:
        'Pasal 24C ayat (1) UUD 1945 — 4 Kewenangan MK: Uji UU terhadap UUD, Sengketa kewenangan lembaga negara yang diberikan UUD, Pembubaran Parpol, dan Perselisihan hasil Pemilu.',
      correctReason:
        'Opsi B (Mahkamah Konstitusi) sesuai secara eksplisit dengan Pasal 24C ayat (1) UUD NRI Tahun 1945.',
      optionExplanations: {
        A: 'Salah: MA menguji peraturan di bawah UU terhadap UU dan mengadili tingkat kasasi.',
        B: 'Benar (Skor 5): Sesuai bunyi Pasal 24C ayat (1) UUD 1945.',
        C: 'Salah: Pasca-amandemen, MPR bukan lagi lembaga tertinggi yang memutus sengketa antarlembaga.',
        D: 'Salah: PTUN mengadili sengketa Keputusan Tata Usaha Negara (KTUN).',
        E: 'Salah: DKPP hanya memeriksa pelanggaran kode etik penyelenggara pemilu.',
      },
    },
    {
      subtopic: 'Bela Negara sesuai Profesi (UU No. 23 Tahun 2019)',
      text: 'Seorang peneliti ASN mengembangkan varietas padi unggul tahan kekeringan dan membagikan lisensinya secara gratis bagi kelompok tani demi mencegah krisis pangan nasional. Berdasarkan UU Nomor 23 Tahun 2019, dedikasi tersebut merupakan wujud Bela Negara melalui...',
      options: [
        {
          key: 'A',
          text: 'Pendidikan kewarganegaraan berbasis ketahanan pangan desa',
          score: 0,
        },
        {
          key: 'B',
          text: 'Pelatihan dasar kemiliteran wajib bagi aparatur sipil negara',
          score: 0,
        },
        {
          key: 'C',
          text: 'Pengabdian sebagai prajurit TNI secara sukarela',
          score: 0,
        },
        {
          key: 'D',
          text: 'Pengabdian sesuai dengan profesi untuk menghadapi ancaman nonmiliter',
          score: 5,
        },
        {
          key: 'E',
          text: 'Mobilisasi komponen cadangan di sektor pertanian strategis',
          score: 0,
        },
      ],
      keyConcept:
        'UU No. 23/2019 Pasal 9 ayat (2) — 4 Jalur Bela Negara: PKn, Pelatihan Dasar Kemiliteran, Prajurit TNI, dan Pengabdian sesuai Profesi.',
      correctReason:
        'Opsi D tepat karena kontribusi keahlian riset untuk ketahanan pangan menghadapi ancaman nonmiliter termasuk Bela Negara melalui pengabdian sesuai profesi.',
      optionExplanations: {
        A: 'Salah: PKn adalah jalur pembelajaran kurikulum kewarganegaraan.',
        B: 'Salah: Tidak ada unsur pelatihan fisik militer.',
        C: 'Salah: Tokoh berstatus peneliti sipil, bukan anggota militer TNI.',
        D: 'Benar (Skor 5): Sesuai Pasal 9 ayat (2) huruf d UU No. 23 Tahun 2019.',
        E: 'Salah: Mobilisasi hanya ditetapkan Presiden saat darurat perang.',
      },
    },
    {
      subtopic: 'Bahasa Negara — Kalimat Efektif & EYD Edisi V',
      text: 'Cermati kalimat laporan kedinasan berikut!\n"Bagi seluruh para kepala dinas di lingkungan pemerintah provinsi diharap hadir tepat waktu guna untuk membahas daripada rancangan anggaran tahun depan."\nPerbaikan kalimat tersebut agar menjadi kalimat efektif sesuai kaidah Bahasa Indonesia yang baku adalah...',
      options: [
        {
          key: 'A',
          text: 'Bagi seluruh kepala dinas di lingkungan pemerintah provinsi diharapkan hadir tepat waktu guna membahas rancangan anggaran tahun depan.',
          score: 0,
        },
        {
          key: 'B',
          text: 'Seluruh kepala dinas di lingkungan pemerintah provinsi diharapkan hadir tepat waktu untuk membahas rancangan anggaran tahun depan.',
          score: 5,
        },
        {
          key: 'C',
          text: 'Para seluruh kepala dinas di lingkungan pemerintah provinsi diharap hadir tepat waktu untuk membahas daripada rancangan anggaran tahun depan.',
          score: 0,
        },
        {
          key: 'D',
          text: 'Kepada kepala dinas di lingkungan pemerintah provinsi diharapkan kehadirannya tepat waktu guna untuk membahas rancangan anggaran tahun depan.',
          score: 0,
        },
        {
          key: 'E',
          text: 'Seluruh para kepala dinas di lingkungan pemerintah provinsi diharapkan hadir tepat waktu membahas daripada rancangan anggaran tahun depan.',
          score: 0,
        },
      ],
      keyConcept:
        'Syarat Kalimat Efektif TWK: (1) Subjek TIDAK BOLEH didahului preposisi (Bagi/Kepada/Untuk), (2) Hindari pleonasme/pemborosan kata (seluruh+para, guna+untuk, daripada yang tidak menyatakan perbandingan).',
      correctReason:
        'Opsi B adalah satu-satunya kalimat yang memiliki subjek jelas ("Seluruh kepala dinas...") tanpa dikaburkan kata depan "Bagi/Kepada", serta bebas dari pemborosan kata ("seluruh para", "guna untuk", dan "daripada").',
      optionExplanations: {
        A: 'Salah: Subjek masih diawali preposisi "Bagi" sehingga kalimat kehilangan subjek.',
        B: 'Benar (Skor 5): Subjek jelas, hemat kata, baku, dan memenuhi syarat kalimat efektif EYD V.',
        C: 'Salah: Masih mengandung pleonasme "Para seluruh" dan kata tidak tepat "daripada".',
        D: 'Salah: Diawali preposisi "Kepada" dan pemborosan "guna untuk".',
        E: 'Salah: Masih mengandung pleonasme "Seluruh para" dan "daripada".',
      },
    },
    {
      subtopic: 'Bhinneka Tunggal Ika & Moderasi Sosial',
      text: 'Dalam musyawarah pembangunan balai warga di sebuah kelurahan yang multikultural, muncul perbedaan pendapat tajam terkait jadwal gotong royong yang bertepatan dengan waktu ibadah salah satu kelompok warga. Langkah lurah yang paling mencerminkan prinsip Bhinneka Tunggal Ika dan Sila ke-4 Pancasila adalah...',
      options: [
        {
          key: 'A',
          text: 'Menetapkan jadwal berdasarkan pemungutan suara terbanyak (voting) agar keputusan cepat diambil sesuai kehendak mayoritas.',
          score: 0,
        },
        {
          key: 'B',
          text: 'Membatalkan proyek pembangunan balai warga secara permanen demi menghindari gesekan antarwarga.',
          score: 0,
        },
        {
          key: 'C',
          text: 'Memfasilitasi dialog musyawarah untuk menyepakati jadwal alternatif atau pembagian sif kerja sehingga seluruh warga dapat beribadah sekaligus berpartisipasi.',
          score: 5,
        },
        {
          key: 'D',
          text: 'Mewajibkan seluruh warga tetap hadir pada jadwal semula dengan alasan kepentingan umum di atas segalanya.',
          score: 0,
        },
        {
          key: 'E',
          text: 'Menyerahkan seluruh pekerjaan fisik hanya kepada kelompok mayoritas dan membebaskan kelompok minoritas dari kegiatan kelurahan.',
          score: 0,
        },
      ],
      keyConcept:
        'Demokrasi Pancasila vs Mayoritarianisme: Dalam isu hak dasar beribadah & keberagaman, utamakan musyawarah inklusif yang mengakomodasi semua pihak, bukan tirani mayoritas.',
      correctReason:
        'Opsi C menjunjung tinggi hikmat kebijaksanaan dalam permusyawaratan (Sila ke-4) sekaligus menghormati kemerdekaan beribadah (Pasal 29 ayat 2 UUD 1945) dan semangat persatuan dalam keberagaman.',
      optionExplanations: {
        A: 'Salah: Voting mayoritas pada isu jadwal ibadah mengabaikan hak konstitusional kelompok minoritas.',
        B: 'Salah: Menghindari masalah dengan mengorbankan pembangunan fasilitas publik.',
        C: 'Benar (Skor 5): Inklusif, menghormati hak ibadah, dan menjaga kohesi gotong royong warga.',
        D: 'Salah: Melanggar penghormatan terhadap pelaksanaan ibadah warga.',
        E: 'Salah: Justru menciptakan eksklusi/pemisahan sosial di masyarakat.',
      },
    },
  ];

  const twkMatrixScenarios = [
    {
      topic: 'Integritas Antikorupsi',
      actor: 'auditor inspektorat daerah',
      caseDesc:
        'menemukan selisih pertanggungjawaban dana hibah pada dinas yang dipimpin oleh kerabat dekatnya sendiri',
      rightAct:
        'melaporkan temuan audit secara objektif sesuai bukti pemeriksaan dan meminta pengalihan tim jika berpotensi menimbulkan konflik kepentingan',
      trapA:
        'menghapus catatan temuan demi menjaga keharmonisan keluarga besar',
      trapB:
        'membocorkan draf temuan yang belum diverifikasi ke media sosial pribadi',
      trapD:
        'meminta kerabatnya mengembalikan uang secara diam-diam tanpa dicatat dalam laporan hasil pemeriksaan',
      trapE:
        'menunda penyerahan laporan audit hingga kerabatnya memasuki masa pensiun',
      law: 'Kode Etik Auditor & UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan (Konflik Kepentingan)',
    },
    {
      topic: 'Bela Negara Ruang Siber',
      actor: 'analis kebijakan muda ASN',
      caseDesc:
        'mendapati serangan disinformasi terorganisasi yang mengadu domba warga pascabencana alam di daerah perbatasan',
      rightAct:
        'menyusun rilis data penanganan bencana yang transparan dan akurat melalui kanal resmi pemerintah untuk memulihkan kepercayaan publik',
      trapA:
        'membalas akun anonim penyebar isu dengan caci maki menggunakan akun pribadi',
      trapB:
        'mengusulkan pemutusan jaringan internet seluruh wilayah provinsi selama sebulan penuh',
      trapD:
        'mengabaikan disinformasi tersebut karena merasa tugas ASN hanya bekerja di balik meja',
      trapE:
        'menyebarkan isu tandingan yang belum terverifikasi untuk mengalihkan perhatian warga',
      law: 'Ancaman Nonmiliter Dimensi Informasi & Fungsi ASN sebagai Perekat Bangsa',
    },
    {
      topic: 'Pilar Negara — Otonomi Daerah',
      actor: 'pemerintah kabupaten pesisir',
      caseDesc:
        'ingin menerbitkan peraturan daerah (Perda) tentang retribusi perizinan kapal asing yang ternyata bertentangan dengan peraturan pemerintah pusat terkait urusan politik luar negeri dan pertahanan keamanan',
      rightAct:
        'membatalkan rancangan pasal yang melampaui kewenangan absolut pemerintah pusat dan menyelaraskan Perda hanya pada kewenangan pengelolaan potensi perikanan daerah sesuai UU Pemerintahan Daerah',
      trapA:
        'tetap mengesahkan Perda tersebut karena daerah memiliki otonomi seluas-luasnya tanpa batas',
      trapB:
        'menolak seluruh kebijakan pemerintah pusat atas nama kedaulatan masyarakat lokal',
      trapD:
        'memungut retribusi secara informal tanpa dasar hukum peraturan daerah',
      trapE:
        'mengajukan pemisahan wilayah administrasi dari kementerian terkait',
      law: 'UU No. 23 Tahun 2014: 6 Urusan Pemerintahan Absolut Pusat (Politik Luar Negeri, Pertahanan, Keamanan, Yustisi, Moneter/Fiskal, Agama)',
    },
    {
      topic: 'Nasionalisme Budaya di Era Global',
      actor: 'delegasi pemuda Indonesia di konferensi inovasi internasional',
      caseDesc:
        'melihat tren peserta negara lain yang sangat bangga memadukan identitas budaya lokal mereka ke dalam solusi teknologi modern',
      rightAct:
        'mempresentasikan inovasi teknologi karya anak bangsa sembari mengangkat nilai kearifan lokal Indonesia secara terbuka, percaya diri, dan menghargai budaya bangsa lain',
      trapA:
        'merendahkan kebudayaan negara peserta lain untuk menunjukkan keunggulan bangsa sendiri (chauvinisme)',
      trapB:
        'menanggalkan seluruh identitas nasional agar dianggap sepenuhnya berbudaya Barat',
      trapD:
        'menolak berkolaborasi riset dengan ilmuwan negara lain demi kemurnian ilmu dalam negeri',
      trapE:
        'hanya menampilkan tarian tradisional tanpa menyiapkan substansi inovasi ilmiah konferensi',
      law: 'Nasionalisme Terbuka/Humanis (Bukan Chauvinisme maupun Kosmopolitanisme Ekstrem)',
    },
    {
      topic: 'Pilar Negara — Hak Konstitusional Warga',
      actor: 'dinas pendidikan kabupaten',
      caseDesc:
        'menerima laporan adanya anak-anak di pulau terluar yang putus sekolah akibat ketiadaan guru dan keterbatasan fasilitas belajar',
      rightAct:
        'mengalokasikan anggaran afirmasi pendidikan, menugaskan guru garis depan dengan insentif layak, serta menyediakan pembelajaran berbantuan teknologi',
      trapA:
        'meminta seluruh keluarga di pulau terluar pindah secara mandiri ke ibu kota provinsi',
      trapB:
        'menghapus target wajib belajar khusus wilayah kepulauan yang sulit dijangkau',
      trapD:
        'membebankan biaya pembangunan gedung sekolah sepenuhnya pada iuran warga miskin setempat',
      trapE:
        'menunggu bantuan lembaga donor luar negeri tanpa menyusun program anggaran daerah',
      law: 'Pasal 31 ayat (1) & (2) UUD NRI 1945 tentang Hak Pendidikan & Kewajiban Pembiayaan Pendidikan Dasar oleh Pemerintah',
    },
    {
      topic: 'Bahasa Indonesia — Penulisan Kata Baku',
      actor: 'tim perancang naskah dinas sekretariat daerah',
      caseDesc:
        'sedang menyunting surat edaran resmi agar seluruh kosakata memenuhi standar Kamus Besar Bahasa Indonesia (KBBI) dan EYD Edisi V',
      rightAct:
        'menggunakan deretan kata baku: "risiko, jadwal, kualitas, sistem, analisis, dan tanda tangan"',
      trapA:
        'menggunakan deretan kata tidak baku: "resiko, jadual, kwalitas, sistim, analisa, dan tandatangan"',
      trapB:
        'menggunakan deretan kata campuran: "resiko, jadwal, kualitas, sistim, analisa, dan tanda tangan"',
      trapD:
        'menggunakan deretan kata campuran: "risiko, jadual, kwalitas, sistem, analisis, dan tandatangan"',
      trapE:
        'menggunakan deretan kata serapan belum baku: "risko, jadwal, kualitet, sistim, analisa, dan tanda-tangan"',
      law: 'Kaidah Kosakata Baku KBBI VI & Gabungan Kata EYD Edisi V',
    },
    {
      topic: 'Sejarah Pergerakan Nasional & Persatuan',
      actor: 'generasi muda ASN masa kini',
      caseDesc:
        'memaknai perubahan strategi perjuangan bangsa Indonesia setelah tahun 1908 melalui Budi Utomo dan Sumpah Pemuda 1928 dibanding perjuangan sebelum abad ke-20',
      rightAct:
        'mengutamakan kolaborasi lintas daerah melalui organisasi modern, penguasaan ilmu pengetahuan, dan persatuan nasional di atas sentimen kedaerahan',
      trapA:
        'mengandalkan ketokohan satu pemimpin karismatik semata tanpa sistem organisasi modern',
      trapB:
        'mengutamakan kepentingan suku dan daerah asal masing-masing dalam rekrutmen jabatan',
      trapD:
        'memilih perjuangan fisik bersenjata sebagai satu-satunya cara menyelesaikan perbedaan pendapat warga',
      trapE:
        'menolak seluruh bentuk diplomasi dan kerja sama internasional di bidang pendidikan',
      law: 'Transformasi Perjuangan Nasional post-1908: Organisasi Modern, Pendidikan, & Persatuan Lintas Etnis',
    },
    {
      topic: 'Pengamalan Sila ke-2 Kemanusiaan',
      actor: 'petugas layanan darurat rumah sakit pemerintah',
      caseDesc:
        'menerima pasien korban kecelakaan lalu lintas tanpa identitas dan tanpa keluarga pendamping yang membutuhkan tindakan medis penyelamatan nyawa segera',
      rightAct:
        'memberikan tindakan penyelamatan medis darurat terlebih dahulu sesuai standar profesi sembari berkoordinasi dengan kepolisian dan dinas sosial terkait administrasi',
      trapA:
        'menolak menyentuh pasien sebelum ada pihak keluarga yang menandatangani jaminan biaya penuh',
      trapB:
        'memindahkan pasien ke rumah sakit lain yang jaraknya jauh agar tidak membebani kuota kamar',
      trapD:
        'menunggu kelengkapan kartu identitas kependudukan selesai dicetak baru memulai pertolongan pertama',
      trapE:
        'meminta perawat membiayai pengobatan pasien tersebut dari gaji pribadi mereka',
      law: 'Sila ke-2 Pancasila & UU Kesehatan: Keselamatan Nyawa Manusia di Atas Prosedur Administratif Awal dalam Kondisi Gawat Darurat',
    },
  ];

  const twkQuestions = [];
  coreTWK.forEach((q, i) => {
    twkQuestions.push({
      id: `bkn_twk_${i + 1}`,
      category: 'TWK',
      isFigural: false,
      ...q,
    });
  });

  const contextsTWK = [
    'dalam rapat evaluasi triwulan instansi',
    'ketika menjalankan penugasan pelayanan terpadu wilayah 3T',
    'dalam menyikapi dinamika reformasi birokrasi berdampak tahun 2026',
  ];

  for (let i = 0; i < 24; i++) {
    const base = twkMatrixScenarios[i % twkMatrixScenarios.length];
    const ctxSuffix = contextsTWK[Math.floor(i / twkMatrixScenarios.length)];
    const correctLetters = ['A', 'B', 'C', 'D', 'E'];
    const targetKey = correctLetters[i % 5];

    const poolWrongs = [base.trapA, base.trapB, base.trapD, base.trapE];
    let wIdx = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map((k) => {
      if (k === targetKey) {
        return {
          key: k,
          text:
            base.rightAct.charAt(0).toUpperCase() +
            base.rightAct.slice(1) +
            '.',
          score: 5,
        };
      }
      const txt = poolWrongs[wIdx++];
      return {
        key: k,
        text: txt.charAt(0).toUpperCase() + txt.slice(1) + '.',
        score: 0,
      };
    });

    const optExp = {};
    opts.forEach((o) => {
      optExp[o.key] =
        o.score === 5
          ? `Benar (Skor 5): Tindakan ini konstitusional, profesional, dan selaras dengan ${base.law}.`
          : `Salah (Skor 0): Tindakan pengecoh yang melanggar prinsip integritas/konstitusi (${base.law}).`;
    });

    twkQuestions.push({
      id: `bkn_twk_${coreTWK.length + i + 1}`,
      category: 'TWK',
      isFigural: false,
      subtopic: `${base.topic}`,
      text: `Seorang ${base.actor} ${ctxSuffix} ${base.caseDesc}. Langkah dan sikap yang paling tepat sesuai nilai dasar ASN, Pancasila, dan konstitusi adalah...`,
      options: opts,
      keyConcept: `${base.law}`,
      correctReason: `Opsi ${targetKey} merupakan jawaban yang paling tepat karena mengedepankan kepatuhan hukum, kepentingan publik, dan nilai konstitusional (${base.law}) tanpa terjebak tindakan ekstrem ataupun kompromi pelanggaran.`,
      optionExplanations: optExp,
    });
  }

  // --- B. 35 SOAL TIU (25 VERBAL/LOGIKA/NUMERIK/TABEL X-Y + 10 SOAL TIU FIGURAL SVG) ---
  const tiuNonFigural = [];

  // 1) 7 Soal Verbal & Penalaran Logis Silogisme / Analitis
  const verbalLogicalItems = [
    {
      sub: 'Penalaran Logis — Silogisme & Modus Tollens',
      text: 'Premis 1: Semua pelamar CPNS yang lulus seleksi administrasi berhak mencetak kartu ujian SKD.\nPremis 2: Jika pelamar berhak mencetak kartu ujian SKD, maka ia wajib hadir di titik lokasi ujian sesuai jadwal.\nFakta: Raka tidak wajib hadir di titik lokasi ujian sesuai jadwal.\nKesimpulan yang paling sahih adalah...',
      correct: 'Raka tidak dinyatakan lulus seleksi administrasi pelamar CPNS.',
      wrongs: [
        'Raka lulus seleksi administrasi namun lupa mencetak kartu ujian SKD.',
        'Sebagian pelamar CPNS yang lulus seleksi administrasi tidak wajib hadir.',
        'Raka berhak mencetak kartu ujian SKD tetapi mengundurkan diri.',
        'Tidak dapat ditarik kesimpulan yang pasti mengenai status kelulusan Raka.',
      ],
      concept:
        'Silogisme (p → q, q → r ⇒ p → r) dilanjutkan Modus Tollens (p → r, ~r ⇒ ~p).',
      reason:
        'Dari p → q dan q → r diperoleh p → r. Karena fakta menunjukkan ~r (tidak wajib hadir), maka menurut Modus Tollens kesimpulan sahihnya adalah ~p (Raka tidak lulus seleksi administrasi).',
    },
    {
      sub: 'Verbal — Analogi Hubungan Fungsi & Sebab-Akibat',
      text: 'KONSTITUSI : NEGARA = ... : ...',
      correct: 'Anggaran Dasar : Organisasi',
      wrongs: [
        'Hakim : Pengadilan',
        'Kurikulum : Kepala Sekolah',
        'Rambu Lalu Lintas : Kemacetan',
        'Resep : Apoteker',
      ],
      concept:
        'Analogi Padanan Fungsi Dasar: Konstitusi adalah hukum/aturan dasar tertinggi yang mengatur jalannya suatu Negara.',
      reason:
        'Hubungan kata yang setara adalah "X merupakan aturan dasar tertulis yang menjadi pedoman pokok penyelenggaraan Y". Konstitusi mengatur Negara sebagaimana Anggaran Dasar mengatur Organisasi.',
    },
    {
      sub: 'Penalaran Analitis — Urutan Peringkat Skor CAT',
      text: 'Lima peserta SKD (Adi, Bela, Citra, Dodi, dan Eka) membandingkan skor akhir mereka:\n• Skor Citra lebih tinggi daripada Dodi, tetapi lebih rendah daripada Bela.\n• Skor Eka lebih tinggi daripada Bela.\n• Skor Adi berada tepat di antara Citra dan Dodi.\nSiapakah peserta yang meraih skor tertinggi kedua?',
      correct: 'Bela',
      wrongs: ['Eka', 'Citra', 'Adi', 'Dodi'],
      concept:
        'Susun Ketaksamaan Linear dari Tertinggi ke Terendah: Eka > Bela > Citra > Adi > Dodi.',
      reason:
        'Dari petunjuk diperoleh urutan: Citra > Dodi, dan Adi di tengah keduanya ⇒ Citra > Adi > Dodi. Karena Bela > Citra dan Eka > Bela, urutan lengkap dari tertinggi adalah: (1) Eka, (2) Bela, (3) Citra, (4) Adi, (5) Dodi. Maka tertinggi kedua adalah Bela.',
    },
    {
      sub: 'Penalaran Logis — Ekuivalensi Kontraposisi & Negasi Kuantor',
      text: 'Pernyataan "Jika seluruh berkas digital terverifikasi valid, maka sistem menerbitkan nomor ujian otomatis" ekuivalen (setara nilai kebenarannya) dengan pernyataan...',
      correct:
        'Jika sistem tidak menerbitkan nomor ujian otomatis, maka ada berkas digital yang tidak terverifikasi valid.',
      wrongs: [
        'Jika ada berkas digital tidak valid, maka sistem tidak menerbitkan nomor ujian otomatis.',
        'Sistem tidak menerbitkan nomor ujian otomatis dan seluruh berkas terverifikasi valid.',
        'Jika sistem menerbitkan nomor ujian otomatis, maka seluruh berkas terverifikasi valid.',
        'Semua berkas digital tidak valid atau sistem tidak menerbitkan nomor ujian.',
      ],
      concept:
        'Hukum Kontraposisi: (p → q) ≡ (~q → ~p). Ingat negasi dari "Seluruh/Semua" adalah "Ada/Sebagian ... yang tidak".',
      reason:
        'Misal p = "Seluruh berkas valid" dan q = "Sistem menerbitkan nomor ujian". Bentuk kontraposisi yang setara adalah ~q → ~p: "Jika sistem TIDAK menerbitkan nomor ujian (~q), maka ADA berkas yang TIDAK valid (~p)."',
    },
    {
      sub: 'Penalaran Analitis — Posisi Duduk Meja Bundar',
      text: 'Enam anggota panitia seleksi (F, G, H, I, J, K) duduk mengelilingi meja bundar menghadap pusat meja:\n• F duduk tepat berhadapan dengan I.\n• G duduk tepat di sebelah kanan F.\n• H duduk bersebelahan dengan I, tetapi tidak mau bersebelahan dengan G.\n• J duduk tepat di sebelah kiri F.\nSiapakah yang duduk tepat berhadapan dengan G?',
      correct: 'H',
      wrongs: ['J', 'K', 'I', 'F'],
      concept:
        'Diagram Lingkaran 6 Kursi (Jam 12, 2, 4, 6, 8, 10): Letakkan pasangan berhadapan terlebih dahulu!',
      reason:
        'Letakkan F di kursi bawah (jam 6) menghadap pusat, maka I di seberangnya (jam 12). Kanan F adalah jam 4 (G), kiri F adalah jam 8 (J). Sisa kursi di kiri-kanan I adalah jam 2 dan jam 10. Karena H bersebelahan dengan I tetapi TIDAK bersebelahan dengan G (jam 4), maka H wajib di jam 10, dan K di jam 2. Kursi jam 10 (H) tepat berhadapan dengan kursi jam 4 (G)!',
    },
    {
      sub: 'Verbal — Analogi Hubungan Kalimat Setara',
      text: 'Dokter memeriksa gejala pasien menggunakan stetoskop.\nKalimat di bawah ini yang memiliki pola hubungan analogi paling setara dengan kalimat di atas adalah...',
      correct: 'Surveyor mengukur kemiringan lahan menggunakan teodolit.',
      wrongs: [
        'Nelayan menjual tangkapan ikan segar di pelelangan pantai.',
        'Penulis menerbitkan novel sejarah bersama editor penerbit.',
        'Sopir memperbaiki mesin bus di bengkel resmi.',
        'Petani memanen padi unggulan ketika musim kemarau tiba.',
      ],
      concept:
        'Format Terbaru Analogi Kalimat TIU BKN: Identifikasi pola [Profesi] + [Tindakan Pengukuran/Pemeriksaan] + [Objek] + [Alat Kerja Spesifik].',
      reason:
        'Pola kalimat soal adalah: Subjek Profesi (Dokter) melakukan observasi/pemeriksaan terhadap Objek (gejala pasien) memakai Instrumen/Alat Ukur khusus (stetoskop). Ini setara penuh dengan Surveyor mengukur kemiringan lahan memakai instrumen ukur teodolit.',
    },
    {
      sub: 'Penalaran Logis — Penarikan Kesimpulan Kuantor Campuran',
      text: 'Premis 1: Semua pegawai di Biro Perencanaan mahir mengoperasikan aplikasi penganggaran digital.\nPremis 2: Sebagian peserta diklat kepemimpinan minggu ini adalah pegawai Biro Perencanaan.\nSimpulan yang paling tepat adalah...',
      correct:
        'Sebagian peserta diklat kepemimpinan minggu ini mahir mengoperasikan aplikasi penganggaran digital.',
      wrongs: [
        'Semua peserta diklat kepemimpinan mahir mengoperasikan aplikasi penganggaran digital.',
        'Sebagian pegawai Biro Perencanaan tidak mengikuti diklat kepemimpinan.',
        'Peserta diklat yang mahir aplikasi penganggaran pasti berasal dari Biro Perencanaan.',
        'Tidak ada peserta diklat yang belum mahir mengoperasikan aplikasi penganggaran digital.',
      ],
      concept:
        'Silogisme Kategorik (Semua A adalah B + Sebagian C adalah A ⇒ Sebagian C adalah B).',
      reason:
        'Karena seluruh anggota himpunan pegawai Biro Perencanaan memiliki sifat mahir aplikasi penganggaran, dan sebagian peserta diklat termasuk anggota himpunan tersebut, maka pasti sebagian peserta diklat mahir mengoperasikan aplikasi penganggaran digital.',
    },
  ];

  verbalLogicalItems.forEach((it, idx) => {
    const keyLetter = ['A', 'B', 'C', 'D', 'E'][idx % 5];
    let w = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map((k) => {
      if (k === keyLetter) return { key: k, text: it.correct, score: 5 };
      return { key: k, text: it.wrongs[w++], score: 0 };
    });
    const exp = {};
    opts.forEach((o) => {
      exp[o.key] =
        o.score === 5
          ? `Benar (Skor 5): Sesuai kaidah ${it.sub}.`
          : `Salah (Skor 0): Pengecoh logika/verbal yang melanggar struktur premis.`;
    });
    tiuNonFigural.push({
      id: `bkn_tiu_${tiuNonFigural.length + 1}`,
      category: 'TIU',
      isFigural: false,
      subtopic: it.sub,
      text: it.text,
      options: opts,
      keyConcept: it.concept,
      correctReason: it.reason,
      optionExplanations: exp,
    });
  });

  // 2) 6 Soal Deret Angka Berlapis
  const seriesConfigs = [
    {
      seq: '5, 11, 23, 47, 95, 191, ...',
      ans: '383',
      wrongs: ['372', '381', '382', '385'],
      rule: 'Pola ×2 + 1: 191 × 2 + 1 = 383.',
    },
    {
      seq: '4, 9, 19, 34, 54, 79, ...',
      ans: '109',
      wrongs: ['99', '104', '114', '119'],
      rule: 'Selisih bertingkat +5, +10, +15, +20, +25, maka suku berikutnya +30 ⇒ 79 + 30 = 109.',
    },
    {
      seq: '2, 6, 12, 20, 30, 42, ...',
      ans: '56',
      wrongs: ['52', '54', '58', '60'],
      rule: 'Selisih genap berurutan (+4, +6, +8, +10, +12, +14) ⇒ 42 + 14 = 56 (atau pola n × [n+1]).',
    },
    {
      seq: '100, 96, 104, 88, 120, 56, ...',
      ans: '184',
      wrongs: ['152', '164', '176', '192'],
      rule: 'Selisih berganti tanda & berlipat dua: -4, +8, -16, +32, -64, maka berikutnya +128 ⇒ 56 + 128 = 184.',
    },
    {
      seq: '3, 5, 8, 13, 21, 34, ...',
      ans: '55',
      wrongs: ['47', '52', '54', '57'],
      rule: 'Barisan Fibonacci (jumlah dua suku sebelumnya): 21 + 34 = 55.',
    },
    {
      seq: '12, 15, 24, 29, 48, 57, 96, ...',
      ans: '113',
      wrongs: ['105', '109', '115', '192'],
      rule: 'Deret Larik Ganda (2 sub-barisan): Suku ganjil (12, 24, 48, 96 → ×2); Suku genap (15, 29, 57 → +14, +28, berikutnya +56) ⇒ 57 + 56 = 113.',
    },
  ];

  seriesConfigs.forEach((sc, idx) => {
    const keyLetter = ['D', 'C', 'B', 'A', 'E', 'C'][idx];
    let w = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map((k) =>
      k === keyLetter
        ? { key: k, text: sc.ans, score: 5 }
        : { key: k, text: sc.wrongs[w++], score: 0 }
    );
    const exp = {};
    opts.forEach((o) => {
      exp[o.key] =
        o.score === 5
          ? `Benar (Skor 5): ${sc.rule}`
          : `Salah: Tidak memenuhi konsistensi selisih/rasio barisan.`;
    });
    tiuNonFigural.push({
      id: `bkn_tiu_${tiuNonFigural.length + 1}`,
      category: 'TIU',
      isFigural: false,
      subtopic: 'Numerik — Deret Angka & Pola Bertingkat',
      text: `Tentukan bilangan selanjutnya yang tepat untuk melengkapi pola deret angka berikut:\n${sc.seq}`,
      options: opts,
      keyConcept:
        'Trik Deret TIU: Cek selisih 1 tingkat, rasio perkalian, atau pisahkan suku ganjil dan genap (larik ganda).',
      correctReason: `Opsi ${keyLetter} (${sc.ans}) benar. ${sc.rule}`,
      optionExplanations: exp,
    });
  });

  // 3) 6 Soal Tabel Perbandingan Kuantitatif Variabel X dan Y (Format Favorit FR CAT BKN)
  const xyComparisons = [
    {
      descX:
        'Harga bersih laptop Rp10.000.000 setelah diskon bertingkat 20% kemudian ditambah diskon ekstra 10%.',
      descY:
        'Harga bersih laptop Rp10.000.000 dengan diskon tunggal langsung sebesar 28%.',
      relKey: 'C',
      concept:
        'Diskon Bertingkat (a% + b%) = a + b - (a×b/100) = 20 + 10 - 2 = 28%. Maka X = Rp7.200.000 dan Y = Rp7.200.000.',
      reason:
        'Diskon 20% dari 10 juta menyisakan Rp8.000.000. Diskon kedua 10% dari 8 juta adalah Rp800.000, sehingga X = Rp7.200.000. Sedangkan Y = (100% - 28%) × 10 juta = Rp7.200.000. Jadi hubungan yang tepat adalah X = Y.',
    },
    {
      descX:
        'Waktu tempuh (dalam menit) mobil dinas menempuh jarak 90 km dengan kecepatan rata-rata 75 km/jam.',
      descY: '70 menit.',
      relKey: 'A',
      concept:
        'Konversi Jam ke Menit: t (menit) = (Jarak / Kecepatan) × 60 menit.',
      reason:
        'X = (90 / 75) × 60 menit = (6 / 5) × 60 = 72 menit. Karena Y = 70 menit, maka X (72) > Y (70).',
    },
    {
      descX: 'Nilai dari (33,33% dari 48) + (12,5% dari 64).',
      descY: 'Nilai dari 25% dari 100.',
      relKey: 'B',
      concept:
        'Pecahan Istimewa Wajib Hafal TIU: 33,33% = 1/3; 12,5% = 1/8; 25% = 1/4.',
      reason:
        'Gunakan pecahan istimewa tanpa perkalian desimal panjang: X = (1/3 × 48) + (1/8 × 64) = 16 + 8 = 24. Sedangkan Y = 1/4 × 100 = 25. Karena 24 < 25, maka X < Y.',
    },
    {
      descX:
        'Tambahan pekerja yang diperlukan agar proyek 45 hari oleh 24 pekerja tetap selesai tepat waktu setelah sempat terhenti 6 hari pada hari ke-15.',
      descY: '6 orang pekerja.',
      relKey: 'C',
      concept:
        'Rumus Cepat Proyek Terhenti: Tambahan Pekerja = (Pekerja Awal × Hari Berhenti) ÷ Sisa Hari Efektif.',
      reason:
        'Sisa hari efektif = 45 - 15 - 6 = 24 hari. Maka X = (24 × 6) ÷ 24 = 6 orang. Karena Y = 6 orang, diperoleh hubungan X = Y.',
    },
    {
      descX: 'Hasil dari 2026² - 2024².',
      descY: '8.000',
      relKey: 'A',
      concept:
        'Selisih Dua Kuadrat: a² - b² = (a + b)(a - b). Jangan dikuadratkan manual!',
      reason:
        'X = (2026 + 2024) × (2026 - 2024) = 4050 × 2 = 8.100. Karena Y = 8.000, maka X (8.100) > Y (8.000).',
    },
    {
      descX: '2X, apabila X adalah rata-rata dari 14, 18, 22, 26, dan 30.',
      descY: '45',
      relKey: 'B',
      concept:
        'Rata-rata Barisan Aritmatika = Nilai Suku Tengah! Tapi hati-hati baca nilai kolom pertama (2X = 44 vs Y = 45).',
      reason:
        'Rata-rata barisan berjarak sama (14, 18, 22, 26, 30) adalah suku tengahnya yaitu 22. Maka nilai pada kuantitas pertama adalah 2 × 22 = 44. Karena kuantitas kedua Y = 45, maka Kuantitas Pertama (44) < Kuantitas Kedua (45).',
    },
  ];

  xyComparisons.forEach((xy) => {
    const stdOpts = [
      {
        key: 'A',
        text: 'Kuantitas P > Q (atau X > Y)',
        score: xy.relKey === 'A' ? 5 : 0,
      },
      {
        key: 'B',
        text: 'Kuantitas P < Q (atau X < Y)',
        score: xy.relKey === 'B' ? 5 : 0,
      },
      {
        key: 'C',
        text: 'Kuantitas P = Q (atau X = Y)',
        score: xy.relKey === 'C' ? 5 : 0,
      },
      { key: 'D', text: '2P = 3Q', score: 0 },
      {
        key: 'E',
        text: 'Hubungan antara kedua kuantitas tidak dapat ditentukan',
        score: 0,
      },
    ];
    const exp = {};
    stdOpts.forEach((o) => {
      exp[o.key] =
        o.score === 5
          ? `Benar (Skor 5): ${xy.reason}`
          : 'Salah: Hasil perbandingan nilai kedua kuantitas tidak sesuai perhitungan.';
    });
    tiuNonFigural.push({
      id: `bkn_tiu_${tiuNonFigural.length + 1}`,
      category: 'TIU',
      isFigural: false,
      subtopic: 'Numerik — Tabel Perbandingan Kuantitatif (P vs Q)',
      text: `Perhatikan informasi dua kuantitas berikut!\n• Kuantitas P (atau X) = ${xy.descX}\n• Kuantitas Q (atau Y) = ${xy.descY}\nManakah hubungan yang benar antara kuantitas P dan Q?`,
      options: stdOpts,
      keyConcept: xy.concept,
      correctReason: xy.reason,
      optionExplanations: exp,
    });
  });

  // 4) 6 Soal Cerita Aritmatika & Kecepatan / Kerja Bersama (Total Non-Figural = 7+6+6+6 = 25 Soal)
  const wordMathItems = [
    {
      sub: 'Soal Cerita — Kerja Bersama (1/t = 1/A + 1/B)',
      text: 'Mesin cetak A dapat menyelesaikan pencetakan dokumen negara dalam 12 jam, sedangkan mesin cetak B dapat menyelesaikannya dalam 6 jam. Jika kedua mesin dioperasikan secara bersamaan dari awal hingga tuntas, berapa waktu yang dibutuhkan?',
      ans: '4 jam',
      wrongs: ['3 jam', '4,5 jam', '5 jam', '9 jam'],
      concept:
        'Rumus Cepat Kerja Bersama 2 Alat: t_gabungan = (A × B) ÷ (A + B).',
      reason: 't = (12 × 6) ÷ (12 + 6) = 72 ÷ 18 = 4 jam.',
    },
    {
      sub: 'Soal Cerita — Kecepatan Berpapasan',
      text: 'Kota A dan Kota B berjarak 210 km. Andi berangkat dari Kota A menuju Kota B pukul 07.00 dengan kecepatan 60 km/jam. Pada saat yang sama pukul 07.00, Budi berangkat dari Kota B menuju Kota A dengan kecepatan 80 km/jam. Pada pukul berapakah mereka berpapasan di jalan?',
      ans: '08.30',
      wrongs: ['08.15', '08.20', '08.45', '09.00'],
      concept:
        'Waktu Papasan (Berangkat Bersamaan): t = Jarak Total ÷ (v1 + v2).',
      reason:
        't = 210 km ÷ (60 + 80) km/jam = 210 ÷ 140 = 1,5 jam (1 jam 30 menit). Berangkat pukul 07.00 + 01.30 = pukul 08.30.',
    },
    {
      sub: 'Soal Cerita — Aritmatika Untung-Rugi Persentase',
      text: 'Seorang pelaku UMKM membeli satu partai bahan kerajinan dan menjualnya kembali seharga Rp1.380.000. Dari penjualan tersebut ia telah memperoleh keuntungan sebesar 15%. Berapakah modal harga beli awal bahan kerajinan tersebut?',
      ans: 'Rp1.200.000',
      wrongs: ['Rp1.150.000', 'Rp1.173.000', 'Rp1.220.000', 'Rp1.250.000'],
      concept:
        'Harga Beli = Harga Jual × 100 ÷ (100 + %Untung). Jangan menghitung 15% langsung dari harga jual!',
      reason:
        'Harga Beli = Rp1.380.000 × (100 / 115) = Rp12.000 × 100 = Rp1.200.000.',
    },
    {
      sub: 'Soal Cerita — Rata-Rata Gabungan Skor',
      text: 'Rata-rata nilai simulasi SKD dari 18 peserta di Kelas A adalah 410. Ketika nilai dari 2 peserta susulan digabungkan, rata-rata keseluruhan menjadi 415. Berapakah rata-rata nilai dari kedua peserta susulan tersebut?',
      ans: '460',
      wrongs: ['440', '450', '455', '465'],
      concept:
        'Total Nilai Baru = Total Lama + Nilai Tambahan ⇒ (20 × 415) - (18 × 410).',
      reason:
        'Total nilai 20 orang = 20 × 415 = 8.300. Total nilai 18 orang awal = 18 × 410 = 7.380. Jumlah nilai 2 peserta susulan = 8.300 - 7.380 = 920. Rata-rata keduanya = 920 ÷ 2 = 460.',
    },
    {
      sub: 'Soal Cerita — Perbandingan Senilai Tiga Variabel',
      text: 'Perbandingan uang tabungan Dina, Elsa, dan Fira adalah 3 : 5 : 7. Apabila selisih tabungan Fira dan Dina adalah Rp1.600.000, maka jumlah keseluruhan tabungan ketiganya adalah...',
      ans: 'Rp6.000.000',
      wrongs: ['Rp4.800.000', 'Rp5.400.000', 'Rp6.400.000', 'Rp7.500.000'],
      concept:
        'Nilai Ditanya = (Rasio Ditanya ÷ Rasio Diketahui) × Nilai Rupiah Diketahui.',
      reason:
        'Selisih rasio Fira dan Dina = 7 - 3 = 4 bagian (senilai Rp1.600.000, berarti 1 bagian = Rp400.000). Jumlah rasio ketiganya = 3 + 5 + 7 = 15 bagian. Total = 15 × Rp400.000 = Rp6.000.000.',
    },
    {
      sub: 'Soal Cerita — Peluang & Kombinatorika Pemilihan Tim',
      text: 'Kepala bidang akan memilih 3 orang perwakilan secara acak dari 6 analis muda terbaik untuk menghadiri rapat koordinasi nasional (tanpa membedakan jabatan dalam tim delegasi). Banyaknya susunan kombinasi tim yang mungkin terbentuk adalah...',
      ans: '20 susunan',
      wrongs: ['15 susunan', '18 susunan', '30 susunan', '120 susunan'],
      concept:
        'Tanpa urutan jabatan ⇒ Gunakan Kombinasi: C(n, r) = n! / (r! × [n - r]!).',
      reason:
        'C(6, 3) = (6 × 5 × 4) ÷ (3 × 2 × 1) = 120 ÷ 6 = 20 susunan kombinasi tim.',
    },
  ];

  wordMathItems.forEach((wm, idx) => {
    const keyLetter = ['B', 'C', 'B', 'D', 'C', 'A'][idx];
    let w = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map((k) =>
      k === keyLetter
        ? { key: k, text: wm.ans, score: 5 }
        : { key: k, text: wm.wrongs[w++], score: 0 }
    );
    const exp = {};
    opts.forEach((o) => {
      exp[o.key] =
        o.score === 5
          ? `Benar (Skor 5): ${wm.reason}`
          : 'Salah: Jebakan salah operasi pembagi atau tertukar rumus.';
    });
    tiuNonFigural.push({
      id: `bkn_tiu_${tiuNonFigural.length + 1}`,
      category: 'TIU',
      isFigural: false,
      subtopic: wm.sub,
      text: wm.text,
      options: opts,
      keyConcept: wm.concept,
      correctReason: wm.reason,
      optionExplanations: exp,
    });
  });

  // Gabungkan 25 TIU Non-Figural + 10 TIU Figural = 35 TIU Resmi BKN
  const tiuQuestions = [
    ...tiuNonFigural,
    ...TIU_FIGURAL_QUESTIONS.map((fq, idx) => ({
      ...fq,
      id: `bkn_tiu_fig_${idx + 1}`,
    })),
  ];

  // --- C. 45 SOAL TKP (6 ASPEK RESMI PERMENPAN-RB SKALA POIN 1 SAMPAI 5) ---
  const tkpTemplates = [
    {
      aspect: 'Pelayanan Publik',
      stem: 'Menjelang penutupan loket pelayanan sore hari, datang warga lansia dari desa terpencil yang berkas permohonannya kurang satu dokumen pengantar wajib dan beliau kesulitan menggunakan sistem pendaftaran daring.',
      s5: 'Menjelaskan dengan santun syarat yang kurang, menuliskannya secara jelas di kertas catatan beserta panduan langkah daring agar beliau tidak perlu bolak-balik lagi.',
      s4: 'Meminta petugas informasi/pramubakti depan untuk mendampingi dan mencatat kekurangan syarat bagi warga lansia tersebut.',
      s3: 'Memberitahukan secara singkat berkas yang kurang dan meminta beliau membaca papan pengumuman prosedur di ruang tunggu.',
      s2: 'Langsung meloloskan dan menerbitkan dokumen resmi tanpa syarat wajib tersebut karena merasa kasihan pada kondisi beliau.',
      s1: 'Menutup loket tepat waktu tanpa penjelasan dan menyuruh beliau datang kembali pekan depan.',
      concept:
        'Pelayanan Publik TKP: Empatik & komunikatif membantu hingga paham + TETAP patuh SOP (jangan melanggar syarat sah hukum karena iba).',
    },
    {
      aspect: 'Teknologi Informasi & Komunikasi (TIK)',
      stem: 'Instansi Anda resmi memberlakukan aplikasi e-Office dan tanda tangan elektronik, namun dua rekan senior di unit kerja Anda masih kesulitan dan terus menyerahkan draf surat cetak kertas.',
      s5: 'Tetap konsisten menggunakan sistem e-Office sembari berinisiatif menyusun panduan praktis dan mendampingi rekan senior mempraktikkannya hingga mandiri.',
      s4: 'Mengusulkan kepada bagian kepegawaian/IT agar segera mengadakan sesi pendampingan teknis ulang bagi pegawai senior.',
      s3: 'Mengambil alih seluruh pengetikan dan pengunggahan dokumen rekan senior setiap hari agar pekerjaan unit tetap lancar.',
      s2: 'Menolak seluruh berkas kertas rekan senior secara tegas tanpa memberikan bantuan karena aturan sudah wajib digital.',
      s1: 'Ikut kembali menggunakan berkas kertas manual demi menjaga perasaan dan menghormati senioritas di kantor.',
      concept:
        'TIK & Kolaborasi TKP: Konsisten dukung transformasi digital + Berdayakan rekan kerja agar mandiri (bukan mengambil alih tugasnya selamanya).',
    },
    {
      aspect: 'Jejaring Kerja & Kemitraan',
      stem: 'Anda ditunjuk memimpin tim gugus tugas lintas instansi untuk mempercepat integrasi data kemiskinan daerah, tetapi masing-masing perwakilan dinas masih mempertahankan ego sektoral format datanya sendiri.',
      s5: 'Membangun komunikasi setara dengan memetakan kebutuhan tiap dinas, menyepakati standar kamus data bersama, serta membuka kanal koordinasi berkala yang transparan.',
      s4: 'Meminta Sekretaris Daerah menerbitkan surat instruksi tertulis agar seluruh dinas mengikuti format standar yang ditetapkan.',
      s3: 'Mengerjakan konversi seluruh format data masing-masing dinas seorang diri setiap malam agar rapat tidak terjadi perdebatan.',
      s2: 'Memaksakan format data dari dinas asal Anda sendiri karena Anda berstatus sebagai ketua tim gugus tugas.',
      s1: 'Membiarkan tiap dinas berjalan sendiri-sendiri tanpa integrasi karena sulit menyatukan pandangan.',
      concept:
        'Jejaring Kerja TKP: Sinergi kolaboratif, komunikasi setara, menang-menang (win-win solution), dan meruntuhkan ego sektoral.',
    },
    {
      aspect: 'Sosial Budaya',
      stem: 'Anda baru saja dimutasi ke daerah dengan adat istiadat dan kebiasaan komunikasi lokal yang sangat berbeda dari daerah asal Anda, sehingga beberapa kali terjadi kesalahpahaman nada bicara dengan staf setempat.',
      s5: 'Mempelajari nilai budaya dan etika komunikasi masyarakat setempat secara terbuka, berdialog hangat dengan rekan lokal, serta menyesuaikan cara berkomunikasi tanpa mengurangi profesionalisme kerja.',
      s4: 'Bertanya kepada atasan setempat mengenai hal-hal tabu budaya lokal agar tidak salah bersikap saat rapat.',
      s3: 'Membatasi interaksi hanya pada urusan kedinasan tertulis lewat surat/pesan singkat guna meminimalkan salah ucap.',
      s2: 'Meminta seluruh staf lokal memaklumi gaya bicara daerah asal Anda karena setiap orang punya karakter masing-masing.',
      s1: 'Mengajukan permohonan mutasi kembali ke daerah asal secepatnya karena merasa tidak cocok dengan budaya setempat.',
      concept:
        'Sosial Budaya TKP: Kepekaan kultural, cepat beradaptasi dengan kearifan lokal, empati komunikasi, dan menghargai kemajemukan.',
    },
    {
      aspect: 'Profesionalisme',
      stem: 'Malam ini Anda harus menuntaskan finalisasi data evaluasi anggaran yang wajib dipresentasikan Kepala Dinas besok pukul 08.00 pagi, sementara sahabat dekat menawarkan proyek desain sampingan mendesak dengan komisi besar.',
      s5: 'Menolak secara sopan tawaran sahabat tersebut dan menjelaskan bahwa Anda harus fokus menyelesaikan tugas krusial kedinasan hingga tuntas dan akurat.',
      s4: 'Menolak secara halus dengan alasan sedang kurang enak badan lalu fokus menyelesaikan sebagian besar laporan kantor.',
      s3: 'Menerima tawaran tersebut dan mengerjakan keduanya bersamaan semalaman walau berisiko ketelitian angka anggaran berkurang.',
      s2: 'Memberikan akun kata sandi sistem anggaran rahasia kepada staf magang untuk merampungkan laporan kantor agar Anda bisa mengambil proyek sahabat.',
      s1: 'Mengutamakan proyek sampingan karena komisinya besar dan baru menyusun laporan kantor seadanya esok pagi.',
      concept:
        'Profesionalisme TKP: Prioritas mutlak pada tanggung jawab utama jabatan, jaga kerahasiaan akses data, dan menolak gangguan luar secara asertif.',
    },
    {
      aspect: 'Anti-Radikalisme',
      stem: 'Di dalam grup percakapan warga perumahan, seseorang membagikan potongan video provokatif yang memelintir kebijakan negara dengan narasi kebencian SARA dan ajakan menolak hukum pemerintah.',
      s5: 'Menyampaikan klarifikasi berbasis sumber resmi secara santun dan menyejukkan serta mengajak warga memverifikasi kebenaran informasi demi menjaga kerukunan lingkungan.',
      s4: 'Melaporkan konten provokatif tersebut melalui kanal aduan resmi siber/pengurus RT tanpa ikut terpancing emosi di grup.',
      s3: 'Diam saja dan tidak ikut menyebarkan pesan tersebut karena berada di luar jam kerja kantor.',
      s2: 'Langsung keluar (leave) dari grup warga agar tidak dikaitkan dengan perdebatan sensitif tersebut.',
      s1: 'Membalas dengan makian keras di grup atau meneruskan video tersebut ke grup lain tanpa cek fakta.',
      concept:
        'Anti-Radikalisme TKP: ASN wajib aktif menjadi perekat & pemersatu bangsa melalui kontra-narasi santun berbasis fakta resmi, bukan reaktif marah atau pasif.',
    },
    {
      aspect: 'Pelayanan Publik — Penanganan Komplain',
      stem: 'Seorang pemohon izin usaha marah-marah dan memukul meja pelayanan Anda akibat sistem server pusat sedang mengalami gangguan teknis nasional selama 30 menit terakhir.',
      s5: 'Tetap tenang mendengarkan keluhannya dengan empati, menyampaikan permohonan maaf atas ketidaknyamanan, menjelaskan status pemulihan sistem secara transparan, serta menawarkan pencatatan berkas/notifikasi begitu sistem pulih.',
      s4: 'Tetap tenang meminta maaf dan mempersilakan pemohon menunggu di ruang tunggu ber-AC hingga jaringan pusat kembali normal.',
      s3: 'Menjelaskan bahwa gangguan berasal dari server kementerian pusat sehingga petugas daerah tidak bisa berbuat apa-apa.',
      s2: 'Memanggil petugas keamanan untuk segera mengeluarkan pemohon tersebut karena mengganggu ketenangan ruangan.',
      s1: 'Menanggapi dengan nada tinggi karena gangguan server bukan kesalahan pribadi Anda.',
      concept:
        'Manajemen Komplain Pelayanan Publik: Tenang (regulasi emosi) + Empati/Maaf + Informasi Transparan + Solusi Alternatif Proaktif.',
    },
    {
      aspect: 'Profesionalisme — Manajemen Perubahan & Atasan Baru',
      stem: 'Kepala bidang baru di unit Anda menerapkan sistem pemantauan target kinerja mingguan berbasis indikator terukur yang jauh lebih ketat dibandingkan gaya kepemimpinan pejabat sebelumnya yang santai.',
      s5: 'Menyambut positif kebijakan tersebut, segera mempelajari indikator kinerja baru, menyesuaikan ritme kerja pribadi, dan mengajak rekan satu tim mencapai target bersama.',
      s4: 'Segera mempelajari aturan indikator baru tersebut dan berusaha memenuhi target pekerjaan pribadi sebaik mungkin.',
      s3: 'Menjalankan sistem baru sebatas menggugurkan kewajiban administrasi sambil menunggu evaluasi bulan depan.',
      s2: 'Mengeluhkan kebijakan ketat tersebut bersama rekan kerja lain di jam istirahat karena mengubah kenyamanan kerja lama.',
      s1: 'Tetap bekerja dengan pola santai lama karena merasa hasil kerja selama ini sudah cukup memadai.',
      concept:
        'Adaptabilitas Profesional ASN: Responsif menerima standar kinerja baru yang akuntabel sekaligus menjadi penggerak positif di tim.',
    },
    {
      aspect: 'Anti-Radikalisme & Netralitas Lingkungan Kerja',
      stem: 'Seorang pegawai baru di bawah bimbingan Anda mulai menolak bekerja sama dalam satu tim dengan rekan kerja yang berbeda latar belakang keyakinan serta sering menyisipkan pandangan eksklusif intoleran saat diskusi kantor.',
      s5: 'Melakukan pembinaan persuasif empat mata mengenai kode etik ASN dan nilai Pancasila, menegaskan kewajiban kolaborasi profesional tanpa diskriminasi, serta memantau perubahan perilakunya secara berjenjang.',
      s4: 'Melaporkan perilaku eksklusif pegawai tersebut kepada atasan langsung dan bagian SDM agar diberikan pembinaan kode etik resmi.',
      s3: 'Memindahkan pegawai tersebut ke tugas mandiri yang tidak membutuhkan interaksi tim agar proyek tidak terganggu.',
      s2: 'Membiarkan sikap tersebut selama target pekerjaan teknisnya masih selesai karena menganggap itu urusan keyakinan pribadi.',
      s1: 'Menegur dan mempermalukannya di depan seluruh staf kantor agar menjadi pelajaran bagi semua orang.',
      concept:
        'Deteksi Dini Intoleransi di Birokrasi: Pembinaan dialogis berbasis Kode Etik ASN & nilai inklusivitas kerja sesuai jalur kewenangan.',
    },
  ];

  const tkpSettings = [
    'pada unit pelayanan terpadu satu pintu (PTSP)',
    'di lingkungan kantor sekretariat daerah',
    'saat bertugas di unit pelaksana teknis kementerian',
    'ketika menghadapi lonjakan beban kerja akhir tahun anggaran',
    'dalam pelaksanaan program transformasi layanan publik daerah',
  ];

  const tkpQuestions = [];
  for (let i = 0; i < 45; i++) {
    const tpl = tkpTemplates[i % tkpTemplates.length];
    const settingNote =
      tkpSettings[Math.floor(i / tkpTemplates.length) % tkpSettings.length];

    // Rotasi posisi poin 5, 4, 3, 2, 1 agar tidak tertebak polanya di huruf tertentu
    const rawScored = [
      {
        score: 5,
        text: tpl.s5,
        note: 'Poin 5 (Terbaik): Proaktif, solutif tuntas, empatik, dan tetap patuh SOP/kewenangan ASN.',
      },
      {
        score: 4,
        text: tpl.s4,
        note: 'Poin 4: Konstruktif dan sesuai aturan, namun mendelegasikan/kurang langsung menuntaskan dibanding opsi Poin 5.',
      },
      {
        score: 3,
        text: tpl.s3,
        note: 'Poin 3: Normatif/pasif atau mengambil beban secara kurang efisien jangka panjang.',
      },
      {
        score: 2,
        text: tpl.s2,
        note: 'Poin 2: Berisiko melanggar SOP, kaku konfrontatif, atau sekadar menghindar dari masalah.',
      },
      {
        score: 1,
        text: tpl.s1,
        note: 'Poin 1 (Terendah): Abai tanggung jawab, emosional, atau melanggar integritas dan kode etik ASN.',
      },
    ];

    const shift = (i * 2) % 5;
    const rotated = [0, 1, 2, 3, 4].map((idx) => rawScored[(idx + shift) % 5]);
    const keys = ['A', 'B', 'C', 'D', 'E'];

    const options = keys.map((k, idx) => ({
      key: k,
      text: rotated[idx].text,
      score: rotated[idx].score,
    }));

    const bestOpt = options.find((o) => o.score === 5);
    const optExp = {};
    options.forEach((o, idx) => {
      optExp[o.key] = rotated[idx].note;
    });

    tkpQuestions.push({
      id: `bkn_tkp_${i + 1}`,
      category: 'TKP',
      isFigural: false,
      subtopic: `${tpl.aspect}`,
      text: `Saat Anda bertugas ${settingNote}: ${tpl.stem} Sikap atau tindakan Anda yang paling tepat adalah...`,
      options,
      keyConcept: tpl.concept,
      correctReason: `Opsi ${bestOpt.key} memperoleh bobot tertinggi (Poin 5) pada aspek ${tpl.aspect} karena menggabungkan inisiatif solusi nyata, komunikasi santun, serta kepatuhan penuh terhadap SOP dan kode etik ASN.`,
      optionExplanations: optExp,
    });
  }

  // Total Eksak: 30 TWK (1-30) + 35 TIU (31-65) + 45 TKP (66-110) = 110 SOAL RESMI BKN!
  return [...twkQuestions, ...tiuQuestions, ...tkpQuestions];
}

// ==========================================
// 5. KONFIGURASI SKEMA FORMASI & AMBANG BATAS (PASSING GRADE) RESMI KEPMENPAN-RB
// ==========================================
const BKN_SCHEMES = {
  UMUM: {
    id: 'UMUM',
    name: 'Formasi Umum (Standar Resmi BKN)',
    shortLabel: 'Formasi Umum',
    duration110: 100,
    pgTWK: 65,
    pgTIU: 80,
    pgTKP: 166,
    minTotal: null,
    description:
      '110 Soal • 100 Menit • Ambang Batas Mutlak: TWK ≥ 65, TIU ≥ 80, TKP ≥ 166 (Skor Maksimal 550)',
  },
  CUMLAUDE: {
    id: 'CUMLAUDE',
    name: 'Formasi Cumlaude & Diaspora',
    shortLabel: 'Cumlaude / Diaspora',
    duration110: 100,
    pgTWK: 0,
    pgTIU: 85,
    pgTKP: 0,
    minTotal: 311,
    description:
      '110 Soal • 100 Menit • Ambang Batas Resmi: TIU ≥ 85 dan Nilai Kumulatif SKD ≥ 311',
  },
  DISABILITAS: {
    id: 'DISABILITAS',
    name: 'Formasi Disabilitas / Putra-Putri Papua & Afirmasi',
    shortLabel: 'Disabilitas / Afirmasi',
    duration110: 130, // Mendukung pilihan 100 atau 130 menit khusus disabilitas sensorik netra
    pgTWK: 0,
    pgTIU: 60,
    pgTKP: 0,
    minTotal: 286,
    description:
      '110 Soal • Durasi 100 / 130 Menit (Disabilitas Netra) • TIU ≥ 60 dan Nilai Kumulatif SKD ≥ 286',
  },
};

function evaluatePassingGradeByScheme(pkg, scores, schemeId = 'UMUM') {
  const qs = pkg.questions || [];
  const twkCount = qs.filter((q) => q.category === 'TWK').length;
  const tiuCount = qs.filter((q) => q.category === 'TIU').length;
  const tkpCount = qs.filter((q) => q.category === 'TKP').length;
  const isOfficial110 =
    (twkCount === 30 && tiuCount === 35 && tkpCount === 45) ||
    pkg.lockOfficialBKN;

  const scheme = BKN_SCHEMES[schemeId] || BKN_SCHEMES.UMUM;

  if (isOfficial110) {
    const pg = {
      TWK: scheme.pgTWK,
      TIU: scheme.pgTIU,
      TKP: scheme.pgTKP,
      minTotal: scheme.minTotal,
    };
    const passTWK = scores.twk >= pg.TWK;
    const passTIU = scores.tiu >= pg.TIU;
    const passTKP = scores.tkp >= pg.TKP;
    const passTotal = pg.minTotal ? scores.total >= pg.minTotal : true;
    return {
      isOfficial110: true,
      scheme,
      pg,
      passTWK,
      passTIU,
      passTKP,
      passTotal,
      passedAll: passTWK && passTIU && passTKP && passTotal,
    };
  }

  // Untuk paket ringkas non-110 (proporsional rasio resmi BKN: TWK 43%, TIU 46%, TKP 74%)
  const ratioTIU =
    schemeId === 'CUMLAUDE' ? 0.49 : schemeId === 'DISABILITAS' ? 0.35 : 0.46;
  const pg = {
    TWK: scheme.pgTWK > 0 && twkCount > 0 ? Math.ceil(twkCount * 5 * 0.44) : 0,
    TIU: tiuCount > 0 ? Math.ceil(tiuCount * 5 * ratioTIU) : 0,
    TKP: scheme.pgTKP > 0 && tkpCount > 0 ? Math.ceil(tkpCount * 5 * 0.73) : 0,
    minTotal: scheme.minTotal
      ? Math.ceil(
          (twkCount + tiuCount + tkpCount) * 5 * (scheme.minTotal / 550)
        )
      : null,
  };
  const passTWK = scores.twk >= pg.TWK;
  const passTIU = scores.tiu >= pg.TIU;
  const passTKP = scores.tkp >= pg.TKP;
  const passTotal = pg.minTotal ? scores.total >= pg.minTotal : true;

  return {
    isOfficial110: false,
    scheme,
    pg,
    passTWK,
    passTIU,
    passTKP,
    passTotal,
    passedAll: passTWK && passTIU && passTKP && passTotal,
  };
}

// Bangun Paket Bawaan
const OFFICIAL_110_QUESTIONS = buildOfficial110Questions();

// Paket Cepat 15 Soal Fokus TIU Figural & HOTS (Agar pengguna bisa cepat uji Figural & Submit)
const FAST_FIGURAL_15_QUESTIONS = [
  ...OFFICIAL_110_QUESTIONS.slice(0, 3), // 3 TWK HOTS
  ...OFFICIAL_110_QUESTIONS.slice(30, 32), // 2 TIU Numerik/Logika
  ...TIU_FIGURAL_QUESTIONS.slice(0, 7), // 7 TIU Figural SVG Bergambar!
  ...OFFICIAL_110_QUESTIONS.slice(65, 68), // 3 TKP Skala 1-5
].map((q, idx) => ({ ...q, id: `fast15_q${idx + 1}` }));

const INITIAL_PACKAGES = [
  {
    id: 'pkg-official-110',
    title: 'Simulasi Resmi SKD CAT BKN — 110 Soal Penuh',
    subtitle:
      'Standar Kepmenpan-RB: 30 TWK (1–30), 35 TIU termasuk 10 TIU Figural SVG (31–65), & 45 TKP (66–110)',
    isFree: true,
    lockOfficialBKN: true,
    price: 0,
    originalPrice: 75000,
    durationMinutes: 100,
    badge: 'RESMI 110 SOAL BKN • GRATIS',
    questions: OFFICIAL_110_QUESTIONS,
  },
  {
    id: 'pkg-figural-fast-15',
    title: 'Paket Fokus TIU Figural Bergambar & HOTS Cepat (15 Soal)',
    subtitle:
      '7 Soal TIU Figural Vektor (Rotasi, Matriks 3×3, Analogi, Odd-One-Out) + TWK, TIU & TKP Pilihan',
    isFree: true,
    lockOfficialBKN: false,
    price: 0,
    originalPrice: 39000,
    durationMinutes: 25,
    badge: 'SPESIAL TIU FIGURAL • GRATIS',
    questions: FAST_FIGURAL_15_QUESTIONS,
  },
  {
    id: 'pkg-vip-110-batch2',
    title: 'Try Out Akbar VIP SKD 110 Soal #2 + Tutor AI',
    subtitle:
      'Prediksi Tertinggi FR CAT BKN 2026: 110 Soal Baru + 10 Figural Kompleks & Analisis Kelemahan AI',
    isFree: false,
    lockOfficialBKN: true,
    price: 45000,
    originalPrice: 99000,
    durationMinutes: 100,
    badge: 'VIP 110 SOAL • TERLARIS',
    questions: OFFICIAL_110_QUESTIONS.map((q, idx) => ({
      ...q,
      id: `vip110_q${idx + 1}`,
    })),
  },
];

const INITIAL_COUPONS = [
  {
    code: 'LULUSCPNS',
    discountPercent: 20,
    description: 'Diskon Spesial Pejuang NIP 20%',
  },
  {
    code: 'PEJUANGASN',
    discountPercent: 25,
    description: 'Promo Intensif SKD 110 Soal Hemat 25%',
  },
];

const INITIAL_LEADERBOARD = [
  {
    id: 'lb-1',
    userId: 'u-demo-1',
    userName: 'dr. Nadira Azzahra',
    packageId: 'pkg-official-110',
    schemeId: 'UMUM',
    twk: 115,
    tiu: 155,
    tkp: 198,
    total: 468,
    passed: true,
    durationUsedSec: 5120,
    timestamp: Date.now() - 3600000,
  },
  {
    id: 'lb-2',
    userId: 'u-demo-2',
    userName: 'Rizky Pratama, S.Kom',
    packageId: 'pkg-official-110',
    schemeId: 'CUMLAUDE',
    twk: 100,
    tiu: 145,
    tkp: 191,
    total: 436,
    passed: true,
    durationUsedSec: 5340,
    timestamp: Date.now() - 7200000,
  },
  {
    id: 'lb-3',
    userId: 'u-demo-3',
    userName: 'Bagas Saputra, S.E.',
    packageId: 'pkg-official-110',
    schemeId: 'UMUM',
    twk: 60,
    tiu: 130,
    tkp: 184,
    total: 374,
    passed: false,
    durationUsedSec: 5810,
    timestamp: Date.now() - 10800000,
  },
];

// ==========================================
// 6. KOMPONEN RENDERER VISUAL / SVG SOAL & OPSI + LIGHTBOX ZOOM
// ==========================================
function QuestionVisualRenderer({
  svgString,
  imageUrl,
  label = 'Gambar Soal',
  onZoom,
  sizeClass = 'max-h-48',
}) {
  if (!svgString && !imageUrl) return null;

  return (
    <div className="relative group inline-flex flex-col items-center justify-center w-full">
      <div
        onClick={(e) => {
          if (onZoom) {
            e.stopPropagation();
            onZoom({ svgString, imageUrl, label });
          }
        }}
        className={`w-full flex items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-2.5 overflow-hidden ${
          onZoom ? 'cursor-zoom-in hover:border-blue-400 transition' : ''
        }`}
      >
        {svgString ? (
          <div
            className={`w-full flex items-center justify-center ${sizeClass} [&>svg]:max-h-full [&>svg]:w-auto`}
            dangerouslySetInnerHTML={{ __html: svgString }}
          />
        ) : (
          <img
            src={imageUrl}
            alt={label}
            className={`object-contain ${sizeClass} mx-auto rounded`}
          />
        )}
      </div>

      {onZoom && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoom({ svgString, imageUrl, label });
          }}
          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800"
        >
          <ZoomIn className="w-3.5 h-3.5" /> Perbesar / Zoom Gambar
        </button>
      )}
    </div>
  );
}

// ==========================================
// 7. HELPER EVALUASI KUNCI & KARTU KOREKSI KONTRAS (DENGAN DUKUNGAN GAMBAR FIGURAL)
// ==========================================
function isQuestionFigural(q) {
  if (!q) return false;
  return Boolean(
    q.isFigural ||
      q.questionSvg ||
      q.questionImage ||
      (q.options || []).some((o) => o.svg || o.image)
  );
}

function evaluateQuestionResult(question, chosenKey) {
  const options = question.options || [];
  const maxScore = Math.max(...options.map((o) => Number(o.score || 0)), 5);
  const bestOption =
    options.find((o) => Number(o.score || 0) === maxScore) || options[0];
  const chosenOption = options.find((o) => o.key === chosenKey) || null;
  const earnedScore = chosenOption ? Number(chosenOption.score || 0) : 0;

  const isUnanswered = !chosenKey || !chosenOption;
  const isPerfect = !isUnanswered && earnedScore === maxScore;
  const isPartialTKP =
    !isUnanswered &&
    question.category === 'TKP' &&
    earnedScore > 0 &&
    earnedScore < maxScore;
  const isWrong = !isUnanswered && !isPerfect;

  const fallbackReason =
    question.correctReason ||
    question.explanation ||
    `Opsi ${bestOption?.key} memiliki bobot nilai tertinggi (${maxScore} poin) sesuai indikator resmi kisi-kisi SKD BKN.`;

  const chosenOptionReason = chosenKey
    ? question.optionExplanations?.[chosenKey] ||
      (isPerfect
        ? 'Pilihan Anda sudah tepat dan memenuhi indikator penilaian tertinggi.'
        : question.category === 'TKP'
        ? `Opsi ${chosenKey} memperoleh ${earnedScore} poin (belum mencapai skor maksimal 5 poin) karena tindakannya kurang tuntas dibanding opsi ${bestOption?.key}.`
        : `Opsi ${chosenKey} merupakan pengecoh yang tidak memenuhi aturan pola/konsep utama soal ini.`)
    : 'Anda belum memilih jawaban pada nomor ini (skor 0).';

  return {
    maxScore,
    bestOption,
    chosenOption,
    earnedScore,
    isUnanswered,
    isPerfect,
    isPartialTKP,
    isWrong,
    correctReason: fallbackReason,
    keyConcept:
      question.keyConcept ||
      `Kisi-kisi Resmi ${question.category} — ${
        question.subtopic || 'Standar CAT BKN'
      }`,
    chosenOptionReason,
  };
}

function AnswerCorrectionDetailCard({ question, chosenKey, onZoom }) {
  const ev = evaluateQuestionResult(question, chosenKey);

  return (
    <div className="space-y-4">
      {/* 1. Banner Status & Sanding Perbandingan Pilihan Salah vs Kunci Benar (Termasuk SVG Figural!) */}
      {ev.isPerfect ? (
        <div className="rounded-xl bg-emerald-50 border-2 border-emerald-400 p-4 flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="font-extrabold text-emerald-900 text-sm sm:text-base">
              Jawaban Anda Tepat! (Opsi {chosenKey} • +{ev.earnedScore} Poin)
            </div>
            <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
              Pilihan Anda adalah kunci jawaban terbaik dengan skor maksimal.
              Pelajari alasan dan konsep kunci di bawah untuk memperkuat
              kecepatan analisis Anda.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/70 overflow-hidden shadow-sm">
          <div className="bg-rose-600 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm">
              <XCircle className="w-5 h-5 shrink-0" />
              <span>
                {ev.isUnanswered
                  ? 'Soal Tidak Dijawab (Kosong • 0 Poin)'
                  : ev.isPartialTKP
                  ? `Jawaban Anda Belum Maksimal (Poin ${ev.earnedScore} dari 5)`
                  : 'Jawaban Anda Salah (0 Poin) — Berikut Koreksi Jawaban yang Benar'}
              </span>
            </div>
            <span className="text-[11px] bg-white/20 px-2.5 py-0.5 rounded-full font-semibold">
              Koreksi Otomatis CAT BKN
            </span>
          </div>

          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Kotak Merah: Pilihan Peserta */}
            <div className="bg-white rounded-xl p-3.5 border-2 border-rose-300 space-y-2 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Pilihan Anda
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[11px]">
                    +{ev.earnedScore} Poin
                  </span>
                </div>

                {ev.isUnanswered ? (
                  <div className="text-sm font-bold text-slate-500 italic py-2">
                    Tidak memilih opsi jawaban
                  </div>
                ) : (
                  <>
                    {(ev.chosenOption?.svg || ev.chosenOption?.image) && (
                      <div className="w-28 mx-auto">
                        <QuestionVisualRenderer
                          svgString={ev.chosenOption.svg}
                          imageUrl={ev.chosenOption.image}
                          label={`Pilihan Anda — Opsi ${ev.chosenOption.key}`}
                          onZoom={onZoom}
                          sizeClass="h-24"
                        />
                      </div>
                    )}
                    <div className="text-xs sm:text-sm font-semibold text-slate-900">
                      <span className="inline-block px-2 py-0.5 rounded bg-rose-600 text-white font-bold mr-1.5">
                        {ev.chosenOption?.key}
                      </span>
                      {ev.chosenOption?.text}
                    </div>
                  </>
                )}
              </div>

              <div className="pt-2 border-t border-rose-100 text-xs text-rose-800 leading-relaxed">
                <strong>Kenapa Kurang Tepat:</strong> {ev.chosenOptionReason}
              </div>
            </div>

            {/* Kotak Hijau: Seharusnya Jawaban yang Benar */}
            <div className="bg-emerald-50 rounded-xl p-3.5 border-2 border-emerald-500 space-y-2 shadow-sm flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Seharusnya Jawaban
                    yang Benar
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[11px]">
                    +{ev.maxScore} Poin (Maksimal)
                  </span>
                </div>

                {(ev.bestOption?.svg || ev.bestOption?.image) && (
                  <div className="w-28 mx-auto">
                    <QuestionVisualRenderer
                      svgString={ev.bestOption.svg}
                      imageUrl={ev.bestOption.image}
                      label={`Kunci Benar — Opsi ${ev.bestOption.key}`}
                      onZoom={onZoom}
                      sizeClass="h-24"
                    />
                  </div>
                )}

                <div className="text-xs sm:text-sm font-bold text-emerald-950">
                  <span className="inline-block px-2 py-0.5 rounded bg-emerald-600 text-white font-extrabold mr-1.5">
                    {ev.bestOption?.key}
                  </span>
                  {ev.bestOption?.text}
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-200 text-xs text-emerald-900 font-medium">
                ✓ Kunci resmi dengan bobot nilai tertinggi pada kisi-kisi{' '}
                {question.category}.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Panel Alasan Mengapa Jawaban [Huruf] Benar */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-2 border-emerald-300 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
              {ev.bestOption?.key}
            </div>
            <div>
              <h4 className="font-extrabold text-emerald-950 text-sm sm:text-base">
                Alasan Mengapa Jawaban {ev.bestOption?.key} Benar
              </h4>
              <p className="text-[11px] text-emerald-700 font-medium">
                Penjelasan Konsep, Dasar Pola/Logika & Bedah Pengecoh A–E
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
            Kunci Jawaban: Opsi {ev.bestOption?.key}
          </span>
        </div>

        {/* Konsep Kunci & Trik Cepat */}
        <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-3.5 flex items-start gap-2.5">
          <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
            <span className="font-extrabold uppercase tracking-wide text-[11px] block text-amber-800 mb-0.5">
              Konsep Kunci & Trik Cepat:
            </span>
            {ev.keyConcept}
          </div>
        </div>

        {/* Alasan Mendalam */}
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
            <BookMarked className="w-4 h-4 text-emerald-700" />
            Penjelasan Mendalam Mengapa Opsi {ev.bestOption?.key} Paling Tepat:
          </div>
          <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line bg-white p-4 rounded-xl border border-emerald-200">
            {ev.correctReason}
          </div>
        </div>

        {/* Bedah Alasan Masing-Masing Opsi A - E */}
        {question.optionExplanations &&
          Object.keys(question.optionExplanations).length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-blue-600" />
                Bedah Alasan Masing-Masing Opsi A–E:
              </div>
              <div className="grid grid-cols-1 gap-2">
                {question.options.map((opt) => {
                  const isBest = opt.key === ev.bestOption?.key;
                  const isUserWrongPick = opt.key === chosenKey && !isBest;
                  const reasonText =
                    question.optionExplanations?.[opt.key] ||
                    (isBest
                      ? 'Kunci jawaban dengan skor tertinggi.'
                      : 'Opsi pengecoh / kurang tepat.');

                  return (
                    <div
                      key={opt.key}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                        isBest
                          ? 'bg-emerald-100/70 border-emerald-400 text-emerald-950 font-medium'
                          : isUserWrongPick
                          ? 'bg-rose-100/70 border-rose-400 text-rose-950 font-medium'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <span
                        className={`px-2 py-0.5 rounded font-extrabold shrink-0 ${
                          isBest
                            ? 'bg-emerald-600 text-white'
                            : isUserWrongPick
                            ? 'bg-rose-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <div className="flex-1">
                        {isUserWrongPick && (
                          <span className="inline-block mr-1.5 px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold">
                            PILIHAN ANDA
                          </span>
                        )}
                        {isBest && (
                          <span className="inline-block mr-1.5 px-1.5 py-0.5 bg-emerald-700 text-white rounded text-[10px] font-bold">
                            KUNCI BENAR
                          </span>
                        )}
                        <span>{reasonText}</span>
                      </div>
                      {question.category === 'TKP' && (
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-white/80 border border-slate-300 shrink-0">
                          Poin {opt.score}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
      </div>
    </div>
  );
}

// ==========================================
// 8. KOMPONEN UTAMA APLIKASI
// ==========================================
export default function App() {
  const STORAGE_KEYS = {
    PROFILE: 'garuda_asn_profile_v3',
    CUSTOM_PACKAGES: 'garuda_asn_packages_v3',
    COUPONS: 'garuda_asn_coupons_v3',
    LEADERBOARD: 'garuda_asn_lb_v3',
    TRANSACTIONS: 'garuda_asn_tx_v3',
    ACTIVE_EXAM: 'garuda_asn_active_exam_v3',
    LAST_RESULT: 'garuda_asn_last_result_v3',
  };

  // --- Profile ---
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      uid: 'USER-' + Math.floor(1000 + Math.random() * 9000),
      displayName: 'Pejuang NIP 2026',
      referralCode: 'ASN2026',
      commissionBalance: 35000,
      referralCount: 3,
      unlockedPackages: ['pkg-official-110', 'pkg-figural-fast-15'],
    };
  });

  // --- Packages ---
  const [packages, setPackages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_PACKAGES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_PACKAGES;
  });

  const [coupons, setCoupons] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COUPONS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_COUPONS;
  });

  const [leaderboard, setLeaderboard] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_LEADERBOARD;
  });

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  const [lastResult, setLastResult] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LAST_RESULT);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return null;
  });

  // Safe localStorage Sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    } catch (e) {}
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOM_PACKAGES,
        JSON.stringify(packages)
      );
    } catch (e) {}
  }, [packages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(coupons));
    } catch (e) {}
  }, [coupons]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.LEADERBOARD,
        JSON.stringify(leaderboard)
      );
    } catch (e) {}
  }, [leaderboard]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.TRANSACTIONS,
        JSON.stringify(transactions)
      );
    } catch (e) {}
  }, [transactions]);

  // --- Navigation & Global UI State ---
  const [role, setRole] = useState('peserta');
  const [activeView, setActiveView] = useState('catalog');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
const [showAdminLogin, setShowAdminLogin] = useState(false);
const [adminPinInput, setAdminPinInput] = useState('');
const [logoClickCount, setLogoClickCount] = useState(0);

// Mengambil PIN dari Vercel Environment Variable, atau default '202699' saat uji coba
const SECRET_ADMIN_PIN = import.meta.env?.VITE_ADMIN_PIN || '202699';

// Buka pop-up PIN otomatis jika mengakses URL rahasia ?admin=1
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get('admin') === '1') {
    setShowAdminLogin(true);
  }
}, []);

  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState('');
  const [zoomModal, setZoomModal] = useState(null); // { svgString, imageUrl, label }

  // --- Pilihan Skema Formasi BKN Sebelum Ujian ---
  const [selectedSchemeId, setSelectedSchemeId] = useState('UMUM'); // 'UMUM' | 'CUMLAUDE' | 'DISABILITAS'
  const [disabilityExtraTime, setDisabilityExtraTime] = useState(true); // 130 menit vs 100 menit

  // --- Toast ---
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  };

  // --- Exam & Practice State ---
  const [examMode, setExamMode] = useState('cat'); // 'cat' | 'practice'
  const [activeExamPkg, setActiveExamPkg] = useState(null);
  const [activeExamScheme, setActiveExamScheme] = useState('UMUM');
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [navSectionTab, setNavSectionTab] = useState('ALL'); // 'ALL' | 'TWK' | 'TIU' | 'FIGURAL' | 'TKP'
  const [answers, setAnswers] = useState({});
  const [doubtful, setDoubtful] = useState({});
  const [checkedQuestions, setCheckedQuestions] = useState({});
  const [instantCheckPractice, setInstantCheckPractice] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);
  const [examStartedAt, setExamStartedAt] = useState(null);
  const [confirmFinishModal, setConfirmFinishModal] = useState(false);
  const [restoredBanner, setRestoredBanner] = useState(false);

  // --- Review & Tutor AI State ---
  const [reviewStatusFilter, setReviewStatusFilter] = useState('ALL');
  const [reviewCatFilter, setReviewCatFilter] = useState('ALL'); // 'ALL' | 'TWK' | 'TIU' | 'FIGURAL' | 'TKP'
  const [selectedReviewQId, setSelectedReviewQId] = useState(null);
  const [tutorChats, setTutorChats] = useState({});
  const [tutorInput, setTutorInput] = useState('');
  const [isTutorThinking, setIsTutorThinking] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [isAnalyzingAI, setIsAnalyzingAI] = useState(false);

  // --- Checkout QRIS ---
  const [checkoutPkg, setCheckoutPkg] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [qrisCountdown, setQrisCountdown] = useState(900);

  // --- Leaderboard Filter ---
  const [selectedLbPkgId, setSelectedLbPkgId] = useState('pkg-official-110');

  // ==========================================
  // 9. ANTI-REFRESH SESSION RECOVERY (HEMAT KUOTA STORAGE UNTUK 110 SOAL)
  // ==========================================
  const saveLightweightActiveExam = (payload) => {
    try {
      // Simpan packageId saja (atau paket penuh jika custom kecil) agar 110 soal SVG tidak melebihi batas kuota localStorage
      const slim = {
        pkgId: payload.pkg?.id,
        examMode: payload.examMode,
        schemeId: payload.schemeId,
        answers: payload.answers,
        doubtful: payload.doubtful,
        checkedQuestions: payload.checkedQuestions,
        currentQIndex: payload.currentQIndex,
        remainingSec: payload.remainingSec,
        examStartedAt: payload.examStartedAt,
      };
      localStorage.setItem(STORAGE_KEYS.ACTIVE_EXAM, JSON.stringify(slim));
    } catch (e) {}
  };

  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(STORAGE_KEYS.ACTIVE_EXAM);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        const foundPkg = packages.find((p) => p.id === saved.pkgId);
        if (foundPkg && saved.remainingSec > 0) {
          setActiveExamPkg(foundPkg);
          setExamMode(saved.examMode || 'cat');
          setActiveExamScheme(saved.schemeId || 'UMUM');
          setAnswers(saved.answers || {});
          setDoubtful(saved.doubtful || {});
          setCheckedQuestions(saved.checkedQuestions || {});
          setCurrentQIndex(saved.currentQIndex || 0);
          setRemainingSec(saved.remainingSec);
          setExamStartedAt(saved.examStartedAt || Date.now());
          setActiveView('exam');
          setRestoredBanner(true);
        } else {
          localStorage.removeItem(STORAGE_KEYS.ACTIVE_EXAM);
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (activeView !== 'exam' || !activeExamPkg) return;

    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        const next = prev - 1;
        saveLightweightActiveExam({
          pkg: activeExamPkg,
          examMode,
          schemeId: activeExamScheme,
          answers,
          doubtful,
          checkedQuestions,
          currentQIndex,
          remainingSec: Math.max(0, next),
          examStartedAt,
        });

        if (next <= 0) {
          clearInterval(timer);
          handleSubmitExam(true);
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    activeView,
    activeExamPkg,
    examMode,
    activeExamScheme,
    answers,
    doubtful,
    checkedQuestions,
    currentQIndex,
    examStartedAt,
  ]);

  const persistExamImmediate = (
    nextAnswers,
    nextDoubtful,
    nextChecked,
    nextIndex
  ) => {
    if (!activeExamPkg) return;
    saveLightweightActiveExam({
      pkg: activeExamPkg,
      examMode,
      schemeId: activeExamScheme,
      answers: nextAnswers,
      doubtful: nextDoubtful,
      checkedQuestions: nextChecked,
      currentQIndex: nextIndex,
      remainingSec,
      examStartedAt,
    });
  };

  // ==========================================
  // 10. MULAI UJIAN / LATIHAN & SUBMIT SKOR STANDAR BKN
  // ==========================================
  const getEffectiveDurationMinutes = (pkg, schemeId) => {
    const is110 = pkg.questions?.length === 110 || pkg.lockOfficialBKN;
    if (is110 && schemeId === 'DISABILITAS' && disabilityExtraTime) {
      return 130; // Standar resmi BKN khusus Tunanetra / Disabilitas Sensorik
    }
    if (is110) return pkg.durationMinutes || 100;
    return pkg.durationMinutes || 30;
  };

  const startSession = (pkg, mode = 'cat') => {
    const durMin = getEffectiveDurationMinutes(pkg, selectedSchemeId);
    const totalSeconds = durMin * 60;

    setExamMode(mode);
    setActiveExamPkg(pkg);
    setActiveExamScheme(selectedSchemeId);
    setCurrentQIndex(0);
    setNavSectionTab('ALL');
    setAnswers({});
    setDoubtful({});
    setCheckedQuestions({});
    setRemainingSec(totalSeconds);
    setExamStartedAt(Date.now());
    setRestoredBanner(false);
    setAiAnalysis('');
    setActiveView('exam');

    saveLightweightActiveExam({
      pkg,
      examMode: mode,
      schemeId: selectedSchemeId,
      answers: {},
      doubtful: {},
      checkedQuestions: {},
      currentQIndex: 0,
      remainingSec: totalSeconds,
      examStartedAt: Date.now(),
    });
  };

  const selectOption = (qId, optKey) => {
    if (examMode === 'practice' && checkedQuestions[qId]) return;

    const nextAnswers = { ...answers, [qId]: optKey };
    const nextChecked =
      examMode === 'practice' && instantCheckPractice
        ? { ...checkedQuestions, [qId]: true }
        : checkedQuestions;

    setAnswers(nextAnswers);
    if (examMode === 'practice' && instantCheckPractice) {
      setCheckedQuestions(nextChecked);
    }
    persistExamImmediate(nextAnswers, doubtful, nextChecked, currentQIndex);
  };

  const handleCheckAnswerNow = (qId) => {
    if (!answers[qId]) {
      showToast(
        'Pilih salah satu opsi A - E terlebih dahulu sebelum memeriksa!',
        'error'
      );
      return;
    }
    const nextChecked = { ...checkedQuestions, [qId]: true };
    setCheckedQuestions(nextChecked);
    persistExamImmediate(answers, doubtful, nextChecked, currentQIndex);
  };

  const handleResetQuestionPractice = (qId) => {
    const nextAnswers = { ...answers };
    delete nextAnswers[qId];
    const nextChecked = { ...checkedQuestions };
    delete nextChecked[qId];
    setAnswers(nextAnswers);
    setCheckedQuestions(nextChecked);
    persistExamImmediate(nextAnswers, doubtful, nextChecked, currentQIndex);
  };

  const toggleDoubtful = (qId) => {
    const nextDoubtful = { ...doubtful, [qId]: !doubtful[qId] };
    setDoubtful(nextDoubtful);
    persistExamImmediate(
      answers,
      nextDoubtful,
      checkedQuestions,
      currentQIndex
    );
  };

  const handleSubmitExam = (autoByTimeout = false) => {
    if (!activeExamPkg) return;
    setConfirmFinishModal(false);

    const qs = activeExamPkg.questions || [];
    let twkScore = 0,
      tiuScore = 0,
      tkpScore = 0;
    let twkMax = 0,
      tiuMax = 0,
      tkpMax = 0;
    let figuralCorrect = 0,
      figuralTotal = 0;
    let correctCount = 0,
      wrongCount = 0,
      emptyCount = 0;
    const wrongDetails = [];

    qs.forEach((q, idx) => {
      const ev = evaluateQuestionResult(q, answers[q.id]);
      const isFig = isQuestionFigural(q);
      if (isFig) {
        figuralTotal++;
        if (ev.isPerfect) figuralCorrect++;
      }

      if (ev.isUnanswered) {
        emptyCount++;
        if (wrongDetails.length < 25) {
          wrongDetails.push(
            `No.${idx + 1} [${q.category}${isFig ? ' Figural' : ''} - ${
              q.subtopic
            }]: Kosong (Kunci ${ev.bestOption?.key})`
          );
        }
      } else if (ev.isPerfect) {
        correctCount++;
      } else {
        wrongCount++;
        if (wrongDetails.length < 25) {
          wrongDetails.push(
            `No.${idx + 1} [${q.category}${isFig ? ' Figural' : ''} - ${
              q.subtopic
            }]: Dijawab ${answers[q.id]} (Kunci ${ev.bestOption?.key})`
          );
        }
      }

      if (q.category === 'TWK') {
        twkScore += ev.earnedScore;
        twkMax += 5;
      } else if (q.category === 'TIU') {
        tiuScore += ev.earnedScore;
        tiuMax += 5;
      } else if (q.category === 'TKP') {
        tkpScore += ev.earnedScore;
        tkpMax += 5;
      }
    });

    const totalScore = twkScore + tiuScore + tkpScore;
    const totalMax = twkMax + tiuMax + tkpMax;
    const evalScheme = evaluatePassingGradeByScheme(
      activeExamPkg,
      { twk: twkScore, tiu: tiuScore, tkp: tkpScore, total: totalScore },
      activeExamScheme
    );

    const effDurationSec =
      getEffectiveDurationMinutes(activeExamPkg, activeExamScheme) * 60;
    const durationUsedSec = Math.max(10, effDurationSec - remainingSec);

    const resultObj = {
      packageId: activeExamPkg.id,
      packageTitle: activeExamPkg.title,
      schemeId: activeExamScheme,
      schemeName: evalScheme.scheme.name,
      isOfficial110: evalScheme.isOfficial110,
      modeUsed: examMode,
      answersSnapshot: { ...answers },
      twk: twkScore,
      tiu: tiuScore,
      tkp: tkpScore,
      twkMax,
      tiuMax,
      tkpMax,
      total: totalScore,
      totalMax,
      figuralCorrect,
      figuralTotal,
      pg: evalScheme.pg,
      passTWK: evalScheme.passTWK,
      passTIU: evalScheme.passTIU,
      passTKP: evalScheme.passTKP,
      passTotal: evalScheme.passTotal,
      passed: evalScheme.passedAll,
      correctCount,
      wrongCount,
      emptyCount,
      wrongDetails,
      durationUsedSec,
      timestamp: Date.now(),
    };

    try {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_EXAM);
      localStorage.setItem(STORAGE_KEYS.LAST_RESULT, JSON.stringify(resultObj));
    } catch (e) {}

    setLastResult(resultObj);
    setSelectedLbPkgId(activeExamPkg.id);
    setReviewStatusFilter('ALL');
    setReviewCatFilter('ALL');
    setSelectedReviewQId(qs[0]?.id || null);
    setActiveView('result');

    setLeaderboard((prev) => [
      ...prev,
      {
        id: 'lb-' + Date.now(),
        userId: profile.uid,
        userName: profile.displayName,
        packageId: activeExamPkg.id,
        schemeId: activeExamScheme,
        twk: twkScore,
        tiu: tiuScore,
        tkp: tkpScore,
        total: totalScore,
        passed: evalScheme.passedAll,
        durationUsedSec,
        timestamp: Date.now(),
      },
    ]);

    if (autoByTimeout) {
      showToast(
        'Waktu habis! Jawaban otomatis dikumpulkan dan dievaluasi.',
        'error'
      );
    } else {
      showToast('Evaluasi Skor Passing Grade BKN & Koreksi Jawaban selesai!');
    }
  };

  // Resolve Questions of Last Result safely
  const reviewSourcePackage = useMemo(() => {
    if (!lastResult) return null;
    if (lastResult.pkgSnapshot?.questions) return lastResult.pkgSnapshot;
    return packages.find((p) => p.id === lastResult.packageId) || packages[0];
  }, [lastResult, packages]);

  // ==========================================
  // 11. CHECKOUT QRIS, KUPON & TUTOR AI
  // ==========================================
  useEffect(() => {
    if (!checkoutPkg) return;
    setQrisCountdown(900);
    const t = setInterval(
      () => setQrisCountdown((p) => (p > 0 ? p - 1 : 0)),
      1000
    );
    return () => clearInterval(t);
  }, [checkoutPkg]);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    const foundPromo = coupons.find((c) => c.code.toUpperCase() === code);
    if (foundPromo) {
      setAppliedDiscount({
        code: foundPromo.code,
        percent: foundPromo.discountPercent,
        isReferral: false,
        description: foundPromo.description,
      });
      showToast(
        `Kupon ${foundPromo.code} aktif! Diskon ${foundPromo.discountPercent}%`
      );
      return;
    }

    if (code === profile.referralCode) {
      showToast(
        'Tidak dapat menggunakan kode referral milik sendiri.',
        'error'
      );
      return;
    }

    if (
      code === 'TEMANASN' ||
      code.startsWith('ASN') ||
      code.startsWith('NIP')
    ) {
      setAppliedDiscount({
        code,
        percent: 15,
        isReferral: true,
        description: 'Diskon Kode Referral Teman (15%)',
      });
      showToast(`Kode Referral ${code} aktif! Hemat 15%`);
      return;
    }

    showToast(
      'Kode kupon tidak ditemukan. Coba LULUSCPNS atau TEMANASN.',
      'error'
    );
  };

  const finalCheckoutPrice = useMemo(() => {
    if (!checkoutPkg) return 0;
    if (!appliedDiscount) return checkoutPkg.price;
    return Math.max(
      0,
      checkoutPkg.price -
        Math.round((checkoutPkg.price * appliedDiscount.percent) / 100)
    );
  }, [checkoutPkg, appliedDiscount]);

  const handleSimulatePaymentSuccess = () => {
    if (!checkoutPkg) return;
    setProfile((prev) => ({
      ...prev,
      unlockedPackages: Array.from(
        new Set([...(prev.unlockedPackages || []), checkoutPkg.id])
      ),
    }));

    setTransactions((prev) => [
      {
        id: 'TRX-' + Date.now(),
        buyerName: profile.displayName,
        packageId: checkoutPkg.id,
        packageTitle: checkoutPkg.title,
        amountPaid: finalCheckoutPrice,
        couponUsed: appliedDiscount ? appliedDiscount.code : '-',
        method: 'QRIS Instan',
        status: 'LUNAS',
        timestamp: Date.now(),
      },
      ...prev,
    ]);

    showToast(`Pembayaran Lunas! Paket "${checkoutPkg.title}" kini terbuka.`);
    setCheckoutPkg(null);
    setCouponInput('');
    setAppliedDiscount(null);
  };

  const handleAskTutorAI = async (question, customPrompt = null) => {
    const userQuestion = (customPrompt ?? tutorInput).trim();
    if (!userQuestion || !question) return;

    const prevThread = tutorChats[question.id] || [];
    setTutorChats({
      ...tutorChats,
      [question.id]: [...prevThread, { role: 'user', text: userQuestion }],
    });
    if (!customPrompt) setTutorInput('');
    setIsTutorThinking(true);

    try {
      const userPickKey =
        lastResult?.answersSnapshot?.[question.id] || 'Tidak dijawab';
      const ev = evaluateQuestionResult(
        question,
        userPickKey === 'Tidak dijawab' ? null : userPickKey
      );
      const isFig = isQuestionFigural(question);
      const optsFormatted = question.options
        .map(
          (o) =>
            `${o.key}. ${o.text || 'Opsi Visual SVG'} (Bobot Poin: ${o.score})`
        )
        .join('\n');

      const sys =
        'Anda adalah Mentor Utama CAT SKD CPNS Indonesia (spesialis TWK HOTS, TIU Numerik & TIU Figural Bergambar, serta TKP BKN). Jelaskan dengan bahasa yang ramah, tajam membedah alasan kunci jawaban benar dan mengapa pilihan peserta salah, serta berikan trik 10 detik.';
      const prompt = `Soal ${question.category}${
        isFig ? ' [TIU FIGURAL BERGAMBAR]' : ''
      } (${question.subtopic}):
"${question.text}"

Deskripsi Opsi A-E:
${optsFormatted}

Pilihan Peserta: ${userPickKey} (${
        ev.isPerfect ? 'Sudah Benar' : 'Salah / Belum Maksimal'
      })
Kunci Jawaban Benar: Opsi ${ev.bestOption?.key} (${ev.bestOption?.text})
Konsep Kunci: ${ev.keyConcept}
Alasan Resmi: ${ev.correctReason}

Pertanyaan Peserta: "${userQuestion}"`;

      const reply = await callGeminiAPI(prompt, sys);
      setTutorChats((prev) => ({
        ...prev,
        [question.id]: [
          ...(prev[question.id] || []),
          { role: 'ai', text: reply },
        ],
      }));
    } catch (err) {
      setTutorChats((prev) => ({
        ...prev,
        [question.id]: [
          ...(prev[question.id] || []),
          {
            role: 'ai',
            text: 'Maaf, koneksi ke Tutor AI sedang sibuk. Silakan klik kirim ulang.',
          },
        ],
      }));
    } finally {
      setIsTutorThinking(false);
    }
  };

  const handleRunAIWeaknessAnalysis = async () => {
    if (!lastResult) return;
    setIsAnalyzingAI(true);
    try {
      const sys =
        'Anda adalah Konsultan Kelulusan SKD CPNS BKN. Susun diagnosis terstruktur, suportif, dan praktis dalam Bahasa Indonesia.';
      const prompt = `Analisis hasil Try Out SKD CAT peserta berikut:
- Paket: ${lastResult.packageTitle}
- Skema Formasi: ${lastResult.schemeName}
- Skor TWK: ${lastResult.twk}/${lastResult.twkMax} (PG: ${
        lastResult.pg.TWK
      }) -> ${lastResult.passTWK ? 'MEMENUHI' : 'BELUM MEMENUHI'}
- Skor TIU: ${lastResult.tiu}/${lastResult.tiuMax} (PG: ${
        lastResult.pg.TIU
      }) -> ${lastResult.passTIU ? 'MEMENUHI' : 'BELUM MEMENUHI'}
- Akurasi Khusus TIU Figural Bergambar: ${lastResult.figuralCorrect}/${
        lastResult.figuralTotal
      } benar
- Skor TKP: ${lastResult.tkp}/${lastResult.tkpMax} (PG: ${
        lastResult.pg.TKP
      }) -> ${lastResult.passTKP ? 'MEMENUHI' : 'BELUM MEMENUHI'}
- Total Skor SKD: ${lastResult.total}/${lastResult.totalMax} ${
        lastResult.pg.minTotal
          ? `(Syarat Kumulatif Minimal: ${lastResult.pg.minTotal})`
          : ''
      }
- Sampel Nomor yang Salah/Kosong:
${
  lastResult.wrongDetails.length > 0
    ? lastResult.wrongDetails.slice(0, 15).join('\n')
    : 'Tidak ada kesalahan!'
}

Berikan:
1. Diagnosis kelemahan utama (termasuk evaluasi penguasaan soal TIU Figural bergambar & manajemen waktu 100 menit).
2. Rencana latihan terfokus 5 hari ke depan agar aman melampaui Passing Grade Formasi ${
        lastResult.schemeName
      }.
3. Strategi urutan pengerjaan 110 soal saat hari-H ujian CAT BKN.`;

      const text = await callGeminiAPI(prompt, sys);
      setAiAnalysis(text);
    } catch (e) {
      showToast('Gagal memanggil AI Analisis. Silakan coba lagi.', 'error');
    } finally {
      setIsAnalyzingAI(false);
    }
  };

  // ==========================================
  // 12. FILTER PEMBAHASAN & LEADERBOARD
  // ==========================================
  const reviewFilteredQuestions = useMemo(() => {
    if (!lastResult || !reviewSourcePackage) return [];
    const allQs = reviewSourcePackage.questions || [];
    return allQs
      .map((q, originalIdx) => {
        const chosenKey = lastResult.answersSnapshot?.[q.id];
        const ev = evaluateQuestionResult(q, chosenKey);
        const isFig = isQuestionFigural(q);
        return { ...q, isFig, originalIdx, chosenKey, ev };
      })
      .filter((item) => {
        if (reviewCatFilter === 'FIGURAL' && !item.isFig) return false;
        if (
          ['TWK', 'TIU', 'TKP'].includes(reviewCatFilter) &&
          item.category !== reviewCatFilter
        )
          return false;

        if (reviewStatusFilter === 'WRONG')
          return item.ev.isWrong || item.ev.isUnanswered;
        if (reviewStatusFilter === 'CORRECT') return item.ev.isPerfect;
        if (reviewStatusFilter === 'EMPTY') return item.ev.isUnanswered;
        return true;
      });
  }, [lastResult, reviewSourcePackage, reviewStatusFilter, reviewCatFilter]);

  useEffect(() => {
    if (activeView === 'review' && reviewFilteredQuestions.length > 0) {
      if (!reviewFilteredQuestions.some((q) => q.id === selectedReviewQId)) {
        setSelectedReviewQId(reviewFilteredQuestions[0].id);
      }
    }
  }, [activeView, reviewFilteredQuestions, selectedReviewQId]);

  const sortedLeaderboard = useMemo(() => {
    const list = leaderboard.filter(
      (item) => item.packageId === selectedLbPkgId
    );
    return [...list].sort((a, b) => {
      if (a.passed !== b.passed) return a.passed ? -1 : 1;
      if (b.total !== a.total) return b.total - a.total;
      if (b.tkp !== a.tkp) return b.tkp - a.tkp;
      if (b.tiu !== a.tiu) return b.tiu - a.tiu;
      if (b.twk !== a.twk) return b.twk - a.twk;
      return (a.durationUsedSec || 99999) - (b.durationUsedSec || 99999);
    });
  }, [leaderboard, selectedLbPkgId]);

  const formatTimeHMS = (sec) => {
    const safe = Math.max(0, sec);
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(
        2,
        '0'
      )}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatRupiah = (num) => 'Rp' + Number(num || 0).toLocaleString('id-ID');

  const copyText = (txt, label = 'Teks') => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(txt)
        .then(() => showToast(`${label} berhasil disalin!`));
    } else {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(`${label} berhasil disalin!`);
    }
  };

  // ==========================================
  // 13. RENDER UI APLIKASI
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md">
          <div
            className={`px-4 py-3 rounded-xl shadow-xl border flex items-center gap-3 text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-700'
                : 'bg-emerald-600 text-white border-emerald-700'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX ZOOM GAMBAR / SVG FIGURAL */}
      {zoomModal && (
        <div
          onClick={() => setZoomModal(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full p-5 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-blue-600" />
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                  {zoomModal.label || 'Detail Gambar TIU Figural'}
                </h3>
              </div>
              <button
                onClick={() => setZoomModal(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex items-center justify-center min-h-[260px] max-h-[70vh] overflow-auto">
              {zoomModal.svgString ? (
                <div
                  className="w-full max-w-xl flex items-center justify-center [&>svg]:w-full [&>svg]:max-h-[55vh]"
                  dangerouslySetInnerHTML={{ __html: zoomModal.svgString }}
                />
              ) : (
                <img
                  src={zoomModal.imageUrl}
                  alt={zoomModal.label}
                  className="max-h-[55vh] w-auto object-contain mx-auto"
                />
              )}
            </div>
            <p className="text-center text-xs text-slate-500">
              Amati arah rotasi derajat, pencerminan sumbu, jumlah sisi poligon,
              arsiran warna, dan posisi titik dengan teliti.
            </p>
          </div>
        </div>
      )}

      {/* HEADER NAVBAR */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 shadow-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div
  onClick={() => {
    if (activeView !== 'exam') {
      setRole('peserta');
      setActiveView('catalog');
      const nextCount = logoClickCount + 1;
      if (nextCount >= 5) {
        setLogoClickCount(0);
        setShowAdminLogin(true);
      } else {
        setLogoClickCount(nextCount);
        setTimeout(() => setLogoClickCount(0), 2500);
      }
    }
  }}
  className="flex items-center gap-3 cursor-pointer select-none"
>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow">
              CAT
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight">
                  GarudaASN
                </span>
                <span className="text-[10px] uppercase tracking-wider bg-indigo-500/25 text-indigo-200 border border-indigo-400/40 px-2 py-0.5 rounded-full font-bold">
                  110 Soal BKN • TIU Figural
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Standar Kepmenpan-RB (65/80/166) • Vektor TIU Figural & Admin
                CMS
              </p>
            </div>
          </div>

          {activeView !== 'exam' ? (
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
              {role === 'peserta' ? (
                <>
                  <button
                    onClick={() => setActiveView('catalog')}
                    className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                      activeView === 'catalog'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" /> Paket Try Out
                  </button>

                  {lastResult && (
                    <button
                      onClick={() => setActiveView('review')}
                      className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                        activeView === 'result' || activeView === 'review'
                          ? 'bg-emerald-600 text-white'
                          : 'text-emerald-300 hover:bg-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" /> Pembahasan & Koreksi
                    </button>
                  )}

                  <button
                    onClick={() => setActiveView('leaderboard')}
                    className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                      activeView === 'leaderboard'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Trophy className="w-4 h-4 text-amber-400" /> Ranking
                    Nasional
                  </button>

                  <button
                    onClick={() => setActiveView('affiliate')}
                    className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                      activeView === 'affiliate'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Wallet className="w-4 h-4 text-emerald-400" /> Afiliasi
                  </button>
                </>
              ) : (
                <span className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Back-Office Admin CMS
                </span>
              )}

              {isAdminUnlocked && (
  <div className="bg-slate-800 p-1 rounded-xl border border-slate-700 flex items-center ml-1 gap-1">
    <button
      onClick={() => {
        setRole('peserta');
        setActiveView('catalog');
      }}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
        role === 'peserta' ? 'bg-white text-slate-900 shadow' : 'text-slate-400 hover:text-white'
      }`}
    >
      <User className="w-3.5 h-3.5" /> Peserta
    </button>
    <button
      onClick={() => {
        setRole('admin');
        setActiveView('admin');
      }}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
        role === 'admin' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
      }`}
    >
      <LayoutDashboard className="w-3.5 h-3.5" /> Admin CMS
    </button>
    <button
      onClick={() => {
        setIsAdminUnlocked(false);
        setRole('peserta');
        setActiveView('catalog');
        showToast('Mode Admin dikunci & disembunyikan kembali.');
      }}
      className="px-2 py-1.5 rounded-lg text-xs font-bold text-rose-400 hover:bg-slate-700 transition"
      title="Kunci & Sembunyikan Admin"
    >
      <Lock className="w-3.5 h-3.5" />
    </button>
  </div>
)}

            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-amber-300 border border-slate-700">
                <Award className="w-3.5 h-3.5" />{' '}
                {BKN_SCHEMES[activeExamScheme]?.shortLabel}
              </span>
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  examMode === 'practice'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-blue-500/20 text-blue-300 border border-blue-400/40'
                }`}
              >
                {examMode === 'practice' ? (
                  <Zap className="w-3.5 h-3.5" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                {examMode === 'practice'
                  ? 'Mode Latihan Koreksi'
                  : 'Simulasi CAT BKN'}
              </span>

              <div
                className={`px-3.5 py-1.5 rounded-xl font-mono font-bold text-base sm:text-lg flex items-center gap-2 border ${
                  remainingSec < 300
                    ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                    : 'bg-slate-800 text-amber-400 border-slate-700'
                }`}
              >
                <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>{formatTimeHMS(remainingSec)}</span>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* MAIN BODY */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {/* ====================================================
            VIEW 1: KATALOG PAKET + PEMILIH SKEMA FORMASI BKN 110 SOAL
           ==================================================== */}
        {role === 'peserta' && activeView === 'catalog' && (
          <div className="space-y-6">
            {/* Hero Banner */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-6 shadow-lg border border-blue-800/40 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                      <Award className="w-3.5 h-3.5" /> Resmi Mode 110 Soal CAT
                      BKN (100 Menit)
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                      <ImageIcon className="w-3.5 h-3.5" /> Mendukung Penuh TIU
                      Figural Bergambar
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                    Simulasi CAT SKD 110 Soal Standar Kepmenpan-RB & Visual TIU
                    Figural Tajam!
                  </h1>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-2xl">
                    Dilengkapi paket penuh{' '}
                    <strong>
                      110 Soal (30 TWK + 35 TIU termasuk 10 Soal Figural Vektor
                      + 45 TKP)
                    </strong>{' '}
                    dengan ambang batas mutlak <strong>65 / 80 / 166</strong>,
                    pilihan skema{' '}
                    <strong>
                      Formasi Umum, Cumlaude, & Disabilitas (100/130 menit)
                    </strong>
                    , serta koreksi alasan jawaban benar per opsi.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                  <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                    <div className="font-extrabold text-amber-300">
                      110 Soal Penuh
                    </div>
                    <div className="text-slate-300 mt-0.5">
                      No. 1–30 TWK • 31–65 TIU • 66–110 TKP (Skor Maks 550)
                    </div>
                  </div>
                  <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                    <div className="font-extrabold text-emerald-300">
                      TIU Figural Vektor
                    </div>
                    <div className="text-slate-300 mt-0.5">
                      Rotasi, Analogi, Matriks 3×3 & Odd-One-Out + Zoom Gambar
                    </div>
                  </div>
                  <div className="bg-white/10 border border-white/15 rounded-xl p-3">
                    <div className="font-extrabold text-blue-300">
                      Koreksi & Alasan
                    </div>
                    <div className="text-slate-300 mt-0.5">
                      Bandingkan opsi salah vs gambar kunci benar + Tutor AI
                    </div>
                  </div>
                </div>
              </div>

              {/* Profil & Kupon */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-lg">
                      {profile.displayName?.charAt(0)?.toUpperCase() || 'P'}
                    </div>
                    <div>
                      {isEditingName ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            className="border border-slate-300 rounded-lg px-2 py-1 text-xs w-32"
                          />
                          <button
                            onClick={() => {
                              if (tempName.trim()) {
                                setProfile((p) => ({
                                  ...p,
                                  displayName: tempName.trim(),
                                }));
                                setIsEditingName(false);
                                showToast('Nama peserta diperbarui!');
                              }
                            }}
                            className="bg-blue-600 text-white px-2 py-1 rounded-lg text-xs font-bold"
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 text-sm">
                            {profile.displayName}
                          </h3>
                          <button
                            onClick={() => {
                              setTempName(profile.displayName);
                              setIsEditingName(true);
                            }}
                            className="text-[11px] text-blue-600 font-semibold hover:underline"
                          >
                            Edit
                          </button>
                        </div>
                      )}
                      <p className="text-[11px] text-slate-500">
                        ID Peserta: {profile.uid}
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">
                        Komisi Afiliasi:
                      </span>
                      <span className="font-extrabold text-emerald-700">
                        {formatRupiah(profile.commissionBalance)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200">
                      <span className="font-mono font-bold text-xs text-slate-800">
                        Kode: {profile.referralCode}
                      </span>
                      <button
                        onClick={() =>
                          copyText(profile.referralCode, 'Kode Referral')
                        }
                        className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline"
                      >
                        <Copy className="w-3.5 h-3.5" /> Salin
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">
                    Kupon Promo Siap Pakai:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() =>
                        copyText('LULUSCPNS', 'Kupon LULUSCPNS (-20%)')
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1 hover:bg-amber-100"
                    >
                      <Tag className="w-3 h-3 text-amber-600" /> LULUSCPNS
                      (-20%)
                    </button>
                    <button
                      onClick={() =>
                        copyText('TEMANASN', 'Kode Referral TEMANASN (-15%)')
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-1 hover:bg-emerald-100"
                    >
                      <Tag className="w-3 h-3 text-emerald-600" /> TEMANASN
                      (-15%)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* PANEL PENGATURAN SKEMA FORMASI & PASSING GRADE RESMI BKN */}
            <div className="bg-white rounded-2xl border-2 border-blue-200 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">
                      Pengaturan Skema Formasi & Ambang Batas (Passing Grade)
                      Resmi BKN
                    </h2>
                    <p className="text-xs text-slate-500">
                      Pilih jenis formasi pelamar sebelum memulai ujian agar
                      durasi dan syarat kelulusan mengikuti Kepmenpan-RB
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-extrabold">
                  Aktif: {BKN_SCHEMES[selectedSchemeId]?.name}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Object.values(BKN_SCHEMES).map((sc) => {
                  const active = selectedSchemeId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedSchemeId(sc.id)}
                      className={`text-left p-4 rounded-xl border-2 transition space-y-1.5 ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs sm:text-sm text-slate-900">
                          {sc.name}
                        </span>
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {sc.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedSchemeId === 'DISABILITAS' && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-amber-950 font-medium">
                    <strong>
                      Opsi Durasi Khusus Disabilitas Sensorik Netra (Standar
                      BKN):
                    </strong>{' '}
                    Paket 110 soal dapat disetel ke <strong>130 Menit</strong>{' '}
                    atau tetap <strong>100 Menit</strong>.
                  </span>
                  <label className="flex items-center gap-2 font-extrabold text-amber-900 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-amber-300">
                    <input
                      type="checkbox"
                      checked={disabilityExtraTime}
                      onChange={(e) => setDisabilityExtraTime(e.target.checked)}
                    />
                    Gunakan Durasi 130 Menit (Disabilitas Netra)
                  </label>
                </div>
              )}
            </div>

            {/* Daftar Paket Try Out */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Katalog Paket Simulasi SKD & TIU Figural
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Tersedia paket penuh 110 soal resmi BKN maupun paket fokus
                    TIU Figural cepat 15 soal
                  </p>
                </div>
                {lastResult && (
                  <button
                    onClick={() => setActiveView('review')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <Eye className="w-4 h-4" /> Buka Koreksi Ujian Terakhir
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {packages.map((pkg) => {
                  const isUnlocked =
                    pkg.isFree ||
                    (profile.unlockedPackages || []).includes(pkg.id);
                  const qList = pkg.questions || [];
                  const twkCnt = qList.filter(
                    (q) => q.category === 'TWK'
                  ).length;
                  const tiuCnt = qList.filter(
                    (q) => q.category === 'TIU'
                  ).length;
                  const figCnt = qList.filter((q) =>
                    isQuestionFigural(q)
                  ).length;
                  const tkpCnt = qList.filter(
                    (q) => q.category === 'TKP'
                  ).length;
                  const is110 =
                    qList.length === 110 &&
                    twkCnt === 30 &&
                    tiuCnt === 35 &&
                    tkpCnt === 45;
                  const effDur = getEffectiveDurationMinutes(
                    pkg,
                    selectedSchemeId
                  );
                  const previewScheme = evaluatePassingGradeByScheme(
                    pkg,
                    { twk: 0, tiu: 0, tkp: 0, total: 0 },
                    selectedSchemeId
                  );

                  return (
                    <div
                      key={pkg.id}
                      className={`bg-white rounded-2xl border-2 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden ${
                        is110 ? 'border-indigo-300' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                              is110
                                ? 'bg-indigo-600 text-white'
                                : pkg.isFree
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {pkg.badge ||
                              (is110 ? '110 SOAL RESMI BKN' : 'PAKET SKD')}
                          </span>
                          {isUnlocked ? (
                            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 shrink-0">
                              <Unlock className="w-3.5 h-3.5" /> Terbuka
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 shrink-0">
                              <Lock className="w-3.5 h-3.5" /> VIP
                            </span>
                          )}
                        </div>

                        <div className="px-5 space-y-1.5">
                          <h3 className="font-extrabold text-lg text-slate-900 leading-snug">
                            {pkg.title}
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            {pkg.subtitle}
                          </p>
                        </div>

                        <div className="px-5 py-4 space-y-2.5">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                              <span>
                                <strong>{qList.length}</strong> Soal ({figCnt}{' '}
                                Figural)
                              </span>
                            </div>
                            <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 flex items-center gap-2">
                              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                              <span>
                                <strong>{effDur}</strong> Menit
                              </span>
                            </div>
                          </div>

                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-[11px] text-slate-600 space-y-1">
                            <div className="font-bold text-slate-800 flex flex-wrap items-center gap-1.5">
                              <span>
                                TWK ({twkCnt}) • TIU ({tiuCnt}) • TKP ({tkpCnt})
                              </span>
                              {figCnt > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-extrabold">
                                  +{figCnt} Bergambar
                                </span>
                              )}
                            </div>
                            <div>
                              Ambang Batas (
                              {BKN_SCHEMES[selectedSchemeId].shortLabel}):{' '}
                              {previewScheme.pg.minTotal ? (
                                <span>
                                  TIU ≥ <strong>{previewScheme.pg.TIU}</strong>{' '}
                                  & Total ≥{' '}
                                  <strong>{previewScheme.pg.minTotal}</strong>
                                </span>
                              ) : (
                                <span>
                                  TWK <strong>{previewScheme.pg.TWK}</strong> |
                                  TIU <strong>{previewScheme.pg.TIU}</strong> |
                                  TKP <strong>{previewScheme.pg.TKP}</strong>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 space-y-3">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-slate-500 font-medium">
                            Harga Paket:
                          </span>
                          <div className="text-right">
                            {pkg.originalPrice > pkg.price && (
                              <span className="text-xs text-slate-400 line-through mr-1.5">
                                {formatRupiah(pkg.originalPrice)}
                              </span>
                            )}
                            <span
                              className={`text-lg font-black ${
                                pkg.isFree
                                  ? 'text-emerald-600'
                                  : 'text-slate-900'
                              }`}
                            >
                              {pkg.isFree ? 'GRATIS' : formatRupiah(pkg.price)}
                            </span>
                          </div>
                        </div>

                        {isUnlocked ? (
                          <div className="grid grid-cols-1 gap-2">
                            <button
                              onClick={() => startSession(pkg, 'cat')}
                              disabled={qList.length === 0}
                              className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />{' '}
                              Mulai Simulasi CAT BKN ({effDur} Menit)
                            </button>
                            <button
                              onClick={() => startSession(pkg, 'practice')}
                              disabled={qList.length === 0}
                              className="w-full py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                            >
                              <Zap className="w-3.5 h-3.5" /> Mode Latihan
                              (Koreksi Langsung)
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setCheckoutPkg(pkg);
                              setCouponInput('');
                              setAppliedDiscount(null);
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
                          >
                            <QrCode className="w-4 h-4" /> Beli Paket (QRIS
                            Instan)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            VIEW 2: LAYAR UJIAN CAT BKN 110 SOAL & VISUAL TIU FIGURAL
           ==================================================== */}
        {activeView === 'exam' &&
          activeExamPkg &&
          (() => {
            const qs = activeExamPkg.questions || [];
            const currentQ = qs[currentQIndex] || qs[0];
            if (!currentQ) return null;

            const isFig = isQuestionFigural(currentQ);
            const hasVisualOptions = (currentQ.options || []).some(
              (o) => o.svg || o.image
            );
            const chosenKey = answers[currentQ.id];
            const isDoubt = Boolean(doubtful[currentQ.id]);
            const isCurrentChecked =
              examMode === 'practice' && Boolean(checkedQuestions[currentQ.id]);
            const currentEval = evaluateQuestionResult(currentQ, chosenKey);

            const answeredCount = qs.filter((q) =>
              Boolean(answers[q.id])
            ).length;
            const doubtfulCount = qs.filter((q) =>
              Boolean(doubtful[q.id])
            ).length;
            const unansweredCount = qs.length - answeredCount;

            const filteredNavIndices = qs
              .map((q, idx) => ({ q, idx }))
              .filter(({ q }) => {
                if (navSectionTab === 'TWK') return q.category === 'TWK';
                if (navSectionTab === 'TIU') return q.category === 'TIU';
                if (navSectionTab === 'FIGURAL') return isQuestionFigural(q);
                if (navSectionTab === 'TKP') return q.category === 'TKP';
                return true;
              });

            return (
              <div className="space-y-4">
                {restoredBanner && (
                  <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        Sesi ujian otomatis dipulihkan (Anti-Refresh Aktif).
                        Jawaban dan sisa waktu Anda aman!
                      </span>
                    </div>
                    <button
                      onClick={() => setRestoredBanner(false)}
                      className="text-amber-700 font-bold hover:underline"
                    >
                      Tutup
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Area Pertanyaan Utama */}
                  <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    {/* Top Bar Soal */}
                    <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-lg bg-slate-900 text-white font-extrabold text-xs">
                          Soal No. {currentQIndex + 1} / {qs.length}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                            currentQ.category === 'TWK'
                              ? 'bg-rose-100 text-rose-800'
                              : currentQ.category === 'TIU'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {currentQ.category}
                        </span>
                        {isFig && (
                          <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-extrabold flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5" /> TIU • FIGURAL
                          </span>
                        )}
                        {currentQ.subtopic && (
                          <span className="text-xs text-slate-500 font-medium">
                            {currentQ.subtopic}
                          </span>
                        )}
                      </div>

                      {examMode === 'practice' && (
                        <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={instantCheckPractice}
                            onChange={(e) =>
                              setInstantCheckPractice(e.target.checked)
                            }
                          />
                          Koreksi Otomatis Saat Klik Opsi
                        </label>
                      )}
                    </div>

                    {/* Batang Pertanyaan & Visual Figural */}
                    <div className="p-5 sm:p-6 space-y-5">
                      <p className="text-sm sm:text-base text-slate-900 font-medium leading-relaxed whitespace-pre-line">
                        {currentQ.text}
                      </p>

                      {(currentQ.questionSvg || currentQ.questionImage) && (
                        <div className="max-w-2xl mx-auto">
                          <QuestionVisualRenderer
                            svgString={currentQ.questionSvg}
                            imageUrl={currentQ.questionImage}
                            label={`Soal No. ${currentQIndex + 1} — ${
                              currentQ.subtopic || 'TIU Figural'
                            }`}
                            onZoom={setZoomModal}
                            sizeClass="max-h-60"
                          />
                        </div>
                      )}

                      {/* Daftar Opsi A - E (Otomatis Mode Grid Kartu Visual jika Opsi Bergambar SVG!) */}
                      <div
                        className={
                          hasVisualOptions
                            ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3'
                            : 'space-y-2.5'
                        }
                      >
                        {(currentQ.options || []).map((opt) => {
                          const isSelected = chosenKey === opt.key;
                          const isBestOpt =
                            opt.key === currentEval.bestOption?.key;

                          let cardStyle =
                            'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/30';
                          let badgeStyle =
                            'bg-slate-100 text-slate-700 border-slate-300';

                          if (isCurrentChecked) {
                            if (isBestOpt) {
                              cardStyle =
                                'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200';
                              badgeStyle =
                                'bg-emerald-600 text-white border-emerald-600';
                            } else if (isSelected && !isBestOpt) {
                              cardStyle =
                                'border-rose-500 bg-rose-50 ring-2 ring-rose-200';
                              badgeStyle =
                                'bg-rose-600 text-white border-rose-600';
                            }
                          } else if (isSelected) {
                            cardStyle =
                              'border-blue-600 bg-blue-50/70 ring-2 ring-blue-100';
                            badgeStyle =
                              'bg-blue-600 text-white border-blue-600';
                          }

                          return (
                            <div
                              key={opt.key}
                              onClick={() => selectOption(currentQ.id, opt.key)}
                              className={`rounded-xl border-2 p-3.5 cursor-pointer transition flex ${
                                hasVisualOptions
                                  ? 'flex-col justify-between gap-2.5'
                                  : 'items-start gap-3'
                              } ${cardStyle}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`w-7 h-7 rounded-lg border font-extrabold text-xs flex items-center justify-center shrink-0 ${badgeStyle}`}
                                >
                                  {opt.key}
                                </span>
                                {isCurrentChecked &&
                                  currentQ.category === 'TKP' && (
                                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-white border border-slate-300">
                                      Poin {opt.score}
                                    </span>
                                  )}
                              </div>

                              {(opt.svg || opt.image) && (
                                <div className="w-full max-w-[150px] mx-auto">
                                  <QuestionVisualRenderer
                                    svgString={opt.svg}
                                    imageUrl={opt.image}
                                    label={`Opsi ${opt.key} — Soal No. ${
                                      currentQIndex + 1
                                    }`}
                                    onZoom={setZoomModal}
                                    sizeClass="h-28"
                                  />
                                </div>
                              )}

                              {opt.text && (
                                <div
                                  className={`text-xs sm:text-sm text-slate-800 leading-relaxed flex-1 ${
                                    hasVisualOptions
                                      ? 'text-center font-medium'
                                      : 'pt-0.5'
                                  }`}
                                >
                                  {opt.text}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Tombol & Kartu Koreksi Langsung pada Mode Latihan */}
                      {examMode === 'practice' && (
                        <div className="pt-2 space-y-4">
                          {!isCurrentChecked ? (
                            <button
                              type="button"
                              onClick={() => handleCheckAnswerNow(currentQ.id)}
                              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Periksa
                              Jawaban & Lihat Alasan
                            </button>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleResetQuestionPractice(currentQ.id)
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" /> Coba
                                  Jawab Ulang Nomor Ini
                                </button>
                              </div>
                              <AnswerCorrectionDetailCard
                                question={currentQ}
                                chosenKey={chosenKey}
                                onZoom={setZoomModal}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Navigasi Bawah Soal */}
                    <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          const prevIdx = Math.max(0, currentQIndex - 1);
                          setCurrentQIndex(prevIdx);
                          persistExamImmediate(
                            answers,
                            doubtful,
                            checkedQuestions,
                            prevIdx
                          );
                        }}
                        disabled={currentQIndex === 0}
                        className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold text-xs flex items-center gap-1.5"
                      >
                        <ChevronLeft className="w-4 h-4" /> Sebelumnya
                      </button>

                      <button
                        onClick={() => toggleDoubtful(currentQ.id)}
                        className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 border transition ${
                          isDoubt
                            ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
                            : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        <Flag className="w-3.5 h-3.5" />{' '}
                        {isDoubt ? 'Ditandai Ragu-Ragu' : 'Ragu-Ragu'}
                      </button>

                      {currentQIndex < qs.length - 1 ? (
                        <button
                          onClick={() => {
                            const nextIdx = Math.min(
                              qs.length - 1,
                              currentQIndex + 1
                            );
                            setCurrentQIndex(nextIdx);
                            persistExamImmediate(
                              answers,
                              doubtful,
                              checkedQuestions,
                              nextIdx
                            );
                          }}
                          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
                        >
                          Selanjutnya <ChevronRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmFinishModal(true)}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Selesai &
                          Kumpulkan
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Panel Navigasi Nomor CAT 1 - 110 */}
                  <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4 sticky top-20">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-sm">
                          Navigasi Nomor CAT
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {activeExamPkg.title}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-extrabold text-xs">
                        {answeredCount}/{qs.length} Terisi
                      </span>
                    </div>

                    {/* Ringkasan Warna Indikator BKN */}
                    <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                        <span>Dijawab</span>
                        <span>{answeredCount}</span>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                        <span>Ragu</span>
                        <span>{doubtfulCount}</span>
                      </div>
                      <div className="bg-rose-50 border border-rose-200 text-rose-800 px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                        <span>Kosong</span>
                        <span>{unansweredCount}</span>
                      </div>
                    </div>

                    {/* Tab Lompat Cepat Sub-tes (Sangat Ergonomis untuk 110 Soal) */}
                    <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
                      {[
                        { id: 'ALL', label: `Semua (${qs.length})` },
                        { id: 'TWK', label: 'TWK' },
                        { id: 'TIU', label: 'TIU' },
                        { id: 'FIGURAL', label: 'Figural' },
                        { id: 'TKP', label: 'TKP' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setNavSectionTab(tab.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition flex-1 text-center ${
                            navSectionTab === tab.id
                              ? 'bg-white text-blue-700 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* Grid Nomor Soal */}
                    <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-1.5 max-h-72 overflow-y-auto pr-1">
                      {filteredNavIndices.map(({ q, idx }) => {
                        const ans = answers[q.id];
                        const dbt = doubtful[q.id];
                        const isCurr = idx === currentQIndex;
                        const isChk =
                          examMode === 'practice' && checkedQuestions[q.id];
                        const qFig = isQuestionFigural(q);

                        let btnCls =
                          'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
                        if (dbt) {
                          btnCls =
                            'bg-amber-400 text-slate-950 border-amber-500';
                        } else if (isChk) {
                          const ev = evaluateQuestionResult(q, ans);
                          btnCls = ev.isPerfect
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-rose-600 text-white border-rose-700';
                        } else if (ans) {
                          btnCls =
                            'bg-emerald-500 text-white border-emerald-600';
                        }

                        return (
                          <button
                            key={q.id}
                            onClick={() => {
                              setCurrentQIndex(idx);
                              persistExamImmediate(
                                answers,
                                doubtful,
                                checkedQuestions,
                                idx
                              );
                            }}
                            className={`relative h-10 rounded-lg border font-extrabold text-xs flex flex-col items-center justify-center transition ${btnCls} ${
                              isCurr
                                ? 'ring-2 ring-blue-600 ring-offset-1 scale-105'
                                : ''
                            }`}
                          >
                            <span>{idx + 1}</span>
                            {ans && (
                              <span className="text-[9px] leading-none opacity-90">
                                {ans}
                              </span>
                            )}
                            {qFig && (
                              <span
                                className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-indigo-500"
                                title="TIU Figural"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => setConfirmFinishModal(true)}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Kumpulkan & Akhiri
                      Ujian
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* ====================================================
            VIEW 3: HASIL SKOR SKD, PASSING GRADE FORMASI & ANALISIS AI
           ==================================================== */}
        {role === 'peserta' && activeView === 'result' && lastResult && (
          <div className="space-y-6">
            {/* Banner Kelulusan */}
            <div
              className={`rounded-2xl p-6 text-white shadow-lg border ${
                lastResult.passed
                  ? 'bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 border-emerald-500'
                  : 'bg-gradient-to-br from-rose-700 via-rose-800 to-slate-900 border-rose-500'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold">
                    <Award className="w-4 h-4" /> {lastResult.schemeName}
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black">
                    {lastResult.passed
                      ? 'SELAMAT! LULUS AMBANG BATAS SKD'
                      : 'BELUM MEMENUHI AMBANG BATAS SKD'}
                  </h1>
                  <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
                    Paket: <strong>{lastResult.packageTitle}</strong> • Durasi
                    Pakai:{' '}
                    <strong>{formatTimeHMS(lastResult.durationUsedSec)}</strong>
                    {lastResult.figuralTotal > 0 && (
                      <span>
                        {' '}
                        • Akurasi TIU Figural Bergambar:{' '}
                        <strong>
                          {lastResult.figuralCorrect}/{lastResult.figuralTotal}{' '}
                          Benar
                        </strong>
                      </span>
                    )}
                  </p>
                </div>

                <div className="bg-white/15 backdrop-blur px-6 py-4 rounded-2xl border border-white/25 text-center shrink-0">
                  <div className="text-xs uppercase tracking-wider font-bold text-white/80">
                    Total Skor SKD
                  </div>
                  <div className="text-4xl sm:text-5xl font-black mt-1">
                    {lastResult.total}
                  </div>
                  <div className="text-xs text-white/80 mt-0.5">
                    dari Maksimal {lastResult.totalMax}
                    {lastResult.pg.minTotal
                      ? ` (Min. Kumulatif ${lastResult.pg.minTotal})`
                      : ''}
                  </div>
                </div>
              </div>
            </div>

            {/* Rincian Skor TWK, TIU, TKP */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  label: 'TWK (Wawasan Kebangsaan)',
                  score: lastResult.twk,
                  max: lastResult.twkMax,
                  pg: lastResult.pg.TWK,
                  pass: lastResult.passTWK,
                },
                {
                  label: 'TIU (Intelegensia Umum + Figural)',
                  score: lastResult.tiu,
                  max: lastResult.tiuMax,
                  pg: lastResult.pg.TIU,
                  pass: lastResult.passTIU,
                },
                {
                  label: 'TKP (Karakteristik Pribadi)',
                  score: lastResult.tkp,
                  max: lastResult.tkpMax,
                  pg: lastResult.pg.TKP,
                  pass: lastResult.passTKP,
                },
              ].map((sub, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-800">
                      {sub.label}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        sub.pass
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {sub.pass ? 'MEMENUHI PG' : 'DI BAWAH PG'}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-black text-slate-900">
                      {sub.score}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">
                      Passing Grade: <strong>{sub.pg}</strong> / Maks {sub.max}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        sub.pass ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((sub.score / Math.max(1, sub.max)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Statistik Ketepatan & Tombol Aksi Pembahasan */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Benar / Poin 5: {lastResult.correctCount} Soal
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
                  Salah / Belum Maksimal: {lastResult.wrongCount} Soal
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
                  Kosong: {lastResult.emptyCount} Soal
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => {
                    setReviewStatusFilter('WRONG');
                    setReviewCatFilter('ALL');
                    setActiveView('review');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <XCircle className="w-4 h-4" /> Koreksi Jawaban Salah (
                  {lastResult.wrongCount + lastResult.emptyCount})
                </button>
                <button
                  onClick={() => {
                    setReviewStatusFilter('ALL');
                    setReviewCatFilter('ALL');
                    setActiveView('review');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <BookMarked className="w-4 h-4" /> Pembahasan Lengkap & Tutor
                  AI
                </button>
                <button
                  onClick={handleRunAIWeaknessAnalysis}
                  disabled={isAnalyzingAI}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />{' '}
                  {isAnalyzingAI
                    ? 'Menganalisis Skor...'
                    : 'Analisis Kelemahan Saya (AI)'}
                </button>
              </div>
            </div>

            {aiAnalysis && (
              <div className="bg-gradient-to-br from-indigo-50 via-white to-blue-50 rounded-2xl p-6 border-2 border-indigo-200 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-indigo-900 font-extrabold text-base">
                  <BrainCircuit className="w-5 h-5 text-indigo-600" />
                  <span>
                    Diagnosis & Strategi Belajar Personal dari AI Mentor CAT
                  </span>
                </div>
                <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line bg-white p-4 rounded-xl border border-indigo-100">
                  {aiAnalysis}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================
            VIEW 4: PEMBAHASAN INTERAKTIF, KOREKSI JAWABAN & TUTOR AI
           ==================================================== */}
        {role === 'peserta' &&
          activeView === 'review' &&
          lastResult &&
          reviewSourcePackage && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                      Pembahasan Detail, Koreksi Jawaban Benar & Tutor AI
                    </h2>
                    <p className="text-xs text-slate-500">
                      Paket: {lastResult.packageTitle} • Total Skor:{' '}
                      <strong>
                        {lastResult.total}/{lastResult.totalMax}
                      </strong>
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveView('result')}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                  >
                    Lihat Ringkasan Skor
                  </button>
                </div>

                {/* Filter Status & Kategori (Termasuk Filter Khusus TIU Figural) */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'ALL', label: 'Semua Nomor' },
                      {
                        id: 'WRONG',
                        label: `Jawaban Salah / Kosong (${
                          lastResult.wrongCount + lastResult.emptyCount
                        })`,
                      },
                      {
                        id: 'CORRECT',
                        label: `Sudah Tepat (${lastResult.correctCount})`,
                      },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setReviewStatusFilter(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                          reviewStatusFilter === f.id
                            ? f.id === 'WRONG'
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'ALL', label: 'Semua Sub-tes' },
                      { id: 'TWK', label: 'TWK' },
                      { id: 'TIU', label: 'TIU' },
                      { id: 'FIGURAL', label: 'TIU Figural' },
                      { id: 'TKP', label: 'TKP' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setReviewCatFilter(cat.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                          reviewCatFilter === cat.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Deretan Nomor Soal Terfilter */}
                {reviewFilteredQuestions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1">
                    {reviewFilteredQuestions.map((item) => {
                      const active = item.id === selectedReviewQId;
                      const colorCls = item.ev.isPerfect
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : item.ev.isPartialTKP
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-rose-100 text-rose-900 border-rose-300';
                      return (
                        <button
                          key={item.id}
                          onClick={() => setSelectedReviewQId(item.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-extrabold transition ${colorCls} ${
                            active ? 'ring-2 ring-blue-600 scale-105' : ''
                          }`}
                        >
                          No.{item.originalIdx + 1} {item.isFig ? '🖼️' : ''}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                    Tidak ada soal pada filter ini. Silakan ubah filter di atas.
                  </div>
                )}
              </div>

              {/* Detail Soal & Koreksi Jawaban */}
              {(() => {
                const activeItem =
                  reviewFilteredQuestions.find(
                    (q) => q.id === selectedReviewQId
                  ) || reviewFilteredQuestions[0];
                if (!activeItem) return null;
                const hasOptVis = (activeItem.options || []).some(
                  (o) => o.svg || o.image
                );
                const chatThread = tutorChats[activeItem.id] || [];

                return (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
                        <span className="px-3 py-1 rounded-lg bg-slate-900 text-white font-extrabold text-xs">
                          Soal No. {activeItem.originalIdx + 1}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 font-extrabold text-xs">
                          {activeItem.category}
                        </span>
                        {activeItem.isFig && (
                          <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-extrabold text-xs flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5" /> TIU FIGURAL
                          </span>
                        )}
                        <span className="text-xs text-slate-500 font-medium">
                          {activeItem.subtopic}
                        </span>
                      </div>

                      <p className="text-sm sm:text-base text-slate-900 font-medium leading-relaxed whitespace-pre-line">
                        {activeItem.text}
                      </p>

                      {(activeItem.questionSvg || activeItem.questionImage) && (
                        <div className="max-w-2xl mx-auto">
                          <QuestionVisualRenderer
                            svgString={activeItem.questionSvg}
                            imageUrl={activeItem.questionImage}
                            label={`Pembahasan Soal No. ${
                              activeItem.originalIdx + 1
                            }`}
                            onZoom={setZoomModal}
                            sizeClass="max-h-60"
                          />
                        </div>
                      )}

                      {/* Semua Opsi A-E beserta Penanda Kunci Benar vs Pilihan Peserta */}
                      <div
                        className={
                          hasOptVis
                            ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3'
                            : 'space-y-2'
                        }
                      >
                        {(activeItem.options || []).map((opt) => {
                          const isBest =
                            opt.key === activeItem.ev.bestOption?.key;
                          const isPicked = opt.key === activeItem.chosenKey;
                          return (
                            <div
                              key={opt.key}
                              className={`p-3 rounded-xl border-2 text-xs sm:text-sm flex ${
                                hasOptVis
                                  ? 'flex-col justify-between gap-2'
                                  : 'items-center justify-between gap-3'
                              } ${
                                isBest
                                  ? 'border-emerald-500 bg-emerald-50/80'
                                  : isPicked
                                  ? 'border-rose-500 bg-rose-50/80'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-7 h-7 rounded-lg font-extrabold text-xs flex items-center justify-center shrink-0 ${
                                    isBest
                                      ? 'bg-emerald-600 text-white'
                                      : isPicked
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {opt.key}
                                </span>
                                {!hasOptVis && (
                                  <span className="text-slate-800 font-medium">
                                    {opt.text}
                                  </span>
                                )}
                              </div>

                              {(opt.svg || opt.image) && (
                                <div className="w-28 mx-auto">
                                  <QuestionVisualRenderer
                                    svgString={opt.svg}
                                    imageUrl={opt.image}
                                    label={`Opsi ${opt.key}`}
                                    onZoom={setZoomModal}
                                    sizeClass="h-24"
                                  />
                                </div>
                              )}

                              {hasOptVis && opt.text && (
                                <div className="text-center text-xs font-medium text-slate-700">
                                  {opt.text}
                                </div>
                              )}

                              <div className="flex items-center justify-end gap-1.5 shrink-0">
                                {isPicked && !isBest && (
                                  <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-extrabold">
                                    PILIHAN ANDA
                                  </span>
                                )}
                                {isBest && (
                                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold">
                                    KUNCI BENAR
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-bold">
                                  +{opt.score}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Kartu Koreksi Kontras & Alasan Mengapa Jawaban Benar */}
                      <AnswerCorrectionDetailCard
                        question={activeItem}
                        chosenKey={activeItem.chosenKey}
                        onZoom={setZoomModal}
                      />
                    </div>

                    {/* Panel Diskusi Tutor AI Interaktif */}
                    <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4 sticky top-20">
                      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-sm">
                            Tanya Tutor AI CAT
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Bedah cepat Soal No. {activeItem.originalIdx + 1}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() =>
                            handleAskTutorAI(
                              activeItem,
                              'Berikan trik 10 detik untuk menjawab soal ini saat ujian CAT BKN!'
                            )
                          }
                          disabled={isTutorThinking}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-bold border border-indigo-200"
                        >
                          ⚡ Trik Cepat 10 Detik
                        </button>
                        <button
                          onClick={() =>
                            handleAskTutorAI(
                              activeItem,
                              'Jelaskan lebih sederhana kenapa pilihan saya kurang tepat dibanding kunci jawaban benar.'
                            )
                          }
                          disabled={isTutorThinking}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-bold border border-rose-200"
                        >
                          🔍 Bedah Kesalahan Saya
                        </button>
                      </div>

                      <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 h-64 overflow-y-auto space-y-2.5 text-xs">
                        {chatThread.length === 0 ? (
                          <p className="text-slate-400 text-center py-10">
                            Klik tombol cepat di atas atau ketik pertanyaan Anda
                            terkait soal ini.
                          </p>
                        ) : (
                          chatThread.map((msg, idx) => (
                            <div
                              key={idx}
                              className={`p-3 rounded-xl leading-relaxed whitespace-pre-line ${
                                msg.role === 'user'
                                  ? 'bg-blue-600 text-white ml-6 font-medium'
                                  : 'bg-white border border-slate-200 text-slate-800 mr-4'
                              }`}
                            >
                              {msg.text}
                            </div>
                          ))
                        )}
                        {isTutorThinking && (
                          <div className="text-indigo-600 font-bold animate-pulse p-2">
                            Tutor AI sedang menyusun penjelasan...
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={tutorInput}
                          onChange={(e) => setTutorInput(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === 'Enter' && handleAskTutorAI(activeItem)
                          }
                          placeholder="Tanya alasan opsi lain..."
                          className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                        />
                        <button
                          onClick={() => handleAskTutorAI(activeItem)}
                          disabled={isTutorThinking || !tutorInput.trim()}
                          className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

        {/* ====================================================
            VIEW 5: LEADERBOARD / RANKING NASIONAL REAL-TIME
           ==================================================== */}
        {role === 'peserta' && activeView === 'leaderboard' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Leaderboard & Ranking Nasional SKD
                  </h2>
                  <p className="text-xs text-slate-500">
                    Diurutkan berdasarkan kelulusan Passing Grade BKN, Skor
                    Total, TKP, TIU, dan TWK
                  </p>
                </div>
              </div>

              <select
                value={selectedLbPkgId}
                onChange={(e) => setSelectedLbPkgId(e.target.value)}
                className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold bg-slate-50"
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 uppercase text-[11px] font-extrabold">
                    <th className="p-3 rounded-l-xl">Rank</th>
                    <th className="p-3">Nama Peserta</th>
                    <th className="p-3">Formasi</th>
                    <th className="p-3 text-center">TWK</th>
                    <th className="p-3 text-center">TIU</th>
                    <th className="p-3 text-center">TKP</th>
                    <th className="p-3 text-center">Total</th>
                    <th className="p-3 rounded-r-xl text-center">Status PG</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedLeaderboard.map((row, idx) => {
                    const isMe = row.userId === profile.uid;
                    return (
                      <tr
                        key={row.id}
                        className={
                          isMe ? 'bg-blue-50/70 font-bold' : 'hover:bg-slate-50'
                        }
                      >
                        <td className="p-3 font-black">#{idx + 1}</td>
                        <td className="p-3">
                          {row.userName}{' '}
                          {isMe && (
                            <span className="ml-1 px-2 py-0.5 rounded bg-blue-600 text-white text-[10px]">
                              ANDA
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-xs text-slate-500">
                          {BKN_SCHEMES[row.schemeId]?.shortLabel || 'Umum'}
                        </td>
                        <td className="p-3 text-center">{row.twk}</td>
                        <td className="p-3 text-center">{row.tiu}</td>
                        <td className="p-3 text-center">{row.tkp}</td>
                        <td className="p-3 text-center font-black text-slate-900">
                          {row.total}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              row.passed
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {row.passed ? 'LULUS PG' : 'BELUM LULUS'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================
            VIEW 6: PROGRAM AFILIASI & KOMISI PESERTA
           ==================================================== */}
        {role === 'peserta' && activeView === 'affiliate' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Program Afiliasi Pejuang ASN
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Bagikan kode referral Anda ke grup belajar CPNS: teman dapat
                  diskon 15%, Anda dapat komisi 20%!
                </p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 px-5 py-3 rounded-2xl text-right">
                <div className="text-xs text-emerald-700 font-bold">
                  Saldo Komisi Siap Cair
                </div>
                <div className="text-2xl font-black text-emerald-800">
                  {formatRupiah(profile.commissionBalance)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-500">
                  Kode Referral Unik Anda
                </div>
                <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200">
                  <span className="font-mono font-black text-base text-slate-900">
                    {profile.referralCode}
                  </span>
                  <button
                    onClick={() =>
                      copyText(profile.referralCode, 'Kode Referral')
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin
                  </button>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
                <div className="text-xs font-bold text-slate-500">
                  Total Teman Bergabung
                </div>
                <div className="text-2xl font-black text-slate-900 mt-1">
                  {profile.referralCount} Peserta
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
                <div className="text-xs font-bold text-slate-500">
                  Skema Bagi Hasil
                </div>
                <div className="text-sm font-extrabold text-blue-700 mt-1">
                  Diskon Teman 15% • Komisi Anda 20%
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            VIEW 7: BACK-OFFICE ADMIN CMS (110 SOAL BKN + TIU FIGURAL + JSON TEMPLATE)
           ==================================================== */}
        {role === 'admin' && (
          <AdminCMSPanel
            packages={packages}
            setPackages={setPackages}
            coupons={coupons}
            setCoupons={setCoupons}
            transactions={transactions}
            showToast={showToast}
            onZoom={setZoomModal}
            formatRupiah={formatRupiah}
            copyText={copyText}
          />
        )}
      </main>

      {/* MODAL KONFIRMASI KUMPULKAN UJIAN (TANPA WINDOW.CONFIRM) */}
      {confirmFinishModal &&
        activeExamPkg &&
        (() => {
          const qs = activeExamPkg.questions || [];
          const ansCnt = qs.filter((q) => Boolean(answers[q.id])).length;
          const emptyCnt = qs.length - ansCnt;
          const dbtCnt = qs.filter((q) => Boolean(doubtful[q.id])).length;
          return (
            <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">
                      Kumpulkan Jawaban Sekarang?
                    </h3>
                    <p className="text-xs text-slate-500">
                      Pastikan seluruh nomor telah diperiksa sebelum mengakhiri
                      sesi.
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2 text-xs font-semibold">
                  <div className="flex justify-between">
                    <span>Sudah Dijawab:</span>
                    <span className="text-emerald-700 font-extrabold">
                      {ansCnt} dari {qs.length} Soal
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Belum Dijawab (Kosong):</span>
                    <span className="text-rose-600 font-extrabold">
                      {emptyCnt} Soal
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ditandai Ragu-Ragu:</span>
                    <span className="text-amber-700 font-extrabold">
                      {dbtCnt} Soal
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    onClick={() => setConfirmFinishModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                  >
                    Kembali ke Soal
                  </button>
                  <button
                    onClick={() => handleSubmitExam(false)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm"
                  >
                    Ya, Kumpulkan & Lihat Skor
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* MODAL CHECKOUT QRIS INSTAN */}
      {checkoutPkg && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Checkout QRIS Otomatis 24 Jam
                </h3>
                <p className="text-xs text-slate-500">
                  Batas waktu bayar: {formatTimeHMS(qrisCountdown)}
                </p>
              </div>
              <button
                onClick={() => setCheckoutPkg(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
              <div className="font-extrabold text-sm text-slate-900">
                {checkoutPkg.title}
              </div>
              <div className="text-xs text-slate-500">
                {checkoutPkg.questions?.length || 0} Soal Standar CAT BKN +
                Tutor AI
              </div>
            </div>

            {/* Input Kupon / Referral */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Kode Promo / Referral (Coba: LULUSCPNS atau TEMANASN)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Masukkan kode..."
                  className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs uppercase font-bold"
                />
                <button
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  Pakai
                </button>
              </div>
              {appliedDiscount && (
                <div className="text-xs text-emerald-700 font-bold">
                  ✓ {appliedDiscount.description} berhasil diterapkan!
                </div>
              )}
            </div>

            {/* Simulasi QR Code */}
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-4 flex flex-col items-center space-y-2">
              <QrCode className="w-28 h-28 text-slate-900" />
              <div className="text-xs font-bold text-slate-500">
                NMID: ID2026GARUDAASN • QRIS Nasional
              </div>
              <div className="text-2xl font-black text-blue-700">
                {formatRupiah(finalCheckoutPrice)}
              </div>
            </div>

            <button
              onClick={handleSimulatePaymentSuccess}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" /> Simulasikan Pembayaran
              Berhasil
            </button>
          </div>
        </div>
      )}
      {/* MODAL LOGIN RAHASIA ADMIN */}
{showAdminLogin && (
  <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-amber-600" />
          <h3 className="font-extrabold text-slate-900 text-base">Verifikasi Admin CMS</h3>
        </div>
        <button
          onClick={() => {
            setShowAdminLogin(false);
            setAdminPinInput('');
          }}
          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-slate-500">
        Masukkan PIN Rahasia Admin untuk membuka panel pengelolaan soal & kupon.
      </p>

      <input
        type="password"
        value={adminPinInput}
        onChange={(e) => setAdminPinInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (adminPinInput === SECRET_ADMIN_PIN) {
              setIsAdminUnlocked(true);
              setRole('admin');
              setActiveView('admin');
              setShowAdminLogin(false);
              setAdminPinInput('');
              showToast('Berhasil masuk ke Admin CMS!');
            } else {
              showToast('PIN Admin tidak sesuai!', 'error');
            }
          }
        }}
        placeholder="Ketik PIN Admin..."
        autoFocus
        className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-bold tracking-widest text-center focus:outline-none focus:border-blue-600"
      />

      <button
        onClick={() => {
          if (adminPinInput === SECRET_ADMIN_PIN) {
            setIsAdminUnlocked(true);
            setRole('admin');
            setActiveView('admin');
            setShowAdminLogin(false);
            setAdminPinInput('');
            showToast('Berhasil masuk ke Admin CMS!');
          } else {
            showToast('PIN Admin tidak sesuai!', 'error');
          }
        }}
        className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs"
      >
        Buka Dashboard Admin
      </button>
    </div>
  </div>
)}
    </div>
  );
}

// ==========================================
// 14. TEMPLATE JSON SIAP IMPORT & PANEL ADMIN CMS LENGKAP
// ==========================================
const READY_IMPORT_JSON_TEMPLATE = [
  {
    category: 'TWK',
    isFigural: false,
    subtopic: 'Integritas & Tata Kelola Birokrasi Digital',
    text: 'Seorang pejabat pengadaan diminta oleh atasannya secara lisan untuk memenangkan perusahaan milik kerabat atasan dengan imbalan promosi jabatan tahun depan. Sikap berintegritas yang sesuai nilai dasar ASN BerAKHLAK dan peraturan pengadaan adalah...',
    options: [
      {
        key: 'A',
        text: 'Menolak permintaan tersebut secara tegas dan sopan dengan merujuk aturan pengadaan yang akuntabel, serta mendokumentasikan proses seleksi secara transparan di sistem e-Procurement.',
        score: 5,
      },
      {
        key: 'B',
        text: 'Mengikuti arahan atasan karena loyalitas kepada pimpinan merupakan kewajiban mutlak ASN.',
        score: 0,
      },
      {
        key: 'C',
        text: 'Meminta izin cuti panjang agar pejabat lain yang menandatangani penetapan pemenang tender.',
        score: 0,
      },
      {
        key: 'D',
        text: 'Meloloskan perusahaan kerabat atasan asalkan harganya masih di bawah pagu anggaran maksimal.',
        score: 0,
      },
      {
        key: 'E',
        text: 'Menyebarkan rekaman percakapan pribadi ke media sosial sebelum melapor ke kanal pengaduan resmi.',
        score: 0,
      },
    ],
    keyConcept:
      'Loyalitas ASN adalah loyal pada ideologi Pancasila, UUD 1945, dan peraturan perundang-undangan — BUKAN loyal buta pada perintah atasan yang melanggar hukum.',
    correctReason:
      'Opsi A benar karena menegakkan prinsip akuntabilitas dan persaingan sehat melalui sistem elektronik resmi serta menolak intervensi konflik kepentingan secara profesional.',
    optionExplanations: {
      A: 'Benar (Skor 5): Menolak intervensi ilegal secara profesional dan menjaga transparansi e-Procurement.',
      B: 'Salah: Salah kaprah memaknai nilai Loyal pada perintah yang melanggar hukum.',
      C: 'Salah: Menghindar secara pasif tanpa mencegah potensi tindak pidana korupsi.',
      D: 'Salah: Tetap merupakan persekongkolan tender yang melanggar Perpres Pengadaan Barang/Jasa.',
      E: 'Salah: Tidak mengikuti prosedur pelaporan Whistleblowing System (WBS) resmi instansi.',
    },
  },
  {
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Serial Rotasi Panah 90° & Titik Sudut',
    text: 'Amati pola rotasi panah sebesar 90° searah jarum jam dan perubahan warna lingkaran kecil dari Gambar 1 hingga Gambar 4 berikut. Pilihlah Gambar 5 yang paling tepat!',
    questionSvg: buildStrip4Svg([
      rawArrowInner(0, 90, true),
      rawArrowInner(90, 180, false),
      rawArrowInner(180, 270, true),
      rawArrowInner(270, 0, false),
    ]),
    options: [
      {
        key: 'A',
        text: 'Panah 0° (atas), titik biru penuh di kanan (90°)',
        svg: drawArrowMarker(0, 90, true),
        score: 5,
      },
      {
        key: 'B',
        text: 'Panah 0° (atas), titik putih kosong di kanan (90°)',
        svg: drawArrowMarker(0, 90, false),
        score: 0,
      },
      {
        key: 'C',
        text: 'Panah 90° (kanan), titik biru penuh di bawah (180°)',
        svg: drawArrowMarker(90, 180, true),
        score: 0,
      },
      {
        key: 'D',
        text: 'Panah 180° (bawah), titik biru penuh di kanan (90°)',
        svg: drawArrowMarker(180, 90, true),
        score: 0,
      },
      {
        key: 'E',
        text: 'Panah 0° (atas), titik biru penuh di kiri (270°)',
        svg: drawArrowMarker(0, 270, true),
        score: 0,
      },
    ],
    keyConcept:
      'Siklus Rotasi +90° (4 Langkah): Gambar ke-5 akan selalu kembali ke sudut orientasi Gambar ke-1 dengan warna titik ganjil (Biru Penuh).',
    correctReason:
      'Panah berputar +90° searah jarum jam (0° → 90° → 180° → 270° → 0°) dan titik bergeser +90° searah jarum jam (90° → 180° → 270° → 0° → 90°) dengan pola warna Penuh-Kosong-Penuh-Kosong-Penuh.',
    optionExplanations: {
      A: 'Benar (Skor 5): Arah panah kembali ke 0° (atas), titik di 90° (kanan) berwarna biru penuh.',
      B: 'Salah: Warna titik seharusnya biru penuh pada urutan ganjil ke-5.',
      C: 'Salah: Kelebihan rotasi 90°.',
      D: 'Salah: Arah panah terbalik ke 180°.',
      E: 'Salah: Posisi titik salah di sebelah kiri (270°).',
    },
  },
  {
    category: 'TKP',
    isFigural: false,
    subtopic: 'Pelayanan Publik & Digitalisasi',
    text: 'Aplikasi antrean daring puskesmas tempat Anda bertugas tiba-tiba melambat saat jam sibuk pagi hari sehingga pasien mulai mengeluh di ruang pendaftaran. Tindakan Anda yang paling efektif adalah...',
    options: [
      {
        key: 'A',
        text: 'Menenangkan pasien dengan sopan, segera menerapkan prosedur antrean cadangan terukur agar layanan medis tetap berjalan lancar sembari melapor ke tim IT untuk pemulihan sistem.',
        score: 5,
      },
      {
        key: 'B',
        text: 'Menghubungi tim IT dan meminta seluruh pasien menunggu dengan sabar sampai aplikasi pulih kembali.',
        score: 4,
      },
      {
        key: 'C',
        text: 'Menjelaskan kepada pasien bahwa gangguan jaringan merupakan kendala dari pusat yang sering terjadi.',
        score: 3,
      },
      {
        key: 'D',
        text: 'Menutup sementara loket pendaftaran selama satu jam agar situasi ruang tunggu tidak gaduh.',
        score: 2,
      },
      {
        key: 'E',
        text: 'Meminta pasien pulang dan mendaftar ulang pada keesokan harinya.',
        score: 1,
      },
    ],
    keyConcept:
      'TKP Pelayanan Publik: Komunikasi empatik + Mitigasi/SOP cadangan agar layanan tidak berhenti + Koordinasi teknis.',
    correctReason:
      'Opsi A meraih bobot tertinggi (5 poin) karena menjaga keberlangsungan layanan publik lewat SOP kontingensi sekaligus mengoordinasikan perbaikan teknis secara paralel.',
    optionExplanations: {
      A: 'Poin 5 (Terbaik): Empatik, menjalankan SOP cadangan sehingga layanan jalan terus, dan koordinasi IT.',
      B: 'Poin 4: Sudah melapor ke IT, tetapi pelayanan sempat terhenti menunggu sistem.',
      C: 'Poin 3: Sekadar memberi alasan normatif tanpa langkah solusi.',
      D: 'Poin 2: Menghentikan layanan publik saat jam krusial.',
      E: 'Poin 1: Mengabaikan hak pelayanan kesehatan masyarakat.',
    },
  },
];

function AdminCMSPanel({
  packages,
  setPackages,
  coupons,
  setCoupons,
  transactions,
  showToast,
  onZoom,
  formatRupiah,
  copyText,
}) {
  const [selectedPkgId, setSelectedPkgId] = useState(packages[0]?.id || '');
  const [adminTab, setAdminTab] = useState('bkn110'); // 'bkn110' | 'manual' | 'aigen' | 'bulk' | 'monetize'

  const activePkg = useMemo(
    () => packages.find((p) => p.id === selectedPkgId) || packages[0],
    [packages, selectedPkgId]
  );

  // --- State Form Manual + TIU Figural ---
  const [mCat, setMCat] = useState('TIU');
  const [mIsFigural, setMIsFigural] = useState(true);
  const [mSubtopic, setMSubtopic] = useState('Figural — Pola Rotasi & Deret');
  const [mText, setMText] = useState('');
  const [mQSvg, setMQSvg] = useState('');
  const [mQImg, setMQImg] = useState('');
  const [mKeyConcept, setMKeyConcept] = useState('');
  const [mCorrectReason, setMCorrectReason] = useState('');
  const [mOptions, setMOptions] = useState([
    { key: 'A', text: '', svg: '', image: '', score: 5, reason: '' },
    { key: 'B', text: '', svg: '', image: '', score: 0, reason: '' },
    { key: 'C', text: '', svg: '', image: '', score: 0, reason: '' },
    { key: 'D', text: '', svg: '', image: '', score: 0, reason: '' },
    { key: 'E', text: '', svg: '', image: '', score: 0, reason: '' },
  ]);

  // --- State AI Generator ---
  const [aiCat, setAiCat] = useState('TIU_FIGURAL');
  const [aiTopic, setAiTopic] = useState(
    'Rotasi bangun panah dan perubahan jumlah titik sudut'
  );
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiPreviewQ, setAiPreviewQ] = useState(null);

  // --- State Bulk JSON ---
  const [bulkJsonInput, setBulkJsonInput] = useState(() =>
    JSON.stringify(READY_IMPORT_JSON_TEMPLATE, null, 2)
  );

  // --- State Kupon Baru ---
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState(20);

  if (!activePkg) return null;

  const qList = activePkg.questions || [];
  const twkCount = qList.filter((q) => q.category === 'TWK').length;
  const tiuCount = qList.filter((q) => q.category === 'TIU').length;
  const figCount = qList.filter((q) => isQuestionFigural(q)).length;
  const tkpCount = qList.filter((q) => q.category === 'TKP').length;
  const isComplete110 = twkCount === 30 && tiuCount === 35 && tkpCount === 45;

  const updateActivePackage = (updater) => {
    setPackages((prev) =>
      prev.map((p) => (p.id === activePkg.id ? updater(p) : p))
    );
  };

  // --- Pengaturan Mode Resmi 110 Soal BKN ---
  const handleApplyOfficialBKNConfig = () => {
    updateActivePackage((p) => ({
      ...p,
      durationMinutes: 100,
      lockOfficialBKN: true,
    }));
    showToast(
      'Standar Resmi BKN diaktifkan: Durasi 100 Menit & Passing Grade Mutlak 65 / 80 / 166!'
    );
  };

  const handleAutoFillTo110Quota = () => {
    const curTWK = qList.filter((q) => q.category === 'TWK');
    const curTIU = qList.filter((q) => q.category === 'TIU');
    const curTKP = qList.filter((q) => q.category === 'TKP');

    const refTWK = OFFICIAL_110_QUESTIONS.filter((q) => q.category === 'TWK');
    const refTIU = OFFICIAL_110_QUESTIONS.filter((q) => q.category === 'TIU');
    const refTKP = OFFICIAL_110_QUESTIONS.filter((q) => q.category === 'TKP');

    const fillCategory = (currentArr, refArr, target, prefix) => {
      const out = currentArr.slice(0, target);
      let idx = 0;
      while (out.length < target) {
        const src = refArr[idx % refArr.length];
        out.push({
          ...src,
          id: `${activePkg.id}_${prefix}_auto_${Date.now()}_${out.length}`,
        });
        idx++;
      }
      return out;
    };

    const nextQuestions = [
      ...fillCategory(curTWK, refTWK, 30, 'twk'),
      ...fillCategory(curTIU, refTIU, 35, 'tiu'),
      ...fillCategory(curTKP, refTKP, 45, 'tkp'),
    ];

    updateActivePackage((p) => ({
      ...p,
      durationMinutes: 100,
      lockOfficialBKN: true,
      questions: nextQuestions,
    }));
    showToast(
      'Kuota paket berhasil digenapkan menjadi 110 Soal Resmi BKN (30 TWK + 35 TIU [Termasuk Figural] + 45 TKP)!'
    );
  };

  const handleCreateNewPackage = () => {
    const newId = 'pkg-custom-' + Date.now();
    const newPkg = {
      id: newId,
      title: `Paket Simulasi SKD Baru #${packages.length + 1}`,
      subtitle:
        'Paket kustom siap diisi soal TWK, TIU Figural & TKP standar BKN',
      isFree: true,
      lockOfficialBKN: true,
      price: 0,
      originalPrice: 50000,
      durationMinutes: 100,
      badge: 'PAKET KUSTOM BKN',
      questions: [],
    };
    setPackages((prev) => [...prev, newPkg]);
    setSelectedPkgId(newId);
    showToast(
      'Paket baru berhasil dibuat! Gunakan tombol Genapkan 110 Soal atau Bulk Import JSON.'
    );
  };

  // --- Upload Gambar File ke Base64 ---
  const handleImageUpload = (file, callback) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      callback(String(ev.target?.result || ''));
    };
    reader.readAsDataURL(file);
  };

  // --- Studio Pola Figural Instan (1-Klik di Form Manual) ---
  const loadFiguralPreset = (presetIndex) => {
    const preset =
      TIU_FIGURAL_QUESTIONS[presetIndex % TIU_FIGURAL_QUESTIONS.length];
    setMCat('TIU');
    setMIsFigural(true);
    setMSubtopic(preset.subtopic);
    setMText(preset.text);
    setMQSvg(preset.questionSvg || '');
    setMQImg('');
    setMKeyConcept(preset.keyConcept || '');
    setMCorrectReason(preset.correctReason || '');
    setMOptions(
      preset.options.map((o) => ({
        key: o.key,
        text: o.text || '',
        svg: o.svg || '',
        image: '',
        score: o.score,
        reason: preset.optionExplanations?.[o.key] || '',
      }))
    );
    showToast(`Template visual "${preset.subtopic}" dimuat ke editor!`);
  };

  const handleSaveManualQuestion = () => {
    if (!mText.trim()) {
      showToast('Teks pertanyaan wajib diisi!', 'error');
      return;
    }
    const optExp = {};
    mOptions.forEach((o) => {
      if (o.reason.trim()) optExp[o.key] = o.reason.trim();
    });

    const newQ = {
      id: `${activePkg.id}_manual_${Date.now()}`,
      category: mCat,
      isFigural: mIsFigural,
      subtopic: mSubtopic || `${mCat} Standar BKN`,
      text: mText.trim(),
      questionSvg: mIsFigural && mQSvg.trim() ? mQSvg.trim() : undefined,
      questionImage: mIsFigural && mQImg.trim() ? mQImg.trim() : undefined,
      options: mOptions.map((o) => ({
        key: o.key,
        text: o.text.trim() || `Opsi ${o.key}`,
        svg: mIsFigural && o.svg.trim() ? o.svg.trim() : undefined,
        image: mIsFigural && o.image.trim() ? o.image.trim() : undefined,
        score: Number(o.score || 0),
      })),
      keyConcept: mKeyConcept.trim() || `Konsep Resmi ${mCat} CAT BKN`,
      correctReason:
        mCorrectReason.trim() ||
        'Sesuai indikator kunci jawaban skor tertinggi.',
      optionExplanations: optExp,
    };

    updateActivePackage((p) => ({
      ...p,
      questions: [newQ, ...(p.questions || [])],
    }));
    showToast('Soal baru berhasil disimpan ke paket!');
  };

  // --- AI Generator Soal SKD & TIU Figural SVG ---
  const handleGenerateQuestionWithAI = async () => {
    setIsGeneratingAI(true);
    try {
      const isFigMode = aiCat === 'TIU_FIGURAL';
      const targetCat = isFigMode ? 'TIU' : aiCat;

      const schema = {
        type: 'OBJECT',
        properties: {
          subtopic: { type: 'STRING' },
          text: { type: 'STRING' },
          questionSvg: { type: 'STRING' },
          keyConcept: { type: 'STRING' },
          correctReason: { type: 'STRING' },
          options: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                key: { type: 'STRING' },
                text: { type: 'STRING' },
                svg: { type: 'STRING' },
                score: { type: 'INTEGER' },
                reason: { type: 'STRING' },
              },
              required: ['key', 'text', 'score', 'reason'],
            },
          },
        },
        required: [
          'subtopic',
          'text',
          'keyConcept',
          'correctReason',
          'options',
        ],
      };

      const prompt = isFigMode
        ? `Buatkan 1 soal CPNS kategori TIU FIGURAL BERGAMBAR menggunakan kode inline <svg viewBox="0 0 120 120"> yang valid dan bersih dengan topik: "${aiTopic}".
Sertakan questionSvg (misal viewBox="0 0 480 120" menampilkan deret 4 kotak gambar dan kotak ke-5 tanda "?") serta 5 pilihan A, B, C, D, E di mana masing-masing option memiliki field "svg" (<svg viewBox="0 0 120 120">...</svg>), deskripsi singkat di "text", tepat satu opsi benar berskor 5 (lainnya 0), beserta keyConcept, correctReason, dan reason per opsi.`
        : `Buatkan 1 soal HOTS SKD CPNS standar CAT BKN kategori ${targetCat} dengan topik: "${aiTopic}".
Aturan skor: ${
            targetCat === 'TKP'
              ? 'Setiap opsi A-E memiliki gradasi skor unik 1, 2, 3, 4, dan 5 sesuai SOP ASN BKN.'
              : 'Tepat satu opsi benar memiliki skor 5, empat pengecoh lainnya skor 0.'
          }
Kosongkan string questionSvg dan svg. Sertakan keyConcept, correctReason mendalam, dan reason untuk masing-masing opsi A-E.`;

      const generated = await callGeminiAPI(
        prompt,
        'Anda adalah Penyusun Bank Soal Resmi CAT SKD CPNS BKN.',
        schema
      );

      const optExp = {};
      (generated.options || []).forEach((o) => {
        optExp[o.key] = o.reason;
      });

      setAiPreviewQ({
        id: `${activePkg.id}_ai_${Date.now()}`,
        category: targetCat,
        isFigural: isFigMode,
        subtopic: generated.subtopic,
        text: generated.text,
        questionSvg:
          isFigMode && generated.questionSvg
            ? generated.questionSvg
            : undefined,
        options: (generated.options || []).map((o) => ({
          key: o.key,
          text: o.text,
          svg: isFigMode && o.svg ? o.svg : undefined,
          score: Number(o.score || 0),
        })),
        keyConcept: generated.keyConcept,
        correctReason: generated.correctReason,
        optionExplanations: optExp,
      });
      showToast(
        'Soal berhasil dirancang oleh AI! Periksa pratinjaunya di bawah.'
      );
    } catch (err) {
      showToast(
        'Gagal memanggil Gemini AI. Pastikan koneksi/API tersedia.',
        'error'
      );
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // --- Bulk Import & Download JSON Template ---
  const handleBulkImportJson = () => {
    try {
      const parsed = JSON.parse(bulkJsonInput);
      const arr = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(arr) || arr.length === 0) {
        showToast(
          'Format JSON harus berupa array soal yang tidak kosong!',
          'error'
        );
        return;
      }

      const normalized = arr.map((item, idx) => ({
        id: item.id || `${activePkg.id}_import_${Date.now()}_${idx}`,
        category: ['TWK', 'TIU', 'TKP'].includes(item.category)
          ? item.category
          : 'TWK',
        isFigural: Boolean(
          item.isFigural ||
            item.questionSvg ||
            item.questionImage ||
            (item.options || []).some((o) => o.svg || o.image)
        ),
        subtopic: item.subtopic || 'Bank Soal Import',
        text: item.text || 'Pertanyaan',
        questionSvg: item.questionSvg || undefined,
        questionImage: item.questionImage || undefined,
        options: (item.options || []).map((o) => ({
          key: o.key,
          text: o.text || `Opsi ${o.key}`,
          svg: o.svg || undefined,
          image: o.image || undefined,
          score: Number(o.score ?? 0),
        })),
        keyConcept: item.keyConcept || 'Konsep Kunci Standar BKN',
        correctReason:
          item.correctReason ||
          item.explanation ||
          'Penjelasan kunci jawaban benar.',
        optionExplanations: item.optionExplanations || {},
      }));

      updateActivePackage((p) => ({
        ...p,
        questions: [...normalized, ...(p.questions || [])],
      }));
      showToast(
        `Berhasil mengimpor ${normalized.length} soal (termasuk soal Figural bergambar) ke "${activePkg.title}"!`
      );
    } catch (e) {
      showToast(
        'JSON tidak valid! Periksa tanda koma atau kurung kurawal.',
        'error'
      );
    }
  };

  const handleDownloadJsonTemplateFile = () => {
    const jsonStr = JSON.stringify(READY_IMPORT_JSON_TEMPLATE, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-paket-soal-cpns-figural-bkn.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(
      'File template-paket-soal-cpns-figural-bkn.json berhasil diunduh!'
    );
  };

  const totalRevenue = transactions.reduce(
    (acc, t) => acc + Number(t.amountPaid || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header Admin & Pemilih Paket */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Back-Office Admin CMS & Studio TIU Figural
          </h1>
          <p className="text-xs text-slate-500">
            Kelola Mode Resmi 110 Soal BKN, Soal Bergambar TIU Figural
            (SVG/Upload), AI Generator, & Template JSON
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activePkg.id}
            onChange={(e) => setSelectedPkgId(e.target.value)}
            className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold bg-slate-50"
          >
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.questions?.length || 0} Soal)
              </option>
            ))}
          </select>
          <button
            onClick={handleCreateNewPackage}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Paket Baru
          </button>
        </div>
      </div>

      {/* Navigasi Tab Admin */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'bkn110',
            label: '1. Pengaturan & Kuota 110 Soal BKN',
            icon: Sliders,
          },
          {
            id: 'manual',
            label: '2. Editor Soal & Studio TIU Figural',
            icon: ImageIcon,
          },
          {
            id: 'aigen',
            label: '3. AI Pembuat Soal & Figural SVG',
            icon: Sparkles,
          },
          {
            id: 'bulk',
            label: '4. Bulk Import & Template JSON',
            icon: FileJson,
          },
          { id: 'monetize', label: '5. Transaksi QRIS & Kupon', icon: Wallet },
        ].map((t) => {
          const IconComp = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setAdminTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition ${
                adminTab === t.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <IconComp className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VALIDATOR & PENGATURAN MODE 110 SOAL RESMI BKN */}
      {adminTab === 'bkn110' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-extrabold text-base sm:text-lg text-slate-900">
                Validator Kuota 110 Soal Resmi CAT BKN — {activePkg.title}
              </h2>
              <p className="text-xs text-slate-500">
                Standar Kepmenpan-RB: 30 TWK + 35 TIU (disarankan 5–10 Figural)
                + 45 TKP = 110 Soal (Durasi 100 Menit)
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                isComplete110
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isComplete110
                ? '✓ MEMENUHI STANDAR 110 SOAL BKN'
                : `TERISI ${qList.length} / 110 SOAL`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: 'Kuota TWK',
                cur: twkCount,
                target: 30,
                note: 'Ambang Batas Umum: 65 (Maks 150)',
                color: 'bg-rose-500',
              },
              {
                title: 'Kuota TIU (+ Figural)',
                cur: tiuCount,
                target: 35,
                note: `Termasuk ${figCount} Soal Figural • PG: 80`,
                color: 'bg-blue-600',
              },
              {
                title: 'Kuota TKP',
                cur: tkpCount,
                target: 45,
                note: 'Ambang Batas Umum: 166 (Maks 225)',
                color: 'bg-emerald-600',
              },
              {
                title: 'Total Keseluruhan',
                cur: qList.length,
                target: 110,
                note: `Durasi: ${activePkg.durationMinutes} Menit • Maks 550`,
                color: 'bg-indigo-600',
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex justify-between text-xs font-extrabold text-slate-700">
                  <span>{item.title}</span>
                  <span>
                    {item.cur} / {item.target}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.color}`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((item.cur / item.target) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">{item.note}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleApplyOfficialBKNConfig}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs flex items-center gap-2"
            >
              <Settings2 className="w-4 h-4" /> Kunci Standar BKN (100 Menit &
              PG 65/80/166)
            </button>
            <button
              onClick={handleAutoFillTo110Quota}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm"
            >
              <Wand2 className="w-4 h-4" /> Genapkan Kuota 110 Soal Otomatis (30
              TWK + 35 TIU + 45 TKP)
            </button>
          </div>

          {/* Daftar Ringkas Soal dalam Paket */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="text-xs font-extrabold text-slate-700">
              Daftar Soal di Paket Ini ({qList.length} Soal):
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {qList.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-black text-slate-500 w-10 shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-bold shrink-0">
                      {q.category}
                    </span>
                    {isQuestionFigural(q) && (
                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-extrabold shrink-0">
                        FIGURAL
                      </span>
                    )}
                    <span className="truncate text-slate-700 font-medium">
                      {q.text}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      updateActivePackage((p) => ({
                        ...p,
                        questions: (p.questions || []).filter(
                          (item) => item.id !== q.id
                        ),
                      }));
                      showToast(`Soal #${idx + 1} dihapus.`);
                    }}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EDITOR SOAL MANUAL & STUDIO POLA TIU FIGURAL */}
      {adminTab === 'manual' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-extrabold text-base sm:text-lg text-slate-900">
                Tambah Soal Baru & Studio Visual TIU Figural
              </h2>
              <p className="text-xs text-slate-500">
                Mendukung unggah file gambar (PNG/JPG/SVG), kode vektor SVG
                tajam, maupun generator pola Figural 1-klik
              </p>
            </div>
            <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-extrabold cursor-pointer">
              <input
                type="checkbox"
                checked={mIsFigural}
                onChange={(e) => setMIsFigural(e.target.checked)}
              />
              Mode Soal Bergambar / TIU Figural
            </label>
          </div>

          {mIsFigural && (
            <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-indigo-600" /> Studio Pola
                Figural Instan (Klik untuk Muat SVG Soal + Opsi A–E):
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { idx: 0, label: 'Serial Rotasi Panah 45°' },
                  { idx: 1, label: 'Deret Sisi Poligon & Titik' },
                  { idx: 2, label: 'Analogi Pencerminan Gambar' },
                  { idx: 3, label: 'Matriks Gambar 3×3' },
                  { idx: 4, label: 'Ketidaksamaan (Odd-One-Out)' },
                ].map((p) => (
                  <button
                    key={p.idx}
                    type="button"
                    onClick={() => loadFiguralPreset(p.idx)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-indigo-600 hover:text-white text-indigo-900 border border-indigo-300 text-xs font-bold transition"
                  >
                    + {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Kategori Sub-tes
              </label>
              <select
                value={mCat}
                onChange={(e) => setMCat(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold"
              >
                <option value="TWK">TWK (Tes Wawasan Kebangsaan)</option>
                <option value="TIU">TIU (Tes Intelegensia Umum)</option>
                <option value="TKP">
                  TKP (Tes Karakteristik Pribadi — Skala 1–5)
                </option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Sub-topik Kisi-kisi
              </label>
              <input
                type="text"
                value={mSubtopic}
                onChange={(e) => setMSubtopic(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Narasi Pertanyaan
            </label>
            <textarea
              rows={3}
              value={mText}
              onChange={(e) => setMText(e.target.value)}
              placeholder="Tuliskan skenario soal..."
              className="w-full border border-slate-300 rounded-xl p-3 text-xs"
            />
          </div>

          {mIsFigural && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800">
                  Visual / Gambar Batang Pertanyaan
                </span>
                <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold cursor-pointer flex items-center gap-1.5 hover:bg-slate-100">
                  <Upload className="w-3.5 h-3.5 text-blue-600" /> Upload File
                  Gambar
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(e.target.files?.[0], (b64) => {
                        setMQImg(b64);
                        setMQSvg('');
                      })
                    }
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={mQSvg}
                onChange={(e) => setMQSvg(e.target.value)}
                placeholder="Atau tempelkan kode inline <svg>...</svg> untuk gambar soal..."
                className="w-full border border-slate-300 rounded-xl p-2.5 text-xs font-mono"
              />
              {(mQSvg || mQImg) && (
                <div className="max-w-md">
                  <QuestionVisualRenderer
                    svgString={mQSvg}
                    imageUrl={mQImg}
                    onZoom={onZoom}
                    sizeClass="max-h-40"
                  />
                </div>
              )}
            </div>
          )}

          {/* Editor Opsi A - E */}
          <div className="space-y-3">
            <div className="text-xs font-extrabold text-slate-800">
              Pilihan Jawaban A–E, Skor & Alasan Pengecoh
            </div>
            {mOptions.map((opt, idx) => (
              <div
                key={opt.key}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-extrabold text-xs flex items-center justify-center">
                    {opt.key}
                  </span>
                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMOptions((prev) =>
                        prev.map((o, i) =>
                          i === idx ? { ...o, text: val } : o
                        )
                      );
                    }}
                    placeholder={`Teks / label Opsi ${opt.key}`}
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
                  />
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold text-slate-600">
                      Skor:
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={opt.score}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setMOptions((prev) =>
                          prev.map((o, i) =>
                            i === idx ? { ...o, score: val } : o
                          )
                        );
                      }}
                      className="w-16 border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-extrabold bg-white text-center"
                    />
                  </div>
                </div>

                {mIsFigural && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={opt.svg}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMOptions((prev) =>
                          prev.map((o, i) =>
                            i === idx ? { ...o, svg: val } : o
                          )
                        );
                      }}
                      placeholder={`Kode <svg> Opsi ${opt.key} (opsional)`}
                      className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] font-mono bg-white"
                    />
                    <label className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold cursor-pointer">
                      Upload Gambar {opt.key}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0], (b64) => {
                            setMOptions((prev) =>
                              prev.map((o, i) =>
                                i === idx ? { ...o, image: b64, svg: '' } : o
                              )
                            );
                          })
                        }
                      />
                    </label>
                    {(opt.svg || opt.image) && (
                      <div className="w-16">
                        <QuestionVisualRenderer
                          svgString={opt.svg}
                          imageUrl={opt.image}
                          sizeClass="h-12"
                        />
                      </div>
                    )}
                  </div>
                )}

                <input
                  type="text"
                  value={opt.reason}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMOptions((prev) =>
                      prev.map((o, i) =>
                        i === idx ? { ...o, reason: val } : o
                      )
                    );
                  }}
                  placeholder={`Alasan mengapa Opsi ${opt.key} benar / salah...`}
                  className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-xs bg-white"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Konsep Kunci & Trik Cepat
              </label>
              <input
                type="text"
                value={mKeyConcept}
                onChange={(e) => setMKeyConcept(e.target.value)}
                placeholder="Rumus atau aturan inti..."
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Alasan Lengkap Mengapa Kunci Jawaban Benar
              </label>
              <input
                type="text"
                value={mCorrectReason}
                onChange={(e) => setMCorrectReason(e.target.value)}
                placeholder="Penjelasan langkah demi langkah..."
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            onClick={handleSaveManualQuestion}
            className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4" /> Simpan Soal ke Paket "
            {activePkg.title}"
          </button>
        </div>
      )}

      {/* TAB 3: AI GENERATOR SOAL SKD & TIU FIGURAL SVG */}
      {adminTab === 'aigen' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div>
            <h2 className="font-extrabold text-base sm:text-lg text-slate-900">
              AI Pembuat Soal SKD HOTS & TIU Figural Bergambar (Gemini API)
            </h2>
            <p className="text-xs text-slate-500">
              Otomatis merancang soal baru lengkap dengan vektor SVG Figural,
              bobot TKP 1–5, alasan jawaban benar, dan analisis pengecoh A–E
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Jenis Soal
              </label>
              <select
                value={aiCat}
                onChange={(e) => setAiCat(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-xs font-bold"
              >
                <option value="TIU_FIGURAL">
                  TIU — Figural Bergambar (Generate SVG)
                </option>
                <option value="TWK">TWK — Penalaran HOTS</option>
                <option value="TIU">
                  TIU — Numerik / Silogisme / Tabel X-Y
                </option>
                <option value="TKP">
                  TKP — Studi Kasus Birokrasi (Skala 1–5)
                </option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Topik / Instruksi Spesifik
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  onClick={handleGenerateQuestionWithAI}
                  disabled={isGeneratingAI}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs flex items-center gap-1.5 shrink-0"
                >
                  <Sparkles className="w-4 h-4" />{' '}
                  {isGeneratingAI ? 'Merancang...' : 'Generate AI'}
                </button>
              </div>
            </div>
          </div>

          {aiPreviewQ && (
            <div className="p-5 rounded-2xl bg-slate-50 border-2 border-indigo-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-indigo-900">
                  Pratinjau Hasil AI ({aiPreviewQ.category} •{' '}
                  {aiPreviewQ.subtopic})
                </span>
                <button
                  onClick={() => {
                    updateActivePackage((p) => ({
                      ...p,
                      questions: [aiPreviewQ, ...(p.questions || [])],
                    }));
                    setAiPreviewQ(null);
                    showToast('Soal hasil AI berhasil ditambahkan ke paket!');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                >
                  + Masukkan ke Paket
                </button>
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-900 whitespace-pre-line">
                {aiPreviewQ.text}
              </p>
              {aiPreviewQ.questionSvg && (
                <div className="max-w-lg">
                  <QuestionVisualRenderer
                    svgString={aiPreviewQ.questionSvg}
                    onZoom={onZoom}
                    sizeClass="max-h-48"
                  />
                </div>
              )}
              <AnswerCorrectionDetailCard
                question={aiPreviewQ}
                chosenKey={aiPreviewQ.options.find((o) => o.score === 5)?.key}
                onZoom={onZoom}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BULK IMPORT & TEMPLATE JSON SIAP PAKAI (TERMASUK TIU FIGURAL) */}
      {adminTab === 'bulk' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-extrabold text-base sm:text-lg text-slate-900">
                Bulk Import & Template Paket Soal JSON (TWK, TIU Figural SVG, &
                TKP)
              </h2>
              <p className="text-xs text-slate-500">
                Mendukung atribut{' '}
                <code className="bg-slate-100 px-1 rounded">questionSvg</code>,{' '}
                <code className="bg-slate-100 px-1 rounded">options[].svg</code>
                , bobot TKP 1–5, dan alasan per opsi
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setBulkJsonInput(
                    JSON.stringify(READY_IMPORT_JSON_TEMPLATE, null, 2)
                  );
                  showToast(
                    'Template contoh JSON (TWK + TIU Figural SVG + TKP) dimuat!'
                  );
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                Muat Contoh Template JSON
              </button>
              <button
                onClick={() =>
                  copyText(
                    JSON.stringify(READY_IMPORT_JSON_TEMPLATE, null, 2),
                    'Template JSON'
                  )
                }
                className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Salin JSON
              </button>
              <button
                onClick={handleDownloadJsonTemplateFile}
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <FileJson className="w-3.5 h-3.5" /> Unduh File Template .JSON
              </button>
            </div>
          </div>

          <textarea
            rows={14}
            value={bulkJsonInput}
            onChange={(e) => setBulkJsonInput(e.target.value)}
            className="w-full border border-slate-300 rounded-xl p-3.5 text-xs font-mono bg-slate-950 text-emerald-300"
          />

          <button
            onClick={handleBulkImportJson}
            className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-sm"
          >
            <Upload className="w-4 h-4" /> Import Seluruh Soal JSON ke Paket "
            {activePkg.title}"
          </button>
        </div>
      )}

      {/* TAB 5: LAPORAN TRANSAKSI QRIS & KELOLA KUPON */}
      {adminTab === 'monetize' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-base">
                Laporan Transaksi QRIS
              </h3>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                Total Omzet: {formatRupiah(totalRevenue)}
              </span>
            </div>
            {transactions.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl">
                Belum ada transaksi. Coba lakukan simulasi pembelian paket VIP
                dari mode Peserta.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2.5 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {tx.packageTitle}
                      </div>
                      <div className="text-slate-500">
                        {tx.buyerName} • Kupon: {tx.couponUsed}
                      </div>
                    </div>
                    <span className="font-extrabold text-emerald-700">
                      {formatRupiah(tx.amountPaid)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h3 className="font-extrabold text-slate-900 text-base">
              Kelola Kode Kupon Diskon
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value)}
                placeholder="KODEKUPON"
                className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs uppercase font-bold"
              />
              <input
                type="number"
                min={5}
                max={90}
                value={newCouponPct}
                onChange={(e) => setNewCouponPct(Number(e.target.value))}
                className="w-20 border border-slate-300 rounded-xl px-2 py-2 text-xs font-bold text-center"
              />
              <button
                onClick={() => {
                  const clean = newCouponCode.trim().toUpperCase();
                  if (!clean) return;
                  setCoupons((prev) => [
                    ...prev,
                    {
                      code: clean,
                      discountPercent: newCouponPct,
                      description: `Diskon Promo ${newCouponPct}%`,
                    },
                  ]);
                  setNewCouponCode('');
                  showToast(`Kupon ${clean} (-${newCouponPct}%) ditambahkan!`);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold"
              >
                Tambah
              </button>
            </div>
            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-mono font-black text-slate-900 mr-2">
                      {c.code}
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Diskon {c.discountPercent}%
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      setCoupons((prev) =>
                        prev.filter((item) => item.code !== c.code)
                      )
                    }
                    className="text-rose-600 hover:underline font-bold"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
