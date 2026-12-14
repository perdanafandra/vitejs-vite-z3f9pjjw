// @ts-nocheck
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen, Clock, Trophy, CheckCircle2, XCircle, AlertTriangle,
  Lock, Unlock, QrCode, Sparkles, Upload, Plus, Trash2, User,
  ShieldCheck, ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  Flag, Send, Copy, Wallet, RefreshCw, FileJson,
  LayoutDashboard, Tag, Play, Eye, BrainCircuit, Zap, Lightbulb,
  BookMarked, Image as ImageIcon, ZoomIn, Wand2,
  Award, X, Edit3, Grid, LogOut, Mail, BarChart3, Check,
  ArrowRight, Users, Target, HelpCircle, Maximize2, Minimize2,
  Search, Download, FileText, Database, Save,
  Key, MessageCircle, CreditCard, ExternalLink
} from 'lucide-react';

// ==========================================
// 1. HELPER PEMANGGILAN GEMINI API (EXPONENTIAL BACKOFF)
// ==========================================
async function callGeminiAPI(prompt, systemInstruction = "", jsonSchema = null) {
  const apiKey = "";
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
  };

  if (systemInstruction) {
    payload.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  if (jsonSchema) {
    payload.generationConfig = {
      responseMimeType: "application/json",
      responseSchema: jsonSchema
    };
  }

  const delays = [1000, 2000, 4000];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Respons AI kosong");
      return jsonSchema ? JSON.parse(text) : text;
    } catch (err) {
      if (attempt === delays.length) throw err;
      await new Promise(r => setTimeout(r, delays[attempt]));
    }
  }
}

// ==========================================
// 2. MESIN GENERATOR SVG VEKTOR TIU FIGURAL (TAJAM & RESPONSIF)
// ==========================================
const svgWrap = (inner, w = 120, h = 120) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" height="100%">
    <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
    ${inner}
  </svg>`;

// Helper bentuk-bentuk geometris untuk menyusun soal Figural asli
const drawArrowMarker = (angle = 0, dotAngle = 90, filledDot = true, extraLine = false) => {
  return svgWrap(`
    <g transform="translate(60,60) rotate(${angle})">
      <line x1="0" y1="30" x2="0" y2="-28" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
      <polygon points="0,-38 -11,-20 11,-20" fill="#0f172a"/>
      ${extraLine ? '<line x1="-14" y1="12" x2="14" y2="12" stroke="#0f172a" stroke-width="3.5"/>' : '<line x1="-10" y1="28" x2="10" y2="28" stroke="#0f172a" stroke-width="3.5"/>'}
    </g>
    <g transform="translate(60,60) rotate(${dotAngle})">
      <circle cx="0" cy="-42" r="7" fill="${filledDot ? '#2563eb' : '#ffffff'}" stroke="#0f172a" stroke-width="3"/>
    </g>
  `);
};

const drawPolygonWithDots = (sides = 3, dots = 1, shaded = false, innerShape = 'none') => {
  const r = 36;
  const cx = 60, cy = 60;
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((i * 360) / sides - 90) * (Math.PI / 180);
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`);
  }
  const dotPositions = [
    [60, 60], [49, 52], [71, 52], [49, 69], [71, 69], [60, 44], [60, 75]
  ];
  let dotsSvg = '';
  if (dots === 1) {
    dotsSvg = `<circle cx="60" cy="60" r="5" fill="#0f172a"/>`;
  } else {
    const coords = dotPositions.slice(1, 1 + dots);
    dotsSvg = coords.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#0f172a"/>`).join('');
  }
  let extra = '';
  if (innerShape === 'circle') extra = `<circle cx="60" cy="60" r="17" fill="none" stroke="#2563eb" stroke-width="2.5"/>`;
  if (innerShape === 'cross') extra = `<line x1="45" y1="60" x2="75" y2="60" stroke="#2563eb" stroke-width="2.5"/><line x1="60" y1="45" x2="60" y2="75" stroke="#2563eb" stroke-width="2.5"/>`;

  return svgWrap(`
    <polygon points="${pts.join(' ')}" fill="${shaded ? '#dbeafe' : '#ffffff'}" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>
    ${extra}
    ${dotsSvg}
  `);
};

const drawQuadrantCell = (activeIdx = 0, diagMode = 'slash', cornerDot = 0) => {
  const quads = [
    [20, 20, 40, 40], // 0: Top-Left
    [60, 20, 40, 40], // 1: Top-Right
    [60, 60, 40, 40], // 2: Bottom-Right
    [20, 60, 40, 40]  // 3: Bottom-Left
  ];
  const dotCorners = [
    [30, 30], [90, 30], [90, 90], [30, 90]
  ];
  const [qx, qy, qw, qh] = quads[activeIdx % 4];
  const [dx, dy] = dotCorners[cornerDot % 4];

  return svgWrap(`
    <rect x="20" y="20" width="80" height="80" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <rect x="${qx}" y="${qy}" width="${qw}" height="${qh}" fill="#1e293b"/>
    <line x1="60" y1="20" x2="60" y2="100" stroke="#0f172a" stroke-width="2"/>
    <line x1="20" y1="60" x2="100" y2="60" stroke="#0f172a" stroke-width="2"/>
    ${diagMode === 'slash' ? '<line x1="20" y1="100" x2="100" y2="20" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/>' : ''}
    ${diagMode === 'backslash' ? '<line x1="20" y1="20" x2="100" y2="100" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/>' : ''}
    <circle cx="${dx}" cy="${dy}" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
  `);
};

const drawFlagMirror = (flipX = false, flipY = false, triFilled = true, flagBars = 2) => {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  return svgWrap(`
    <g transform="translate(60,60) scale(${sx},${sy})">
      <line x1="-18" y1="36" x2="-18" y2="-34" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
      <polygon points="-18,-34 26,-18 -18,-2" fill="${triFilled ? '#0f172a' : '#ffffff'}" stroke="#0f172a" stroke-width="3"/>
      ${flagBars >= 1 ? '<line x1="-18" y1="12" x2="12" y2="12" stroke="#2563eb" stroke-width="3.5"/>' : ''}
      ${flagBars >= 2 ? '<line x1="-18" y1="23" x2="4" y2="23" stroke="#2563eb" stroke-width="3.5"/>' : ''}
      <circle cx="-30" cy="-26" r="5.5" fill="${triFilled ? '#ffffff' : '#0f172a'}" stroke="#0f172a" stroke-width="2.5"/>
    </g>
  `);
};

// Banner Strip Soal Serial 4 Kotak -> "?"
const buildStrip4Svg = (cellsInner) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 124" width="100%" height="100%">
    <rect x="2" y="2" width="556" height="120" rx="12" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    ${cellsInner.map((cell, idx) => `
      <g transform="translate(${12 + idx * 108}, 10)">
        <rect x="0" y="0" width="96" height="96" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>
        <g transform="scale(0.8)">${cell}</g>
        <text x="48" y="110" text-anchor="middle" font-size="11" font-weight="bold" fill="#475569">Gambar ${idx + 1}</text>
      </g>
    `).join('')}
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
    ${[0, 1, 2].map(row =>
      [0, 1, 2].map(col => {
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
      }).join('')
    ).join('')}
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
    <circle cx="0" cy="-42" r="7" fill="${filledDot ? '#2563eb' : '#ffffff'}" stroke="#0f172a" stroke-width="3"/>
  </g>
`;

const rawPolyInner = (sides, dots, shaded = false) => {
  const r = 36, cx = 60, cy = 60;
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((i * 360) / sides - 90) * (Math.PI / 180);
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`);
  }
  const coords = [[60,60],[49,52],[71,52],[49,69],[71,69],[60,44],[60,75]];
  const used = dots === 1 ? [coords[0]] : coords.slice(1, 1 + dots);
  return `
    <polygon points="${pts.join(' ')}" fill="${shaded ? '#dbeafe' : '#ffffff'}" stroke="#0f172a" stroke-width="3.5"/>
    ${used.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#0f172a"/>`).join('')}
  `;
};

const rawMatrixCell = (shape = 'circle', count = 1, shaded = false) => {
  const fill = shaded ? '#1e293b' : '#ffffff';
  const offsets = count === 1 ? [[60, 60]] : count === 2 ? [[42, 60], [78, 60]] : [[40, 72], [80, 72], [60, 42]];
  return offsets.map(([x, y]) => {
    if (shape === 'circle') return `<circle cx="${x}" cy="${y}" r="13" fill="${fill}" stroke="#0f172a" stroke-width="3"/>`;
    if (shape === 'square') return `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" fill="${fill}" stroke="#0f172a" stroke-width="3"/>`;
    return `<polygon points="${x},${y - 14} ${x - 14},${y + 12} ${x + 14},${y + 12}" fill="${fill}" stroke="#0f172a" stroke-width="3"/>`;
  }).join('');
};

const drawMatrixOption = (shape, count, shaded) => svgWrap(rawMatrixCell(shape, count, shaded));

const drawClockHandSvg = (hAngle = 0, mAngle = 90, triCorner = 0) => {
  const corners = [[24, 24], [96, 24], [96, 96], [24, 96]];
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
    <rect x="${tx - 6}" y="${ty - 6}" width="12" height="12" rx="2" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
  `);
};

const rawClockInner = (hAngle, mAngle, triCorner) => {
  const corners = [[24, 24], [96, 24], [96, 96], [24, 96]];
  const [tx, ty] = corners[triCorner % 4];
  return `
    <circle cx="60" cy="60" r="36" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
    <g transform="translate(60,60) rotate(${hAngle})"><line x1="0" y1="0" x2="0" y2="-22" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/></g>
    <g transform="translate(60,60) rotate(${mAngle})"><line x1="0" y1="0" x2="0" y2="-31" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/></g>
    <circle cx="60" cy="60" r="4" fill="#0f172a"/>
    <rect x="${tx - 6}" y="${ty - 6}" width="12" height="12" rx="2" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
  `;
};

const drawSymmetryShape = (type) => {
  // Odd one out: 4 bentuk simetris / rotasi konsisten vs 1 terbalik cermin
  const shapes = {
    L_0: `<g transform="translate(60,60) rotate(0)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_90: `<g transform="translate(60,60) rotate(90)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_180: `<g transform="translate(60,60) rotate(180)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_270: `<g transform="translate(60,60) rotate(270)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`,
    L_MIRROR: `<g transform="translate(60,60) scale(-1,1) rotate(90)"><path d="M-18,-28 L-4,-28 L-4,14 L22,14 L22,28 L-18,28 Z" fill="#1e293b"/><circle cx="14" cy="-16" r="6" fill="#2563eb"/></g>`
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
      rawArrowInner(135, 90, false)
    ]),
    options: [
      { key: 'A', text: 'Panah 180°, titik biru penuh di atas (0°)', svg: drawArrowMarker(180, 0, true), score: 5 },
      { key: 'B', text: 'Panah 180°, titik putih kosong di atas (0°)', svg: drawArrowMarker(180, 0, false), score: 0 },
      { key: 'C', text: 'Panah 225°, titik biru penuh di atas (0°)', svg: drawArrowMarker(225, 0, true), score: 0 },
      { key: 'D', text: 'Panah 180°, titik biru penuh di bawah (180°)', svg: drawArrowMarker(180, 180, true), score: 0 },
      { key: 'E', text: 'Panah 90°, titik biru penuh di kanan (90°)', svg: drawArrowMarker(90, 90, true), score: 0 }
    ],
    keyConcept: 'Trik Figural Serial Multi-Elemen: Amati SATU elemen per langkah! (1) Panah berputar +45° searah jarum jam, (2) Titik berputar -90° berlawanan jarum jam, (3) Warna titik selang-seling Penuh–Kosong.',
    correctReason: 'Opsi A benar karena memenuhi ketiga aturan perubahan secara simultan:\n1. Panah berputar 45° searah jarum jam (0° → 45° → 90° → 135° → 180°/menunjuk lurus ke bawah).\n2. Lingkaran kecil bergerak 90° berlawanan arah jarum jam (Atas/0° → Kiri/270° → Bawah/180° → Kanan/90° → kembali ke Atas/0°).\n3. Warna lingkaran bergantian: Biru Penuh (1) → Putih Kosong (2) → Biru Penuh (3) → Putih Kosong (4) → Biru Penuh (5).',
    optionExplanations: {
      A: 'Benar (Skor 5): Panah 180° (bawah), posisi titik kembali di 0° (atas), dan warna titik biru penuh.',
      B: 'Salah (Jebakan Warna): Arah panah dan posisi titik benar, tetapi warna titik seharusnya biru penuh, bukan putih kosong.',
      C: 'Salah (Kelebihan Rotasi): Panah berputar terlalu jauh ke 225° (seharusnya 180°).',
      D: 'Salah (Arah Putar Titik Terbalik): Titik diletakkan di bawah (180°), padahal dari kanan (90°) berputar berlawanan jarum jam ke atas (0°).',
      E: 'Salah: Mengulang posisi Gambar 3 yang tidak sesuai kelanjutan deret.'
    }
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
      rawPolyInner(6, 4, true)
    ]),
    options: [
      { key: 'A', text: 'Segi-6 putih dengan 5 titik', svg: drawPolygonWithDots(6, 5, false), score: 0 },
      { key: 'B', text: 'Segi-7 biru arsir dengan 5 titik', svg: drawPolygonWithDots(7, 5, true), score: 0 },
      { key: 'C', text: 'Segi-7 putih tanpa arsir dengan 5 titik', svg: drawPolygonWithDots(7, 5, false), score: 5 },
      { key: 'D', text: 'Segi-8 putih tanpa arsir dengan 5 titik', svg: drawPolygonWithDots(8, 5, false), score: 0 },
      { key: 'E', text: 'Segi-7 putih tanpa arsir dengan 4 titik', svg: drawPolygonWithDots(7, 4, false), score: 0 }
    ],
    keyConcept: 'Deret Hitung Elemen Visual: Hitung jumlah sisi bangun luar (n + 1), jumlah noktah/titik di dalam (k + 1), serta pola selang-seling warna latar (Putih - Biru - Putih - Biru).',
    correctReason: 'Opsi C benar:\n• Jumlah sisi poligon bertambah +1 setiap langkah: Segitiga (3) → Persegi (4) → Segilima (5) → Segienam (6) → Segitujuh/Heptagon (7).\n• Jumlah titik hitam di dalam bertambah +1: 1 → 2 → 3 → 4 → 5 titik.\n• Arsiran bangun berselang-seling: Putih (1) → Biru (2) → Putih (3) → Biru (4) → Putih tanpa arsir (5).',
    optionExplanations: {
      A: 'Salah: Jumlah sisi masih tertahan di segi-6, padahal harus bertambah menjadi segi-7.',
      B: 'Salah (Jebakan Arsiran): Jumlah sisi (7) dan titik (5) sudah benar, namun warnanya biru arsir (seharusnya putih tanpa arsir).',
      C: 'Benar (Skor 5): Bangun segi-7 berwarna dasar putih dengan tepat 5 titik hitam di dalamnya.',
      D: 'Salah: Melompat langsung ke segi-8 (melewati segi-7).',
      E: 'Salah: Jumlah titik di dalam tidak bertambah (masih 4 titik, seharusnya 5 titik).'
    }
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
      { key: 'A', text: 'Cermin vertikal, bendera bawah hitam penuh, 2 garis biru', svg: drawFlagMirror(true, true, true, 2), score: 5 },
      { key: 'B', text: 'Cermin vertikal, bendera bawah putih kosong, 2 garis biru', svg: drawFlagMirror(true, true, false, 2), score: 0 },
      { key: 'C', text: 'Tanpa cermin horizontal, bendera bawah hitam, 2 garis biru', svg: drawFlagMirror(false, true, true, 2), score: 0 },
      { key: 'D', text: 'Cermin vertikal, bendera bawah hitam penuh, 1 garis biru', svg: drawFlagMirror(true, true, true, 1), score: 0 },
      { key: 'E', text: 'Cermin ke atas, bendera atas hitam penuh, 2 garis biru', svg: drawFlagMirror(true, false, true, 2), score: 0 }
    ],
    keyConcept: 'Analogi Figural (A → B :: C → D): Catat 3 perubahan eksak dari A ke B: (1) Pencerminan sumbu vertikal/kiri-kanan, (2) Inversi warna hitam ↔ putih pada bendera & lingkaran, (3) Penambahan +1 garis biru.',
    correctReason: 'Opsi A adalah jawaban yang tepat.\nTransformasi dari Gambar 1 ke Gambar 2 memiliki 3 kaidah:\n1. Dicerminkan secara horizontal (hadap kanan menjadi hadap kiri).\n2. Warna bendera segitiga dan lingkaran kecil mengalami inversi (hitam ↔ putih).\n3. Garis strip biru pada tiang bertambah +1 (dari 1 strip menjadi 2 strip).\n\nMaka Gambar 3 (bendera di bawah menghadap kanan, segitiga putih, lingkaran hitam, 1 strip biru) berubah menjadi: bendera tetap di bawah namun menghadap kiri, segitiga menjadi HITAM penuh, lingkaran menjadi PUTIH, dan strip biru menjadi 2 buah (Opsi A).',
    optionExplanations: {
      A: 'Benar (Skor 5): Dicerminkan kiri-kanan, warna segitiga terinversi jadi hitam penuh, lingkaran jadi putih, dan strip biru bertambah jadi 2.',
      B: 'Salah: Lupa melakukan inversi warna pada segitiga bendera (masih putih seperti Gambar 3).',
      C: 'Salah: Tidak dicerminkan kiri-kanan (arah bendera masih menghadap kanan).',
      D: 'Salah: Jumlah garis strip biru tidak bertambah (masih 1 garis).',
      E: 'Salah: Ikut mencerminkan sumbu atas-bawah sehingga bendera berpindah ke atas.'
    }
  },
  {
    id: 'fig_4',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Matriks Gambar 3x3 (Pola Baris & Kolom)',
    text: 'Perhatikan matriks gambar 3×3 berikut! Setiap baris dan kolom mengikuti aturan bentuk bangun, jumlah elemen, dan warna arsiran yang konsisten. Tentukan gambar yang tepat untuk mengisi kotak tanda tanya (?) di pojok kanan bawah!',
    questionSvg: buildMatrix3x3Svg([
      rawMatrixCell('circle', 1, false),   rawMatrixCell('square', 2, true),    rawMatrixCell('triangle', 3, false),
      rawMatrixCell('square', 3, false),   rawMatrixCell('triangle', 1, false), rawMatrixCell('circle', 2, true),
      rawMatrixCell('triangle', 2, true),  rawMatrixCell('circle', 3, false)
    ]),
    options: [
      { key: 'A', text: '1 Persegi putih (tanpa arsir)', svg: drawMatrixOption('square', 1, false), score: 5 },
      { key: 'B', text: '1 Persegi hitam (diarsir gelap)', svg: drawMatrixOption('square', 1, true), score: 0 },
      { key: 'C', text: '2 Persegi putih (tanpa arsir)', svg: drawMatrixOption('square', 2, false), score: 0 },
      { key: 'D', text: '1 Lingkaran putih (tanpa arsir)', svg: drawMatrixOption('circle', 1, false), score: 0 },
      { key: 'E', text: '1 Segitiga putih (tanpa arsir)', svg: drawMatrixOption('triangle', 1, false), score: 0 }
    ],
    keyConcept: 'Rumus Matriks Latin 3×3 CAT BKN: Pada setiap baris (dan kolom), setiap jenis bangun {Lingkaran, Persegi, Segitiga} dan jumlah elemen {1, 2, 3} harus muncul tepat SATU kali!',
    correctReason: 'Opsi A (1 Persegi putih tanpa arsir) benar.\nMari cek Baris ke-3:\n• Kolom 1: 2 Segitiga Hitam\n• Kolom 2: 3 Lingkaran Putih\n• Kolom 3 (?):\n  - Bentuk yang belum muncul di Baris 3 adalah PERSEGI.\n  - Jumlah elemen yang belum muncul di Baris 3 (sudah ada 2 dan 3) adalah 1 BUAH.\n  - Arsiran pada setiap baris selalu terdiri dari 2 kotak putih dan 1 kotak hitam (pada Baris 1 hitam di tengah, Baris 2 hitam di kanan, Baris 3 sudah ada hitam di kiri, sehingga kotak ke-3 wajib PUTIH tanpa arsir).',
    optionExplanations: {
      A: 'Benar (Skor 5): Melengkapi Baris 3 dan Kolom 3 secara sempurna (Bentuk Persegi, Jumlah 1, Warna Putih).',
      B: 'Salah (Jebakan Arsiran): Jika memilih hitam, maka Baris 3 akan memiliki 2 kotak hitam (melanggar pola 1 kotak hitam per baris).',
      C: 'Salah: Jumlah 2 sudah dipakai oleh 2 Segitiga di baris yang sama.',
      D: 'Salah: Bentuk Lingkaran sudah muncul di Baris 3 Kolom 2.',
      E: 'Salah: Bentuk Segitiga sudah muncul di Baris 3 Kolom 1.'
    }
  },
  {
    id: 'fig_5',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Ketidaksamaan Gambar (Odd-One-Out / Rotasi vs Cermin)',
    text: 'Empat dari lima gambar di bawah ini merupakan bangun yang IDENTIK dan hanya diputar (dirotasi) pada bidang datar. Manakah SATU gambar yang BERBEDA (merupakan hasil pencerminan/terbalik) dari keempat gambar lainnya?',
    options: [
      { key: 'A', text: 'Posisi Tegak 0°', svg: drawSymmetryShape('L_0'), score: 0 },
      { key: 'B', text: 'Rotasi 90° Searah Jarum Jam', svg: drawSymmetryShape('L_90'), score: 0 },
      { key: 'C', text: 'Rotasi 180°', svg: drawSymmetryShape('L_180'), score: 0 },
      { key: 'D', text: 'Hasil Pencerminan (Chiral/Terbalik)', svg: drawSymmetryShape('L_MIRROR'), score: 5 },
      { key: 'E', text: 'Rotasi 270° Searah Jarum Jam', svg: drawSymmetryShape('L_270'), score: 0 }
    ],
    keyConcept: 'Trik Cepat Figural Ketidaksamaan (Rotasi vs Refleksi): Bayangkan Anda berjalan dari ujung batang panjang menuju kaki pendek huruf "L". Pada bentuk normal, belokan kaki pendek dan titik biru berada di sisi KANAN. Jika berbelok ke KIRI, berarti gambar tersebut hasil CERMIN!',
    correctReason: 'Opsi D adalah satu-satunya gambar yang berbeda (anomali). Opsi A, B, C, dan E adalah bangun huruf L dengan titik biru di ruang cekungan dalam yang sama persis dan hanya diputar sebesar 0°, 90°, 180°, dan 270° searah jarum jam. Sebaliknya, Opsi D merupakan hasil pencerminan (refleksi) sehingga bagaimanapun diputar di bidang datar tidak akan pernah berimpit dengan keempat opsi lainnya.',
    optionExplanations: {
      A: 'Salah: Bangun acuan standar (rotasi 0°), kaki L mengarah ke kanan dengan titik biru di cekungan.',
      B: 'Salah: Sama persis dengan Opsi A yang diputar 90° searah jarum jam.',
      C: 'Salah: Sama persis dengan Opsi A yang diputar 180°.',
      D: 'Benar (Skor 5 — Gambar Berbeda): Merupakan bayangan cermin (orientasi kaki L berlawanan arah putaran).',
      E: 'Salah: Sama persis dengan Opsi A yang diputar 270° searah jarum jam.'
    }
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
      `<rect x="20" y="20" width="80" height="80" fill="#fff" stroke="#0f172a" stroke-width="3"/><rect x="20" y="60" width="40" height="40" fill="#1e293b"/><line x1="60" y1="20" x2="60" y2="100" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="60" x2="100" y2="60" stroke="#0f172a" stroke-width="2"/><line x1="20" y1="20" x2="100" y2="100" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="90" cy="90" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>`
    ]),
    options: [
      { key: 'A', text: 'Blok hitam Kiri-Atas, diagonal (/), titik kuning Kanan-Atas', svg: drawQuadrantCell(0, 'slash', 1), score: 5 },
      { key: 'B', text: 'Blok hitam Kiri-Atas, diagonal (\\), titik kuning Kanan-Atas', svg: drawQuadrantCell(0, 'backslash', 1), score: 0 },
      { key: 'C', text: 'Blok hitam Kanan-Atas, diagonal (/), titik kuning Kiri-Atas', svg: drawQuadrantCell(1, 'slash', 0), score: 0 },
      { key: 'D', text: 'Blok hitam Kiri-Atas, diagonal (/), titik kuning Kiri-Bawah', svg: drawQuadrantCell(0, 'slash', 3), score: 0 },
      { key: 'E', text: 'Blok hitam Kanan-Bawah, diagonal (/), titik kuning Kanan-Atas', svg: drawQuadrantCell(2, 'slash', 1), score: 0 }
    ],
    keyConcept: 'Siklus Periodik 4 Langkah: Jika elemen bergerak memutar 1 petak per langkah pada persegi 2×2, maka Gambar ke-5 pasti KEMBALI SAMA PERSIS dengan Gambar ke-1!',
    correctReason: 'Opsi A benar (identik dengan Gambar 1):\n1. Blok persegi hitam berpindah 1 kuadran searah jarum jam: Kiri-Atas (1) → Kanan-Atas (2) → Kanan-Bawah (3) → Kiri-Bawah (4) → kembali ke Kiri-Atas (5).\n2. Titik kuning berpindah 1 kuadran berlawanan jarum jam: Kanan-Atas (1) → Kiri-Atas (2) → Kiri-Bawah (3) → Kanan-Bawah (4) → kembali ke Kanan-Atas (5).\n3. Garis diagonal biru bergantian (/) lalu (\\), sehingga urutan ganjil ke-5 adalah (/).',
    optionExplanations: {
      A: 'Benar (Skor 5): Semua siklus 4 kuadran dan diagonal ganjil kembali tepat ke konfigurasi Gambar 1.',
      B: 'Salah: Arah garis diagonal terbalik menggunakan (\\), seharusnya (/).',
      C: 'Salah: Blok hitam melompat 2 kuadran ke Kanan-Atas.',
      D: 'Salah: Titik kuning berada di Kiri-Bawah, seharusnya di Kanan-Atas.',
      E: 'Salah: Posisi blok hitam salah di Kanan-Bawah.'
    }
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
      rawClockInner(270, 135, 3)
    ]),
    options: [
      { key: 'A', text: 'Jarum hitam 0°, jarum biru 135°, kotak Kiri-Atas', svg: drawClockHandSvg(0, 135, 0), score: 0 },
      { key: 'B', text: 'Jarum hitam 0°, jarum biru 180°, kotak Kiri-Atas', svg: drawClockHandSvg(0, 180, 0), score: 5 },
      { key: 'C', text: 'Jarum hitam 90°, jarum biru 180°, kotak Kiri-Atas', svg: drawClockHandSvg(90, 180, 0), score: 0 },
      { key: 'D', text: 'Jarum hitam 0°, jarum biru 180°, kotak Kanan-Atas', svg: drawClockHandSvg(0, 180, 1), score: 0 },
      { key: 'E', text: 'Jarum hitam 0°, jarum biru 225°, kotak Kiri-Atas', svg: drawClockHandSvg(0, 225, 0), score: 0 }
    ],
    keyConcept: 'Beda Kecepatan Sudut Dua Jarum: Jarum hitam berputar +90° per langkah, sedangkan jarum biru berputar +45° per langkah.',
    correctReason: 'Opsi B benar:\n• Jarum pendek hitam berputar +90° searah jarum jam setiap tahap: 0° → 90° → 180° → 270° → 360°/0° (tegak lurus ke atas).\n• Jarum panjang biru berputar +45° searah jarum jam setiap tahap: 0° → 45° → 90° → 135° → 180° (lurus ke bawah) sehingga membentuk garis lurus vertikal dengan jarum hitam.\n• Kotak kuning berpindah pojok searah jarum jam: Kiri-Atas → Kanan-Atas → Kanan-Bawah → Kiri-Bawah → kembali ke Kiri-Atas.',
    optionExplanations: {
      A: 'Salah: Jarum biru tidak ikut bergerak dari posisi Gambar 4 (masih 135°).',
      B: 'Benar (Skor 5): Jarum hitam di 0° (atas), jarum biru di 180° (bawah), dan kotak kuning di pojok Kiri-Atas.',
      C: 'Salah: Jarum hitam kelebihan putaran ke 90°.',
      D: 'Salah: Kotak kuning melompat ke Kanan-Atas (seharusnya Kiri-Atas).',
      E: 'Salah: Jarum biru berputar terlalu jauh ke 225°.'
    }
  },
  {
    id: 'fig_8',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Ketidaksamaan Komposisi Bangun & Titik (Odd-One-Out)',
    text: 'Perhatikan kelima gambar poligon berikut dengan saksama! Empat gambar memiliki hubungan matematis yang konsisten antara JUMLAH SISI bangun dengan JUMLAH TITIK di dalamnya. Manakah SATU gambar yang menyimpang dari aturan tersebut?',
    options: [
      { key: 'A', text: 'Segitiga dengan 2 titik di dalam', svg: drawPolygonWithDots(3, 2, false, 'none'), score: 0 },
      { key: 'B', text: 'Persegi dengan 3 titik di dalam', svg: drawPolygonWithDots(4, 3, true, 'none'), score: 0 },
      { key: 'C', text: 'Segilima dengan 4 titik di dalam', svg: drawPolygonWithDots(5, 4, false, 'none'), score: 0 },
      { key: 'D', text: 'Segienam dengan 6 titik di dalam', svg: drawPolygonWithDots(6, 6, true, 'none'), score: 5 },
      { key: 'E', text: 'Segitujuh dengan 6 titik di dalam', svg: drawPolygonWithDots(7, 6, false, 'none'), score: 0 }
    ],
    keyConcept: 'Klasifikasi Hubungan Numerik Figural: Selalu cek selisih atau rasio antara Jumlah Sisi Luar (S) dengan Jumlah Elemen Dalam (T).',
    correctReason: 'Opsi D benar (menyimpang sendiri). Pada keempat opsi lainnya (A, B, C, dan E), berlaku rumus tetap: Jumlah Titik = Jumlah Sisi dikurangi 1 (T = S - 1):\n• Opsi A: 3 sisi → 2 titik (3 - 1 = 2)\n• Opsi B: 4 sisi → 3 titik (4 - 1 = 3)\n• Opsi C: 5 sisi → 4 titik (5 - 1 = 4)\n• Opsi E: 7 sisi → 6 titik (7 - 1 = 6)\nSedangkan pada Opsi D, bangun segienam (6 sisi) justru berisi 6 titik (seharusnya 5 titik). Warna arsiran putih/biru hanyalah pengecoh visual!',
    optionExplanations: {
      A: 'Salah: Konsisten mengikuti aturan T = S - 1 (3 sisi, 2 titik).',
      B: 'Salah: Konsisten mengikuti aturan T = S - 1 (4 sisi, 3 titik).',
      C: 'Salah: Konsisten mengikuti aturan T = S - 1 (5 sisi, 4 titik).',
      D: 'Benar (Skor 5 — Paling Berbeda): Segienam memiliki 6 titik (T = S), melanggar pola T = S - 1.',
      E: 'Salah: Konsisten mengikuti aturan T = S - 1 (7 sisi, 6 titik).'
    }
  },
  {
    id: 'fig_9',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Analogi Subtraksi & Ekspansi Bangun Bersarang',
    text: 'Perhatikan perubahan pasangan bangun bersarang pada ruas kiri tanda (::), lalu pilihlah gambar yang tepat untuk melengkapi pasangan di ruas kanan!',
    questionSvg: buildAnalogySvg(
      rawPolyInner(4, 1, true) + `<circle cx="60" cy="60" r="18" fill="none" stroke="#2563eb" stroke-width="3"/>`,
      rawPolyInner(5, 2, false),
      rawPolyInner(5, 3, true) + `<circle cx="60" cy="60" r="18" fill="none" stroke="#2563eb" stroke-width="3"/>`
    ),
    options: [
      { key: 'A', text: 'Segienam putih tanpa lingkaran biru dalam, 4 titik', svg: drawPolygonWithDots(6, 4, false, 'none'), score: 5 },
      { key: 'B', text: 'Segienam biru arsir tanpa lingkaran dalam, 4 titik', svg: drawPolygonWithDots(6, 4, true, 'none'), score: 0 },
      { key: 'C', text: 'Segienam putih dengan lingkaran biru dalam, 4 titik', svg: drawPolygonWithDots(6, 4, false, 'circle'), score: 0 },
      { key: 'D', text: 'Segilima putih tanpa lingkaran biru dalam, 4 titik', svg: drawPolygonWithDots(5, 4, false, 'none'), score: 0 },
      { key: 'E', text: 'Segienam putih tanpa lingkaran biru dalam, 3 titik', svg: drawPolygonWithDots(6, 3, false, 'none'), score: 0 }
    ],
    keyConcept: 'Analogi Transformasi Komposit: Identifikasi apa yang BERTAMBAH (+1 sisi, +1 titik) dan apa yang DIHILANGKAN (arsiran biru & lingkaran cincin dalam dihapus).',
    correctReason: 'Opsi A benar.\nDari gambar kiri ke kanan pada pasangan pertama berlaku aturan:\n1. Sisi poligon luar bertambah +1 (Persegi 4 sisi → Segilima 5 sisi).\n2. Arsiran biru dihapus menjadi putih polos.\n3. Cincin lingkaran biru di dalam dihilangkan.\n4. Jumlah titik hitam di tengah bertambah +1 (1 titik → 2 titik).\n\nMenerapkan aturan yang sama pada Segilima berarsir biru dengan cincin dalam & 3 titik menghasilkan: Segienam (5+1=6 sisi) berwarna putih polos, tanpa cincin lingkaran dalam, dengan 4 titik hitam (3+1=4).',
    optionExplanations: {
      A: 'Benar (Skor 5): Segienam putih polos, tanpa cincin biru dalam, dengan 4 titik hitam.',
      B: 'Salah: Arsiran biru belum dihilangkan.',
      C: 'Salah: Cincin lingkaran biru di bagian dalam masih ada.',
      D: 'Salah: Jumlah sisi bangun luar belum bertambah +1 (masih segilima).',
      E: 'Salah: Jumlah titik hitam belum ditambah +1 (masih 3 titik).'
    }
  },
  {
    id: 'fig_10',
    category: 'TIU',
    isFigural: true,
    subtopic: 'Figural — Matriks Kombinasi Superposisi (XOR Garis & Arah)',
    text: 'Pada matriks 3×3 berikut, gambar pada kolom ke-3 merupakan hasil aturan penggabungan/rotasi sistematis dari kolom ke-1 dan kolom ke-2 pada tiap baris. Tentukan gambar untuk kotak tanda tanya (?)!',
    questionSvg: buildMatrix3x3Svg([
      rawArrowInner(0, 90, true),   rawArrowInner(90, 180, true),  rawArrowInner(180, 270, false),
      rawArrowInner(90, 0, true),   rawArrowInner(180, 90, true),  rawArrowInner(270, 180, false),
      rawArrowInner(180, 270, true), rawArrowInner(270, 0, true)
    ]),
    options: [
      { key: 'A', text: 'Panah 0° (atas), titik putih kosong di kanan (90°)', svg: drawArrowMarker(0, 90, false), score: 5 },
      { key: 'B', text: 'Panah 0° (atas), titik biru penuh di kanan (90°)', svg: drawArrowMarker(0, 90, true), score: 0 },
      { key: 'C', text: 'Panah 90° (kanan), titik putih kosong di kanan (90°)', svg: drawArrowMarker(90, 90, false), score: 0 },
      { key: 'D', text: 'Panah 0° (atas), titik putih kosong di bawah (180°)', svg: drawArrowMarker(0, 180, false), score: 0 },
      { key: 'E', text: 'Panah 180° (bawah), titik putih kosong di atas (0°)', svg: drawArrowMarker(180, 0, false), score: 0 }
    ],
    keyConcept: 'Matriks Rotasi Progresif per Baris: Cek perubahan dari Kolom 1 → Kolom 2 → Kolom 3! Panah bertambah +90°, titik bertambah +90°, dan pada Kolom ke-3 titik berubah menjadi putih kosong.',
    correctReason: 'Opsi A benar.\nPada Baris 1 dan Baris 2 terlihat aturan baku dari kiri ke kanan:\n• Arah panah selalu berputar +90° searah jarum jam per kolom. Di Baris 3: 180° → 270° → 0° (menunjuk lurus ke atas).\n• Posisi titik selalu bergeser +90° searah jarum jam per kolom. Di Baris 3: 270° (kiri) → 0° (atas) → 90° (kanan).\n• Warna titik: Kolom 1 Biru Penuh + Kolom 2 Biru Penuh menghasilkan Kolom 3 Putih Kosong.',
    optionExplanations: {
      A: 'Benar (Skor 5): Panah menghadap atas (0°), titik berada di kanan (90°), dan titik berwarna putih kosong.',
      B: 'Salah: Titik masih berwarna biru penuh, padahal seluruh elemen Kolom 3 menggunakan titik putih kosong.',
      C: 'Salah: Panah berputar kelebihan menjadi 90° (seharusnya 0°).',
      D: 'Salah: Posisi titik kelebihan putaran ke 180° (bawah), seharusnya di 90° (kanan).',
      E: 'Salah: Arah panah justru mundur kembali ke 180°.'
    }
  }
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
        { key: 'A', text: 'Mendesak pemerintah memutus seluruh hubungan dagang internasional dan menutup total keran impor barang asing selamanya.', score: 0 },
        { key: 'B', text: 'Memboikot seluruh aplikasi digital buatan luar negeri dan mewajibkan warga hanya berbelanja di pasar tradisional.', score: 0 },
        { key: 'C', text: 'Mengutamakan pembelian produk UMKM dalam negeri yang berkualitas sembari mendorong peningkatan daya saing dan digitalisasi produk lokal.', score: 5 },
        { key: 'D', text: 'Membiarkan mekanisme pasar bebas berjalan murni tanpa intervensi karena konsumen berhak memilih barang termurah.', score: 0 },
        { key: 'E', text: 'Menggelar aksi demonstrasi menolak kebudayaan asing agar generasi muda tidak bersikap konsumtif.', score: 0 }
      ],
      keyConcept: 'Nasionalisme Ekonomi Modern & Pasal 33 UUD 1945: Keberpihakan pada UMKM domestik + peningkatan daya saing digital, BUKAN isolasionisme ekstrem.',
      correctReason: 'Opsi C memadukan tindakan nyata cinta produk dalam negeri dengan penguatan kapasitas (digitalisasi & kualitas) UMKM agar berdaya saing sehat sesuai demokrasi ekonomi Pasal 33 ayat (4) UUD 1945.',
      optionExplanations: {
        A: 'Salah (Isolasionisme Ekstrem): Menutup hubungan dagang merugikan rantai pasok industri nasional.',
        B: 'Salah (Anti-Teknologi): Menolak transformasi digital membuat UMKM semakin tertinggal.',
        C: 'Benar (Skor 5): Solusi konstruktif, konstitusional, dan memberdayakan ekonomi kerakyatan.',
        D: 'Salah (Free Fight Liberalism): Bertentangan langsung dengan asas kekeluargaan Pasal 33 UUD 1945.',
        E: 'Salah: Reaktif di permukaan tanpa menyentuh akar daya saing produk lokal.'
      }
    },
    {
      subtopic: 'Integritas & Pengamalan Pancasila',
      text: 'Seorang Pejabat Pembuat Komitmen (PPK) menolak bingkisan hari raya bernilai puluhan juta rupiah dari vendor pemenang tender meskipun proyek telah selesai 100% sesuai spesifikasi dan diberikan secara tertutup di rumah pribadinya. Sikap tersebut mencerminkan nilai integritas sekaligus pengamalan Pancasila, khususnya...',
      options: [
        { key: 'A', text: 'Sila ke-1 (Ketuhanan Yang Maha Esa) dan Sila ke-5 (Keadilan Sosial bagi Seluruh Rakyat Indonesia)', score: 5 },
        { key: 'B', text: 'Sila ke-2 semata karena menjaga perasaan vendor lain yang kalah tender', score: 0 },
        { key: 'C', text: 'Sila ke-3 karena menjaga nama baik kementerian di forum internasional', score: 0 },
        { key: 'D', text: 'Sila ke-4 karena penolakan hadiah wajib melalui musyawarah mufakat', score: 0 },
        { key: 'E', text: 'Sila ke-3 dan Sila ke-4 karena diputuskan bersama keluarga', score: 0 }
      ],
      keyConcept: 'Gratifikasi Jabatan (UU Tipikor) & Pancasila: Kejujuran tanpa diawasi manusia = kesadaran ketuhanan (Sila 1); mencegah konflik kepentingan tender publik = keadilan sosial (Sila 5).',
      correctReason: 'Opsi A benar karena menolak gratifikasi di ruang tertutup lahir dari integritas moral-spiritual di hadapan Tuhan YME (Sila 1) sekaligus mencegah konflik kepentingan pada pengadaan berikutnya demi keadilan publik (Sila 5).',
      optionExplanations: {
        A: 'Benar (Skor 5): Mencakup dimensi kejujuran transendental (Sila 1) dan keadilan akses publik (Sila 5).',
        B: 'Salah: Penolakan gratifikasi adalah kewajiban hukum jabatan, bukan sekadar menjaga perasaan.',
        C: 'Salah: Tidak berkaitan langsung dengan isu persatuan wilayah atau diplomasi global.',
        D: 'Salah: Menolak gratifikasi adalah prinsip mutlak, bukan objek musyawarah.',
        E: 'Salah: Pengecoh narasi musyawarah keluarga.'
      }
    },
    {
      subtopic: 'Pilar Negara — Kewenangan Mahkamah Konstitusi (UUD 1945)',
      text: 'Apabila terjadi sengketa kewenangan konstitusional antara Komisi Pemilihan Umum (KPU) dengan Dewan Perwakilan Rakyat (DPR) yang kewenangannya sama-sama diberikan oleh UUD NRI Tahun 1945, maka lembaga yang berwenang memutus sengketa tersebut pada tingkat pertama dan terakhir yang putusannya bersifat final adalah...',
      options: [
        { key: 'A', text: 'Mahkamah Agung (MA)', score: 0 },
        { key: 'B', text: 'Mahkamah Konstitusi (MK)', score: 5 },
        { key: 'C', text: 'Majelis Permusyawaratan Rakyat (MPR)', score: 0 },
        { key: 'D', text: 'Pengadilan Tata Usaha Negara (PTUN)', score: 0 },
        { key: 'E', text: 'Dewan Kehormatan Penyelenggara Pemilu (DKPP)', score: 0 }
      ],
      keyConcept: 'Pasal 24C ayat (1) UUD 1945 — 4 Kewenangan MK: Uji UU terhadap UUD, Sengketa kewenangan lembaga negara yang diberikan UUD, Pembubaran Parpol, dan Perselisihan hasil Pemilu.',
      correctReason: 'Opsi B (Mahkamah Konstitusi) sesuai secara eksplisit dengan Pasal 24C ayat (1) UUD NRI Tahun 1945.',
      optionExplanations: {
        A: 'Salah: MA menguji peraturan di bawah UU terhadap UU dan mengadili tingkat kasasi.',
        B: 'Benar (Skor 5): Sesuai bunyi Pasal 24C ayat (1) UUD 1945.',
        C: 'Salah: Pasca-amandemen, MPR bukan lagi lembaga tertinggi yang memutus sengketa antarlembaga.',
        D: 'Salah: PTUN mengadili sengketa Keputusan Tata Usaha Negara (KTUN).',
        E: 'Salah: DKPP hanya memeriksa pelanggaran kode etik penyelenggara pemilu.'
      }
    },
    {
      subtopic: 'Bela Negara sesuai Profesi (UU No. 23 Tahun 2019)',
      text: 'Seorang peneliti ASN mengembangkan varietas padi unggul tahan kekeringan dan membagikan lisensinya secara gratis bagi kelompok tani demi mencegah krisis pangan nasional. Berdasarkan UU Nomor 23 Tahun 2019, dedikasi tersebut merupakan wujud Bela Negara melalui...',
      options: [
        { key: 'A', text: 'Pendidikan kewarganegaraan berbasis ketahanan pangan desa', score: 0 },
        { key: 'B', text: 'Pelatihan dasar kemiliteran wajib bagi aparatur sipil negara', score: 0 },
        { key: 'C', text: 'Pengabdian sebagai prajurit TNI secara sukarela', score: 0 },
        { key: 'D', text: 'Pengabdian sesuai dengan profesi untuk menghadapi ancaman nonmiliter', score: 5 },
        { key: 'E', text: 'Mobilisasi komponen cadangan di sektor pertanian strategis', score: 0 }
      ],
      keyConcept: 'UU No. 23/2019 Pasal 9 ayat (2) — 4 Jalur Bela Negara: PKn, Pelatihan Dasar Kemiliteran, Prajurit TNI, dan Pengabdian sesuai Profesi.',
      correctReason: 'Opsi D tepat karena kontribusi keahlian riset untuk ketahanan pangan menghadapi ancaman nonmiliter termasuk Bela Negara melalui pengabdian sesuai profesi.',
      optionExplanations: {
        A: 'Salah: PKn adalah jalur pembelajaran kurikulum kewarganegaraan.',
        B: 'Salah: Tidak ada unsur pelatihan fisik militer.',
        C: 'Salah: Tokoh berstatus peneliti sipil, bukan anggota militer TNI.',
        D: 'Benar (Skor 5): Sesuai Pasal 9 ayat (2) huruf d UU No. 23 Tahun 2019.',
        E: 'Salah: Mobilisasi hanya ditetapkan Presiden saat darurat perang.'
      }
    },
    {
      subtopic: 'Bahasa Negara — Kalimat Efektif & EYD Edisi V',
      text: 'Cermati kalimat laporan kedinasan berikut!\n"Bagi seluruh para kepala dinas di lingkungan pemerintah provinsi diharap hadir tepat waktu guna untuk membahas daripada rancangan anggaran tahun depan."\nPerbaikan kalimat tersebut agar menjadi kalimat efektif sesuai kaidah Bahasa Indonesia yang baku adalah...',
      options: [
        { key: 'A', text: 'Bagi seluruh kepala dinas di lingkungan pemerintah provinsi diharapkan hadir tepat waktu guna membahas rancangan anggaran tahun depan.', score: 0 },
        { key: 'B', text: 'Seluruh kepala dinas di lingkungan pemerintah provinsi diharapkan hadir tepat waktu untuk membahas rancangan anggaran tahun depan.', score: 5 },
        { key: 'C', text: 'Para seluruh kepala dinas di lingkungan pemerintah provinsi diharap hadir tepat waktu untuk membahas daripada rancangan anggaran tahun depan.', score: 0 },
        { key: 'D', text: 'Kepada kepala dinas di lingkungan pemerintah provinsi diharapkan kehadirannya tepat waktu guna untuk membahas rancangan anggaran tahun depan.', score: 0 },
        { key: 'E', text: 'Seluruh para kepala dinas di lingkungan pemerintah provinsi diharapkan hadir tepat waktu membahas daripada rancangan anggaran tahun depan.', score: 0 }
      ],
      keyConcept: 'Syarat Kalimat Efektif TWK: (1) Subjek TIDAK BOLEH didahului preposisi (Bagi/Kepada/Untuk), (2) Hindari pleonasme/pemborosan kata (seluruh+para, guna+untuk, daripada yang tidak menyatakan perbandingan).',
      correctReason: 'Opsi B adalah satu-satunya kalimat yang memiliki subjek jelas ("Seluruh kepala dinas...") tanpa dikaburkan kata depan "Bagi/Kepada", serta bebas dari pemborosan kata ("seluruh para", "guna untuk", dan "daripada").',
      optionExplanations: {
        A: 'Salah: Subjek masih diawali preposisi "Bagi" sehingga kalimat kehilangan subjek.',
        B: 'Benar (Skor 5): Subjek jelas, hemat kata, baku, dan memenuhi syarat kalimat efektif EYD V.',
        C: 'Salah: Masih mengandung pleonasme "Para seluruh" dan kata tidak tepat "daripada".',
        D: 'Salah: Diawali preposisi "Kepada" dan pemborosan "guna untuk".',
        E: 'Salah: Masih mengandung pleonasme "Seluruh para" dan "daripada".'
      }
    },
    {
      subtopic: 'Bhinneka Tunggal Ika & Moderasi Sosial',
      text: 'Dalam musyawarah pembangunan balai warga di sebuah kelurahan yang multikultural, muncul perbedaan pendapat tajam terkait jadwal gotong royong yang bertepatan dengan waktu ibadah salah satu kelompok warga. Langkah lurah yang paling mencerminkan prinsip Bhinneka Tunggal Ika dan Sila ke-4 Pancasila adalah...',
      options: [
        { key: 'A', text: 'Menetapkan jadwal berdasarkan pemungutan suara terbanyak (voting) agar keputusan cepat diambil sesuai kehendak mayoritas.', score: 0 },
        { key: 'B', text: 'Membatalkan proyek pembangunan balai warga secara permanen demi menghindari gesekan antarwarga.', score: 0 },
        { key: 'C', text: 'Memfasilitasi dialog musyawarah untuk menyepakati jadwal alternatif atau pembagian sif kerja sehingga seluruh warga dapat beribadah sekaligus berpartisipasi.', score: 5 },
        { key: 'D', text: 'Mewajibkan seluruh warga tetap hadir pada jadwal semula dengan alasan kepentingan umum di atas segalanya.', score: 0 },
        { key: 'E', text: 'Menyerahkan seluruh pekerjaan fisik hanya kepada kelompok mayoritas dan membebaskan kelompok minoritas dari kegiatan kelurahan.', score: 0 }
      ],
      keyConcept: 'Demokrasi Pancasila vs Mayoritarianisme: Dalam isu hak dasar beribadah & keberagaman, utamakan musyawarah inklusif yang mengakomodasi semua pihak, bukan tirani mayoritas.',
      correctReason: 'Opsi C menjunjung tinggi hikmat kebijaksanaan dalam permusyawaratan (Sila ke-4) sekaligus menghormati kemerdekaan beribadah (Pasal 29 ayat 2 UUD 1945) dan semangat persatuan dalam keberagaman.',
      optionExplanations: {
        A: 'Salah: Voting mayoritas pada isu jadwal ibadah mengabaikan hak konstitusional kelompok minoritas.',
        B: 'Salah: Menghindari masalah dengan mengorbankan pembangunan fasilitas publik.',
        C: 'Benar (Skor 5): Inklusif, menghormati hak ibadah, dan menjaga kohesi gotong royong warga.',
        D: 'Salah: Melanggar penghormatan terhadap pelaksanaan ibadah warga.',
        E: 'Salah: Justru menciptakan eksklusi/pemisahan sosial di masyarakat.'
      }
    }
  ];

  const twkMatrixScenarios = [
    { topic: 'Integritas Antikorupsi', actor: 'auditor inspektorat daerah', caseDesc: 'menemukan selisih pertanggungjawaban dana hibah pada dinas yang dipimpin oleh kerabat dekatnya sendiri', rightAct: 'melaporkan temuan audit secara objektif sesuai bukti pemeriksaan dan meminta pengalihan tim jika berpotensi menimbulkan konflik kepentingan', trapA: 'menghapus catatan temuan demi menjaga keharmonisan keluarga besar', trapB: 'membocorkan draf temuan yang belum diverifikasi ke media sosial pribadi', trapD: 'meminta kerabatnya mengembalikan uang secara diam-diam tanpa dicatat dalam laporan hasil pemeriksaan', trapE: 'menunda penyerahan laporan audit hingga kerabatnya memasuki masa pensiun', law: 'Kode Etik Auditor & UU No. 30 Tahun 2014 tentang Administrasi Pemerintahan (Konflik Kepentingan)' },
    { topic: 'Bela Negara Ruang Siber', actor: 'analis kebijakan muda ASN', caseDesc: 'mendapati serangan disinformasi terorganisasi yang mengadu domba warga pascabencana alam di daerah perbatasan', rightAct: 'menyusun rilis data penanganan bencana yang transparan dan akurat melalui kanal resmi pemerintah untuk memulihkan kepercayaan publik', trapA: 'membalas akun anonim penyebar isu dengan caci maki menggunakan akun pribadi', trapB: 'mengusulkan pemutusan jaringan internet seluruh wilayah provinsi selama sebulan penuh', trapD: 'mengabaikan disinformasi tersebut karena merasa tugas ASN hanya bekerja di balik meja', trapE: 'menyebarkan isu tandingan yang belum terverifikasi untuk mengalihkan perhatian warga', law: 'Ancaman Nonmiliter Dimensi Informasi & Fungsi ASN sebagai Perekat Bangsa' },
    { topic: 'Pilar Negara — Otonomi Daerah', actor: 'pemerintah kabupaten pesisir', caseDesc: 'ingin menerbitkan peraturan daerah (Perda) tentang retribusi perizinan kapal asing yang ternyata bertentangan dengan peraturan pemerintah pusat terkait urusan politik luar negeri dan pertahanan keamanan', rightAct: 'membatalkan rancangan pasal yang melampaui kewenangan absolut pemerintah pusat dan menyelaraskan Perda hanya pada kewenangan pengelolaan potensi perikanan daerah sesuai UU Pemerintahan Daerah', trapA: 'tetap mengesahkan Perda tersebut karena daerah memiliki otonomi seluas-luasnya tanpa batas', trapB: 'menolak seluruh kebijakan pemerintah pusat atas nama kedaulatan masyarakat lokal', trapD: 'memungut retribusi secara informal tanpa dasar hukum peraturan daerah', trapE: 'mengajukan pemisahan wilayah administrasi dari kementerian terkait', law: 'UU No. 23 Tahun 2014: 6 Urusan Pemerintahan Absolut Pusat (Politik Luar Negeri, Pertahanan, Keamanan, Yustisi, Moneter/Fiskal, Agama)' },
    { topic: 'Nasionalisme Budaya di Era Global', actor: 'delegasi pemuda Indonesia di konferensi inovasi internasional', caseDesc: 'melihat tren peserta negara lain yang sangat bangga memadukan identitas budaya lokal mereka ke dalam solusi teknologi modern', rightAct: 'mempresentasikan inovasi teknologi karya anak bangsa sembari mengangkat nilai kearifan lokal Indonesia secara terbuka, percaya diri, dan menghargai budaya bangsa lain', trapA: 'merendahkan kebudayaan negara peserta lain untuk menunjukkan keunggulan bangsa sendiri (chauvinisme)', trapB: 'menanggalkan seluruh identitas nasional agar dianggap sepenuhnya berbudaya Barat', trapD: 'menolak berkolaborasi riset dengan ilmuwan negara lain demi kemurnian ilmu dalam negeri', trapE: 'hanya menampilkan tarian tradisional tanpa menyiapkan substansi inovasi ilmiah konferensi', law: 'Nasionalisme Terbuka/Humanis (Bukan Chauvinisme maupun Kosmopolitanisme Ekstrem)' },
    { topic: 'Pilar Negara — Hak Konstitusional Warga', actor: 'dinas pendidikan kabupaten', caseDesc: 'menerima laporan adanya anak-anak di pulau terluar yang putus sekolah akibat ketiadaan guru dan keterbatasan fasilitas belajar', rightAct: 'mengalokasikan anggaran afirmasi pendidikan, menugaskan guru garis depan dengan insentif layak, serta menyediakan pembelajaran berbantuan teknologi', trapA: 'meminta seluruh keluarga di pulau terluar pindah secara mandiri ke ibu kota provinsi', trapB: 'menghapus target wajib belajar khusus wilayah kepulauan yang sulit dijangkau', trapD: 'membebankan biaya pembangunan gedung sekolah sepenuhnya pada iuran warga miskin setempat', trapE: 'menunggu bantuan lembaga donor luar negeri tanpa menyusun program anggaran daerah', law: 'Pasal 31 ayat (1) & (2) UUD NRI 1945 tentang Hak Pendidikan & Kewajiban Pembiayaan Pendidikan Dasar oleh Pemerintah' },
    { topic: 'Bahasa Indonesia — Penulisan Kata Baku', actor: 'tim perancang naskah dinas sekretariat daerah', caseDesc: 'sedang menyunting surat edaran resmi agar seluruh kosakata memenuhi standar Kamus Besar Bahasa Indonesia (KBBI) dan EYD Edisi V', rightAct: 'menggunakan deretan kata baku: "risiko, jadwal, kualitas, sistem, analisis, dan tanda tangan"', trapA: 'menggunakan deretan kata tidak baku: "resiko, jadual, kwalitas, sistim, analisa, dan tandatangan"', trapB: 'menggunakan deretan kata campuran: "resiko, jadwal, kualitas, sistim, analisa, dan tanda tangan"', trapD: 'menggunakan deretan kata campuran: "risiko, jadual, kwalitas, sistem, analisis, dan tandatangan"', trapE: 'menggunakan deretan kata serapan belum baku: "risko, jadwal, kualitet, sistim, analisa, dan tanda-tangan"', law: 'Kaidah Kosakata Baku KBBI VI & Gabungan Kata EYD Edisi V' },
    { topic: 'Sejarah Pergerakan Nasional & Persatuan', actor: 'generasi muda ASN masa kini', caseDesc: 'memaknai perubahan strategi perjuangan bangsa Indonesia setelah tahun 1908 melalui Budi Utomo dan Sumpah Pemuda 1928 dibanding perjuangan sebelum abad ke-20', rightAct: 'mengutamakan kolaborasi lintas daerah melalui organisasi modern, penguasaan ilmu pengetahuan, dan persatuan nasional di atas sentimen kedaerahan', trapA: 'mengandalkan ketokohan satu pemimpin karismatik semata tanpa sistem organisasi modern', trapB: 'mengutamakan kepentingan suku dan daerah asal masing-masing dalam rekrutmen jabatan', trapD: 'memilih perjuangan fisik bersenjata sebagai satu-satunya cara menyelesaikan perbedaan pendapat warga', trapE: 'menolak seluruh bentuk diplomasi dan kerja sama internasional di bidang pendidikan', law: 'Transformasi Perjuangan Nasional post-1908: Organisasi Modern, Pendidikan, & Persatuan Lintas Etnis' },
    { topic: 'Pengamalan Sila ke-2 Kemanusiaan', actor: 'petugas layanan darurat rumah sakit pemerintah', caseDesc: 'menerima pasien korban kecelakaan lalu lintas tanpa identitas dan tanpa keluarga pendamping yang membutuhkan tindakan medis penyelamatan nyawa segera', rightAct: 'memberikan tindakan penyelamatan medis darurat terlebih dahulu sesuai standar profesi sembari berkoordinasi dengan kepolisian dan dinas sosial terkait administrasi', trapA: 'menolak menyentuh pasien sebelum ada pihak keluarga yang menandatangani jaminan biaya penuh', trapB: 'memindahkan pasien ke rumah sakit lain yang jaraknya jauh agar tidak membebani kuota kamar', trapD: 'menunggu kelengkapan kartu identitas kependudukan selesai dicetak baru memulai pertolongan pertama', trapE: 'meminta perawat membiayai pengobatan pasien tersebut dari gaji pribadi mereka', law: 'Sila ke-2 Pancasila & UU Kesehatan: Keselamatan Nyawa Manusia di Atas Prosedur Administratif Awal dalam Kondisi Gawat Darurat' }
  ];

  const twkQuestions = [];
  coreTWK.forEach((q, i) => {
    twkQuestions.push({ id: `bkn_twk_${i + 1}`, category: 'TWK', isFigural: false, ...q });
  });

  const contextsTWK = [
    'dalam rapat evaluasi triwulan instansi',
    'ketika menjalankan penugasan pelayanan terpadu wilayah 3T',
    'dalam menyikapi dinamika reformasi birokrasi berdampak tahun 2026'
  ];

  for (let i = 0; i < 24; i++) {
    const base = twkMatrixScenarios[i % twkMatrixScenarios.length];
    const ctxSuffix = contextsTWK[Math.floor(i / twkMatrixScenarios.length)];
    const correctLetters = ['A', 'B', 'C', 'D', 'E'];
    const targetKey = correctLetters[i % 5];

    const poolWrongs = [base.trapA, base.trapB, base.trapD, base.trapE];
    let wIdx = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map(k => {
      if (k === targetKey) {
        return { key: k, text: base.rightAct.charAt(0).toUpperCase() + base.rightAct.slice(1) + '.', score: 5 };
      }
      const txt = poolWrongs[wIdx++];
      return { key: k, text: txt.charAt(0).toUpperCase() + txt.slice(1) + '.', score: 0 };
    });

    const optExp = {};
    opts.forEach(o => {
      optExp[o.key] = o.score === 5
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
      optionExplanations: optExp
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
        'Tidak dapat ditarik kesimpulan yang pasti mengenai status kelulusan Raka.'
      ],
      concept: 'Silogisme (p → q, q → r ⇒ p → r) dilanjutkan Modus Tollens (p → r, ~r ⇒ ~p).',
      reason: 'Dari p → q dan q → r diperoleh p → r. Karena fakta menunjukkan ~r (tidak wajib hadir), maka menurut Modus Tollens kesimpulan sahihnya adalah ~p (Raka tidak lulus seleksi administrasi).'
    },
    {
      sub: 'Verbal — Analogi Hubungan Fungsi & Sebab-Akibat',
      text: 'KONSTITUSI : NEGARA = ... : ...',
      correct: 'Anggaran Dasar : Organisasi',
      wrongs: [
        'Hakim : Pengadilan',
        'Kurikulum : Kepala Sekolah',
        'Rambu Lalu Lintas : Kemacetan',
        'Resep : Apoteker'
      ],
      concept: 'Analogi Padanan Fungsi Dasar: Konstitusi adalah hukum/aturan dasar tertinggi yang mengatur jalannya suatu Negara.',
      reason: 'Hubungan kata yang setara adalah "X merupakan aturan dasar tertulis yang menjadi pedoman pokok penyelenggaraan Y". Konstitusi mengatur Negara sebagaimana Anggaran Dasar mengatur Organisasi.'
    },
    {
      sub: 'Penalaran Analitis — Urutan Peringkat Skor CAT',
      text: 'Lima peserta SKD (Adi, Bela, Citra, Dodi, dan Eka) membandingkan skor akhir mereka:\n• Skor Citra lebih tinggi daripada Dodi, tetapi lebih rendah daripada Bela.\n• Skor Eka lebih tinggi daripada Bela.\n• Skor Adi berada tepat di antara Citra dan Dodi.\nSiapakah peserta yang meraih skor tertinggi kedua?',
      correct: 'Bela',
      wrongs: ['Eka', 'Citra', 'Adi', 'Dodi'],
      concept: 'Susun Ketaksamaan Linear dari Tertinggi ke Terendah: Eka > Bela > Citra > Adi > Dodi.',
      reason: 'Dari petunjuk diperoleh urutan: Citra > Dodi, dan Adi di tengah keduanya ⇒ Citra > Adi > Dodi. Karena Bela > Citra dan Eka > Bela, urutan lengkap dari tertinggi adalah: (1) Eka, (2) Bela, (3) Citra, (4) Adi, (5) Dodi. Maka tertinggi kedua adalah Bela.'
    },
    {
      sub: 'Penalaran Logis — Ekuivalensi Kontraposisi & Negasi Kuantor',
      text: 'Pernyataan "Jika seluruh berkas digital terverifikasi valid, maka sistem menerbitkan nomor ujian otomatis" ekuivalen (setara nilai kebenarannya) dengan pernyataan...',
      correct: 'Jika sistem tidak menerbitkan nomor ujian otomatis, maka ada berkas digital yang tidak terverifikasi valid.',
      wrongs: [
        'Jika ada berkas digital tidak valid, maka sistem tidak menerbitkan nomor ujian otomatis.',
        'Sistem tidak menerbitkan nomor ujian otomatis dan seluruh berkas terverifikasi valid.',
        'Jika sistem menerbitkan nomor ujian otomatis, maka seluruh berkas terverifikasi valid.',
        'Semua berkas digital tidak valid atau sistem tidak menerbitkan nomor ujian.'
      ],
      concept: 'Hukum Kontraposisi: (p → q) ≡ (~q → ~p). Ingat negasi dari "Seluruh/Semua" adalah "Ada/Sebagian ... yang tidak".',
      reason: 'Misal p = "Seluruh berkas valid" dan q = "Sistem menerbitkan nomor ujian". Bentuk kontraposisi yang setara adalah ~q → ~p: "Jika sistem TIDAK menerbitkan nomor ujian (~q), maka ADA berkas yang TIDAK valid (~p)."'
    },
    {
      sub: 'Penalaran Analitis — Posisi Duduk Meja Bundar',
      text: 'Enam anggota panitia seleksi (F, G, H, I, J, K) duduk mengelilingi meja bundar menghadap pusat meja:\n• F duduk tepat berhadapan dengan I.\n• G duduk tepat di sebelah kanan F.\n• H duduk bersebelahan dengan I, tetapi tidak mau bersebelahan dengan G.\n• J duduk tepat di sebelah kiri F.\nSiapakah yang duduk tepat berhadapan dengan G?',
      correct: 'H',
      wrongs: ['J', 'K', 'I', 'F'],
      concept: 'Diagram Lingkaran 6 Kursi (Jam 12, 2, 4, 6, 8, 10): Letakkan pasangan berhadapan terlebih dahulu!',
      reason: 'Letakkan F di kursi bawah (jam 6) menghadap pusat, maka I di seberangnya (jam 12). Kanan F adalah jam 4 (G), kiri F adalah jam 8 (J). Sisa kursi di kiri-kanan I adalah jam 2 dan jam 10. Karena H bersebelahan dengan I tetapi TIDAK bersebelahan dengan G (jam 4), maka H wajib di jam 10, dan K di jam 2. Kursi jam 10 (H) tepat berhadapan dengan kursi jam 4 (G)!'
    },
    {
      sub: 'Verbal — Analogi Hubungan Kalimat Setara',
      text: 'Dokter memeriksa gejala pasien menggunakan stetoskop.\nKalimat di bawah ini yang memiliki pola hubungan analogi paling setara dengan kalimat di atas adalah...',
      correct: 'Surveyor mengukur kemiringan lahan menggunakan teodolit.',
      wrongs: [
        'Nelayan menjual tangkapan ikan segar di pelelangan pantai.',
        'Penulis menerbitkan novel sejarah bersama editor penerbit.',
        'Sopir memperbaiki mesin bus di bengkel resmi.',
        'Petani memanen padi unggulan ketika musim kemarau tiba.'
      ],
      concept: 'Format Terbaru Analogi Kalimat TIU BKN: Identifikasi pola [Profesi] + [Tindakan Pengukuran/Pemeriksaan] + [Objek] + [Alat Kerja Spesifik].',
      reason: 'Pola kalimat soal adalah: Subjek Profesi (Dokter) melakukan observasi/pemeriksaan terhadap Objek (gejala pasien) memakai Instrumen/Alat Ukur khusus (stetoskop). Ini setara penuh dengan Surveyor mengukur kemiringan lahan memakai instrumen ukur teodolit.'
    },
    {
      sub: 'Penalaran Logis — Penarikan Kesimpulan Kuantor Campuran',
      text: 'Premis 1: Semua pegawai di Biro Perencanaan mahir mengoperasikan aplikasi penganggaran digital.\nPremis 2: Sebagian peserta diklat kepemimpinan minggu ini adalah pegawai Biro Perencanaan.\nSimpulan yang paling tepat adalah...',
      correct: 'Sebagian peserta diklat kepemimpinan minggu ini mahir mengoperasikan aplikasi penganggaran digital.',
      wrongs: [
        'Semua peserta diklat kepemimpinan mahir mengoperasikan aplikasi penganggaran digital.',
        'Sebagian pegawai Biro Perencanaan tidak mengikuti diklat kepemimpinan.',
        'Peserta diklat yang mahir aplikasi penganggaran pasti berasal dari Biro Perencanaan.',
        'Tidak ada peserta diklat yang belum mahir mengoperasikan aplikasi penganggaran digital.'
      ],
      concept: 'Silogisme Kategorik (Semua A adalah B + Sebagian C adalah A ⇒ Sebagian C adalah B).',
      reason: 'Karena seluruh anggota himpunan pegawai Biro Perencanaan memiliki sifat mahir aplikasi penganggaran, dan sebagian peserta diklat termasuk anggota himpunan tersebut, maka pasti sebagian peserta diklat mahir mengoperasikan aplikasi penganggaran digital.'
    }
  ];

  verbalLogicalItems.forEach((it, idx) => {
    const keyLetter = ['A', 'B', 'C', 'D', 'E'][idx % 5];
    let w = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map(k => {
      if (k === keyLetter) return { key: k, text: it.correct, score: 5 };
      return { key: k, text: it.wrongs[w++], score: 0 };
    });
    const exp = {};
    opts.forEach(o => {
      exp[o.key] = o.score === 5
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
      optionExplanations: exp
    });
  });

  // 2) 6 Soal Deret Angka Berlapis
  const seriesConfigs = [
    { seq: '5, 11, 23, 47, 95, 191, ...', ans: '383', wrongs: ['372', '381', '382', '385'], rule: 'Pola ×2 + 1: 191 × 2 + 1 = 383.' },
    { seq: '4, 9, 19, 34, 54, 79, ...', ans: '109', wrongs: ['99', '104', '114', '119'], rule: 'Selisih bertingkat +5, +10, +15, +20, +25, maka suku berikutnya +30 ⇒ 79 + 30 = 109.' },
    { seq: '2, 6, 12, 20, 30, 42, ...', ans: '56', wrongs: ['52', '54', '58', '60'], rule: 'Selisih genap berurutan (+4, +6, +8, +10, +12, +14) ⇒ 42 + 14 = 56 (atau pola n × [n+1]).' },
    { seq: '100, 96, 104, 88, 120, 56, ...', ans: '184', wrongs: ['152', '164', '176', '192'], rule: 'Selisih berganti tanda & berlipat dua: -4, +8, -16, +32, -64, maka berikutnya +128 ⇒ 56 + 128 = 184.' },
    { seq: '3, 5, 8, 13, 21, 34, ...', ans: '55', wrongs: ['47', '52', '54', '57'], rule: 'Barisan Fibonacci (jumlah dua suku sebelumnya): 21 + 34 = 55.' },
    { seq: '12, 15, 24, 29, 48, 57, 96, ...', ans: '113', wrongs: ['105', '109', '115', '192'], rule: 'Deret Larik Ganda (2 sub-barisan): Suku ganjil (12, 24, 48, 96 → ×2); Suku genap (15, 29, 57 → +14, +28, berikutnya +56) ⇒ 57 + 56 = 113.' }
  ];

  seriesConfigs.forEach((sc, idx) => {
    const keyLetter = ['D', 'C', 'B', 'A', 'E', 'C'][idx];
    let w = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map(k =>
      k === keyLetter ? { key: k, text: sc.ans, score: 5 } : { key: k, text: sc.wrongs[w++], score: 0 }
    );
    const exp = {};
    opts.forEach(o => {
      exp[o.key] = o.score === 5 ? `Benar (Skor 5): ${sc.rule}` : `Salah: Tidak memenuhi konsistensi selisih/rasio barisan.`;
    });
    tiuNonFigural.push({
      id: `bkn_tiu_${tiuNonFigural.length + 1}`,
      category: 'TIU',
      isFigural: false,
      subtopic: 'Numerik — Deret Angka & Pola Bertingkat',
      text: `Tentukan bilangan selanjutnya yang tepat untuk melengkapi pola deret angka berikut:\n${sc.seq}`,
      options: opts,
      keyConcept: 'Trik Deret TIU: Cek selisih 1 tingkat, rasio perkalian, atau pisahkan suku ganjil dan genap (larik ganda).',
      correctReason: `Opsi ${keyLetter} (${sc.ans}) benar. ${sc.rule}`,
      optionExplanations: exp
    });
  });

  // 3) 6 Soal Tabel Perbandingan Kuantitatif Variabel X dan Y (Format Favorit FR CAT BKN)
  const xyComparisons = [
    {
      descX: 'Harga bersih laptop Rp10.000.000 setelah diskon bertingkat 20% kemudian ditambah diskon ekstra 10%.',
      descY: 'Harga bersih laptop Rp10.000.000 dengan diskon tunggal langsung sebesar 28%.',
      relKey: 'C',
      concept: 'Diskon Bertingkat (a% + b%) = a + b - (a×b/100) = 20 + 10 - 2 = 28%. Maka X = Rp7.200.000 dan Y = Rp7.200.000.',
      reason: 'Diskon 20% dari 10 juta menyisakan Rp8.000.000. Diskon kedua 10% dari 8 juta adalah Rp800.000, sehingga X = Rp7.200.000. Sedangkan Y = (100% - 28%) × 10 juta = Rp7.200.000. Jadi hubungan yang tepat adalah X = Y.'
    },
    {
      descX: 'Waktu tempuh (dalam menit) mobil dinas menempuh jarak 90 km dengan kecepatan rata-rata 75 km/jam.',
      descY: '70 menit.',
      relKey: 'A',
      concept: 'Konversi Jam ke Menit: t (menit) = (Jarak / Kecepatan) × 60 menit.',
      reason: 'X = (90 / 75) × 60 menit = (6 / 5) × 60 = 72 menit. Karena Y = 70 menit, maka X (72) > Y (70).'
    },
    {
      descX: 'Nilai dari (33,33% dari 48) + (12,5% dari 64).',
      descY: 'Nilai dari 25% dari 100.',
      relKey: 'B',
      concept: 'Pecahan Istimewa Wajib Hafal TIU: 33,33% = 1/3; 12,5% = 1/8; 25% = 1/4.',
      reason: 'Gunakan pecahan istimewa tanpa perkalian desimal panjang: X = (1/3 × 48) + (1/8 × 64) = 16 + 8 = 24. Sedangkan Y = 1/4 × 100 = 25. Karena 24 < 25, maka X < Y.'
    },
    {
      descX: 'Tambahan pekerja yang diperlukan agar proyek 45 hari oleh 24 pekerja tetap selesai tepat waktu setelah sempat terhenti 6 hari pada hari ke-15.',
      descY: '6 orang pekerja.',
      relKey: 'C',
      concept: 'Rumus Cepat Proyek Terhenti: Tambahan Pekerja = (Pekerja Awal × Hari Berhenti) ÷ Sisa Hari Efektif.',
      reason: 'Sisa hari efektif = 45 - 15 - 6 = 24 hari. Maka X = (24 × 6) ÷ 24 = 6 orang. Karena Y = 6 orang, diperoleh hubungan X = Y.'
    },
    {
      descX: 'Hasil dari 2026² - 2024².',
      descY: '8.000',
      relKey: 'A',
      concept: 'Selisih Dua Kuadrat: a² - b² = (a + b)(a - b). Jangan dikuadratkan manual!',
      reason: 'X = (2026 + 2024) × (2026 - 2024) = 4050 × 2 = 8.100. Karena Y = 8.000, maka X (8.100) > Y (8.000).'
    },
    {
      descX: '2X, apabila X adalah rata-rata dari 14, 18, 22, 26, dan 30.',
      descY: '45',
      relKey: 'B',
      concept: 'Rata-rata Barisan Aritmatika = Nilai Suku Tengah! Tapi hati-hati baca nilai kolom pertama (2X = 44 vs Y = 45).',
      reason: 'Rata-rata barisan berjarak sama (14, 18, 22, 26, 30) adalah suku tengahnya yaitu 22. Maka nilai pada kuantitas pertama adalah 2 × 22 = 44. Karena kuantitas kedua Y = 45, maka Kuantitas Pertama (44) < Kuantitas Kedua (45).'
    }
  ];

  xyComparisons.forEach((xy) => {
    const stdOpts = [
      { key: 'A', text: 'Kuantitas P > Q (atau X > Y)', score: xy.relKey === 'A' ? 5 : 0 },
      { key: 'B', text: 'Kuantitas P < Q (atau X < Y)', score: xy.relKey === 'B' ? 5 : 0 },
      { key: 'C', text: 'Kuantitas P = Q (atau X = Y)', score: xy.relKey === 'C' ? 5 : 0 },
      { key: 'D', text: '2P = 3Q', score: 0 },
      { key: 'E', text: 'Hubungan antara kedua kuantitas tidak dapat ditentukan', score: 0 }
    ];
    const exp = {};
    stdOpts.forEach(o => {
      exp[o.key] = o.score === 5 ? `Benar (Skor 5): ${xy.reason}` : 'Salah: Hasil perbandingan nilai kedua kuantitas tidak sesuai perhitungan.';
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
      optionExplanations: exp
    });
  });

  // 4) 6 Soal Cerita Aritmatika & Kecepatan / Kerja Bersama (Total Non-Figural = 7+6+6+6 = 25 Soal)
  const wordMathItems = [
    {
      sub: 'Soal Cerita — Kerja Bersama (1/t = 1/A + 1/B)',
      text: 'Mesin cetak A dapat menyelesaikan pencetakan dokumen negara dalam 12 jam, sedangkan mesin cetak B dapat menyelesaikannya dalam 6 jam. Jika kedua mesin dioperasikan secara bersamaan dari awal hingga tuntas, berapa waktu yang dibutuhkan?',
      ans: '4 jam',
      wrongs: ['3 jam', '4,5 jam', '5 jam', '9 jam'],
      concept: 'Rumus Cepat Kerja Bersama 2 Alat: t_gabungan = (A × B) ÷ (A + B).',
      reason: 't = (12 × 6) ÷ (12 + 6) = 72 ÷ 18 = 4 jam.'
    },
    {
      sub: 'Soal Cerita — Kecepatan Berpapasan',
      text: 'Kota A dan Kota B berjarak 210 km. Andi berangkat dari Kota A menuju Kota B pukul 07.00 dengan kecepatan 60 km/jam. Pada saat yang sama pukul 07.00, Budi berangkat dari Kota B menuju Kota A dengan kecepatan 80 km/jam. Pada pukul berapakah mereka berpapasan di jalan?',
      ans: '08.30',
      wrongs: ['08.15', '08.20', '08.45', '09.00'],
      concept: 'Waktu Papasan (Berangkat Bersamaan): t = Jarak Total ÷ (v1 + v2).',
      reason: 't = 210 km ÷ (60 + 80) km/jam = 210 ÷ 140 = 1,5 jam (1 jam 30 menit). Berangkat pukul 07.00 + 01.30 = pukul 08.30.'
    },
    {
      sub: 'Soal Cerita — Aritmatika Untung-Rugi Persentase',
      text: 'Seorang pelaku UMKM membeli satu partai bahan kerajinan dan menjualnya kembali seharga Rp1.380.000. Dari penjualan tersebut ia telah memperoleh keuntungan sebesar 15%. Berapakah modal harga beli awal bahan kerajinan tersebut?',
      ans: 'Rp1.200.000',
      wrongs: ['Rp1.150.000', 'Rp1.173.000', 'Rp1.220.000', 'Rp1.250.000'],
      concept: 'Harga Beli = Harga Jual × 100 ÷ (100 + %Untung). Jangan menghitung 15% langsung dari harga jual!',
      reason: 'Harga Beli = Rp1.380.000 × (100 / 115) = Rp12.000 × 100 = Rp1.200.000.'
    },
    {
      sub: 'Soal Cerita — Rata-Rata Gabungan Skor',
      text: 'Rata-rata nilai simulasi SKD dari 18 peserta di Kelas A adalah 410. Ketika nilai dari 2 peserta susulan digabungkan, rata-rata keseluruhan menjadi 415. Berapakah rata-rata nilai dari kedua peserta susulan tersebut?',
      ans: '460',
      wrongs: ['440', '450', '455', '465'],
      concept: 'Total Nilai Baru = Total Lama + Nilai Tambahan ⇒ (20 × 415) - (18 × 410).',
      reason: 'Total nilai 20 orang = 20 × 415 = 8.300. Total nilai 18 orang awal = 18 × 410 = 7.380. Jumlah nilai 2 peserta susulan = 8.300 - 7.380 = 920. Rata-rata keduanya = 920 ÷ 2 = 460.'
    },
    {
      sub: 'Soal Cerita — Perbandingan Senilai Tiga Variabel',
      text: 'Perbandingan uang tabungan Dina, Elsa, dan Fira adalah 3 : 5 : 7. Apabila selisih tabungan Fira dan Dina adalah Rp1.600.000, maka jumlah keseluruhan tabungan ketiganya adalah...',
      ans: 'Rp6.000.000',
      wrongs: ['Rp4.800.000', 'Rp5.400.000', 'Rp6.400.000', 'Rp7.500.000'],
      concept: 'Nilai Ditanya = (Rasio Ditanya ÷ Rasio Diketahui) × Nilai Rupiah Diketahui.',
      reason: 'Selisih rasio Fira dan Dina = 7 - 3 = 4 bagian (senilai Rp1.600.000, berarti 1 bagian = Rp400.000). Jumlah rasio ketiganya = 3 + 5 + 7 = 15 bagian. Total = 15 × Rp400.000 = Rp6.000.000.'
    },
    {
      sub: 'Soal Cerita — Peluang & Kombinatorika Pemilihan Tim',
      text: 'Kepala bidang akan memilih 3 orang perwakilan secara acak dari 6 analis muda terbaik untuk menghadiri rapat koordinasi nasional (tanpa membedakan jabatan dalam tim delegasi). Banyaknya susunan kombinasi tim yang mungkin terbentuk adalah...',
      ans: '20 susunan',
      wrongs: ['15 susunan', '18 susunan', '30 susunan', '120 susunan'],
      concept: 'Tanpa urutan jabatan ⇒ Gunakan Kombinasi: C(n, r) = n! / (r! × [n - r]!).',
      reason: 'C(6, 3) = (6 × 5 × 4) ÷ (3 × 2 × 1) = 120 ÷ 6 = 20 susunan kombinasi tim.'
    }
  ];

  wordMathItems.forEach((wm, idx) => {
    const keyLetter = ['B', 'C', 'B', 'D', 'C', 'A'][idx];
    let w = 0;
    const opts = ['A', 'B', 'C', 'D', 'E'].map(k =>
      k === keyLetter ? { key: k, text: wm.ans, score: 5 } : { key: k, text: wm.wrongs[w++], score: 0 }
    );
    const exp = {};
    opts.forEach(o => {
      exp[o.key] = o.score === 5 ? `Benar (Skor 5): ${wm.reason}` : 'Salah: Jebakan salah operasi pembagi atau tertukar rumus.';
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
      optionExplanations: exp
    });
  });

  // Gabungkan 25 TIU Non-Figural + 10 TIU Figural = 35 TIU Resmi BKN
  const tiuQuestions = [
    ...tiuNonFigural,
    ...TIU_FIGURAL_QUESTIONS.map((fq, idx) => ({
      ...fq,
      id: `bkn_tiu_fig_${idx + 1}`
    }))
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
      concept: 'Pelayanan Publik TKP: Empatik & komunikatif membantu hingga paham + TETAP patuh SOP (jangan melanggar syarat sah hukum karena iba).'
    },
    {
      aspect: 'Teknologi Informasi & Komunikasi (TIK)',
      stem: 'Instansi Anda resmi memberlakukan aplikasi e-Office dan tanda tangan elektronik, namun dua rekan senior di unit kerja Anda masih kesulitan dan terus menyerahkan draf surat cetak kertas.',
      s5: 'Tetap konsisten menggunakan sistem e-Office sembari berinisiatif menyusun panduan praktis dan mendampingi rekan senior mempraktikkannya hingga mandiri.',
      s4: 'Mengusulkan kepada bagian kepegawaian/IT agar segera mengadakan sesi pendampingan teknis ulang bagi pegawai senior.',
      s3: 'Mengambil alih seluruh pengetikan dan pengunggahan dokumen rekan senior setiap hari agar pekerjaan unit tetap lancar.',
      s2: 'Menolak seluruh berkas kertas rekan senior secara tegas tanpa memberikan bantuan karena aturan sudah wajib digital.',
      s1: 'Ikut kembali menggunakan berkas kertas manual demi menjaga perasaan dan menghormati senioritas di kantor.',
      concept: 'TIK & Kolaborasi TKP: Konsisten dukung transformasi digital + Berdayakan rekan kerja agar mandiri (bukan mengambil alih tugasnya selamanya).'
    },
    {
      aspect: 'Jejaring Kerja & Kemitraan',
      stem: 'Anda ditunjuk memimpin tim gugus tugas lintas instansi untuk mempercepat integrasi data kemiskinan daerah, tetapi masing-masing perwakilan dinas masih mempertahankan ego sektoral format datanya sendiri.',
      s5: 'Membangun komunikasi setara dengan memetakan kebutuhan tiap dinas, menyepakati standar kamus data bersama, serta membuka kanal koordinasi berkala yang transparan.',
      s4: 'Meminta Sekretaris Daerah menerbitkan surat instruksi tertulis agar seluruh dinas mengikuti format standar yang ditetapkan.',
      s3: 'Mengerjakan konversi seluruh format data masing-masing dinas seorang diri setiap malam agar rapat tidak terjadi perdebatan.',
      s2: 'Memaksakan format data dari dinas asal Anda sendiri karena Anda berstatus sebagai ketua tim gugus tugas.',
      s1: 'Membiarkan tiap dinas berjalan sendiri-sendiri tanpa integrasi karena sulit menyatukan pandangan.',
      concept: 'Jejaring Kerja TKP: Sinergi kolaboratif, komunikasi setara, menang-menang (win-win solution), dan meruntuhkan ego sektoral.'
    },
    {
      aspect: 'Sosial Budaya',
      stem: 'Anda baru saja dimutasi ke daerah dengan adat istiadat dan kebiasaan komunikasi lokal yang sangat berbeda dari daerah asal Anda, sehingga beberapa kali terjadi kesalahpahaman nada bicara dengan staf setempat.',
      s5: 'Mempelajari nilai budaya dan etika komunikasi masyarakat setempat secara terbuka, berdialog hangat dengan rekan lokal, serta menyesuaikan cara berkomunikasi tanpa mengurangi profesionalisme kerja.',
      s4: 'Bertanya kepada atasan setempat mengenai hal-hal tabu budaya lokal agar tidak salah bersikap saat rapat.',
      s3: 'Membatasi interaksi hanya pada urusan kedinasan tertulis lewat surat/pesan singkat guna meminimalkan salah ucap.',
      s2: 'Meminta seluruh staf lokal memaklumi gaya bicara daerah asal Anda karena setiap orang punya karakter masing-masing.',
      s1: 'Mengajukan permohonan mutasi kembali ke daerah asal secepatnya karena merasa tidak cocok dengan budaya setempat.',
      concept: 'Sosial Budaya TKP: Kepekaan kultural, cepat beradaptasi dengan kearifan lokal, empati komunikasi, dan menghargai kemajemukan.'
    },
    {
      aspect: 'Profesionalisme',
      stem: 'Malam ini Anda harus menuntaskan finalisasi data evaluasi anggaran yang wajib dipresentasikan Kepala Dinas besok pukul 08.00 pagi, sementara sahabat dekat menawarkan proyek desain sampingan mendesak dengan komisi besar.',
      s5: 'Menolak secara sopan tawaran sahabat tersebut dan menjelaskan bahwa Anda harus fokus menyelesaikan tugas krusial kedinasan hingga tuntas dan akurat.',
      s4: 'Menolak secara halus dengan alasan sedang kurang enak badan lalu fokus menyelesaikan sebagian besar laporan kantor.',
      s3: 'Menerima tawaran tersebut dan mengerjakan keduanya bersamaan semalaman walau berisiko ketelitian angka anggaran berkurang.',
      s2: 'Memberikan akun kata sandi sistem anggaran rahasia kepada staf magang untuk merampungkan laporan kantor agar Anda bisa mengambil proyek sahabat.',
      s1: 'Mengutamakan proyek sampingan karena komisinya besar dan baru menyusun laporan kantor seadanya esok pagi.',
      concept: 'Profesionalisme TKP: Prioritas mutlak pada tanggung jawab utama jabatan, jaga kerahasiaan akses data, dan menolak gangguan luar secara asertif.'
    },
    {
      aspect: 'Anti-Radikalisme',
      stem: 'Di dalam grup percakapan warga perumahan, seseorang membagikan potongan video provokatif yang memelintir kebijakan negara dengan narasi kebencian SARA dan ajakan menolak hukum pemerintah.',
      s5: 'Menyampaikan klarifikasi berbasis sumber resmi secara santun dan menyejukkan serta mengajak warga memverifikasi kebenaran informasi demi menjaga kerukunan lingkungan.',
      s4: 'Melaporkan konten provokatif tersebut melalui kanal aduan resmi siber/pengurus RT tanpa ikut terpancing emosi di grup.',
      s3: 'Diam saja dan tidak ikut menyebarkan pesan tersebut karena berada di luar jam kerja kantor.',
      s2: 'Langsung keluar (leave) dari grup warga agar tidak dikaitkan dengan perdebatan sensitif tersebut.',
      s1: 'Membalas dengan makian keras di grup atau meneruskan video tersebut ke grup lain tanpa cek fakta.',
      concept: 'Anti-Radikalisme TKP: ASN wajib aktif menjadi perekat & pemersatu bangsa melalui kontra-narasi santun berbasis fakta resmi, bukan reaktif marah atau pasif.'
    },
    {
      aspect: 'Pelayanan Publik — Penanganan Komplain',
      stem: 'Seorang pemohon izin usaha marah-marah dan memukul meja pelayanan Anda akibat sistem server pusat sedang mengalami gangguan teknis nasional selama 30 menit terakhir.',
      s5: 'Tetap tenang mendengarkan keluhannya dengan empati, menyampaikan permohonan maaf atas ketidaknyamanan, menjelaskan status pemulihan sistem secara transparan, serta menawarkan pencatatan berkas/notifikasi begitu sistem pulih.',
      s4: 'Tetap tenang meminta maaf dan mempersilakan pemohon menunggu di ruang tunggu ber-AC hingga jaringan pusat kembali normal.',
      s3: 'Menjelaskan bahwa gangguan berasal dari server kementerian pusat sehingga petugas daerah tidak bisa berbuat apa-apa.',
      s2: 'Memanggil petugas keamanan untuk segera mengeluarkan pemohon tersebut karena mengganggu ketenangan ruangan.',
      s1: 'Menanggapi dengan nada tinggi karena gangguan server bukan kesalahan pribadi Anda.',
      concept: 'Manajemen Komplain Pelayanan Publik: Tenang (regulasi emosi) + Empati/Maaf + Informasi Transparan + Solusi Alternatif Proaktif.'
    },
    {
      aspect: 'Profesionalisme — Manajemen Perubahan & Atasan Baru',
      stem: 'Kepala bidang baru di unit Anda menerapkan sistem pemantauan target kinerja mingguan berbasis indikator terukur yang jauh lebih ketat dibandingkan gaya kepemimpinan pejabat sebelumnya yang santai.',
      s5: 'Menyambut positif kebijakan tersebut, segera mempelajari indikator kinerja baru, menyesuaikan ritme kerja pribadi, dan mengajak rekan satu tim mencapai target bersama.',
      s4: 'Segera mempelajari aturan indikator baru tersebut dan berusaha memenuhi target pekerjaan pribadi sebaik mungkin.',
      s3: 'Menjalankan sistem baru sebatas menggugurkan kewajiban administrasi sambil menunggu evaluasi bulan depan.',
      s2: 'Mengeluhkan kebijakan ketat tersebut bersama rekan kerja lain di jam istirahat karena mengubah kenyamanan kerja lama.',
      s1: 'Tetap bekerja dengan pola santai lama karena merasa hasil kerja selama ini sudah cukup memadai.',
      concept: 'Adaptabilitas Profesional ASN: Responsif menerima standar kinerja baru yang akuntabel sekaligus menjadi penggerak positif di tim.'
    },
    {
      aspect: 'Anti-Radikalisme & Netralitas Lingkungan Kerja',
      stem: 'Seorang pegawai baru di bawah bimbingan Anda mulai menolak bekerja sama dalam satu tim dengan rekan kerja yang berbeda latar belakang keyakinan serta sering menyisipkan pandangan eksklusif intoleran saat diskusi kantor.',
      s5: 'Melakukan pembinaan persuasif empat mata mengenai kode etik ASN dan nilai Pancasila, menegaskan kewajiban kolaborasi profesional tanpa diskriminasi, serta memantau perubahan perilakunya secara berjenjang.',
      s4: 'Melaporkan perilaku eksklusif pegawai tersebut kepada atasan langsung dan bagian SDM agar diberikan pembinaan kode etik resmi.',
      s3: 'Memindahkan pegawai tersebut ke tugas mandiri yang tidak membutuhkan interaksi tim agar proyek tidak terganggu.',
      s2: 'Membiarkan sikap tersebut selama target pekerjaan teknisnya masih selesai karena menganggap itu urusan keyakinan pribadi.',
      s1: 'Menegur dan mempermalukannya di depan seluruh staf kantor agar menjadi pelajaran bagi semua orang.',
      concept: 'Deteksi Dini Intoleransi di Birokrasi: Pembinaan dialogis berbasis Kode Etik ASN & nilai inklusivitas kerja sesuai jalur kewenangan.'
    }
  ];

  const tkpSettings = [
    'pada unit pelayanan terpadu satu pintu (PTSP)',
    'di lingkungan kantor sekretariat daerah',
    'saat bertugas di unit pelaksana teknis kementerian',
    'ketika menghadapi lonjakan beban kerja akhir tahun anggaran',
    'dalam pelaksanaan program transformasi layanan publik daerah'
  ];

  const tkpQuestions = [];
  for (let i = 0; i < 45; i++) {
    const tpl = tkpTemplates[i % tkpTemplates.length];
    const settingNote = tkpSettings[Math.floor(i / tkpTemplates.length) % tkpSettings.length];

    // Rotasi posisi poin 5, 4, 3, 2, 1 agar tidak tertebak polanya di huruf tertentu
    const rawScored = [
      { score: 5, text: tpl.s5, note: 'Poin 5 (Terbaik): Proaktif, solutif tuntas, empatik, dan tetap patuh SOP/kewenangan ASN.' },
      { score: 4, text: tpl.s4, note: 'Poin 4: Konstruktif dan sesuai aturan, namun mendelegasikan/kurang langsung menuntaskan dibanding opsi Poin 5.' },
      { score: 3, text: tpl.s3, note: 'Poin 3: Normatif/pasif atau mengambil beban secara kurang efisien jangka panjang.' },
      { score: 2, text: tpl.s2, note: 'Poin 2: Berisiko melanggar SOP, kaku konfrontatif, atau sekadar menghindar dari masalah.' },
      { score: 1, text: tpl.s1, note: 'Poin 1 (Terendah): Abai tanggung jawab, emosional, atau melanggar integritas dan kode etik ASN.' }
    ];

    const shift = (i * 2) % 5;
    const rotated = [0, 1, 2, 3, 4].map(idx => rawScored[(idx + shift) % 5]);
    const keys = ['A', 'B', 'C', 'D', 'E'];

    const options = keys.map((k, idx) => ({
      key: k,
      text: rotated[idx].text,
      score: rotated[idx].score
    }));

    const bestOpt = options.find(o => o.score === 5);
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
      optionExplanations: optExp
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
    description: '110 Soal • 100 Menit • Ambang Batas Mutlak: TWK ≥ 65, TIU ≥ 80, TKP ≥ 166 (Skor Maksimal 550)'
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
    description: '110 Soal • 100 Menit • Ambang Batas Resmi: TIU ≥ 85 dan Nilai Kumulatif SKD ≥ 311'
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
    description: '110 Soal • Durasi 100 / 130 Menit (Disabilitas Netra) • TIU ≥ 60 dan Nilai Kumulatif SKD ≥ 286'
  }
};

function evaluatePassingGradeByScheme(pkg, scores, schemeId = 'UMUM') {
  const qs = pkg.questions || [];
  const twkCount = qs.filter(q => q.category === 'TWK').length;
  const tiuCount = qs.filter(q => q.category === 'TIU').length;
  const tkpCount = qs.filter(q => q.category === 'TKP').length;
  const isOfficial110 = (twkCount === 30 && tiuCount === 35 && tkpCount === 45) || pkg.lockOfficialBKN;

  const scheme = BKN_SCHEMES[schemeId] || BKN_SCHEMES.UMUM;

  if (isOfficial110) {
    const pg = {
      TWK: scheme.pgTWK,
      TIU: scheme.pgTIU,
      TKP: scheme.pgTKP,
      minTotal: scheme.minTotal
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
      passedAll: passTWK && passTIU && passTKP && passTotal
    };
  }

  // Untuk paket ringkas non-110 (proporsional rasio resmi BKN: TWK 43%, TIU 46%, TKP 74%)
  const ratioTIU = schemeId === 'CUMLAUDE' ? 0.49 : schemeId === 'DISABILITAS' ? 0.35 : 0.46;
  const pg = {
    TWK: scheme.pgTWK > 0 && twkCount > 0 ? Math.ceil(twkCount * 5 * 0.44) : 0,
    TIU: tiuCount > 0 ? Math.ceil(tiuCount * 5 * ratioTIU) : 0,
    TKP: scheme.pgTKP > 0 && tkpCount > 0 ? Math.ceil(tkpCount * 5 * 0.73) : 0,
    minTotal: scheme.minTotal ? Math.ceil((twkCount + tiuCount + tkpCount) * 5 * (scheme.minTotal / 550)) : null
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
    passedAll: passTWK && passTIU && passTKP && passTotal
  };
}

// Bangun Paket Bawaan
const OFFICIAL_110_QUESTIONS = buildOfficial110Questions();

// Paket Cepat 15 Soal Fokus TIU Figural & HOTS (Agar pengguna bisa cepat uji Figural & Submit)
const FAST_FIGURAL_15_QUESTIONS = [
  ...OFFICIAL_110_QUESTIONS.slice(0, 3),   // 3 TWK HOTS
  ...OFFICIAL_110_QUESTIONS.slice(30, 32), // 2 TIU Numerik/Logika
  ...TIU_FIGURAL_QUESTIONS.slice(0, 7),    // 7 TIU Figural SVG Bergambar!
  ...OFFICIAL_110_QUESTIONS.slice(65, 68)  // 3 TKP Skala 1-5
].map((q, idx) => ({ ...q, id: `fast15_q${idx + 1}` }));

const INITIAL_PACKAGES = [
  {
    id: 'pkg-official-110',
    title: 'Simulasi Resmi SKD CAT BKN — 110 Soal Penuh',
    subtitle: 'Standar Kepmenpan-RB: 30 TWK (1–30), 35 TIU termasuk 10 TIU Figural SVG (31–65), & 45 TKP (66–110)',
    isFree: true,
    lockOfficialBKN: true,
    price: 0,
    originalPrice: 75000,
    durationMinutes: 100,
    badge: 'RESMI 110 SOAL BKN • GRATIS',
    questions: OFFICIAL_110_QUESTIONS
  },
  {
    id: 'pkg-figural-fast-15',
    title: 'Paket Fokus TIU Figural Bergambar & HOTS Cepat (15 Soal)',
    subtitle: '7 Soal TIU Figural Vektor (Rotasi, Matriks 3×3, Analogi, Odd-One-Out) + TWK, TIU & TKP Pilihan',
    isFree: true,
    lockOfficialBKN: false,
    price: 0,
    originalPrice: 39000,
    durationMinutes: 25,
    badge: 'SPESIAL TIU FIGURAL • GRATIS',
    questions: FAST_FIGURAL_15_QUESTIONS
  },
  {
    id: 'pkg-vip-110-batch2',
    title: 'Try Out Akbar VIP SKD 110 Soal #2 + Tutor AI',
    subtitle: 'Prediksi Tertinggi FR CAT BKN 2026: 110 Soal Baru + 10 Figural Kompleks & Analisis Kelemahan AI',
    isFree: false,
    lockOfficialBKN: true,
    price: 45000,
    originalPrice: 99000,
    durationMinutes: 100,
    badge: 'VIP 110 SOAL • TERLARIS',
    questions: OFFICIAL_110_QUESTIONS.map((q, idx) => ({
      ...q,
      id: `vip110_q${idx + 1}`
    }))
  }
];

const INITIAL_COUPONS = [
  { code: 'LULUSCPNS', discountPercent: 20, description: 'Diskon Spesial Pejuang NIP 20%' },
  { code: 'PEJUANGASN', discountPercent: 25, description: 'Promo Intensif SKD 110 Soal Hemat 25%' }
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
    timestamp: Date.now() - 3600000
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
    timestamp: Date.now() - 7200000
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
    timestamp: Date.now() - 10800000
  }
];

// ==========================================
// 6. KOMPONEN GAMBAR / SVG SOAL (BERSIH & BISA DIZOOM)
// ==========================================
function QuestionVisualRenderer({ svgString, imageUrl, label = 'Gambar Soal', onZoom, sizeClass = 'max-h-52' }) {
  if (!svgString && !imageUrl) return null;

  return (
    <div className="w-full flex flex-col items-center">
      <div
        onClick={(e) => {
          if (onZoom) {
            e.stopPropagation();
            onZoom({ svgString, imageUrl, label });
          }
        }}
        className={`w-full flex items-center justify-center bg-slate-50 border border-slate-200 rounded-2xl p-3 overflow-hidden ${
          onZoom ? 'cursor-zoom-in hover:border-blue-400 transition' : ''
        }`}
      >
        {svgString ? (
          <div
            className={`w-full flex items-center justify-center ${sizeClass} [&>svg]:max-h-full [&>svg]:w-auto`}
            dangerouslySetInnerHTML={{ __html: svgString }}
          />
        ) : (
          <img src={imageUrl} alt={label} className={`object-contain ${sizeClass} mx-auto rounded-lg`} />
        )}
      </div>

      {onZoom && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoom({ svgString, imageUrl, label });
          }}
          className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
        >
          <ZoomIn className="w-3.5 h-3.5" /> Perbesar gambar
        </button>
      )}
    </div>
  );
}

// ==========================================
// 7. HELPER EVALUASI & KARTU PEMBAHASAN RINGKAS
// ==========================================
function isQuestionFigural(q) {
  if (!q) return false;
  return Boolean(
    q.isFigural ||
    q.questionSvg ||
    q.questionImage ||
    (q.options || []).some(o => o.svg || o.image)
  );
}

function evaluateQuestionResult(question, chosenKey) {
  const options = question.options || [];
  const maxScore = Math.max(...options.map(o => Number(o.score || 0)), 5);
  const bestOption = options.find(o => Number(o.score || 0) === maxScore) || options[0];
  const chosenOption = options.find(o => o.key === chosenKey) || null;
  const earnedScore = chosenOption ? Number(chosenOption.score || 0) : 0;

  const isUnanswered = !chosenKey || !chosenOption;
  const isPerfect = !isUnanswered && earnedScore === maxScore;
  const isPartialTKP = !isUnanswered && question.category === 'TKP' && earnedScore > 0 && earnedScore < maxScore;
  const isWrong = !isUnanswered && !isPerfect;

  const fallbackReason =
    question.correctReason ||
    question.explanation ||
    `Opsi ${bestOption?.key} memiliki poin tertinggi (${maxScore} poin) sesuai kisi-kisi resmi SKD BKN.`;

  const chosenOptionReason = chosenKey
    ? question.optionExplanations?.[chosenKey] ||
      (isPerfect
        ? 'Pilihan kamu sudah paling tepat.'
        : question.category === 'TKP'
        ? `Opsi ${chosenKey} bernilai ${earnedScore} poin, masih di bawah tindakan terbaik pada opsi ${bestOption?.key} (5 poin).`
        : `Opsi ${chosenKey} belum memenuhi konsep/pola yang diminta soal.`)
    : 'Kamu belum memilih jawaban pada soal ini.';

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
    keyConcept: question.keyConcept || `Materi ${question.category} — ${question.subtopic || 'Standar BKN'}`,
    chosenOptionReason
  };
}

function AnswerCorrectionDetailCard({ question, chosenKey, onZoom }) {
  const [showAllOptions, setShowAllOptions] = useState(false);
  const ev = evaluateQuestionResult(question, chosenKey);

  return (
    <div className="space-y-3 pt-2">
      {/* 1. Ringkasan Status Jawaban */}
      {ev.isPerfect ? (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
          <div>
            <div className="font-bold text-emerald-950 text-sm">
              Jawaban Benar! (Opsi {chosenKey} • +{ev.earnedScore} Poin)
            </div>
            <p className="text-xs text-emerald-800 mt-0.5">
              Pilihan kamu sudah paling tepat. Simak ringkasan alasannya di bawah ini.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>
                {ev.isUnanswered
                  ? 'Belum Dijawab (0 Poin)'
                  : ev.isPartialTKP
                  ? `Kurang Maksimal (+${ev.earnedScore} dari 5 Poin)`
                  : 'Jawaban Kurang Tepat (0 Poin)'}
              </span>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
              Kunci: Opsi {ev.bestOption?.key}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Kotak Jawaban Peserta */}
            <div className="bg-white rounded-xl p-3 border border-rose-200 space-y-1.5">
              <div className="text-[11px] font-bold text-rose-600 uppercase">Jawaban Kamu</div>
              {ev.isUnanswered ? (
                <p className="text-xs text-slate-400 italic">Tidak dijawab</p>
              ) : (
                <>
                  {(ev.chosenOption?.svg || ev.chosenOption?.image) && (
                    <div className="w-24 mx-auto">
                      <QuestionVisualRenderer
                        svgString={ev.chosenOption.svg}
                        imageUrl={ev.chosenOption.image}
                        label={`Jawaban Kamu (${ev.chosenOption.key})`}
                        onZoom={onZoom}
                        sizeClass="h-20"
                      />
                    </div>
                  )}
                  <p className="text-xs font-semibold text-slate-800">
                    <span className="font-bold text-rose-600 mr-1">{ev.chosenOption?.key}.</span>
                    {ev.chosenOption?.text}
                  </p>
                </>
              )}
              <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                {ev.chosenOptionReason}
              </p>
            </div>

            {/* Kotak Kunci Benar */}
            <div className="bg-emerald-50/80 rounded-xl p-3 border border-emerald-300 space-y-1.5">
              <div className="text-[11px] font-bold text-emerald-700 uppercase">
                Jawaban yang Benar (+{ev.maxScore} Poin)
              </div>
              {(ev.bestOption?.svg || ev.bestOption?.image) && (
                <div className="w-24 mx-auto">
                  <QuestionVisualRenderer
                    svgString={ev.bestOption.svg}
                    imageUrl={ev.bestOption.image}
                    label={`Kunci Benar (${ev.bestOption.key})`}
                    onZoom={onZoom}
                    sizeClass="h-20"
                  />
                </div>
              )}
              <p className="text-xs font-bold text-emerald-950">
                <span className="text-emerald-700 mr-1">{ev.bestOption?.key}.</span>
                {ev.bestOption?.text}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Alasan & Trik Cepat */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5">
          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 leading-relaxed">
            <span className="font-bold">Inti / Trik Cepat: </span>
            {ev.keyConcept}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs font-bold text-slate-900">
            Mengapa Opsi {ev.bestOption?.key} Benar?
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {ev.correctReason}
          </p>
        </div>

        {/* 3. Lipatan (Accordion) Penjelasan Opsi A-E agar layar tetap rapi */}
        {question.optionExplanations && Object.keys(question.optionExplanations).length > 0 && (
          <div className="pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAllOptions(!showAllOptions)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 py-1"
            >
              {showAllOptions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              {showAllOptions ? 'Sembunyikan rincian opsi A–E' : 'Lihat alasan masing-masing opsi (A–E)'}
            </button>

            {showAllOptions && (
              <div className="mt-2 space-y-1.5">
                {question.options.map((opt) => {
                  const isBest = opt.key === ev.bestOption?.key;
                  const isPicked = opt.key === chosenKey && !isBest;
                  return (
                    <div
                      key={opt.key}
                      className={`p-2.5 rounded-xl text-xs flex items-start justify-between gap-2 border ${
                        isBest
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : isPicked
                          ? 'bg-rose-50 border-rose-200 text-rose-950'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <div>
                        <span className="font-bold mr-1.5">{opt.key}.</span>
                        <span>{question.optionExplanations?.[opt.key] || opt.text}</span>
                      </div>
                      {question.category === 'TKP' && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 shrink-0">
                          {opt.score} Poin
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// IKON RESMI GOOGLE (GMAIL) 4 WARNA & DECODER JWT OAUTH
// ==========================================
function GoogleColorIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function decodeGoogleCredential(jwtToken) {
  try {
    const base64Url = jwtToken.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

// ==========================================
// HELPER KONFIGURASI PEMBAYARAN MANUAL & GENERATOR KODE AKTIVASI VIP
// ==========================================
function readRuntimeEnv(key) {
  try {
    if (typeof window !== 'undefined' && window.__ENV__ && window.__ENV__[key] !== undefined) {
      return String(window.__ENV__[key]);
    }
  } catch (e) {}
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key] !== undefined) {
      return String(process.env[key]);
    }
  } catch (e) {}
  try {
    // Evaluasi dinamis agar bundler dengan target ES2015 tidak menandai import.meta sebagai warning
    const viteEnv = new Function('try { return import.meta.env; } catch (e) { return null; }')();
    if (viteEnv && viteEnv[key] !== undefined) {
      return String(viteEnv[key]);
    }
  } catch (e) {}
  return '';
}

function getDefaultPaymentSettings() {
  return {
    whatsappNumber: readRuntimeEnv('VITE_ADMIN_WA') || '6281234567890',
    qrisMerchantName: readRuntimeEnv('VITE_QRIS_MERCHANT') || 'GARUDA ASN EDUKASI',
    qrisImageUrl: readRuntimeEnv('VITE_QRIS_IMAGE_URL') || '',
    bankName: readRuntimeEnv('VITE_BANK_NAME') || 'BCA / SeaBank',
    bankNumber: readRuntimeEnv('VITE_BANK_NUMBER') || '1234567890',
    bankHolder: readRuntimeEnv('VITE_BANK_HOLDER') || 'Admin GarudaASN',
    vipSecret: readRuntimeEnv('VITE_VIP_SECRET') || 'GARUDA2026VIP'
  };
}

function normalizeWhatsappNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '6281234567890';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

// Menghasilkan Kode Aktivasi VIP unik yang terikat pada Email Gmail + Paket (Anti-Sharing & Jalan Tanpa Database)
function generateVipActivationCode(emailOrUid, packageId, secretKey = 'GARUDA2026VIP') {
  const identity = String(emailOrUid || 'guest').trim().toLowerCase();
  const pkg = String(packageId || 'ALL_VIP').trim().toLowerCase();
  const sec = String(secretKey || 'GARUDA2026VIP').trim();
  const seed1 = `${identity}|${pkg}|${sec}`;
  const seed2 = `${sec}|${pkg}|${identity}|v1`;
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  let h1 = 0x811c9dc5;
  for (let i = 0; i < seed1.length; i++) {
    h1 ^= seed1.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
  }

  let h2 = 0x811c9dc5;
  for (let i = 0; i < seed2.length; i++) {
    h2 ^= seed2.charCodeAt(i);
    h2 = Math.imul(h2, 0x01000193) >>> 0;
  }

  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += chars[(h1 >>> (i * 5)) % chars.length];
    part2 += chars[(h2 >>> (i * 5)) % chars.length];
  }
  return `VIP-${part1}-${part2}`;
}

// ==========================================
// 8. KOMPONEN UTAMA APLIKASI (HOMEPAGE GAYA REKRUTMENCPNS.ID + LOGIN GMAIL)
// ==========================================
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi gangguan tak terduga pada tampilan aplikasi.'
    };
  }

  componentDidCatch(error, info) {
    console.error('AppErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-slate-50 text-slate-800 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900">Tampilan Perlu Dimuat Ulang</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const STORAGE_KEYS = {
    PROFILE: 'garuda_asn_profile_v3',
    AUTH_USER: 'garuda_asn_gmail_user_v3',
    SAVED_GMAILS: 'garuda_asn_saved_gmails_v3',
    GOOGLE_CLIENT_ID: 'garuda_asn_google_cid_v3',
    REQUIRE_GMAIL: 'garuda_asn_req_gmail_v3',
    CUSTOM_PACKAGES: 'garuda_asn_packages_v3',
    COUPONS: 'garuda_asn_coupons_v3',
    LEADERBOARD: 'garuda_asn_lb_v3',
    TRANSACTIONS: 'garuda_asn_tx_v3',
    ACTIVE_EXAM: 'garuda_asn_active_exam_v3',
    LAST_RESULT: 'garuda_asn_last_result_v3',
    ADMIN_PIN: 'garuda_asn_pin_v3',
    API_URL: 'garuda_asn_api_url_v3',
    PAYMENT_SETTINGS: 'garuda_asn_payment_cfg_v3',
    VIP_VOUCHERS: 'garuda_asn_vip_vouchers_v3'
  };

  // --- Pengaturan Pembayaran QRIS Pribadi, Rekening & WhatsApp Admin ---
  const [paymentSettings, setPaymentSettings] = useState(() => {
    const defaults = getDefaultPaymentSettings();
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PAYMENT_SETTINGS);
      if (saved) return { ...defaults, ...JSON.parse(saved) };
    } catch (e) {}
    return defaults;
  });

  const [vipVouchers, setVipVouchers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VIP_VOUCHERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  // --- URL API Database Server (Opsional untuk Hostinger MySQL) ---
  const [hostingerApiUrl, setHostingerApiUrl] = useState(() => {
    try {
      const envUrl = readRuntimeEnv('VITE_API_URL');
      return localStorage.getItem(STORAGE_KEYS.API_URL) || envUrl;
    } catch (e) {
      return '';
    }
  });

  // --- State Autentikasi Gmail / Google ---
  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return null;
  });

  const [savedGmailAccounts, setSavedGmailAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SAVED_GMAILS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  const [googleClientId, setGoogleClientId] = useState(() => {
    try {
      const envCid = readRuntimeEnv('VITE_GOOGLE_CLIENT_ID');
      return localStorage.getItem(STORAGE_KEYS.GOOGLE_CLIENT_ID) || envCid;
    } catch (e) {
      return '';
    }
  });

  const [requireGmailLogin, setRequireGmailLogin] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REQUIRE_GMAIL);
      if (saved !== null) return JSON.parse(saved);
    } catch (e) {}
    return true;
  });

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showAccountSwitcherForm, setShowAccountSwitcherForm] = useState(false);
  const [gmailEmailInput, setGmailEmailInput] = useState('');
  const [gmailNameInput, setGmailNameInput] = useState('');
  const [loginErrorMsg, setLoginErrorMsg] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const pendingActionRef = useRef(null);
  const googleBtnContainerRef = useRef(null);
  const catalogSectionRef = useRef(null);

  // --- Data Pengguna & Paket ---
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      uid: 'USER-' + Math.floor(1000 + Math.random() * 9000),
      displayName: 'Pejuang NIP',
      email: '',
      picture: '',
      referralCode: 'ASN2026',
      commissionBalance: 35000,
      referralCount: 3,
      unlockedPackages: ['pkg-official-110', 'pkg-figural-fast-15']
    };
  });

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

  // Sinkronisasi LocalStorage Global & Per-Akun Gmail
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
      if (authUser?.email) {
        localStorage.setItem(`garuda_asn_acct_prof_${authUser.email}`, JSON.stringify(profile));
      }
    } catch (e) {}
  }, [profile, authUser]);

  useEffect(() => {
    try {
      if (authUser) localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(authUser));
      else localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    } catch (e) {}
  }, [authUser]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.SAVED_GMAILS, JSON.stringify(savedGmailAccounts)); } catch (e) {}
  }, [savedGmailAccounts]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.CUSTOM_PACKAGES, JSON.stringify(packages)); } catch (e) {}
  }, [packages]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(coupons)); } catch (e) {}
  }, [coupons]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(leaderboard)); } catch (e) {}
  }, [leaderboard]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions)); } catch (e) {}
  }, [transactions]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.PAYMENT_SETTINGS, JSON.stringify(paymentSettings)); } catch (e) {}
  }, [paymentSettings]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.VIP_VOUCHERS, JSON.stringify(vipVouchers)); } catch (e) {}
  }, [vipVouchers]);

  // --- Navigasi & Akses Rahasia Admin ---
  const [role, setRole] = useState('peserta');
  const [activeView, setActiveView] = useState('catalog');
  const [catalogTabFilter, setCatalogTabFilter] = useState('ALL'); // 'ALL' | 'FREE' | 'VIP'
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [logoClickCount, setLogoClickCount] = useState(0);
  const [adminPin, setAdminPin] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.ADMIN_PIN) || '202699';
    } catch (e) {
      return '202699';
    }
  });

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1') setShowAdminLogin(true);
    } catch (e) {}
  }, []);

  // Pintasan Keyboard Admin (Ctrl + Shift + A atau Cmd + Shift + A)
  useEffect(() => {
    const handleKeyShortcut = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (activeView === 'exam') return;
        if (isAdminUnlocked) {
          setRole('admin');
          setActiveView('admin');
        } else {
          setShowAdminLogin(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyShortcut);
    return () => window.removeEventListener('keydown', handleKeyShortcut);
  }, [isAdminUnlocked, activeView]);

  // Sinkronisasi Data Paket & Soal dari Database Server (Jika URL API Hostinger Diisi)
  useEffect(() => {
    if (!hostingerApiUrl) return;
    let cancelled = false;
    (async () => {
      try {
        const sep = hostingerApiUrl.includes('?') ? '&' : '?';
        const res = await fetch(`${hostingerApiUrl}${sep}action=bootstrap`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data?.ok) return;
        if (Array.isArray(data.packages) && data.packages.length > 0) setPackages(data.packages);
        if (Array.isArray(data.coupons) && data.coupons.length > 0) setCoupons(data.coupons);
        if (Array.isArray(data.leaderboard) && data.leaderboard.length > 0) setLeaderboard(data.leaderboard);
        if (data.paymentSettings && typeof data.paymentSettings === 'object') {
          setPaymentSettings(prev => ({ ...prev, ...data.paymentSettings }));
        }
        if (Array.isArray(data.vipVouchers)) setVipVouchers(data.vipVouchers);
      } catch (e) {}
    })();
    return () => { cancelled = true; };
  }, [hostingerApiUrl]);

  // --- UI States ---
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState('');
  const [zoomModal, setZoomModal] = useState(null);
  const [selectedSchemeId, setSelectedSchemeId] = useState('UMUM');
  const [disabilityExtraTime, setDisabilityExtraTime] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3400);
  };

  // --- Mode Layar Penuh (Browser Fullscreen API) ---
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (err) {
      showToast('Buka website di tab baru atau tekan F11 untuk mode layar penuh.', 'error');
    }
  };

  // ==========================================
  // INTEGRASI LOGIN GMAIL (GOOGLE IDENTITY SERVICES + INTERACTIVE GMAIL CHOOSER)
  // ==========================================
  const finalizeGmailSignIn = ({ email, name, picture = '', sub = '' }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail.endsWith('@gmail.com') && !cleanEmail.endsWith('@googlemail.com')) {
      setLoginErrorMsg('Harap masuk menggunakan alamat email resmi @gmail.com');
      return;
    }

    const derivedName =
      (name && name.trim()) ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase());

    const avatarColors = ['bg-blue-600', 'bg-emerald-600', 'bg-indigo-600', 'bg-amber-600', 'bg-rose-600'];
    const colorClass = avatarColors[cleanEmail.length % avatarColors.length];

    const userObj = {
      uid: sub ? `G-${sub}` : `GMAIL-${cleanEmail}`,
      email: cleanEmail,
      name: derivedName,
      picture: picture || '',
      colorClass,
      loginAt: Date.now()
    };

    // Pulihkan progres & paket khusus untuk akun Gmail ini jika pernah login sebelumnya
    let nextProfile = null;
    try {
      const existingProf = localStorage.getItem(`garuda_asn_acct_prof_${cleanEmail}`);
      if (existingProf) {
        const parsed = JSON.parse(existingProf);
        nextProfile = {
          ...parsed,
          displayName: derivedName,
          email: cleanEmail,
          picture: picture || parsed.picture || ''
        };
      }
      const existingRes = localStorage.getItem(`garuda_asn_acct_res_${cleanEmail}`);
      if (existingRes) {
        const parsedRes = JSON.parse(existingRes);
        setLastResult(parsedRes);
        localStorage.setItem(STORAGE_KEYS.LAST_RESULT, JSON.stringify(parsedRes));
      } else {
        setLastResult(null);
        localStorage.removeItem(STORAGE_KEYS.LAST_RESULT);
      }
    } catch (e) {}

    if (!nextProfile) {
      const refPrefix = cleanEmail.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toUpperCase() || 'ASN';
      nextProfile = {
        uid: userObj.uid,
        displayName: derivedName,
        email: cleanEmail,
        picture: picture || '',
        referralCode: `${refPrefix}26`,
        commissionBalance: 0,
        referralCount: 0,
        unlockedPackages: ['pkg-official-110', 'pkg-figural-fast-15']
      };
    }

    setAuthUser(userObj);
    setProfile(nextProfile);
    setSavedGmailAccounts((prev) => {
      const filtered = prev.filter((a) => a.email !== cleanEmail);
      return [userObj, ...filtered].slice(0, 4);
    });

    setShowLoginModal(false);
    setShowAccountSwitcherForm(false);
    setGmailEmailInput('');
    setGmailNameInput('');
    setLoginErrorMsg('');
    showToast(`Berhasil masuk sebagai ${cleanEmail}!`);

    // Jalankan aksi tertunda (misalnya langsung mulai Tryout setelah login)
    if (pendingActionRef.current) {
      const fn = pendingActionRef.current;
      pendingActionRef.current = null;
      setTimeout(() => fn(), 120);
    }
  };

  const handleManualGmailSubmit = (e) => {
    if (e) e.preventDefault();
    setLoginErrorMsg('');
    let rawEmail = gmailEmailInput.trim().toLowerCase();
    if (!rawEmail) {
      setLoginErrorMsg('Masukkan alamat email Gmail Anda terlebih dahulu.');
      return;
    }
    // Jika pengguna hanya mengetik username tanpa @, bantu lengkapi @gmail.com
    if (!rawEmail.includes('@')) {
      rawEmail = `${rawEmail}@gmail.com`;
    }
    if (!rawEmail.endsWith('@gmail.com') && !rawEmail.endsWith('@googlemail.com')) {
      setLoginErrorMsg('Hanya menerima login menggunakan akun Google (@gmail.com).');
      return;
    }
    const localPart = rawEmail.split('@')[0];
    if (localPart.length < 3) {
      setLoginErrorMsg('Alamat email Gmail tidak valid.');
      return;
    }
    finalizeGmailSignIn({
      email: rawEmail,
      name: gmailNameInput.trim()
    });
  };

  const handleLogoutGmail = () => {
    setAuthUser(null);
    setShowUserDropdown(false);
    if (window.google?.accounts?.id) {
      try { window.google.accounts.id.disableAutoSelect(); } catch (e) {}
    }
    showToast('Anda telah keluar dari akun Gmail.');
  };

  const requireAuthOrRun = (actionCallback) => {
    if (requireGmailLogin && !authUser) {
      pendingActionRef.current = actionCallback;
      setLoginErrorMsg('');
      setShowAccountSwitcherForm(savedGmailAccounts.length === 0);
      setShowLoginModal(true);
      return;
    }
    actionCallback();
  };

  // Muat Script Resmi Google Identity Services jika Google Client ID tersedia
  useEffect(() => {
    if (!showLoginModal || !googleClientId) return;

    const renderOfficialGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleBtnContainerRef.current) return;
      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId.trim(),
          callback: (response) => {
            const payload = decodeGoogleCredential(response.credential);
            if (payload && payload.email) {
              finalizeGmailSignIn({
                email: payload.email,
                name: payload.name,
                picture: payload.picture,
                sub: payload.sub
              });
            }
          }
        });
        googleBtnContainerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnContainerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 320,
          locale: 'id'
        });
      } catch (err) {}
    };

    if (window.google?.accounts?.id) {
      renderOfficialGoogleButton();
      return;
    }

    const existingScript = document.getElementById('google-gis-sdk');
    if (existingScript) {
      existingScript.addEventListener('load', renderOfficialGoogleButton);
      return () => existingScript.removeEventListener('load', renderOfficialGoogleButton);
    }

    const script = document.createElement('script');
    script.id = 'google-gis-sdk';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = renderOfficialGoogleButton;
    document.head.appendChild(script);
  }, [showLoginModal, googleClientId]);

  // --- State Ujian & Latihan ---
  const [examMode, setExamMode] = useState('cat');
  const [activeExamPkg, setActiveExamPkg] = useState(null);
  const [activeExamScheme, setActiveExamScheme] = useState('UMUM');
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [navSectionTab, setNavSectionTab] = useState('ALL');
  const [answers, setAnswers] = useState({});
  const [doubtful, setDoubtful] = useState({});
  const [checkedQuestions, setCheckedQuestions] = useState({});
  const [instantCheckPractice, setInstantCheckPractice] = useState(true);
  const [remainingSec, setRemainingSec] = useState(0);
  const [examStartedAt, setExamStartedAt] = useState(null);
  const [confirmFinishModal, setConfirmFinishModal] = useState(false);
  const [restoredBanner, setRestoredBanner] = useState(false);

  // --- State Pembahasan & AI ---
  const [reviewStatusFilter, setReviewStatusFilter] = useState('ALL');
  const [reviewCatFilter, setReviewCatFilter] = useState('ALL');
  const [selectedReviewQId, setSelectedReviewQId] = useState(null);
  const [tutorChats, setTutorChats] = useState({});
  const [tutorInput, setTutorInput] = useState('');
  const [isTutorThinking, setIsTutorThinking] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [isAnalyzingAI, setIsAnalyzingAI] = useState(false);

  // --- Helper Durasi, Filter Katalog & Sesi Ujian ---
  const getEffectiveDurationMinutes = (pkg, schemeId = 'UMUM') => {
    const baseDur = Number(pkg?.durationMinutes || 100);
    const qLen = (pkg?.questions || []).length;
    if (schemeId === 'DISABILITAS' && disabilityExtraTime && (qLen >= 100 || pkg?.lockOfficialBKN)) {
      return Math.max(baseDur, 130);
    }
    return baseDur;
  };

  const filteredCatalogPackages = useMemo(() => {
    if (catalogTabFilter === 'FREE') return packages.filter(p => Boolean(p.isFree));
    if (catalogTabFilter === 'VIP') return packages.filter(p => !p.isFree);
    return packages;
  }, [packages, catalogTabFilter]);

  const reviewSourcePackage = useMemo(() => {
    if (!lastResult) return null;
    const matched = packages.find(p => p.id === lastResult.packageId);
    if (matched) return matched;
    if (Array.isArray(lastResult.questionsSnapshot) && lastResult.questionsSnapshot.length > 0) {
      return {
        id: lastResult.packageId || 'snapshot-pkg',
        title: lastResult.packageTitle || 'Paket Tryout',
        questions: lastResult.questionsSnapshot
      };
    }
    return packages[0] || null;
  }, [lastResult, packages]);

  const persistExamImmediate = (
    nextAnswers,
    nextDoubtful,
    nextChecked,
    nextIdx,
    nextRemaining = remainingSec,
    pkgOverride = activeExamPkg,
    modeOverride = examMode,
    schemeOverride = activeExamScheme,
    startedAtOverride = examStartedAt
  ) => {
    if (!pkgOverride) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.ACTIVE_EXAM,
        JSON.stringify({
          packageId: pkgOverride.id,
          questionsSnapshot: pkgOverride.questions || [],
          packageTitle: pkgOverride.title,
          mode: modeOverride,
          schemeId: schemeOverride,
          currentQIndex: nextIdx,
          answers: nextAnswers,
          doubtful: nextDoubtful,
          checkedQuestions: nextChecked,
          remainingSec: nextRemaining,
          examStartedAt: startedAtOverride || Date.now()
        })
      );
    } catch (e) {}
  };

  const beginExamSession = (pkg, mode = 'cat') => {
    if (!pkg || !Array.isArray(pkg.questions) || pkg.questions.length === 0) {
      showToast('Paket ini belum memiliki soal.', 'error');
      return;
    }
    const durMin = getEffectiveDurationMinutes(pkg, selectedSchemeId);
    const totalSec = Math.max(60, durMin * 60);
    const nowTs = Date.now();

    setActiveExamPkg(pkg);
    setExamMode(mode);
    setActiveExamScheme(selectedSchemeId);
    setCurrentQIndex(0);
    setNavSectionTab('ALL');
    setAnswers({});
    setDoubtful({});
    setCheckedQuestions({});
    setRemainingSec(totalSec);
    setExamStartedAt(nowTs);
    setRestoredBanner(false);
    setConfirmFinishModal(false);
    setActiveView('exam');
    persistExamImmediate({}, {}, {}, 0, totalSec, pkg, mode, selectedSchemeId, nowTs);
  };

  const startSession = (pkg, mode = 'cat') => {
    requireAuthOrRun(() => beginExamSession(pkg, mode));
  };

  const selectOption = (questionId, optKey) => {
    const nextAnswers = { ...answers, [questionId]: optKey };
    let nextChecked = checkedQuestions;
    if (examMode === 'practice' && instantCheckPractice) {
      nextChecked = { ...checkedQuestions, [questionId]: true };
    }
    setAnswers(nextAnswers);
    setCheckedQuestions(nextChecked);
    persistExamImmediate(nextAnswers, doubtful, nextChecked, currentQIndex);
  };

  const toggleDoubtful = (questionId) => {
    const nextDoubtful = { ...doubtful, [questionId]: !doubtful[questionId] };
    setDoubtful(nextDoubtful);
    persistExamImmediate(answers, nextDoubtful, checkedQuestions, currentQIndex);
  };

  const handleCheckAnswerNow = (questionId) => {
    const nextChecked = { ...checkedQuestions, [questionId]: true };
    setCheckedQuestions(nextChecked);
    persistExamImmediate(answers, doubtful, nextChecked, currentQIndex);
  };

  const handleResetQuestionPractice = (questionId) => {
    const nextAnswers = { ...answers };
    const nextChecked = { ...checkedQuestions };
    delete nextAnswers[questionId];
    delete nextChecked[questionId];
    setAnswers(nextAnswers);
    setCheckedQuestions(nextChecked);
    persistExamImmediate(nextAnswers, doubtful, nextChecked, currentQIndex);
  };

  // --- State Checkout QRIS & Aktivasi VIP ---
  const [checkoutPkg, setCheckoutPkg] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [activationCodeInput, setActivationCodeInput] = useState('');
  const [activationError, setActivationError] = useState('');
  const activationInputRef = useRef(null);

  // --- Leaderboard Filter ---
  const [selectedLbPkgId, setSelectedLbPkgId] = useState('pkg-official-110');

  // ==========================================
  // 11. CHECKOUT QRIS PRIBADI, KONFIRMASI WHATSAPP & KODE AKTIVASI VIP
  // ==========================================
  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    const foundPromo = coupons.find(c => c.code.toUpperCase() === code);
    if (foundPromo) {
      setAppliedDiscount({
        code: foundPromo.code,
        percent: foundPromo.discountPercent,
        description: foundPromo.description
      });
      showToast(`Kupon ${foundPromo.code} berhasil dipasang (-${foundPromo.discountPercent}%)`);
      return;
    }

    if (code === profile.referralCode) {
      showToast('Tidak bisa memakai kode referral sendiri.', 'error');
      return;
    }

    if (code === 'TEMANASN' || code.startsWith('ASN') || code.startsWith('NIP')) {
      setAppliedDiscount({
        code,
        percent: 15,
        description: 'Diskon Referral Teman (15%)'
      });
      showToast(`Kode referral ${code} aktif! Hemat 15%`);
      return;
    }

    showToast('Kode tidak ditemukan. Coba: LULUSCPNS', 'error');
  };

  const finalCheckoutPrice = useMemo(() => {
    if (!checkoutPkg) return 0;
    if (!appliedDiscount) return checkoutPkg.price;
    return Math.max(0, checkoutPkg.price - Math.round((checkoutPkg.price * appliedDiscount.percent) / 100));
  }, [checkoutPkg, appliedDiscount]);

  const handleConfirmViaWhatsApp = () => {
    if (!checkoutPkg) return;
    const waNum = normalizeWhatsappNumber(paymentSettings.whatsappNumber);
    const buyerEmail = authUser?.email || profile.uid;
    const buyerName = authUser?.name || profile.displayName;
    const couponInfo = appliedDiscount ? `${appliedDiscount.code} (-${appliedDiscount.percent}%)` : 'Tanpa Kupon';

    const message = [
      'Halo Admin *GarudaASN*, saya sudah melakukan pembayaran untuk aktivasi *Paket VIP Tryout CPNS*:',
      '',
      `• *Nama:* ${buyerName}`,
      `• *Email Gmail:* ${buyerEmail}`,
      `• *Paket VIP:* ${checkoutPkg.title}`,
      `• *ID Paket:* ${checkoutPkg.id}`,
      `• *Kupon:* ${couponInfo}`,
      `• *Total Transfer:* ${formatRupiah(finalCheckoutPrice)}`,
      '',
      'Berikut saya lampirkan bukti pembayarannya. Mohon kirimkan *Kode Aktivasi VIP* untuk akun saya. Terima kasih!'
    ].join('\n');

    const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    showToast('Membuka WhatsApp Admin... Lampirkan bukti transfer lalu masukkan Kode Aktivasi di bawah.');
  };

  const handleRedeemVipActivationCode = (e) => {
    if (e) e.preventDefault();
    if (!checkoutPkg) return;

    const cleanInput = activationCodeInput.trim().toUpperCase();
    if (!cleanInput) {
      setActivationError('Masukkan Kode Aktivasi VIP dari Admin terlebih dahulu.');
      return;
    }

    const userIdentity = authUser?.email || profile.uid;
    const expectedSinglePkgCode = generateVipActivationCode(userIdentity, checkoutPkg.id, paymentSettings.vipSecret);
    const expectedAllVipCode = generateVipActivationCode(userIdentity, 'ALL_VIP', paymentSettings.vipSecret);
    const matchedCustomVoucher = (vipVouchers || []).find(
      (v) =>
        v.code?.toUpperCase() === cleanInput &&
        (v.packageId === checkoutPkg.id || v.packageId === 'ALL_VIP')
    );

    const isAllVip =
      cleanInput === expectedAllVipCode || matchedCustomVoucher?.packageId === 'ALL_VIP';
    const isValid =
      cleanInput === expectedSinglePkgCode || isAllVip || Boolean(matchedCustomVoucher);

    if (!isValid) {
      setActivationError(
        `Kode Aktivasi tidak valid untuk akun ${userIdentity}. Pastikan Anda login dengan Gmail yang sama saat konfirmasi WhatsApp.`
      );
      return;
    }

    const unlockedIdsToAdd = isAllVip
      ? packages.map((p) => p.id)
      : [checkoutPkg.id];

    setProfile((prev) => ({
      ...prev,
      unlockedPackages: Array.from(new Set([...(prev.unlockedPackages || []), ...unlockedIdsToAdd]))
    }));

    const trxRecord = {
      id: 'TRX-' + Date.now(),
      buyerName: authUser ? `${authUser.name} (${authUser.email})` : profile.displayName,
      packageId: isAllVip ? 'ALL_VIP' : checkoutPkg.id,
      packageTitle: isAllVip ? 'Semua Paket VIP (All-Access)' : checkoutPkg.title,
      amountPaid: finalCheckoutPrice,
      couponUsed: appliedDiscount ? appliedDiscount.code : '-',
      activationCode: cleanInput,
      status: 'AKTIF (KODE VIP)',
      timestamp: Date.now()
    };
    setTransactions((prev) => [trxRecord, ...prev]);

    // Sinkronkan ke Database Hostinger jika terhubung
    if (hostingerApiUrl && authUser?.email) {
      const sep = hostingerApiUrl.includes('?') ? '&' : '?';
      unlockedIdsToAdd.forEach((pid) => {
        fetch(`${hostingerApiUrl}${sep}action=buy_package`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: authUser.email,
            buyerName: authUser.name,
            packageId: pid,
            packageTitle: checkoutPkg.title,
            amountPaid: finalCheckoutPrice,
            couponUsed: appliedDiscount ? appliedDiscount.code : cleanInput
          })
        }).catch(() => {});
      });
    }

    showToast(
      isAllVip
        ? `Selamat! Seluruh Paket VIP berhasil diaktifkan di akun ${userIdentity}!`
        : `Kode valid! Paket "${checkoutPkg.title}" kini terbuka di akun ${userIdentity}.`
    );
    setCheckoutPkg(null);
    setActivationCodeInput('');
    setActivationError('');
    setCouponInput('');
    setAppliedDiscount(null);
  };

  const handleAskTutorAI = async (question, customPrompt = null) => {
    const userQuestion = (customPrompt ?? tutorInput).trim();
    if (!userQuestion || !question) return;

    const prevThread = tutorChats[question.id] || [];
    setTutorChats({
      ...tutorChats,
      [question.id]: [...prevThread, { role: 'user', text: userQuestion }]
    });
    if (!customPrompt) setTutorInput('');
    setIsTutorThinking(true);

    try {
      const userPickKey = lastResult?.answersSnapshot?.[question.id] || 'Tidak dijawab';
      const ev = evaluateQuestionResult(question, userPickKey === 'Tidak dijawab' ? null : userPickKey);
      const optsFormatted = question.options
        .map(o => `${o.key}. ${o.text || 'Gambar'} (Poin: ${o.score})`)
        .join('\n');

      const sys = 'Kamu adalah Tutor CPNS yang ramah, jelas, dan langsung ke inti. Gunakan bahasa Indonesia sehari-hari yang sopan dan mudah dicerna.';
      const prompt = `Soal ${question.category} (${question.subtopic}):
"${question.text}"
Pilihan:
${optsFormatted}
Jawaban Peserta: ${userPickKey}
Kunci Jawaban: ${ev.bestOption?.key} (${ev.bestOption?.text})
Alasan Kunci: ${ev.correctReason}

Pertanyaan peserta: "${userQuestion}"`;

      const reply = await callGeminiAPI(prompt, sys);
      setTutorChats(prev => ({
        ...prev,
        [question.id]: [...(prev[question.id] || []), { role: 'ai', text: reply }]
      }));
    } catch (err) {
      setTutorChats(prev => ({
        ...prev,
        [question.id]: [
          ...(prev[question.id] || []),
          { role: 'ai', text: 'Maaf, Tutor AI sedang sibuk. Silakan coba kirim sekali lagi.' }
        ]
      }));
    } finally {
      setIsTutorThinking(false);
    }
  };

  const handleRunAIWeaknessAnalysis = async () => {
    if (!lastResult) return;
    setIsAnalyzingAI(true);
    try {
      const sys = 'Kamu adalah Mentor Belajar CPNS. Berikan evaluasi singkat, memotivasi, dan langkah belajar praktis dalam 3 poin jelas.';
      const prompt = `Evaluasi skor Try Out SKD peserta:
- Skema: ${lastResult.schemeName}
- TWK: ${lastResult.twk} (Minimal ${lastResult.pg.TWK})
- TIU: ${lastResult.tiu} (Minimal ${lastResult.pg.TIU}) | Gambar Figural benar: ${lastResult.figuralCorrect}/${lastResult.figuralTotal}
- TKP: ${lastResult.tkp} (Minimal ${lastResult.pg.TKP})
- Total: ${lastResult.total}/${lastResult.totalMax}
Contoh topik yang salah:
${lastResult.wrongDetails.slice(0, 10).join('\n') || 'Semua benar'}

Tuliskan: 1) Bagian yang perlu diperbaiki, 2) Prioritas latihan 3 hari ke depan, 3) Tips manajemen waktu.`;

      const text = await callGeminiAPI(prompt, sys);
      setAiAnalysis(text);
    } catch (e) {
      showToast('Gagal memuat saran AI. Coba beberapa saat lagi.', 'error');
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
        if (['TWK', 'TIU', 'TKP'].includes(reviewCatFilter) && item.category !== reviewCatFilter) return false;
        if (reviewStatusFilter === 'WRONG') return item.ev.isWrong || item.ev.isUnanswered;
        if (reviewStatusFilter === 'CORRECT') return item.ev.isPerfect;
        return true;
      });
  }, [lastResult, reviewSourcePackage, reviewStatusFilter, reviewCatFilter]);

  useEffect(() => {
    if (activeView === 'review' && reviewFilteredQuestions.length > 0) {
      if (!reviewFilteredQuestions.some(q => q.id === selectedReviewQId)) {
        setSelectedReviewQId(reviewFilteredQuestions[0].id);
      }
    }
  }, [activeView, reviewFilteredQuestions, selectedReviewQId]);

  const sortedLeaderboard = useMemo(() => {
    const list = leaderboard.filter(item => item.packageId === selectedLbPkgId);
    return [...list].sort((a, b) => {
      if (a.passed !== b.passed) return a.passed ? -1 : 1;
      if (b.total !== a.total) return b.total - a.total;
      if (b.tkp !== a.tkp) return b.tkp - a.tkp;
      if (b.tiu !== a.tiu) return b.tiu - a.tiu;
      return b.twk - a.twk;
    });
  }, [leaderboard, selectedLbPkgId]);

  const formatTimeHMS = (sec) => {
    const safe = Math.max(0, sec);
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatRupiah = (num) => 'Rp' + Number(num || 0).toLocaleString('id-ID');

  const copyText = (txt, label = 'Teks') => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => showToast(`${label} disalin!`));
    } else {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(`${label} disalin!`);
    }
  };

  const verifyAdminPin = () => {
    if (adminPinInput.trim() === adminPin) {
      setIsAdminUnlocked(true);
      setRole('admin');
      setActiveView('admin');
      setShowAdminLogin(false);
      setAdminPinInput('');
      showToast('Mode Admin berhasil dibuka.');
    } else {
      showToast('PIN salah! Silakan cek kembali.', 'error');
    }
  };

  const scrollToCatalogPackages = () => {
    if (activeView !== 'catalog') setActiveView('catalog');
    setTimeout(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  // ==========================================
  // 13. RENDER ANTARMUKA (GAYA REKRUTMENCPNS.ID/TRYOUT + LOGIN GMAIL)
  // ==========================================
  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Reset paksa pembatas lebar bawaan Vite / StackBlitz (#root & body) agar 100% layar penuh */}
      <style>{`
        html, body, #root {
          width: 100% !important;
          max-width: 100% !important;
          min-height: 100vh !important;
          margin: 0 !important;
          padding: 0 !important;
          display: block !important;
          text-align: left !important;
          overflow-x: hidden;
        }
      `}</style>

      {/* NOTIFIKASI SINGKAT (TOAST) */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div className={`px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
            toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'
          }`}>
            {toast.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* POP-UP PERBESAR GAMBAR FIGURAL */}
      {zoomModal && (
        <div
          onClick={() => setZoomModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">{zoomModal.label || 'Detail Gambar'}</h3>
              <button onClick={() => setZoomModal(null)} className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex items-center justify-center min-h-[240px] max-h-[68vh] overflow-auto">
              {zoomModal.svgString ? (
                <div
                  className="w-full max-w-lg flex items-center justify-center [&>svg]:w-full [&>svg]:max-h-[55vh]"
                  dangerouslySetInnerHTML={{ __html: zoomModal.svgString }}
                />
              ) : (
                <img src={zoomModal.imageUrl} alt={zoomModal.label} className="max-h-[55vh] w-auto object-contain" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* NAVBAR PROFESIONAL GAYA REKRUTMENCPNS.ID */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/90 sticky top-0 z-40 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo (Klik 5x untuk membuka PIN Admin rahasia) */}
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
            className="flex items-center gap-2.5 cursor-pointer select-none shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-xs shadow-sm">
              CAT
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                Garuda<span className="text-blue-600">ASN</span>
              </div>
              <div className="text-[10px] text-slate-400 font-semibold hidden sm:block">
                Platform Tryout SKD CPNS
              </div>
            </div>
          </div>

          {/* Menu Navigasi Tengah + Login Gmail Kanan */}
          {activeView !== 'exam' ? (
            <div className="flex items-center gap-1.5 sm:gap-3">
              {role === 'peserta' && (
                <nav className="hidden md:flex items-center gap-1">
                  <button
                    onClick={() => setActiveView('catalog')}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      activeView === 'catalog' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Tryout SKD
                  </button>

                  <button
                    onClick={() => {
                      if (lastResult) setActiveView('result');
                      else scrollToCatalogPackages();
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                      activeView === 'result' || activeView === 'review'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {lastResult && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                    Analisis & Bahas
                  </button>

                  <button
                    onClick={() => setActiveView('leaderboard')}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      activeView === 'leaderboard' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Ranking Nasional
                  </button>

                  <button
                    onClick={() => setActiveView('affiliate')}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      activeView === 'affiliate' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Referral
                  </button>
                </nav>
              )}

              {/* TOMBOL LOGIN GMAIL ATAU PROFIL AKUN GMAIL AKTIF */}
              {role === 'peserta' && (
                <div className="relative">
                  {!authUser ? (
                    <button
                      onClick={() => {
                        pendingActionRef.current = null;
                        setLoginErrorMsg('');
                        setShowAccountSwitcherForm(savedGmailAccounts.length === 0);
                        setShowLoginModal(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 shadow-xs text-slate-800 text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer"
                    >
                      <GoogleColorIcon className="w-4 h-4 shrink-0" />
                      <span>Masuk <span className="hidden sm:inline">dengan Gmail</span></span>
                    </button>
                  ) : (
                    <div>
                      <button
                        onClick={() => setShowUserDropdown(!showUserDropdown)}
                        className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 border border-slate-200 transition"
                      >
                        {authUser.picture ? (
                          <img src={authUser.picture} alt={authUser.name} className="w-7 h-7 rounded-full object-cover" />
                        ) : (
                          <div className={`w-7 h-7 rounded-full ${authUser.colorClass || 'bg-blue-600'} text-white text-xs font-extrabold flex items-center justify-center`}>
                            {authUser.name?.charAt(0)?.toUpperCase() || 'G'}
                          </div>
                        )}
                        <div className="text-left hidden sm:block max-w-[135px]">
                          <div className="text-xs font-bold text-slate-900 truncate leading-tight">{authUser.name}</div>
                          <div className="text-[10px] text-slate-500 truncate leading-tight">{authUser.email}</div>
                        </div>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                      </button>

                      {/* Dropdown Akun Gmail */}
                      {showUserDropdown && (
                        <>
                          <div onClick={() => setShowUserDropdown(false)} className="fixed inset-0 z-30" />
                          <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-40 space-y-2.5">
                            <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-100">
                              <div className={`w-9 h-9 rounded-full ${authUser.colorClass || 'bg-blue-600'} text-white font-bold text-sm flex items-center justify-center shrink-0`}>
                                {authUser.name?.charAt(0)?.toUpperCase() || 'G'}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">{authUser.name}</div>
                                <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                                  <GoogleColorIcon className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{authUser.email}</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1 text-xs">
                              <button
                                onClick={() => {
                                  setShowUserDropdown(false);
                                  setTempName(profile.displayName);
                                  setIsEditingName(true);
                                }}
                                className="w-full px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-medium flex items-center gap-2 text-left"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-slate-400" /> Ubah Nama Tampilan Ranking
                              </button>
                              {lastResult && (
                                <button
                                  onClick={() => {
                                    setShowUserDropdown(false);
                                    setActiveView('result');
                                  }}
                                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-medium flex items-center gap-2 text-left"
                                >
                                  <BarChart3 className="w-3.5 h-3.5 text-emerald-600" /> Lihat Grafik Analisis Skor
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setShowUserDropdown(false);
                                  pendingActionRef.current = null;
                                  setShowAccountSwitcherForm(false);
                                  setShowLoginModal(true);
                                }}
                                className="w-full px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 font-medium flex items-center gap-2 text-left"
                              >
                                <RefreshCw className="w-3.5 h-3.5 text-blue-600" /> Ganti Akun Gmail
                              </button>
                            </div>

                            <div className="pt-1 border-t border-slate-100">
                              <button
                                onClick={handleLogoutGmail}
                                className="w-full px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-600 font-bold text-xs flex items-center gap-2"
                              >
                                <LogOut className="w-3.5 h-3.5" /> Keluar dari Gmail
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tombol Mode Layar Penuh (Fullscreen) */}
              <button
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Keluar dari Layar Penuh' : 'Aktifkan Layar Penuh'}
                className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                <span className="hidden xl:inline">{isFullscreen ? 'Layar Normal' : 'Layar Penuh'}</span>
              </button>

              {/* Tombol Switch Admin HANYA MUNCUL jika pemilik sudah memasukkan PIN */}
              {isAdminUnlocked && (
                <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
                  <button
                    onClick={() => {
                      if (role === 'admin') {
                        setRole('peserta');
                        setActiveView('catalog');
                      } else {
                        setRole('admin');
                        setActiveView('admin');
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                      role === 'admin' ? 'bg-slate-900 text-white' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{role === 'admin' ? 'Web Peserta' : 'Admin CMS'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsAdminUnlocked(false);
                      setRole('peserta');
                      setActiveView('catalog');
                      showToast('Menu Admin disembunyikan kembali.');
                    }}
                    title="Kunci & Sembunyikan Admin"
                    className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Lock className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Header Fokus Saat Ujian Berlangsung */
            <div className="flex items-center gap-2">
              <button
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Keluar dari Layar Penuh' : 'Mode Layar Penuh CAT'}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Layar Normal' : 'Layar Penuh'}</span>
              </button>

              <div className={`px-3 py-1.5 rounded-xl font-mono font-bold text-sm sm:text-base flex items-center gap-1.5 ${
                remainingSec < 300
                  ? 'bg-rose-100 text-rose-700 animate-pulse'
                  : 'bg-slate-100 text-slate-800'
              }`}>
                <Clock className="w-4 h-4 text-blue-600" />
                <span>{formatTimeHMS(remainingSec)}</span>
              </div>

              <button
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1"
              >
                <Grid className="w-3.5 h-3.5" /> Nomor
              </button>

              <button
                onClick={() => setConfirmFinishModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition"
              >
                Selesai
              </button>
            </div>
          )}
        </div>

        {/* Sub-navigasi Mobile (Agar mudah pindah menu di HP) */}
        {activeView !== 'exam' && role === 'peserta' && (
          <div className="md:hidden flex items-center gap-1 px-4 py-2 bg-slate-50/90 border-t border-slate-100 overflow-x-auto">
            <button
              onClick={() => setActiveView('catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                activeView === 'catalog' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              Tryout SKD
            </button>
            {lastResult && (
              <button
                onClick={() => setActiveView('result')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                  activeView === 'result' || activeView === 'review' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                }`}
              >
                Analisis Skor
              </button>
            )}
            <button
              onClick={() => setActiveView('leaderboard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                activeView === 'leaderboard' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              Ranking
            </button>
            <button
              onClick={() => setActiveView('affiliate')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                activeView === 'affiliate' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              Referral
            </button>
          </div>
        )}
      </header>

      {/* MODAL UBAH NAMA TAMPILAN */}
      {isEditingName && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xs w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Nama Tampilan Ranking</h3>
              <button onClick={() => setIsEditingName(false)} className="p-1 rounded-lg bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold"
              autoFocus
            />
            <button
              onClick={() => {
                if (tempName.trim()) {
                  setProfile(p => ({ ...p, displayName: tempName.trim() }));
                  if (authUser) setAuthUser(u => ({ ...u, name: tempName.trim() }));
                  setIsEditingName(false);
                  showToast('Nama profil berhasil diperbarui!');
                }
              }}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              Simpan Nama
            </button>
          </div>
        </div>
      )}

      {/* KONTEN UTAMA */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 py-5 sm:py-7">

        {/* ====================================================
            1. HOMEPAGE & HALAMAN TRYOUT GAYA REKRUTMENCPNS.ID/TRYOUT
           ==================================================== */}
        {role === 'peserta' && activeView === 'catalog' && (
          <div className="space-y-12">

            {/* A. HERO SECTION: SIMULASI CAT 1:1 BKN + KARTU GRAFIK ANALISIS */}
            <section className="relative rounded-3xl bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/70 border border-blue-100 p-6 sm:p-10 overflow-hidden shadow-xs">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Kolom Kiri: Headline & CTA Login Gmail / Klaim Tiket Gratis */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-100/80 border border-blue-200 text-blue-800 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Simulasi Realistis 1:1 Sistem CAT BKN • Kisi-Kisi SKD Terbaru</span>
                  </div>

                  <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                    Ukur Kesiapan & Tembus <span className="text-blue-600">Passing Grade SKD CPNS</span> Lebih Terukur
                  </h1>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                    Biasakan diri dengan tekanan waktu <strong>54 detik per soal</strong> melalui simulasi 110 soal HOTS terkurasi (TWK, TIU Figural, TKP), perangkingan nasional, dan grafik analisis kelemahan otomatis.
                  </p>

                  {/* CTA Utama Berdasarkan Status Login Gmail */}
                  {!authUser ? (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => {
                            const free110 = packages.find(p => p.id === 'pkg-official-110') || packages[0];
                            startSession(free110, 'cat');
                          }}
                          className="px-5 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 flex items-center gap-2.5 transition cursor-pointer"
                        >
                          <div className="w-6 h-6 rounded-lg bg-white flex items-center justify-center shrink-0">
                            <GoogleColorIcon className="w-4 h-4" />
                          </div>
                          <span>Masuk Gmail & Klaim Tryout Gratis (110 Soal)</span>
                        </button>

                        <button
                          onClick={scrollToCatalogPackages}
                          className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition"
                        >
                          <span>Lihat Paket Tryout</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Gratis 1x tiket simulasi lengkap 110 soal untuk pendaftar baru via Gmail tanpa kartu kredit.</span>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Selamat datang, <strong>{authUser.name}</strong> ({authUser.email}) — Tiket Tryout Aktif!</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => {
                            const free110 = packages.find(p => p.id === 'pkg-official-110') || packages[0];
                            startSession(free110, 'cat');
                          }}
                          className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 flex items-center gap-2 transition"
                        >
                          <Play className="w-4 h-4 fill-current" /> Mulai Simulasi 110 Soal Sekarang
                        </button>
                        <button
                          onClick={scrollToCatalogPackages}
                          className="px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition"
                        >
                          Pilih Paket Lainnya
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 4 Angka Ringkas Standar BKN */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                    {[
                      { val: '110 Soal', sub: '30 TWK • 35 TIU • 45 TKP' },
                      { val: '100 Menit', sub: 'Timer CAT Real-Time' },
                      { val: 'PG 311', sub: 'Target Zona Aman 415+' },
                      { val: 'Ranking Live', sub: 'Evaluasi Nasional' }
                    ].map((st, idx) => (
                      <div key={idx} className="bg-white/90 border border-slate-200/80 rounded-xl p-3">
                        <div className="font-extrabold text-sm text-slate-900">{st.val}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{st.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Kolom Kanan: Kartu Grafik Analisis Performa & Ambang Batas SKD */}
                <div className="lg:col-span-5">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-lg shadow-slate-200/50 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <BarChart3 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-extrabold text-xs sm:text-sm text-slate-900">
                            {lastResult ? 'Grafik Analisis Skor Terakhir' : 'Standar Passing Grade SKD BKN'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {lastResult ? lastResult.packageTitle : 'Acuan Resmi KepmenPANRB (Formasi Umum)'}
                          </div>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        lastResult
                          ? lastResult.passed
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}>
                        {lastResult ? (lastResult.passed ? 'LULUS PG' : 'EVALUASI') : 'SKOR MAKS 550'}
                      </span>
                    </div>

                    {/* Bar Grafik 3 Pilar SKD */}
                    <div className="space-y-3.5">
                      {[
                        {
                          code: 'TWK',
                          name: 'Wawasan Kebangsaan (30 Soal)',
                          current: lastResult ? lastResult.twk : 110,
                          max: lastResult ? lastResult.twkMax || 150 : 150,
                          pg: lastResult ? lastResult.pg.TWK : 65,
                          barColor: 'bg-blue-600'
                        },
                        {
                          code: 'TIU',
                          name: 'Intelegensia Umum & Figural (35 Soal)',
                          current: lastResult ? lastResult.tiu : 140,
                          max: lastResult ? lastResult.tiuMax || 175 : 175,
                          pg: lastResult ? lastResult.pg.TIU : 80,
                          barColor: 'bg-indigo-600'
                        },
                        {
                          code: 'TKP',
                          name: 'Karakteristik Pribadi (45 Soal)',
                          current: lastResult ? lastResult.tkp : 192,
                          max: lastResult ? lastResult.tkpMax || 225 : 225,
                          pg: lastResult ? lastResult.pg.TKP : 166,
                          barColor: 'bg-emerald-600'
                        }
                      ].map((bar) => {
                        const pct = Math.min(100, Math.round((bar.current / Math.max(1, bar.max)) * 100));
                        const isPass = bar.current >= bar.pg;
                        return (
                          <div key={bar.code} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-700">
                                {bar.code} <span className="font-normal text-slate-400">• {bar.name}</span>
                              </span>
                              <span className={`font-extrabold ${lastResult ? (isPass ? 'text-emerald-600' : 'text-rose-600') : 'text-slate-900'}`}>
                                {lastResult ? `${bar.current}/${bar.max}` : `PG ≥ ${bar.pg}`}
                              </span>
                            </div>
                            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  lastResult && !isPass ? 'bg-rose-500' : bar.barColor
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[10px] text-slate-400">
                              <span>Ambang Batas Minimal: {bar.pg}</span>
                              <span>Maksimal: {bar.max}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer Kartu Analisis */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      {lastResult ? (
                        <>
                          <div>
                            <div className="text-[11px] text-slate-400">Total Skor Kamu</div>
                            <div className="text-xl font-black text-slate-900">
                              {lastResult.total} <span className="text-xs font-normal text-slate-400">/ {lastResult.totalMax}</span>
                            </div>
                          </div>
                          <button
                            onClick={() => setActiveView('review')}
                            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition"
                          >
                            <Eye className="w-3.5 h-3.5" /> Bedah Pembahasan
                          </button>
                        </>
                      ) : (
                        <div className="w-full bg-slate-50 rounded-xl p-3 flex items-center justify-between text-xs">
                          <span className="text-slate-600 font-medium">Target Aman Lolos Perangkingan SKB:</span>
                          <span className="font-extrabold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-lg">Skor 415+</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* B. KATALOG PAKET TRYOUT SKD (/tryout) DENGAN FILTER & SKEMA FORMASI */}
            <section ref={catalogSectionRef} className="space-y-5 scroll-mt-20">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">Katalog Simulasi CAT</div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                    Pilih Paket Tryout SKD CPNS
                  </h2>
                </div>

                {/* Pemilih Skema Formasi Passing Grade */}
                <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-400 px-2">Formasi:</span>
                  {[
                    { id: 'UMUM', label: 'Umum (PG 65/80/166)' },
                    { id: 'CUMLAUDE', label: 'Cumlaude (≥311)' },
                    { id: 'DISABILITAS', label: 'Disabilitas (≥286)' }
                  ].map((sc) => (
                    <button
                      key={sc.id}
                      onClick={() => setSelectedSchemeId(sc.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        selectedSchemeId === sc.id
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                  {selectedSchemeId === 'DISABILITAS' && (
                    <label className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 px-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={disabilityExtraTime}
                        onChange={(e) => setDisabilityExtraTime(e.target.checked)}
                      />
                      130 Menit
                    </label>
                  )}
                </div>
              </div>

              {/* Filter Tab Paket (Semua / Tryout Gratis / Paket VIP) */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'ALL', label: `Semua Paket (${packages.length})` },
                    { id: 'FREE', label: `Tiket Gratis (${packages.filter(p => p.isFree).length})` },
                    { id: 'VIP', label: `VIP Intensif (${packages.filter(p => !p.isFree).length})` }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setCatalogTabFilter(tab.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                        catalogTabFilter === tab.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {!authUser && requireGmailLogin && (
                  <span className="text-xs text-slate-500 flex items-center gap-1.5">
                    <GoogleColorIcon className="w-3.5 h-3.5" />
                    <span>Login Gmail diperlukan saat memulai ujian agar nilai & ranking tersimpan</span>
                  </span>
                )}
              </div>

              {/* Grid Kartu Paket Tryout */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredCatalogPackages.map((pkg) => {
                  const isUnlocked = pkg.isFree || (profile.unlockedPackages || []).includes(pkg.id);
                  const qList = pkg.questions || [];
                  const twkCnt = qList.filter(q => q.category === 'TWK').length;
                  const tiuCnt = qList.filter(q => q.category === 'TIU').length;
                  const figCnt = qList.filter(q => isQuestionFigural(q)).length;
                  const tkpCnt = qList.filter(q => q.category === 'TKP').length;
                  const effDur = getEffectiveDurationMinutes(pkg, selectedSchemeId);

                  return (
                    <div
                      key={pkg.id}
                      className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between hover:border-blue-400 hover:shadow-md transition"
                    >
                      <div className="space-y-4">
                        {/* Header Badge & Durasi */}
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wide ${
                            pkg.isFree
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isUnlocked
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}>
                            {pkg.isFree ? 'Tiket Gratis' : isUnlocked ? 'VIP Terbuka' : 'Paket VIP'}
                          </span>
                          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-blue-600" /> {effDur} Menit
                          </span>
                        </div>

                        {/* Judul & Deskripsi */}
                        <div className="space-y-1.5">
                          <h3 className="font-extrabold text-base sm:text-lg text-slate-900 leading-snug">
                            {pkg.title}
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                            {pkg.subtitle}
                          </p>
                        </div>

                        {/* Kotak Rincian 3 Sub-tes */}
                        <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-center">
                          <div>
                            <div className="text-[10px] font-bold text-slate-400">TWK</div>
                            <div className="text-xs font-extrabold text-slate-800">{twkCnt} Soal</div>
                          </div>
                          <div className="border-x border-slate-200">
                            <div className="text-[10px] font-bold text-slate-400">TIU {figCnt > 0 ? '+ Gambar' : ''}</div>
                            <div className="text-xs font-extrabold text-slate-800">{tiuCnt} Soal</div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold text-slate-400">TKP</div>
                            <div className="text-xs font-extrabold text-slate-800">{tkpCnt} Soal</div>
                          </div>
                        </div>

                        {/* Checklist Fasilitas Paket */}
                        <ul className="space-y-1.5 text-xs text-slate-600 pt-1">
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Simulasi CAT BKN 1:1 & Auto-Save</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Grafik Analisis Skor & Ranking Nasional</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Pembahasan Taktis + Diskusi Tutor AI</span>
                          </li>
                        </ul>
                      </div>

                      {/* Tombol Mulai / Buka Paket */}
                      <div className="pt-5 mt-5 border-t border-slate-100 space-y-2">
                        {isUnlocked ? (
                          <>
                            <button
                              onClick={() => startSession(pkg, 'cat')}
                              disabled={qList.length === 0}
                              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" /> Mulai Simulasi CAT
                            </button>
                            <button
                              onClick={() => startSession(pkg, 'practice')}
                              disabled={qList.length === 0}
                              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              <Zap className="w-3.5 h-3.5 text-emerald-600" /> Mode Latihan (Langsung Bahas)
                            </button>
                          </>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-slate-500">Investasi Belajar:</span>
                              <div>
                                {pkg.originalPrice > pkg.price && (
                                  <span className="text-xs text-slate-400 line-through mr-1.5">
                                    {formatRupiah(pkg.originalPrice)}
                                  </span>
                                )}
                                <span className="text-lg font-black text-slate-900">
                                  {formatRupiah(pkg.price)}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                requireAuthOrRun(() => {
                                  setCheckoutPkg(pkg);
                                  setCouponInput('');
                                  setAppliedDiscount(null);
                                  setActivationCodeInput('');
                                  setActivationError('');
                                });
                              }}
                              className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                            >
                              <QrCode className="w-4 h-4" /> Beli Paket VIP (QRIS / Transfer)
                            </button>
                            <button
                              onClick={() => {
                                requireAuthOrRun(() => {
                                  setCheckoutPkg(pkg);
                                  setCouponInput('');
                                  setAppliedDiscount(null);
                                  setActivationCodeInput('');
                                  setActivationError('');
                                  setTimeout(() => activationInputRef.current?.focus(), 150);
                                });
                              }}
                              className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              <Key className="w-3.5 h-3.5 text-amber-600" /> Punya Kode Aktivasi VIP?
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* C. 4 KEUNGGULAN PLATFORM (MENGAPA SIMULASI DI SINI?) */}
            <section className="space-y-5">
              <div className="text-center max-w-2xl mx-auto space-y-1.5">
                <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">Keunggulan Platform</div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Dirancang Agar Anda Terbiasa Menghadapi Ujian SKD Asli
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Banyak peserta gagal bukan karena kurang pintar, melainkan kaget dengan manajemen waktu dan jebakan soal HOTS.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    icon: Target,
                    color: 'bg-blue-50 text-blue-600',
                    title: 'Simulasi 1:1 Sistem BKN',
                    desc: 'Antarmuka navigasi nomor, tanda ragu-ragu, timer mundur, dan penyimpanan anti-refresh dibuat menyerupai CAT asli.'
                  },
                  {
                    icon: BookOpen,
                    color: 'bg-indigo-50 text-indigo-600',
                    title: 'Bank Soal HOTS & Figural',
                    desc: 'Terkurasi mengikuti tren penalaran TWK terbaru, hitung cepat & gambar vektor TIU Figural, serta TKP skala 1–5.'
                  },
                  {
                    icon: BarChart3,
                    color: 'bg-emerald-50 text-emerald-600',
                    title: 'Analisis & Ranking Nasional',
                    desc: 'Deteksi otomatis sub-tes yang masih lemah lewat grafik performa dan ukur posisimu dibanding peserta se-Indonesia.'
                  },
                  {
                    icon: Sparkles,
                    color: 'bg-amber-50 text-amber-600',
                    title: 'Pembahasan Taktis + AI',
                    desc: 'Bukan sekadar kunci jawaban—pelajari konsep cepat, bedah jebakan opsi A–E, dan tanya langsung ke Tutor AI.'
                  }
                ].map((feat, idx) => {
                  const IconComp = feat.icon;
                  return (
                    <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                      <div className={`w-10 h-10 rounded-xl ${feat.color} flex items-center justify-center`}>
                        <IconComp className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-sm text-slate-900">{feat.title}</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">{feat.desc}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* D. STRATEGI MANAJEMEN WAKTU 100 MENIT (54 DETIK / SOAL) */}
            <section className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Panduan Taktis SKD</span>
                  <h2 className="text-lg sm:text-xl font-extrabold mt-0.5">
                    Strategi Pembagian Waktu 100 Menit (Rata-Rata 54 Detik/Soal)
                  </h2>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold text-slate-200 self-start">
                  Total: 110 Soal • Tanpa Nilai Minus
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { step: '01', title: 'TKP (45 Soal)', time: '25 Menit', tip: 'Amankan poin 5 pelayanan publik & profesionalisme saat konsentrasi masih segar.' },
                  { step: '02', title: 'TWK (30 Soal)', time: '25 Menit', tip: 'Baca kalimat pertanyaan inti lebih dulu sebelum membaca paragraf studi kasus panjang.' },
                  { step: '03', title: 'TIU (35 Soal)', time: '40 Menit', tip: 'Dahulukan silogisme, analogi, dan pola gambar Figural sebelum hitungan cerita panjang.' },
                  { step: '04', title: 'Cek Ragu-Ragu', time: '10 Menit', tip: 'Pastikan 110 nomor terisi penuh karena jawaban salah tidak mengurangi poin (0 poin).' }
                ].map((s) => (
                  <div key={s.step} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-blue-400">TAHAP {s.step}</span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 text-xs font-bold">{s.time}</span>
                    </div>
                    <div className="font-bold text-sm text-white">{s.title}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{s.tip}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* E. PERTANYAAN UMUM (FAQ RINGKAS) */}
            <section className="w-full space-y-4">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 text-center">
                Pertanyaan yang Sering Diajukan
              </h2>
              <div className="space-y-2.5">
                {[
                  {
                    q: 'Bagaimana cara mendapatkan tiket Tryout SKD 110 soal gratis?',
                    a: 'Cukup klik tombol "Masuk dengan Gmail", masukkan akun @gmail.com Anda, dan paket Simulasi Resmi SKD 110 Soal beserta Paket Fokus TIU Figural langsung terbuka otomatis tanpa biaya.'
                  },
                  {
                    q: 'Apakah soal dan ambang batas (Passing Grade) sudah sesuai aturan terbaru BKN?',
                    a: 'Ya! Komposisi terdiri dari 30 TWK (PG 65), 35 TIU termasuk Figural (PG 80), dan 45 TKP skala poin 1–5 (PG 166) dengan waktu 100 menit serta dukungan skema Cumlaude dan Disabilitas.'
                  },
                  {
                    q: 'Bagaimana jika koneksi terputus atau browser tidak sengaja ter-refresh saat ujian?',
                    a: 'Sistem dilengkapi Auto-Save Anti-Refresh. Seluruh jawaban yang sudah dipilih dan sisa waktu Anda otomatis tersimpan dan langsung dilanjutkan kembali.'
                  }
                ].map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                      <button
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-slate-900"
                      >
                        <span>{faq.q}</span>
                        {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ====================================================
            2. LAYAR UJIAN FOKUS & NYAMAN DIBACA
           ==================================================== */}
        {activeView === 'exam' && activeExamPkg && (() => {
          const qs = activeExamPkg.questions || [];
          const currentQ = qs[currentQIndex] || qs[0];
          if (!currentQ) return null;

          const isFig = isQuestionFigural(currentQ);
          const hasVisualOptions = (currentQ.options || []).some(o => o.svg || o.image);
          const chosenKey = answers[currentQ.id];
          const isDoubt = Boolean(doubtful[currentQ.id]);
          const isCurrentChecked = examMode === 'practice' && Boolean(checkedQuestions[currentQ.id]);
          const currentEval = evaluateQuestionResult(currentQ, chosenKey);

          const answeredCount = qs.filter(q => Boolean(answers[q.id])).length;
          const progressPct = Math.round((answeredCount / Math.max(1, qs.length)) * 100);

          const filteredNavIndices = qs
            .map((q, idx) => ({ q, idx }))
            .filter(({ q }) => {
              if (navSectionTab === 'EMPTY') return !answers[q.id];
              if (navSectionTab === 'TWK') return q.category === 'TWK';
              if (navSectionTab === 'TIU') return q.category === 'TIU';
              if (navSectionTab === 'TKP') return q.category === 'TKP';
              return true;
            });

          const renderNumberNavigator = () => (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">Daftar Soal</span>
                <span className="text-xs font-semibold text-slate-500">
                  {answeredCount} dari {qs.length} terjawab
                </span>
              </div>

              {/* Progress Bar Halus */}
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${progressPct}%` }} />
              </div>

              {/* Filter Cepat (Termasuk filter Belum Dijawab) */}
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'ALL', label: 'Semua' },
                  { id: 'TWK', label: 'TWK' },
                  { id: 'TIU', label: 'TIU' },
                  { id: 'TKP', label: 'TKP' },
                  { id: 'EMPTY', label: `Kosong (${qs.length - answeredCount})` }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setNavSectionTab(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      navSectionTab === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Grid Angka */}
              <div className="grid grid-cols-5 gap-1.5 max-h-72 overflow-y-auto pr-1">
                {filteredNavIndices.map(({ q, idx }) => {
                  const ans = answers[q.id];
                  const dbt = doubtful[q.id];
                  const isCurr = idx === currentQIndex;
                  const isChk = examMode === 'practice' && checkedQuestions[q.id];

                  let cls = 'bg-slate-100 text-slate-700 hover:bg-slate-200';
                  if (dbt) cls = 'bg-amber-400 text-slate-950';
                  else if (isChk) {
                    cls = evaluateQuestionResult(q, ans).isPerfect
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white';
                  } else if (ans) {
                    cls = 'bg-blue-600 text-white';
                  }

                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        setCurrentQIndex(idx);
                        setMobileDrawerOpen(false);
                        persistExamImmediate(answers, doubtful, checkedQuestions, idx);
                      }}
                      className={`h-9 rounded-xl font-bold text-xs flex items-center justify-center transition ${cls} ${
                        isCurr ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Dijawab</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Ragu</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-200" /> Kosong</span>
              </div>
            </div>
          );

          return (
            <div className="space-y-4">
              {restoredBanner && (
                <div className="bg-blue-50 border border-blue-200 text-blue-900 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs font-medium">
                  <span>Sesi latihan kamu sebelumnya otomatis dilanjutkan.</span>
                  <button onClick={() => setRestoredBanner(false)} className="font-bold hover:underline">Tutup</button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Kartu Soal Utama */}
                <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col min-h-[calc(100vh-7.5rem)]">
                  {/* Info Nomor & Kategori */}
                  <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">
                        Soal {currentQIndex + 1} <span className="text-slate-400 font-normal">/ {qs.length}</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs">
                        {currentQ.category}
                      </span>
                      {isFig && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs">
                          Gambar Figural
                        </span>
                      )}
                    </div>

                    {examMode === 'practice' && (
                      <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={instantCheckPractice}
                          onChange={(e) => setInstantCheckPractice(e.target.checked)}
                        />
                        Langsung bahas saat dipilih
                      </label>
                    )}
                  </div>

                  {/* Isi Pertanyaan */}
                  <div className="p-5 sm:p-7 space-y-5 flex-1">
                    <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
                      {currentQ.text}
                    </p>

                    {(currentQ.questionSvg || currentQ.questionImage) && (
                      <div className="max-w-xl mx-auto">
                        <QuestionVisualRenderer
                          svgString={currentQ.questionSvg}
                          imageUrl={currentQ.questionImage}
                          label={`Gambar Soal ${currentQIndex + 1}`}
                          onZoom={setZoomModal}
                          sizeClass="max-h-56"
                        />
                      </div>
                    )}

                    {/* Pilihan Jawaban A - E */}
                    <div className={hasVisualOptions ? 'grid grid-cols-2 sm:grid-cols-3 gap-3' : 'space-y-2.5'}>
                      {(currentQ.options || []).map((opt) => {
                        const isSelected = chosenKey === opt.key;
                        const isBestOpt = opt.key === currentEval.bestOption?.key;

                        let cardStyle = 'border-slate-200 bg-white hover:border-blue-400';
                        let badgeStyle = 'bg-slate-100 text-slate-700';

                        if (isCurrentChecked) {
                          if (isBestOpt) {
                            cardStyle = 'border-emerald-500 bg-emerald-50/70';
                            badgeStyle = 'bg-emerald-600 text-white';
                          } else if (isSelected) {
                            cardStyle = 'border-rose-400 bg-rose-50/70';
                            badgeStyle = 'bg-rose-600 text-white';
                          }
                        } else if (isSelected) {
                          cardStyle = 'border-blue-600 bg-blue-50/60';
                          badgeStyle = 'bg-blue-600 text-white';
                        }

                        return (
                          <div
                            key={opt.key}
                            onClick={() => selectOption(currentQ.id, opt.key)}
                            className={`rounded-2xl border-2 p-3.5 sm:p-4 cursor-pointer transition flex ${
                              hasVisualOptions ? 'flex-col items-center gap-2.5' : 'items-start gap-3.5'
                            } ${cardStyle}`}
                          >
                            <div className="flex items-center justify-between w-full sm:w-auto gap-2">
                              <span className={`w-7 h-7 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 ${badgeStyle}`}>
                                {opt.key}
                              </span>
                              {isCurrentChecked && currentQ.category === 'TKP' && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white border border-slate-200">
                                  {opt.score} Poin
                                </span>
                              )}
                            </div>

                            {(opt.svg || opt.image) && (
                              <div className="w-full max-w-[130px]">
                                <QuestionVisualRenderer
                                  svgString={opt.svg}
                                  imageUrl={opt.image}
                                  label={`Opsi ${opt.key}`}
                                  onZoom={setZoomModal}
                                  sizeClass="h-24"
                                />
                              </div>
                            )}

                            {opt.text && (
                              <div className={`text-xs sm:text-sm text-slate-800 leading-relaxed flex-1 ${
                                hasVisualOptions ? 'text-center' : 'pt-0.5'
                              }`}>
                                {opt.text}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Pembahasan Instan (Khusus Mode Latihan Santai) */}
                    {examMode === 'practice' && (
                      <div>
                        {!isCurrentChecked ? (
                          <button
                            type="button"
                            onClick={() => handleCheckAnswerNow(currentQ.id)}
                            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm"
                          >
                            Periksa Jawaban
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleResetQuestionPractice(currentQ.id)}
                                className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                              >
                                <RefreshCw className="w-3.5 h-3.5" /> Ulangi soal ini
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

                  {/* Bar Navigasi Bawah Soal */}
                  <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        const prevIdx = Math.max(0, currentQIndex - 1);
                        setCurrentQIndex(prevIdx);
                        persistExamImmediate(answers, doubtful, checkedQuestions, prevIdx);
                      }}
                      disabled={currentQIndex === 0}
                      className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-semibold text-xs sm:text-sm flex items-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" /> Sebelumnya
                    </button>

                    <button
                      onClick={() => toggleDoubtful(currentQ.id)}
                      className={`px-3.5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition ${
                        isDoubt
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" /> Ragu-ragu
                    </button>

                    {currentQIndex < qs.length - 1 ? (
                      <button
                        onClick={() => {
                          const nextIdx = Math.min(qs.length - 1, currentQIndex + 1);
                          setCurrentQIndex(nextIdx);
                          persistExamImmediate(answers, doubtful, checkedQuestions, nextIdx);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1"
                      >
                        Selanjutnya <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => setConfirmFinishModal(true)}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm"
                      >
                        Selesai Ujian
                      </button>
                    )}
                  </div>
                </div>

                {/* Sidebar Daftar Nomor (Desktop) */}
                <div className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 sticky top-20">
                  {renderNumberNavigator()}
                </div>
              </div>

              {/* Drawer Daftar Nomor (Mobile) */}
              {mobileDrawerOpen && (
                <div
                  onClick={() => setMobileDrawerOpen(false)}
                  className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 lg:hidden"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-2xl w-full max-w-md p-5 space-y-4 shadow-xl"
                  >
                    <div className="flex justify-end">
                      <button onClick={() => setMobileDrawerOpen(false)} className="p-1 rounded-lg bg-slate-100">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {renderNumberNavigator()}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ====================================================
            3. HASIL SKOR & GRAFIK ANALISIS KELEMAHAN
           ==================================================== */}
        {role === 'peserta' && activeView === 'result' && lastResult && (
          <div className="w-full space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-3">
                <span className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold ${
                  lastResult.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {lastResult.passed ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  {lastResult.passed ? 'Lulus Passing Grade BKN' : 'Belum Memenuhi Passing Grade'}
                </span>

                <div>
                  <div className="text-5xl sm:text-6xl font-black text-slate-900">{lastResult.total}</div>
                  <div className="text-xs sm:text-sm text-slate-500 mt-1">
                    dari maksimal {lastResult.totalMax} poin • {lastResult.schemeName}
                  </div>
                </div>
              </div>

              {/* Grafik Bar Penguasaan per Sub-tes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                {[
                  { label: 'TWK (Wawasan Kebangsaan)', score: lastResult.twk, max: lastResult.twkMax || 150, pg: lastResult.pg.TWK, pass: lastResult.passTWK },
                  { label: 'TIU (Intelegensia & Figural)', score: lastResult.tiu, max: lastResult.tiuMax || 175, pg: lastResult.pg.TIU, pass: lastResult.passTIU },
                  { label: 'TKP (Karakteristik Pribadi)', score: lastResult.tkp, max: lastResult.tkpMax || 225, pg: lastResult.pg.TKP, pass: lastResult.passTKP }
                ].map((s) => {
                  const pct = Math.min(100, Math.round((s.score / Math.max(1, s.max)) * 100));
                  return (
                    <div key={s.label} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs font-bold text-slate-600">{s.label}</div>
                      <div className="flex items-baseline justify-between">
                        <span className={`text-2xl font-black ${s.pass ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {s.score}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">
                          PG ≥ {s.pg} / Maks {s.max}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${s.pass ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tombol Langkah Berikutnya */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  onClick={() => {
                    setReviewStatusFilter(lastResult.wrongCount + lastResult.emptyCount > 0 ? 'WRONG' : 'ALL');
                    setReviewCatFilter('ALL');
                    setActiveView('review');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2"
                >
                  <BookMarked className="w-4 h-4" /> Pelajari Pembahasan Soal
                </button>

                <button
                  onClick={handleRunAIWeaknessAnalysis}
                  disabled={isAnalyzingAI}
                  className="px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs sm:text-sm flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" /> {isAnalyzingAI ? 'Menyusun saran...' : 'Diagnosis Kelemahan AI'}
                </button>

                <button
                  onClick={() => setActiveView('leaderboard')}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm flex items-center gap-1.5"
                >
                  <Trophy className="w-4 h-4 text-amber-500" /> Cek Ranking Nasional
                </button>
              </div>
            </div>

            {aiAnalysis && (
              <div className="bg-white rounded-2xl border border-indigo-200 p-6 space-y-2">
                <div className="flex items-center gap-2 font-bold text-indigo-900 text-sm">
                  <BrainCircuit className="w-5 h-5 text-indigo-600" />
                  <span>Rekomendasi Belajar dari AI Mentor</span>
                </div>
                <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {aiAnalysis}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================
            4. PEMBAHASAN SOAL & TUTOR AI (BERSIH & MUDAH DINAVIGASI)
           ==================================================== */}
        {role === 'peserta' && activeView === 'review' && lastResult && reviewSourcePackage && (
          <div className="space-y-5">
            {/* Bar Filter Sederhana */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'ALL', label: 'Semua Soal' },
                    { id: 'WRONG', label: `Perlu Diperbaiki (${lastResult.wrongCount + lastResult.emptyCount})` },
                    { id: 'CORRECT', label: `Sudah Benar (${lastResult.correctCount})` }
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setReviewStatusFilter(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        reviewStatusFilter === f.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'ALL', label: 'Semua' },
                    { id: 'TWK', label: 'TWK' },
                    { id: 'TIU', label: 'TIU' },
                    { id: 'FIGURAL', label: 'Gambar' },
                    { id: 'TKP', label: 'TKP' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setReviewCatFilter(cat.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                        reviewCatFilter === cat.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nomor Soal Terfilter */}
              {reviewFilteredQuestions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-1">
                  {reviewFilteredQuestions.map((item) => {
                    const active = item.id === selectedReviewQId;
                    const cls = item.ev.isPerfect
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200';
                    return (
                      <button
                        key={item.id}
                        onClick={() => setSelectedReviewQId(item.id)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition ${cls} ${
                          active ? 'ring-2 ring-blue-600' : ''
                        }`}
                      >
                        {item.originalIdx + 1}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-3">
                  Tidak ada soal pada kategori filter ini.
                </p>
              )}
            </div>

            {/* Konten Pembahasan & Chat Tutor AI */}
            {(() => {
              const currPos = reviewFilteredQuestions.findIndex(q => q.id === selectedReviewQId);
              const activeItem = reviewFilteredQuestions[currPos >= 0 ? currPos : 0];
              if (!activeItem) return null;
              const chatThread = tutorChats[activeItem.id] || [];

              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">
                          Soal No. {activeItem.originalIdx + 1}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs">
                          {activeItem.category}
                        </span>
                        <span className="text-xs text-slate-400 hidden sm:inline">{activeItem.subtopic}</span>
                      </div>

                      {/* Tombol Prev / Next Soal Pembahasan */}
                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={currPos <= 0}
                          onClick={() => setSelectedReviewQId(reviewFilteredQuestions[currPos - 1]?.id)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          disabled={currPos >= reviewFilteredQuestions.length - 1}
                          onClick={() => setSelectedReviewQId(reviewFilteredQuestions[currPos + 1]?.id)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
                      {activeItem.text}
                    </p>

                    {(activeItem.questionSvg || activeItem.questionImage) && (
                      <div className="max-w-xl mx-auto">
                        <QuestionVisualRenderer
                          svgString={activeItem.questionSvg}
                          imageUrl={activeItem.questionImage}
                          label={`Soal No. ${activeItem.originalIdx + 1}`}
                          onZoom={setZoomModal}
                          sizeClass="max-h-56"
                        />
                      </div>
                    )}

                    <AnswerCorrectionDetailCard
                      question={activeItem}
                      chosenKey={activeItem.chosenKey}
                      onZoom={setZoomModal}
                    />
                  </div>

                  {/* Kotak Tanya Tutor AI */}
                  <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 sticky top-20">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      <h3 className="font-bold text-sm text-slate-900">Tanya Tutor AI</h3>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => handleAskTutorAI(activeItem, 'Berikan cara paling cepat menjawab soal ini dalam 10 detik!')}
                        disabled={isTutorThinking}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                      >
                        ⚡ Cara cepat 10 detik
                      </button>
                      <button
                        onClick={() => handleAskTutorAI(activeItem, 'Jelaskan dengan bahasa yang lebih sederhana.')}
                        disabled={isTutorThinking}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                      >
                        💡 Jelaskan lebih mudah
                      </button>
                    </div>

                    <div className="bg-slate-50 rounded-xl border border-slate-100 p-3 h-56 overflow-y-auto space-y-2 text-xs">
                      {chatThread.length === 0 ? (
                        <p className="text-slate-400 text-center py-12">
                          Masih bingung dengan soal ini? Tanyakan langsung di sini.
                        </p>
                      ) : (
                        chatThread.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`p-2.5 rounded-xl leading-relaxed whitespace-pre-line ${
                              msg.role === 'user'
                                ? 'bg-blue-600 text-white ml-6'
                                : 'bg-white border border-slate-200 text-slate-800 mr-4'
                            }`}
                          >
                            {msg.text}
                          </div>
                        ))
                      )}
                      {isTutorThinking && <div className="text-indigo-600 font-semibold animate-pulse">Mengetik...</div>}
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={tutorInput}
                        onChange={(e) => setTutorInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAskTutorAI(activeItem)}
                        placeholder="Ketik pertanyaanmu..."
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                      />
                      <button
                        onClick={() => handleAskTutorAI(activeItem)}
                        disabled={isTutorThinking || !tutorInput.trim()}
                        className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white"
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
            5. PERINGKAT NASIONAL (BERSIH & RINGKAS)
           ==================================================== */}
        {role === 'peserta' && activeView === 'leaderboard' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Ranking Nasional Tryout SKD</h2>
                <p className="text-xs text-slate-500">Urutan berdasarkan kelulusan Passing Grade dan total nilai tertinggi</p>
              </div>
              <select
                value={selectedLbPkgId}
                onChange={(e) => setSelectedLbPkgId(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold bg-slate-50"
              >
                {packages.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 text-[11px] uppercase">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Peserta</th>
                    <th className="py-2.5 px-3 text-center">TWK</th>
                    <th className="py-2.5 px-3 text-center">TIU</th>
                    <th className="py-2.5 px-3 text-center">TKP</th>
                    <th className="py-2.5 px-3 text-center">Total</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedLeaderboard.map((row, idx) => {
                    const isMe = row.userId === profile.uid;
                    return (
                      <tr key={row.id} className={isMe ? 'bg-blue-50/60 font-semibold' : ''}>
                        <td className="py-3 px-3 font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-3 text-slate-900">
                          {row.userName}
                          {isMe && <span className="ml-1.5 text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded-full">Kamu</span>}
                        </td>
                        <td className="py-3 px-3 text-center">{row.twk}</td>
                        <td className="py-3 px-3 text-center">{row.tiu}</td>
                        <td className="py-3 px-3 text-center">{row.tkp}</td>
                        <td className="py-3 px-3 text-center font-extrabold text-slate-900">{row.total}</td>
                        <td className="py-3 px-3 text-right">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            row.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {row.passed ? 'Lulus' : 'Belum Lulus'}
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
            6. HALAMAN REFERRAL & KUPON DISKON
           ==================================================== */}
        {role === 'peserta' && activeView === 'affiliate' && (
          <div className="w-full bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Ajak Teman & Dapat Komisi</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Temanmu mendapat diskon 15%, dan kamu memperoleh komisi 20% dari setiap pembelian paket VIP.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs text-slate-500">Kode Referral Akun Kamu</div>
                <div className="flex items-center justify-between">
                  <span className="font-mono font-black text-lg text-slate-900">{profile.referralCode}</span>
                  <button
                    onClick={() => copyText(profile.referralCode, 'Kode Referral')}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                <div className="text-xs text-emerald-700">Saldo Komisi ({profile.referralCount} teman)</div>
                <div className="text-2xl font-black text-emerald-900">{formatRupiah(profile.commissionBalance)}</div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            7. PANEL ADMIN CMS (TERSEMBUNYI DARI PESERTA, MENDUKUNG EDIT SOAL & GOOGLE AUTH)
           ==================================================== */}
        {role === 'admin' && isAdminUnlocked && (
          <AdminCMSPanel
            packages={packages}
            setPackages={setPackages}
            coupons={coupons}
            setCoupons={setCoupons}
            transactions={transactions}
            paymentSettings={paymentSettings}
            setPaymentSettings={setPaymentSettings}
            vipVouchers={vipVouchers}
            setVipVouchers={setVipVouchers}
            adminPin={adminPin}
            setAdminPin={(nextPin) => {
              setAdminPin(nextPin);
              try { localStorage.setItem(STORAGE_KEYS.ADMIN_PIN, nextPin); } catch (e) {}
            }}
            googleClientId={googleClientId}
            setGoogleClientId={(cid) => {
              setGoogleClientId(cid);
              try { localStorage.setItem(STORAGE_KEYS.GOOGLE_CLIENT_ID, cid); } catch (e) {}
            }}
            requireGmailLogin={requireGmailLogin}
            setRequireGmailLogin={(val) => {
              setRequireGmailLogin(val);
              try { localStorage.setItem(STORAGE_KEYS.REQUIRE_GMAIL, JSON.stringify(val)); } catch (e) {}
            }}
            hostingerApiUrl={hostingerApiUrl}
            setHostingerApiUrl={(url) => {
              setHostingerApiUrl(url);
              try { localStorage.setItem(STORAGE_KEYS.API_URL, url); } catch (e) {}
            }}
            showToast={showToast}
            onZoom={setZoomModal}
            formatRupiah={formatRupiah}
            copyText={copyText}
          />
        )}
      </main>

      {/* FOOTER BERSIH (Disembunyikan saat ujian berjalan) */}
      {activeView !== 'exam' && (
        <footer className="bg-white border-t border-slate-200 mt-10 w-full">
          <div className="w-full px-4 sm:px-6 lg:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-800">GarudaASN</span>
              <span>• Platform Simulasi Tryout SKD CAT CPNS Terintegrasi</span>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => setActiveView('catalog')} className="hover:text-blue-600">Tryout</button>
              <button onClick={() => setActiveView('leaderboard')} className="hover:text-blue-600">Ranking</button>
              <button onClick={() => setActiveView('affiliate')} className="hover:text-blue-600">Referral</button>
            </div>
          </div>
        </footer>
      )}

      {/* ====================================================
          MODAL LOGIN KE GMAIL (GOOGLE ACCOUNT CHOOSER & OAUTH)
         ==================================================== */}
      {showLoginModal && (
        <div
          onClick={() => {
            setShowLoginModal(false);
            pendingActionRef.current = null;
          }}
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5"
          >
            {/* Header Google Sign-In */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center shadow-2xs">
                  <GoogleColorIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
                    Masuk dengan Akun Gmail
                  </h3>
                  <p className="text-xs text-slate-500">
                    Lanjutkan ke Platform Tryout SKD GarudaASN
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowLoginModal(false);
                  pendingActionRef.current = null;
                }}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tombol Resmi Google OAuth GIS (Otomatis muncul jika Google Client ID diisi) */}
            {googleClientId && (
              <div className="space-y-2">
                <div ref={googleBtnContainerRef} className="flex justify-center min-h-[44px]" />
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="shrink mx-3 text-[11px] text-slate-400 font-medium">atau masuk cepat via Gmail</span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>
              </div>
            )}

            {/* Daftar Akun Gmail Tersimpan (1-Klik Account Chooser) */}
            {savedGmailAccounts.length > 0 && !showAccountSwitcherForm && (
              <div className="space-y-2.5">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Pilih akun Gmail tersimpan
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {savedGmailAccounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => finalizeGmailSignIn({ email: acc.email, name: acc.name, picture: acc.picture })}
                      className="w-full p-2.5 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 flex items-center gap-3 text-left transition cursor-pointer"
                    >
                      <div className={`w-9 h-9 rounded-full ${acc.colorClass || 'bg-blue-600'} text-white font-bold text-sm flex items-center justify-center shrink-0`}>
                        {acc.name?.charAt(0)?.toUpperCase() || 'G'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 truncate">{acc.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">{acc.email}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAccountSwitcherForm(true);
                    setLoginErrorMsg('');
                  }}
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 text-blue-600" /> Gunakan akun Gmail lain
                </button>
              </div>
            )}

            {/* Form Input Email @gmail.com */}
            {(showAccountSwitcherForm || savedGmailAccounts.length === 0) && (
              <form onSubmit={handleManualGmailSubmit} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Alamat Email Gmail <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={gmailEmailInput}
                      onChange={(e) => {
                        setGmailEmailInput(e.target.value);
                        if (loginErrorMsg) setLoginErrorMsg('');
                      }}
                      placeholder="namaanda@gmail.com"
                      autoFocus
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none text-xs sm:text-sm font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nama Lengkap (Opsional — untuk Ranking Nasional)
                  </label>
                  <input
                    type="text"
                    value={gmailNameInput}
                    onChange={(e) => setGmailNameInput(e.target.value)}
                    placeholder="Contoh: Nadia Kusuma, S.Pd."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:outline-none text-xs sm:text-sm"
                  />
                </div>

                {loginErrorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{loginErrorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs sm:text-sm shadow-sm transition cursor-pointer"
                >
                  Lanjutkan dengan Gmail
                </button>

                {savedGmailAccounts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAccountSwitcherForm(false)}
                    className="w-full py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    ← Kembali ke daftar akun tersimpan
                  </button>
                )}
              </form>
            )}

            <p className="text-[11px] text-slate-400 text-center leading-relaxed pt-1 border-t border-slate-100">
              Progres latihan, skor tryout, dan akses paket VIP tersimpan otomatis pada akun Gmail Anda.
            </p>
          </div>
        </div>
      )}

      {/* MODAL PEMBAYARAN QRIS PRIBADI + KONFIRMASI WHATSAPP & KODE AKTIVASI VIP */}
      {checkoutPkg && (
        <div
          onClick={() => setCheckoutPkg(null)}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            {/* Header Modal */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
                  <Sparkles className="w-3 h-3" /> Aktivasi Paket VIP
                </span>
                <h3 className="font-extrabold text-slate-900 text-base mt-1 leading-snug">
                  {checkoutPkg.title}
                </h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  Akun Tujuan:{' '}
                  <strong className="text-blue-700">{authUser ? authUser.email : profile.displayName}</strong>
                </div>
              </div>
              <button
                onClick={() => setCheckoutPkg(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Input Kupon Diskon */}
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Kode kupon / referral (cth: LULUSCPNS)"
                  className="flex-1 border border-slate-200 focus:border-blue-500 focus:outline-none rounded-xl px-3 py-2 text-xs uppercase font-semibold"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  Pakai
                </button>
              </div>
              {appliedDiscount && (
                <p className="text-xs text-emerald-600 font-bold">
                  ✓ {appliedDiscount.description} berhasil diterapkan!
                </p>
              )}
            </div>

            {/* Box QRIS Pribadi & Nomor Rekening Transfer */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Scan QRIS Resmi
                  </div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {paymentSettings.qrisMerchantName || 'GARUDA ASN EDUKASI'}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-extrabold text-slate-700">
                   Bebas Biaya Admin 0%
                </span>
              </div>

              {/* Tampilan Gambar QRIS Asli (Jika Diunggah Admin) atau Kartu QRIS Standar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-col items-center justify-center">
                {paymentSettings.qrisImageUrl ? (
                  <div className="space-y-1.5 text-center">
                    <img
                      src={paymentSettings.qrisImageUrl}
                      alt="QRIS Pembayaran VIP"
                      onClick={() =>
                        setZoomModal({
                          imageUrl: paymentSettings.qrisImageUrl,
                          label: `QRIS ${paymentSettings.qrisMerchantName || 'Pembayaran VIP'}`
                        })
                      }
                      className="max-h-52 w-auto mx-auto rounded-xl object-contain cursor-zoom-in"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setZoomModal({
                          imageUrl: paymentSettings.qrisImageUrl,
                          label: `QRIS ${paymentSettings.qrisMerchantName || 'Pembayaran VIP'}`
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      <ZoomIn className="w-3 h-3" /> Klik untuk perbesar QRIS
                    </button>
                  </div>
                ) : (
                  <div className="py-3 flex flex-col items-center text-center space-y-1.5">
                    <QrCode className="w-28 h-28 text-slate-800" />
                    <span className="text-[11px] text-slate-500">
                      Mendukung seluruh M-Banking, GoPay, OVO, DANA & ShopeePay
                    </span>
                  </div>
                )}
              </div>

              {/* Alternatif Transfer Bank / E-Wallet */}
              {paymentSettings.bankNumber && (
                <div className="bg-white rounded-xl border border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">
                      Atau Transfer {paymentSettings.bankName}
                    </div>
                    <div className="font-mono font-extrabold text-slate-900 text-sm">
                      {paymentSettings.bankNumber}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      a.n. {paymentSettings.bankHolder}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(paymentSettings.bankNumber, 'Nomor Rekening')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Salin
                  </button>
                </div>
              )}

              {/* Total Nominal Transfer */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold text-blue-700 uppercase">Total Nominal Transfer</div>
                  <div className="text-xl font-black text-slate-900">{formatRupiah(finalCheckoutPrice)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(String(finalCheckoutPrice), 'Nominal Transfer')}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 hover:bg-blue-100 text-blue-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Salin Angka
                </button>
              </div>
            </div>

            {/* LANGKAH 1: TOMBOL KONFIRMASI WHATSAPP */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold text-slate-700">
                Langkah 1 — Kirim Bukti Transfer ke Admin:
              </div>
              <button
                type="button"
                onClick={handleConfirmViaWhatsApp}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Konfirmasi & Kirim Bukti via WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </button>
            </div>

            {/* LANGKAH 2: MASUKKAN KODE AKTIVASI VIP DARI ADMIN */}
            <form
              onSubmit={handleRedeemVipActivationCode}
              className="pt-3 border-t border-slate-200 space-y-2"
            >
              <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-amber-600" />
                <span>Langkah 2 — Masukkan Kode Aktivasi VIP dari Admin:</span>
              </label>

              <div className="flex gap-2">
                <input
                  ref={activationInputRef}
                  type="text"
                  value={activationCodeInput}
                  onChange={(e) => {
                    setActivationCodeInput(e.target.value);
                    if (activationError) setActivationError('');
                  }}
                  placeholder="VIP-XXXX-XXXX"
                  className="flex-1 border-2 border-amber-300 focus:border-amber-500 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono font-extrabold uppercase tracking-wider bg-amber-50/40"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs sm:text-sm shrink-0 transition cursor-pointer"
                >
                  Aktifkan VIP
                </button>
              </div>

              {activationError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{activationError}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* MODAL LOGIN PIN RAHASIA ADMIN (Muncul saat klik logo 5x atau ?admin=1) */}
      {showAdminLogin && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xs w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-700" />
                <h3 className="font-bold text-slate-900 text-sm">Akses Admin CMS</h3>
              </div>
              <button
                onClick={() => { setShowAdminLogin(false); setAdminPinInput(''); }}
                className="p-1 rounded-lg bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="password"
              value={adminPinInput}
              onChange={(e) => setAdminPinInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && verifyAdminPin()}
              placeholder="Masukkan PIN Admin"
              autoFocus
              className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-bold tracking-widest text-center focus:outline-none focus:border-blue-600"
            />

            <button
              onClick={verifyAdminPin}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
            >
              Buka Dashboard Admin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AppWithErrorBoundary() {
  return (
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}

export { AppWithErrorBoundary };

// ==========================================
// 14. TEMPLATE JSON & PANEL ADMIN CMS (DENGAN FITUR EDIT SOAL & GOOGLE OAUTH)
// ==========================================
// 14. STUDIO INPUT SOAL & PANEL ADMIN CMS LENGKAP
// ==========================================
const READY_IMPORT_JSON_TEMPLATE = [
  {
    category: "TWK",
    isFigural: false,
    subtopic: "Integritas ASN",
    text: "Seorang pejabat pengadaan diminta atasannya secara lisan untuk memenangkan perusahaan milik kerabat atasan. Sikap paling tepat sesuai nilai integritas ASN adalah...",
    options: [
      { key: "A", text: "Menolak secara sopan dengan merujuk aturan pengadaan dan menjaga proses tetap transparan di sistem e-Procurement.", score: 5 },
      { key: "B", text: "Mengikuti arahan atasan demi menjaga loyalitas.", score: 0 },
      { key: "C", text: "Mengajukan cuti agar orang lain yang menandatangani.", score: 0 },
      { key: "D", text: "Meloloskan selama harga masih di bawah batas anggaran.", score: 0 },
      { key: "E", text: "Mengunggah percakapan ke media sosial pribadi.", score: 0 }
    ],
    keyConcept: "Loyalitas ASN adalah pada hukum dan konstitusi, bukan pada perintah yang melanggar aturan.",
    correctReason: "Opsi A menegakkan akuntabilitas pengadaan secara profesional tanpa melanggar etika.",
    optionExplanations: {
      A: "Benar (Skor 5): Profesional dan patuh aturan.",
      B: "Salah: Loyalitas buta yang melanggar hukum.",
      C: "Salah: Menghindar dari tanggung jawab.",
      D: "Salah: Tetap termasuk persekongkolan tender.",
      E: "Salah: Tidak melalui jalur pelaporan resmi (WBS)."
    }
  }
];

const QUICK_PASTE_SAMPLE_TEXT = `[TWK - Pilar Negara]
Apabila terjadi sengketa kewenangan konstitusional antarlembaga negara yang kewenangannya diberikan oleh UUD NRI Tahun 1945, lembaga yang berwenang memutus pada tingkat pertama dan terakhir adalah...
A. Mahkamah Agung (MA)
B. Mahkamah Konstitusi (MK)
C. Majelis Permusyawaratan Rakyat (MPR)
D. Komisi Yudisial (KY)
E. Pengadilan Tata Usaha Negara (PTUN)
Kunci: B
Trik: Ingat Pasal 24C ayat (1) UUD 1945 tentang 4 kewenangan utama MK.
Pembahasan: Sesuai Pasal 24C ayat (1) UUD 1945, Mahkamah Konstitusi berwenang memutus sengketa kewenangan lembaga negara yang kewenangannya diberikan oleh UUD.

[TKP - Pelayanan Publik]
Saat loket pelayanan hampir tutup, seorang warga lansia datang membawa berkas yang masih kurang satu fotokopi dokumen pengantar. Sikap Anda adalah...
A. Menjelaskan kekurangan berkas secara santun, menuliskan daftar syaratnya dengan jelas, dan membantu mengarahkan prosedur daring agar beliau tidak bolak-balik.
B. Meminta petugas keamanan menjelaskan syarat yang kurang kepada warga tersebut.
C. Memberitahu berkas belum lengkap dan menunjuk papan pengumuman di dinding.
D. Langsung meloloskan permohonan tanpa syarat wajib karena merasa kasihan.
E. Menutup loket segera karena jam pelayanan sudah berakhir.
Skor: A=5, B=4, C=3, D=2, E=1
Trik: Pelayanan Publik TKP wajib empatik & solutif namun tetap patuh SOP.
Pembahasan: Opsi A memperoleh 5 poin karena melayani dengan empati tuntas tanpa melanggar aturan syarat sah dokumen.`;

const SUBTOPIC_PRESETS = {
  TWK: ['Nasionalisme', 'Integritas Antikorupsi', 'Bela Negara', 'Pilar Negara (UUD 1945 & Pancasila)', 'Bhinneka Tunggal Ika', 'Bahasa Indonesia (Kalimat Efektif & KBBI)'],
  TIU: ['Verbal — Analogi', 'Penalaran Logis (Silogisme)', 'Penalaran Analitis', 'Numerik — Deret Angka', 'Numerik — Perbandingan P vs Q', 'Numerik — Soal Cerita', 'Figural — Gambar & Pola'],
  TKP: ['Pelayanan Publik', 'Jejaring Kerja', 'Sosial Budaya', 'Teknologi Informasi & Komunikasi (TIK)', 'Profesionalisme', 'Anti-Radikalisme']
};

// Parser Teks Soal dari Microsoft Word / Google Docs / WhatsApp
function parsePlainTextQuestions(rawText, fallbackCategory = 'TWK') {
  if (!rawText || !rawText.trim()) return [];
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const blocks = normalized.split(/\n\s*\n(?=\[|\d+[\.\)]\s|Soal\s+\d+|Pertanyaan\s*:)/i);

  const finalBlocks = blocks.length === 1 && normalized.includes('\n---\n')
    ? normalized.split(/\n-{3,}\n/)
    : blocks;

  const parsedList = [];

  finalBlocks.forEach((block, bIdx) => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 6) return;

    let category = fallbackCategory;
    let subtopic = `${fallbackCategory} Standar BKN`;
    let startLine = 0;

    // Cek header [TWK - Subtopik]
    const headerMatch = lines[0].match(/^\[(TWK|TIU|TKP)(?:\s*[-–:|]\s*(.+))?\]$/i);
    if (headerMatch) {
      category = headerMatch[1].toUpperCase();
      if (headerMatch[2]) subtopic = headerMatch[2].trim();
      startLine = 1;
    }

    const stemLines = [];
    const optMap = { A: '', B: '', C: '', D: '', E: '' };
    let currentOptKey = null;
    let answerKey = 'A';
    let tkpScoreMap = null;
    let keyConcept = '';
    let correctReason = '';

    for (let i = startLine; i < lines.length; i++) {
      const line = lines[i];

      const kunciMatch = line.match(/^(?:Kunci(?:\s*Jawaban)?|Jawaban(?:\s*Benar)?)\s*[:=]\s*([A-E])\b/i);
      if (kunciMatch) {
        answerKey = kunciMatch[1].toUpperCase();
        currentOptKey = null;
        continue;
      }

      const skorMatch = line.match(/^(?:Skor(?:\s*TKP)?|Bobot|Poin)\s*[:=]\s*(.+)$/i);
      if (skorMatch) {
        category = 'TKP';
        tkpScoreMap = { A: 1, B: 2, C: 3, D: 4, E: 5 };
        const pairs = skorMatch[1].matchAll(/([A-E])\s*[=:]\s*([1-5])/gi);
        for (const p of pairs) {
          tkpScoreMap[p[1].toUpperCase()] = Number(p[2]);
        }
        currentOptKey = null;
        continue;
      }

      const trikMatch = line.match(/^(?:Trik(?:\s*Cepat)?|Konsep(?:\s*Kunci)?|Inti)\s*[:=]\s*(.+)$/i);
      if (trikMatch) {
        keyConcept = trikMatch[1].trim();
        currentOptKey = null;
        continue;
      }

      const bahasMatch = line.match(/^(?:Pembahasan|Alasan|Penjelasan)\s*[:=]\s*(.+)$/i);
      if (bahasMatch) {
        correctReason = bahasMatch[1].trim();
        currentOptKey = null;
        continue;
      }

      const optMatch = line.match(/^([A-E])[\.\)\-]\s*(.+)$/);
      if (optMatch) {
        const k = optMatch[1].toUpperCase();
        optMap[k] = optMatch[2].trim();
        currentOptKey = k;
        continue;
      }

      if (currentOptKey) {
        optMap[currentOptKey] += ' ' + line;
      } else {
        const cleanedStem = i === startLine ? line.replace(/^(?:Soal\s*\d*[\.\):]\s*|\d+[\.\)]\s*)/i, '') : line;
        stemLines.push(cleanedStem);
      }
    }

    const questionText = stemLines.join('\n').trim();
    const hasOptions = ['A', 'B', 'C', 'D', 'E'].every(k => optMap[k]);
    if (!questionText || !hasOptions) return;

    const options = ['A', 'B', 'C', 'D', 'E'].map((k, idx) => ({
      key: k,
      text: optMap[k],
      score: category === 'TKP'
        ? (tkpScoreMap ? Number(tkpScoreMap[k] || 1) : (5 - idx))
        : (k === answerKey ? 5 : 0)
    }));

    parsedList.push({
      id: `qp_${Date.now()}_${bIdx}`,
      category,
      isFigural: false,
      subtopic,
      text: questionText,
      options,
      keyConcept: keyConcept || `Konsep ${category} — ${subtopic}`,
      correctReason: correctReason || `Sesuai kunci jawaban terbaik pada indikator ${subtopic}.`,
      optionExplanations: {}
    });
  });

  return parsedList;
}

// Parser CSV (Mendukung pemisah koma maupun titik-koma Excel Indonesia)
function parseCSVQuestions(csvText) {
  const clean = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
  if (!clean) return [];

  const firstLine = clean.split('\n')[0] || '';
  const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';

  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n') {
        row.push(cell.trim());
        if (row.some(Boolean)) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);

  if (rows.length < 2) return [];

  return rows.slice(1).map((cols, idx) => {
    const cat = ['TWK', 'TIU', 'TKP'].includes((cols[0] || '').toUpperCase()) ? cols[0].toUpperCase() : 'TWK';
    const subtopic = cols[1] || `${cat} Standar BKN`;
    const text = cols[2] || '';
    const optTexts = [cols[3], cols[4], cols[5], cols[6], cols[7]];
    const keyOrScore = (cols[8] || 'A').trim();
    const keyConcept = cols[9] || `Materi ${cat}`;
    const correctReason = cols[10] || 'Sesuai indikator kunci jawaban.';

    if (!text || optTexts.every(t => !t)) return null;

    let tkpMap = null;
    if (cat === 'TKP' && keyOrScore.includes('=')) {
      tkpMap = { A: 5, B: 4, C: 3, D: 2, E: 1 };
      for (const m of keyOrScore.matchAll(/([A-E])\s*=\s*([1-5])/gi)) {
        tkpMap[m[1].toUpperCase()] = Number(m[2]);
      }
    }

    const keys = ['A', 'B', 'C', 'D', 'E'];
    const options = keys.map((k, i) => ({
      key: k,
      text: optTexts[i] || `Opsi ${k}`,
      score: cat === 'TKP'
        ? (tkpMap ? tkpMap[k] : (5 - i))
        : (keyOrScore.toUpperCase() === k ? 5 : 0)
    }));

    return {
      id: `csv_${Date.now()}_${idx}`,
      category: cat,
      isFigural: false,
      subtopic,
      text,
      options,
      keyConcept,
      correctReason,
      optionExplanations: {}
    };
  }).filter(Boolean);
}

function AdminCMSPanel({
  packages,
  setPackages,
  coupons,
  setCoupons,
  transactions,
  paymentSettings,
  setPaymentSettings,
  vipVouchers,
  setVipVouchers,
  adminPin,
  setAdminPin,
  googleClientId,
  setGoogleClientId,
  requireGmailLogin,
  setRequireGmailLogin,
  hostingerApiUrl,
  setHostingerApiUrl,
  showToast,
  onZoom,
  formatRupiah,
  copyText
}) {
  const [selectedPkgId, setSelectedPkgId] = useState(packages[0]?.id || '');
  // Default langsung ke tab 'editor' (Tempat Memasukkan Soal) agar mudah ditemukan!
  const [adminTab, setAdminTab] = useState('editor'); // 'editor' | 'quickpaste' | 'list' | 'bulk' | 'payment' | 'settings'
  const [editingQId, setEditingQId] = useState(null);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Filter & Pencarian Bank Soal
  const [bankSearch, setBankSearch] = useState('');
  const [bankCatFilter, setBankCatFilter] = useState('ALL');

  const activePkg = useMemo(
    () => packages.find(p => p.id === selectedPkgId) || packages[0],
    [packages, selectedPkgId]
  );

  // State Form Tempat Memasukkan Soal
  const [mCat, setMCat] = useState('TWK');
  const [mIsFigural, setMIsFigural] = useState(false);
  const [mSubtopic, setMSubtopic] = useState('');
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
    { key: 'E', text: '', svg: '', image: '', score: 0, reason: '' }
  ]);

  // State Tempel Cepat Word/Docs
  const [quickPasteText, setQuickPasteText] = useState(QUICK_PASTE_SAMPLE_TEXT);
  const [quickPasteDefaultCat, setQuickPasteDefaultCat] = useState('TWK');

  // State AI, Bulk JSON/CSV & Settings
  const [aiTopic, setAiTopic] = useState('');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [bulkJsonInput, setBulkJsonInput] = useState(() => JSON.stringify(READY_IMPORT_JSON_TEMPLATE, null, 2));
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState(20);
  const [newPinInput, setNewPinInput] = useState('');
  const [tempClientId, setTempClientId] = useState(googleClientId || '');
  const [tempApiUrl, setTempApiUrl] = useState(hostingerApiUrl || '');
  const [isSyncingServer, setIsSyncingServer] = useState(false);

  // State Generator Kode Aktivasi VIP & Voucher Kustom di Admin CMS
  const [buyerGmailForCode, setBuyerGmailForCode] = useState('');
  const [buyerPkgForCode, setBuyerPkgForCode] = useState(() => {
    const firstVip = packages.find((p) => !p.isFree);
    return firstVip ? firstVip.id : 'ALL_VIP';
  });
  const [customVoucherCode, setCustomVoucherCode] = useState('');
  const [customVoucherPkg, setCustomVoucherPkg] = useState('ALL_VIP');

  if (!activePkg) return null;
  const qList = activePkg.questions || [];
  const twkCount = qList.filter(q => q.category === 'TWK').length;
  const tiuCount = qList.filter(q => q.category === 'TIU').length;
  const figCount = qList.filter(q => isQuestionFigural(q)).length;
  const tkpCount = qList.filter(q => q.category === 'TKP').length;

  const updateActivePackage = (updater) => {
    setPackages(prev => prev.map(p => (p.id === activePkg.id ? updater(p) : p)));
  };

  const handleCategorySwitch = (nextCat) => {
    setMCat(nextCat);
    if (nextCat === 'TKP') {
      setMOptions(prev => prev.map((o, idx) => ({
        ...o,
        score: [1, 2, 3, 4, 5].includes(o.score) && prev.some(x => x.score === 4) ? o.score : (5 - idx)
      })));
    } else {
      setMOptions(prev => {
        const currentMaxIdx = prev.findIndex(o => Number(o.score) === 5);
        const targetIdx = currentMaxIdx >= 0 ? currentMaxIdx : 0;
        return prev.map((o, idx) => ({ ...o, score: idx === targetIdx ? 5 : 0 }));
      });
    }
  };

  const handleSelectSingleCorrectKey = (targetKey) => {
    setMOptions(prev => prev.map(o => ({
      ...o,
      score: o.key === targetKey ? 5 : 0
    })));
  };

  const resetEditorForm = (keepCategory = false) => {
    setEditingQId(null);
    const targetCat = keepCategory ? mCat : 'TWK';
    if (!keepCategory) {
      setMCat('TWK');
      setMIsFigural(false);
      setMSubtopic('');
    }
    setMText('');
    setMQSvg('');
    setMQImg('');
    setMKeyConcept('');
    setMCorrectReason('');
    setMOptions(['A', 'B', 'C', 'D', 'E'].map((k, i) => ({
      key: k,
      text: '',
      svg: '',
      image: '',
      score: targetCat === 'TKP' ? (5 - i) : (i === 0 ? 5 : 0),
      reason: ''
    })));
  };

  const handleLoadQuestionToEdit = (q) => {
    setEditingQId(q.id);
    setMCat(q.category || 'TWK');
    setMIsFigural(isQuestionFigural(q));
    setMSubtopic(q.subtopic || '');
    setMText(q.text || '');
    setMQSvg(q.questionSvg || '');
    setMQImg(q.questionImage || '');
    setMKeyConcept(q.keyConcept || '');
    setMCorrectReason(q.correctReason || '');
    setMOptions(
      ['A', 'B', 'C', 'D', 'E'].map((k) => {
        const found = (q.options || []).find(o => o.key === k);
        return {
          key: k,
          text: found?.text || '',
          svg: found?.svg || '',
          image: found?.image || '',
          score: Number(found?.score ?? 0),
          reason: q.optionExplanations?.[k] || ''
        };
      })
    );
    setAdminTab('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Generator Template Pola Gambar TIU Figural 1-Klik di Form Input
  const applyInstantFiguralTemplate = (presetIndex = 0) => {
    const sample = TIU_FIGURAL_QUESTIONS[presetIndex % TIU_FIGURAL_QUESTIONS.length];
    if (!sample) return;
    setMCat('TIU');
    setMIsFigural(true);
    setMSubtopic(sample.subtopic);
    setMText(sample.text);
    setMQSvg(sample.questionSvg || '');
    setMQImg('');
    setMKeyConcept(sample.keyConcept || '');
    setMCorrectReason(sample.correctReason || '');
    setMOptions(sample.options.map(o => ({
      key: o.key,
      text: o.text || '',
      svg: o.svg || '',
      image: '',
      score: Number(o.score || 0),
      reason: sample.optionExplanations?.[o.key] || ''
    })));
    showToast('Pola gambar TIU Figural dimuat ke form! Silakan sesuaikan bila perlu.');
  };

  const buildQuestionFromForm = () => {
    const optExp = {};
    mOptions.forEach(o => {
      if (o.reason.trim()) optExp[o.key] = o.reason.trim();
    });

    return {
      id: editingQId || `${activePkg.id}_q_${Date.now()}`,
      category: mCat,
      isFigural: mIsFigural,
      subtopic: mSubtopic.trim() || `${mCat} Standar BKN`,
      text: mText.trim() || '(Pratinjau teks pertanyaan akan muncul di sini...)',
      questionSvg: mIsFigural && mQSvg.trim() ? mQSvg.trim() : undefined,
      questionImage: mIsFigural && mQImg.trim() ? mQImg.trim() : undefined,
      options: mOptions.map(o => ({
        key: o.key,
        text: o.text.trim() || `Pilihan ${o.key}`,
        svg: mIsFigural && o.svg.trim() ? o.svg.trim() : undefined,
        image: mIsFigural && o.image.trim() ? o.image.trim() : undefined,
        score: Number(o.score || 0)
      })),
      keyConcept: mKeyConcept.trim() || `Materi ${mCat} — ${mSubtopic.trim() || 'Standar BKN'}`,
      correctReason: mCorrectReason.trim() || 'Sesuai indikator kunci jawaban resmi SKD BKN.',
      optionExplanations: optExp
    };
  };

  const handleSaveQuestion = (stayForNext = false) => {
    if (!mText.trim()) {
      showToast('Teks pertanyaan wajib diisi terlebih dahulu!', 'error');
      return;
    }
    const emptyOpt = mOptions.find(o => !o.text.trim() && !o.svg.trim() && !o.image.trim());
    if (emptyOpt) {
      showToast(`Pilihan jawaban ${emptyOpt.key} masih kosong!`, 'error');
      return;
    }

    const builtQ = buildQuestionFromForm();

    if (editingQId) {
      updateActivePackage(p => ({
        ...p,
        questions: (p.questions || []).map(item => (item.id === editingQId ? builtQ : item))
      }));
      showToast('Perubahan soal berhasil disimpan!');
    } else {
      updateActivePackage(p => ({
        ...p,
        questions: [...(p.questions || []), builtQ]
      }));
      showToast(`Soal #${qList.length + 1} (${mCat}) berhasil dimasukkan ke paket!`);
    }

    if (stayForNext) {
      resetEditorForm(true);
    } else {
      resetEditorForm(false);
      setAdminTab('list');
    }
  };

  const handleFillWithAI = async () => {
    if (!aiTopic.trim()) {
      showToast('Ketik topik soal terlebih dahulu agar AI bisa membuatkannya.', 'error');
      return;
    }
    setIsGeneratingAI(true);
    try {
      const schema = {
        type: "OBJECT",
        properties: {
          subtopic: { type: "STRING" },
          text: { type: "STRING" },
          keyConcept: { type: "STRING" },
          correctReason: { type: "STRING" },
          options: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                key: { type: "STRING" },
                text: { type: "STRING" },
                score: { type: "INTEGER" },
                reason: { type: "STRING" }
              },
              required: ["key", "text", "score", "reason"]
            }
          }
        },
        required: ["subtopic", "text", "keyConcept", "correctReason", "options"]
      };

      const prompt = `Buatkan 1 soal HOTS SKD CPNS kategori ${mCat} tentang "${aiTopic}". ${
        mCat === 'TKP'
          ? 'Berikan skor unik berjenjang 1, 2, 3, 4, dan 5 pada opsi A sampai E sesuai standar BKN.'
          : 'Satu jawaban benar bernilai score 5, dan empat jawaban pengecoh bernilai score 0.'
      }`;
      const res = await callGeminiAPI(prompt, 'Penyusun Soal Resmi CAT BKN', schema);

      setMSubtopic(res.subtopic || aiTopic);
      setMText(res.text || '');
      setMKeyConcept(res.keyConcept || '');
      setMCorrectReason(res.correctReason || '');
      if (Array.isArray(res.options) && res.options.length === 5) {
        setMOptions(res.options.map(o => ({
          key: o.key,
          text: o.text,
          svg: '',
          image: '',
          score: Number(o.score || 0),
          reason: o.reason || ''
        })));
      }
      showToast('Draf soal berhasil dibuat AI! Periksa sebentar lalu klik Simpan.');
    } catch (e) {
      showToast('Gagal memanggil AI. Silakan coba lagi.', 'error');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleImageUpload = (file, cb) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => cb(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  // Preview deteksi soal pada tab Tempel Cepat Word/Teks
  const detectedQuickQuestions = useMemo(
    () => parsePlainTextQuestions(quickPasteText, quickPasteDefaultCat),
    [quickPasteText, quickPasteDefaultCat]
  );

  const handleImportQuickPaste = () => {
    if (detectedQuickQuestions.length === 0) {
      showToast('Belum ada format soal lengkap (pertanyaan + opsi A-E) yang terdeteksi.', 'error');
      return;
    }
    updateActivePackage(p => ({
      ...p,
      questions: [...(p.questions || []), ...detectedQuickQuestions]
    }));
    showToast(`${detectedQuickQuestions.length} soal berhasil dimasukkan ke "${activePkg.title}"!`);
    setQuickPasteText('');
    setAdminTab('list');
  };

  const handleBulkImportJson = () => {
    try {
      const parsed = JSON.parse(bulkJsonInput);
      const arr = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(arr) || arr.length === 0) {
        showToast('Isi JSON harus berupa array daftar soal!', 'error');
        return;
      }
      const normalized = arr.map((item, idx) => ({
        id: item.id || `${activePkg.id}_imp_${Date.now()}_${idx}`,
        category: ['TWK', 'TIU', 'TKP'].includes(item.category) ? item.category : 'TWK',
        isFigural: Boolean(item.isFigural || item.questionSvg || item.questionImage),
        subtopic: item.subtopic || 'Materi SKD',
        text: item.text || 'Pertanyaan',
        questionSvg: item.questionSvg,
        questionImage: item.questionImage,
        options: (item.options || []).map(o => ({
          key: o.key,
          text: o.text || `Opsi ${o.key}`,
          svg: o.svg,
          image: o.image,
          score: Number(o.score ?? 0)
        })),
        keyConcept: item.keyConcept || '',
        correctReason: item.correctReason || '',
        optionExplanations: item.optionExplanations || {}
      }));

      updateActivePackage(p => ({
        ...p,
        questions: [...(p.questions || []), ...normalized]
      }));
      showToast(`${normalized.length} soal JSON berhasil dimasukkan ke paket!`);
      setAdminTab('list');
    } catch (e) {
      showToast('Format JSON tidak valid. Periksa tanda kurung/koma.', 'error');
    }
  };

  const handleFileImportUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      if (file.name.toLowerCase().endsWith('.csv')) {
        const csvQs = parseCSVQuestions(content);
        if (csvQs.length === 0) {
          showToast('File CSV kosong atau kolom tidak sesuai template.', 'error');
          return;
        }
        updateActivePackage(p => ({
          ...p,
          questions: [...(p.questions || []), ...csvQs]
        }));
        showToast(`${csvQs.length} soal dari Excel/CSV berhasil dimasukkan!`);
        setAdminTab('list');
      } else {
        setBulkJsonInput(content);
        showToast('File JSON dimuat! Klik tombol "Masukkan JSON ke Paket" di bawah.');
      }
    };
    reader.readAsText(file);
  };

  const downloadFile = (filename, content, mime = 'application/json') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCSVTemplate = () => {
    const csvHeader = 'Kategori,Subtopik,Pertanyaan,Opsi_A,Opsi_B,Opsi_C,Opsi_D,Opsi_E,Kunci_atau_SkorTKP,Trik_Cepat,Pembahasan\n';
    const row1 = '"TWK","Pilar Negara","Lembaga yang memutus sengketa kewenangan lembaga negara menurut UUD 1945 adalah...","Mahkamah Agung","Mahkamah Konstitusi","MPR","DPR","Komisi Yudisial","B","Pasal 24C ayat 1 UUD 1945","MK berwenang mengadili pada tingkat pertama dan terakhir sengketa kewenangan lembaga negara."\n';
    const row2 = '"TKP","Pelayanan Publik","Sikap Anda ketika sistem antrean loket tiba-tiba lambat adalah...","Meminta maaf, memberi penjelasan transparan, dan mencatat berkas darurat sambil koordinasi IT","Meminta warga sabar menunggu di kursi","Menyalahkan jaringan pusat","Menutup loket lebih awal","Memarahi warga yang bertanya","A=5|B=4|C=2|D=1|E=1","Tenang + Solutif + Patuh SOP","Opsi A menunjukkan empati dan inisiatif pelayanan prima."';
    downloadFile('template_input_soal_cpns.csv', csvHeader + row1 + row2, 'text/csv;charset=utf-8;');
    showToast('Template CSV Excel berhasil diunduh!');
  };

  // Publikasikan Paket & Soal ke Server MySQL Hostinger
  const handleSyncToHostingerServer = async () => {
    const targetUrl = (tempApiUrl || hostingerApiUrl || '').trim();
    if (!targetUrl) {
      setAdminTab('settings');
      showToast('Isi URL API Hostinger (https://domainanda.com/api/index.php) terlebih dahulu.', 'error');
      return;
    }
    setIsSyncingServer(true);
    try {
      const sep = targetUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${targetUrl}${sep}action=save_admin_data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': adminPin
        },
        body: JSON.stringify({
          adminPin,
          packages,
          coupons,
          paymentSettings,
          vipVouchers
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) throw new Error(data?.error || 'Gagal menyimpan ke server');
      setHostingerApiUrl(targetUrl);
      showToast('Seluruh paket & soal berhasil dipublikasikan ke Database Hostinger!');
    } catch (err) {
      showToast(`Gagal konek server: ${err.message || 'Cek URL API & PIN Admin'}`, 'error');
    } finally {
      setIsSyncingServer(false);
    }
  };

  // Filter daftar soal di tab Bank Soal
  const filteredBankList = useMemo(() => {
    const kw = bankSearch.trim().toLowerCase();
    return qList
      .map((q, originalIdx) => ({ q, originalIdx }))
      .filter(({ q }) => {
        if (bankCatFilter === 'FIGURAL' && !isQuestionFigural(q)) return false;
        if (['TWK', 'TIU', 'TKP'].includes(bankCatFilter) && q.category !== bankCatFilter) return false;
        if (kw) {
          const hay = `${q.text} ${q.subtopic} ${q.category}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      });
  }, [qList, bankSearch, bankCatFilter]);

  // Validasi skor TKP (Harus ada angka 1, 2, 3, 4, 5)
  const tkpScoreSetValid = useMemo(() => {
    if (mCat !== 'TKP') return true;
    const scores = mOptions.map(o => Number(o.score)).sort((a, b) => a - b);
    return JSON.stringify(scores) === JSON.stringify([1, 2, 3, 4, 5]);
  }, [mCat, mOptions]);

  const livePreviewQuestion = useMemo(() => buildQuestionFromForm(), [
    editingQId, mCat, mIsFigural, mSubtopic, mText, mQSvg, mQImg, mOptions, mKeyConcept, mCorrectReason
  ]);

  const currentCorrectKey = mOptions.find(o => Number(o.score) === 5)?.key || 'A';

  return (
    <div className="space-y-5">
      {/* HEADER DASHBOARD ADMIN + PEMILIH PAKET + KUOTA 110 SOAL BKN */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-extrabold mb-1">
              <ShieldCheck className="w-3.5 h-3.5" /> STUDIO BANK SOAL & ADMIN CMS
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900">
              Tempat Input & Kelola Soal Tryout CPNS
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-[11px] font-bold text-slate-400">Paket Tujuan:</span>
              <select
                value={activePkg.id}
                onChange={(e) => {
                  setSelectedPkgId(e.target.value);
                  setConfirmClearAll(false);
                }}
                className="text-xs font-extrabold text-slate-900 bg-transparent focus:outline-none"
              >
                {packages.map(p => (
                  <option key={p.id} value={p.id}>{p.title} ({p.questions?.length || 0} Soal)</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                const newId = 'pkg-' + Date.now();
                setPackages(prev => [
                  ...prev,
                  {
                    id: newId,
                    title: `Paket Tryout SKD Baru #${packages.length + 1}`,
                    subtitle: 'Simulasi CAT BKN: TWK, TIU & TKP',
                    isFree: true,
                    lockOfficialBKN: false,
                    price: 0,
                    originalPrice: 50000,
                    durationMinutes: 100,
                    questions: []
                  }
                ]);
                setSelectedPkgId(newId);
                resetEditorForm(false);
                setAdminTab('editor');
                showToast('Paket kosong baru dibuat! Silakan mulai masukkan soal.');
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Buat Paket Kosong Baru
            </button>

            <button
              onClick={() => downloadFile(`${activePkg.id}_soal.json`, JSON.stringify(qList, null, 2))}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="Download Backup Soal ke Komputer"
            >
              <Download className="w-3.5 h-3.5" /> Backup .JSON
            </button>

            {hostingerApiUrl && (
              <button
                onClick={handleSyncToHostingerServer}
                disabled={isSyncingServer}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                {isSyncingServer ? 'Menyimpan...' : 'Publikasikan ke Server'}
              </button>
            )}
          </div>
        </div>

        {/* Indikator Kuota Resmi 110 Soal CAT BKN */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
          {[
            { label: 'TWK (Target 30)', count: twkCount, target: 30, color: 'bg-blue-600' },
            { label: `TIU (Target 35 • ${figCount} Gambar)`, count: tiuCount, target: 35, color: 'bg-indigo-600' },
            { label: 'TKP (Target 45)', count: tkpCount, target: 45, color: 'bg-emerald-600' },
            { label: 'Total Paket (Standar 110)', count: qList.length, target: 110, color: 'bg-slate-900' }
          ].map((item) => {
            const pct = Math.min(100, Math.round((item.count / item.target) * 100));
            return (
              <div key={item.label} className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-500">{item.label}</span>
                  <span className="font-extrabold text-slate-900">{item.count}/{item.target}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* NAVIGASI 6 MENU UTAMA INPUT, PEMBAYARAN QRIS & BANK SOAL */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'editor', icon: Plus, label: editingQId ? '✏️ Sedang Edit Soal' : '1. Input Soal Manual / Gambar' },
          { id: 'quickpaste', icon: FileText, label: '2. Tempel Cepat dari Word / Docs' },
          { id: 'bulk', icon: Upload, label: '3. Upload File Excel CSV / JSON' },
          { id: 'list', icon: BookOpen, label: `4. Daftar Bank Soal (${qList.length})` },
          { id: 'payment', icon: QrCode, label: '5. QRIS, WhatsApp & Kode VIP' },
          { id: 'settings', icon: Database, label: '6. Pengaturan Paket, Database & PIN' }
        ].map(t => {
          const IconComp = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setAdminTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                adminTab === t.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <IconComp className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================
          TAB 1: TEMPAT MEMASUKKAN SOAL SATU PER SATU + LIVE PREVIEW
         ============================================================ */}
      {adminTab === 'editor' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* KOLOM KIRI: FORM INPUT SOAL INTERAKTIF */}
          <div className={`${showLivePreview ? 'xl:col-span-7' : 'xl:col-span-12'} bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-extrabold text-base text-slate-900">
                  {editingQId ? 'Edit Soal yang Dipilih' : `Masukkan Soal Baru ke "${activePkg.title}"`}
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih kategori, ketik pertanyaan & opsi A–E, klik kunci jawaban, lalu simpan.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {editingQId && (
                  <button
                    type="button"
                    onClick={() => resetEditorForm(false)}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                  >
                    Batal Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowLivePreview(!showLivePreview)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> {showLivePreview ? 'Tutup Preview' : 'Lihat Preview'}
                </button>
              </div>
            </div>

            {/* LANGKAH 1: PILIH KATEGORI SKD (TOMBOL BESAR) */}
            <div className="space-y-2">
              <label className="text-xs font-extrabold text-slate-700 block">
                1. Pilih Kategori Sub-Tes SKD
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'TWK', title: 'TWK', desc: '1 Kunci Benar (+5), Salah (0)' },
                  { id: 'TIU', title: 'TIU / Figural', desc: '1 Kunci Benar (+5), Salah (0)' },
                  { id: 'TKP', title: 'TKP', desc: 'Skala Bobot Poin 1 s.d. 5' }
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySwitch(cat.id)}
                    className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                      mCat === cat.id
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-extrabold text-xs sm:text-sm text-slate-900">{cat.title}</div>
                    <div className="text-[11px] text-slate-500">{cat.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* SUB-TOPIK + PILIHAN KISI-KISI CEPAT */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-slate-700">2. Sub-Topik / Kisi-Kisi Materi</label>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mIsFigural}
                    onChange={(e) => setMIsFigural(e.target.checked)}
                  />
                  <ImageIcon className="w-3.5 h-3.5" /> Aktifkan Gambar / TIU Figural
                </label>
              </div>

              <input
                type="text"
                value={mSubtopic}
                onChange={(e) => setMSubtopic(e.target.value)}
                placeholder={`Ketik atau klik topik ${mCat} di bawah...`}
                className="w-full border border-slate-300 focus:border-blue-600 focus:outline-none rounded-xl px-3.5 py-2 text-xs sm:text-sm"
              />

              <div className="flex flex-wrap gap-1.5">
                {(SUBTOPIC_PRESETS[mCat] || []).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setMSubtopic(chip);
                      if (chip.includes('Figural')) setMIsFigural(true);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      mSubtopic === chip
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* ASISTEN AI PEMBUAT DRAF SOAL OTOMATIS (OPSIONAL) */}
            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-2">
              <div className="text-[11px] font-bold text-indigo-900 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Opsional: Minta AI Buatkan Draf Soal {mCat} Otomatis</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Contoh: Studi kasus gratifikasi pejabat daerah / Deret angka Fibonacci..."
                  className="flex-1 min-w-[200px] bg-white border border-indigo-200 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleFillWithAI}
                  disabled={isGeneratingAI}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> {isGeneratingAI ? 'Menyusun...' : 'Buat dengan AI'}
                </button>
              </div>
            </div>

            {/* STUDIO GAMBAR PERTANYAAN (JIKA MODE GAMBAR / FIGURAL AKTIF) */}
            {mIsFigural && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-indigo-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-indigo-950">
                    Gambar Pertanyaan (Upload File / URL / Pola Figural Instan)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { idx: 0, label: 'Pola Rotasi' },
                      { idx: 1, label: 'Deret Poligon' },
                      { idx: 3, label: 'Matriks 3×3' },
                      { idx: 4, label: 'Odd-One-Out' }
                    ].map((tpl) => (
                      <button
                        key={tpl.idx}
                        type="button"
                        onClick={() => applyInstantFiguralTemplate(tpl.idx)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[11px] font-bold"
                      >
                        ⚡ {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-blue-600" /> Upload Gambar dari Komputer
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0], (b64) => { setMQImg(b64); setMQSvg(''); })}
                    />
                  </label>
                  <input
                    type="text"
                    value={mQImg.startsWith('data:') ? '' : mQImg}
                    onChange={(e) => { setMQImg(e.target.value); if (e.target.value) setMQSvg(''); }}
                    placeholder="Atau tempel URL gambar (https://...)"
                    className="flex-1 min-w-[180px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
                  />
                  {(mQSvg || mQImg) && (
                    <button
                      type="button"
                      onClick={() => { setMQSvg(''); setMQImg(''); }}
                      className="px-2.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* LANGKAH 3: NARASI PERTANYAAN */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700 block">
                3. Teks Pertanyaan / Soal <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={mText}
                onChange={(e) => setMText(e.target.value)}
                placeholder="Ketik atau tempel naskah soal di sini (mendukung banyak paragraf / premis)..."
                className="w-full border border-slate-300 focus:border-blue-600 focus:outline-none rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed"
              />
            </div>

            {/* LANGKAH 4: PILIHAN JAWABAN A - E & KUNCI JAWABAN VISUAL */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-slate-700">
                  4. Pilihan Jawaban A–E & {mCat === 'TKP' ? 'Bobot Poin (1–5)' : 'Klik Kunci Jawaban yang Benar'}
                </label>
                {mCat !== 'TKP' ? (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    Kunci Aktif: Opsi {currentCorrectKey} (+5 Poin)
                  </span>
                ) : (
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    tkpScoreSetValid
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}>
                    {tkpScoreSetValid ? '✓ Bobot 1–5 Lengkap' : '⚠ Pastikan poin 1, 2, 3, 4, 5 terbagi rata'}
                  </span>
                )}
              </div>

              {mOptions.map((opt, idx) => {
                const isWinner = Number(opt.score) === 5;
                return (
                  <div
                    key={opt.key}
                    className={`p-3.5 rounded-2xl border-2 transition space-y-2 ${
                      isWinner
                        ? 'bg-emerald-50/50 border-emerald-400'
                        : 'bg-slate-50/80 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <span className={`w-7 h-7 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                        isWinner ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-white'
                      }`}>
                        {opt.key}
                      </span>

                      <input
                        type="text"
                        value={opt.text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMOptions(prev => prev.map((o, i) => (i === idx ? { ...o, text: val } : o)));
                        }}
                        placeholder={`Ketik pilihan jawaban ${opt.key}...`}
                        className="flex-1 min-w-[180px] border border-slate-300 focus:border-blue-600 focus:outline-none rounded-xl px-3 py-2 text-xs sm:text-sm bg-white"
                      />

                      {/* Pemilih Kunci 1-Klik (TWK/TIU) vs Skala 1-5 (TKP) */}
                      {mCat !== 'TKP' ? (
                        <button
                          type="button"
                          onClick={() => handleSelectSingleCorrectKey(opt.key)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                            isWinner
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-white border border-slate-300 text-slate-600 hover:border-emerald-500'
                          }`}
                        >
                          {isWinner ? '✓ Kunci Benar (+5)' : 'Set Kunci'}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          {[1, 2, 3, 4, 5].map((pt) => (
                            <button
                              key={pt}
                              type="button"
                              onClick={() => {
                                setMOptions(prev => prev.map((o, i) => (i === idx ? { ...o, score: pt } : o)));
                              }}
                              className={`w-7 h-7 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                                Number(opt.score) === pt
                                  ? pt === 5
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-blue-600 text-white'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                              title={`Beri ${pt} Poin`}
                            >
                              {pt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Upload Gambar Opsi jika Figural */}
                    {mIsFigural && (
                      <div className="flex flex-wrap items-center gap-2 pl-9">
                        <label className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold cursor-pointer hover:bg-slate-50">
                          Upload Gambar Opsi {opt.key}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handleImageUpload(e.target.files?.[0], (b64) => {
                                setMOptions(prev => prev.map((o, i) => (i === idx ? { ...o, image: b64, svg: '' } : o)));
                              })
                            }
                          />
                        </label>
                        {(opt.svg || opt.image) && (
                          <button
                            type="button"
                            onClick={() => setMOptions(prev => prev.map((o, i) => (i === idx ? { ...o, image: '', svg: '' } : o)))}
                            className="text-[11px] text-rose-600 font-semibold hover:underline"
                          >
                            Hapus gambar opsi
                          </button>
                        )}
                      </div>
                    )}

                    {/* Alasan Opsi (Opsional) */}
                    <div className="pl-9">
                      <input
                        type="text"
                        value={opt.reason}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMOptions(prev => prev.map((o, i) => (i === idx ? { ...o, reason: val } : o)));
                        }}
                        placeholder={`Alasan mengapa opsi ${opt.key} ${isWinner ? 'benar' : 'salah/mengecoh'} (opsional)...`}
                        className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] bg-white/90"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* LANGKAH 5: PEMBAHASAN & TRIK CEPAT */}
            <div className="space-y-3 pt-1">
              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  5. Inti Konsep / Rumus / Trik Cepat
                </label>
                <input
                  type="text"
                  value={mKeyConcept}
                  onChange={(e) => setMKeyConcept(e.target.value)}
                  placeholder="Contoh: Pasal 24C UUD 1945 / Rumus Papasan t = S ÷ (v1 + v2)"
                  className="w-full border border-slate-300 focus:border-blue-600 focus:outline-none rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700 block mb-1">
                  6. Pembahasan Lengkap Mengapa Kunci Jawaban Benar
                </label>
                <textarea
                  rows={3}
                  value={mCorrectReason}
                  onChange={(e) => setMCorrectReason(e.target.value)}
                  placeholder="Tulis pembahasan langkah demi langkah yang akan muncul setelah peserta menjawab..."
                  className="w-full border border-slate-300 focus:border-blue-600 focus:outline-none rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed"
                />
              </div>
            </div>

            {/* TOMBOL SIMPAN SOAL */}
            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleSaveQuestion(true)}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{editingQId ? 'Simpan & Lanjut Input Baru' : 'Simpan & Input Soal Berikutnya'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveQuestion(false)}
                className="px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm cursor-pointer"
              >
                Simpan & Lihat Bank Soal
              </button>

              <button
                type="button"
                onClick={() => resetEditorForm(false)}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs cursor-pointer"
              >
                Bersihkan Form
              </button>
            </div>
          </div>

          {/* KOLOM KANAN: PRATINJAU TAMPILAN PESERTA (LIVE PREVIEW) */}
          {showLivePreview && (
            <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 sticky top-20">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-blue-600" />
                  <span className="font-extrabold text-sm text-slate-900">Pratinjau Layar Ujian Peserta</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs">
                  {livePreviewQuestion.category}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                {livePreviewQuestion.text}
              </p>

              {(livePreviewQuestion.questionSvg || livePreviewQuestion.questionImage) && (
                <QuestionVisualRenderer
                  svgString={livePreviewQuestion.questionSvg}
                  imageUrl={livePreviewQuestion.questionImage}
                  label="Preview Gambar Soal"
                  onZoom={onZoom}
                  sizeClass="max-h-44"
                />
              )}

              <div className={livePreviewQuestion.options.some(o => o.svg || o.image) ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                {livePreviewQuestion.options.map((opt) => {
                  const isTop = Number(opt.score) === 5;
                  return (
                    <div
                      key={opt.key}
                      className={`rounded-xl border p-2.5 text-xs flex items-start gap-2.5 ${
                        isTop ? 'border-emerald-400 bg-emerald-50/60' : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-lg font-bold text-[11px] flex items-center justify-center shrink-0 ${
                        isTop ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {opt.key}
                      </span>
                      <div className="flex-1 space-y-1">
                        {(opt.svg || opt.image) && (
                          <QuestionVisualRenderer
                            svgString={opt.svg}
                            imageUrl={opt.image}
                            label={`Opsi ${opt.key}`}
                            onZoom={onZoom}
                            sizeClass="h-16"
                          />
                        )}
                        <div className="text-slate-800">{opt.text}</div>
                      </div>
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-white border border-slate-200 shrink-0">
                        +{opt.score}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-[11px] font-bold text-slate-400 uppercase mb-1">Pratinjau Kartu Pembahasan:</div>
                <AnswerCorrectionDetailCard
                  question={livePreviewQuestion}
                  chosenKey={currentCorrectKey}
                  onZoom={onZoom}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 5: QRIS PRIBADI, KONFIRMASI WHATSAPP & GENERATOR KODE AKTIVASI VIP
         ============================================================ */}
      {adminTab === 'payment' && (() => {
        const cleanBuyerEmail = buyerGmailForCode.trim().toLowerCase();
        const generatedVipCode = cleanBuyerEmail
          ? generateVipActivationCode(cleanBuyerEmail, buyerPkgForCode, paymentSettings.vipSecret)
          : '';
        const targetPkgObj = packages.find((p) => p.id === buyerPkgForCode);
        const targetPkgLabel =
          buyerPkgForCode === 'ALL_VIP'
            ? 'Semua Paket VIP (All-Access)'
            : targetPkgObj?.title || buyerPkgForCode;

        const readyWaReplyText = generatedVipCode
          ? [
              'Halo Kak! Terima kasih, pembayaran *Paket VIP GarudaASN* sudah kami terima dan verifikasi ✅',
              '',
              `• *Akun Gmail:* ${cleanBuyerEmail}`,
              `• *Akses Paket:* ${targetPkgLabel}`,
              `• *Kode Aktivasi VIP:* *${generatedVipCode}*`,
              '',
              'Silakan masukkan kode di atas pada kolom *Kode Aktivasi VIP* di website (pastikan login menggunakan Gmail yang sama). Selamat berlatih & semoga tembus NIP tahun ini!'
            ].join('\n')
          : '';

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* KOLOM KIRI: GENERATOR KODE AKTIVASI VIP UNTUK PEMBELI */}
            <div className="lg:col-span-6 space-y-5">
              <div className="bg-white rounded-2xl border-2 border-amber-300 p-5 sm:p-6 space-y-4 shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
                      <Key className="w-3 h-3" /> Anti-Sharing • Terikat Gmail
                    </span>
                    <h2 className="font-extrabold text-base text-slate-900 mt-1">
                      Generator Kode Aktivasi VIP Pembeli
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Saat peserta mengirim bukti transfer lewat WhatsApp, tempel alamat Gmail mereka di sini untuk menerbitkan Kode Aktivasi VIP. Kode ini otomatis berfungsi di HP peserta tersebut dan tidak bisa dibagikan ke akun lain.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-extrabold text-slate-700 block mb-1">
                      1. Email Gmail Pembeli (Salin dari Chat WA Peserta)
                    </label>
                    <input
                      type="text"
                      value={buyerGmailForCode}
                      onChange={(e) => setBuyerGmailForCode(e.target.value)}
                      placeholder="contoh: nama.peserta@gmail.com"
                      className="w-full border border-slate-300 focus:border-blue-600 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-extrabold text-slate-700 block mb-1">
                      2. Pilih Paket VIP yang Dibuka
                    </label>
                    <select
                      value={buyerPkgForCode}
                      onChange={(e) => setBuyerPkgForCode(e.target.value)}
                      className="w-full border border-slate-300 focus:border-blue-600 focus:outline-none rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold bg-slate-50"
                    >
                      {packages.filter((p) => !p.isFree).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({formatRupiah(p.price)})
                        </option>
                      ))}
                      <option value="ALL_VIP">★ Buka SEMUA Paket VIP (All-Access)</option>
                    </select>
                  </div>
                </div>

                {/* Kotak Hasil Kode Aktivasi */}
                <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Kode Aktivasi VIP Terbit:</span>
                    <span>{cleanBuyerEmail || 'Ketik email pembeli di atas'}</span>
                  </div>
                  <div className="font-mono font-black text-2xl sm:text-3xl tracking-widest text-amber-400 text-center py-2 bg-white/5 rounded-xl border border-white/10">
                    {generatedVipCode || 'VIP-____-____'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!generatedVipCode}
                      onClick={() => copyText(generatedVipCode, 'Kode Aktivasi VIP')}
                      className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Salin Kode Saja
                    </button>
                    <button
                      type="button"
                      disabled={!generatedVipCode}
                      onClick={() => copyText(readyWaReplyText, 'Pesan Balasan WhatsApp')}
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Salin Balasan WA Lengkap
                    </button>
                  </div>
                </div>
              </div>

              {/* Kode Voucher Aktivasi Massal / Kustom + Riwayat Aktivasi */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Voucher Aktivasi VIP Kustom / Kelas (Opsional)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Gunakan jika Anda ingin membuat kode aktivasi umum (misal untuk peserta bimbel) apabila sudah tersambung ke Server Hostinger.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={customVoucherCode}
                    onChange={(e) => setCustomVoucherCode(e.target.value)}
                    placeholder="KODEVIPKELAS"
                    className="flex-1 min-w-[130px] border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase"
                  />
                  <select
                    value={customVoucherPkg}
                    onChange={(e) => setCustomVoucherPkg(e.target.value)}
                    className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold bg-slate-50"
                  >
                    <option value="ALL_VIP">Semua VIP</option>
                    {packages.filter((p) => !p.isFree).map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const clean = customVoucherCode.trim().toUpperCase();
                      if (!clean) return;
                      setVipVouchers((prev) => [
                        ...prev.filter((v) => v.code !== clean),
                        { code: clean, packageId: customVoucherPkg }
                      ]);
                      setCustomVoucherCode('');
                      showToast(`Voucher aktivasi ${clean} ditambahkan!`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    + Tambah
                  </button>
                </div>

                {vipVouchers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {vipVouchers.map((v) => (
                      <span
                        key={v.code}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono font-bold"
                      >
                        {v.code}
                        <button
                          type="button"
                          onClick={() => setVipVouchers((prev) => prev.filter((x) => x.code !== v.code))}
                          className="text-rose-500 hover:text-rose-700 font-sans"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {transactions.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-slate-700">
                      Riwayat Aktivasi di Perangkat Ini ({transactions.length})
                    </div>
                    <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
                      {transactions.slice(0, 10).map((tx) => (
                        <div key={tx.id} className="py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 truncate">{tx.buyerName}</div>
                            <div className="text-[11px] text-slate-500 truncate">{tx.packageTitle}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px] shrink-0">
                            {formatRupiah(tx.amountPaid)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* KOLOM KANAN: PENGATURAN GAMBAR QRIS PRIBADI, REKENING & NOMOR WHATSAPP */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <CreditCard className="w-4 h-4 text-blue-600" />
                <div>
                  <h2 className="font-extrabold text-base text-slate-900">
                    Pengaturan QRIS Pribadi, Rekening & WhatsApp
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ubah tujuan pembayaran dan nomor WhatsApp penerima konfirmasi peserta.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nomor WhatsApp Admin
                  </label>
                  <input
                    type="text"
                    value={paymentSettings.whatsappNumber}
                    onChange={(e) =>
                      setPaymentSettings((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                    }
                    placeholder="6281234567890"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nama Merchant / Toko QRIS
                  </label>
                  <input
                    type="text"
                    value={paymentSettings.qrisMerchantName}
                    onChange={(e) =>
                      setPaymentSettings((prev) => ({ ...prev, qrisMerchantName: e.target.value }))
                    }
                    placeholder="GARUDA ASN EDUKASI"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Upload / Link Gambar QRIS Pribadi */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Gambar Barcode QRIS Pribadi (PNG / JPG / URL)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-blue-600" /> Upload Gambar QRIS
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e.target.files?.[0], (b64) =>
                          setPaymentSettings((prev) => ({ ...prev, qrisImageUrl: b64 }))
                        )
                      }
                    />
                  </label>
                  <input
                    type="text"
                    value={paymentSettings.qrisImageUrl?.startsWith('data:') ? '' : (paymentSettings.qrisImageUrl || '')}
                    onChange={(e) =>
                      setPaymentSettings((prev) => ({ ...prev, qrisImageUrl: e.target.value }))
                    }
                    placeholder="Atau tempel URL gambar QRIS (https://...)"
                    className="flex-1 min-w-[170px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
                  />
                  {paymentSettings.qrisImageUrl && (
                    <button
                      type="button"
                      onClick={() => setPaymentSettings((prev) => ({ ...prev, qrisImageUrl: '' }))}
                      className="px-2.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold"
                    >
                      Hapus
                    </button>
                  )}
                </div>

                {paymentSettings.qrisImageUrl && (
                  <div className="pt-1 flex justify-center">
                    <img
                      src={paymentSettings.qrisImageUrl}
                      alt="Preview QRIS"
                      className="max-h-36 rounded-xl border border-slate-200 bg-white p-2 object-contain"
                    />
                  </div>
                )}
              </div>

              {/* Info Rekening Bank / E-Wallet Alternatif */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Nama Bank / E-Wallet</label>
                  <input
                    type="text"
                    value={paymentSettings.bankName}
                    onChange={(e) =>
                      setPaymentSettings((prev) => ({ ...prev, bankName: e.target.value }))
                    }
                    placeholder="BCA / Mandiri / DANA"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Nomor Rekening</label>
                  <input
                    type="text"
                    value={paymentSettings.bankNumber}
                    onChange={(e) =>
                      setPaymentSettings((prev) => ({ ...prev, bankNumber: e.target.value }))
                    }
                    placeholder="1234567890"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Atas Nama</label>
                  <input
                    type="text"
                    value={paymentSettings.bankHolder}
                    onChange={(e) =>
                      setPaymentSettings((prev) => ({ ...prev, bankHolder: e.target.value }))
                    }
                    placeholder="Nama Pemilik"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Kunci Rahasia Generator VIP & Salin Env Vercel */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Kunci Rahasia Generator Kode VIP (VIP Secret Key)
                  </label>
                  <input
                    type="text"
                    value={paymentSettings.vipSecret}
                    onChange={(e) =>
                      setPaymentSettings((prev) => ({ ...prev, vipSecret: e.target.value }))
                    }
                    placeholder="GARUDA2026VIP"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>

                <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 space-y-2 text-[11px] text-blue-950">
                  <div className="font-bold">
                    Tips Tayang Online (Agar Tampil di HP Seluruh Peserta):
                  </div>
                  <p className="leading-relaxed text-slate-600">
                    Klik <strong>Publikasikan ke Server</strong> jika sudah memakai database Hostinger, atau klik tombol di bawah untuk menyalin konfigurasi ke menu <em>Vercel → Environment Variables</em>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const envBlock = [
                        `VITE_ADMIN_WA=${normalizeWhatsappNumber(paymentSettings.whatsappNumber)}`,
                        `VITE_QRIS_MERCHANT=${paymentSettings.qrisMerchantName}`,
                        `VITE_QRIS_IMAGE_URL=${paymentSettings.qrisImageUrl?.startsWith('data:') ? '' : (paymentSettings.qrisImageUrl || '')}`,
                        `VITE_BANK_NAME=${paymentSettings.bankName}`,
                        `VITE_BANK_NUMBER=${paymentSettings.bankNumber}`,
                        `VITE_BANK_HOLDER=${paymentSettings.bankHolder}`,
                        `VITE_VIP_SECRET=${paymentSettings.vipSecret}`
                      ].join('\n');
                      copyText(envBlock, 'Format Vercel Environment Variables');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin Format Environment Variables Vercel
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================
          TAB 6: PENGATURAN PAKET, DATABASE HOSTINGER, GMAIL & PIN
         ============================================================ */}
      {adminTab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Kolom Kiri: Info Paket & Koneksi Database Server Hostinger */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900">Info & Harga Paket Aktif</h3>
                {packages.length > 1 && (
                  <button
                    onClick={() => {
                      const remaining = packages.filter(p => p.id !== activePkg.id);
                      setPackages(remaining);
                      setSelectedPkgId(remaining[0]?.id || '');
                      showToast('Paket berhasil dihapus.');
                    }}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Hapus Paket Ini
                  </button>
                )}
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Judul Paket</label>
                <input
                  type="text"
                  value={activePkg.title}
                  onChange={(e) => updateActivePackage(p => ({ ...p, title: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">Deskripsi Singkat Paket</label>
                <input
                  type="text"
                  value={activePkg.subtitle || ''}
                  onChange={(e) => updateActivePackage(p => ({ ...p, subtitle: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-500 block mb-1">Durasi (Menit)</label>
                  <input
                    type="number"
                    value={activePkg.durationMinutes}
                    onChange={(e) => updateActivePackage(p => ({ ...p, durationMinutes: Number(e.target.value) }))}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 block mb-1">Harga (0 = Tiket Gratis)</label>
                  <input
                    type="number"
                    value={activePkg.price}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateActivePackage(p => ({ ...p, price: val, isFree: val <= 0 }));
                    }}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Sinkronisasi Database MySQL Hostinger */}
            <div className="bg-white rounded-2xl border border-emerald-200 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900">Koneksi Database Server (Hostinger MySQL API)</h3>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Jika Anda sudah memasang file <code>api/index.php</code> di Hostinger, masukkan URL-nya di bawah ini agar soal yang Anda input langsung tayang ke HP seluruh peserta secara online.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tempApiUrl}
                  onChange={(e) => setTempApiUrl(e.target.value)}
                  placeholder="https://domainanda.com/api/index.php"
                  className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                />
                <button
                  onClick={() => {
                    setHostingerApiUrl(tempApiUrl.trim());
                    showToast('URL API Database disimpan!');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  Simpan
                </button>
              </div>
              <button
                onClick={handleSyncToHostingerServer}
                disabled={isSyncingServer}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {isSyncingServer ? 'Mengirim Soal ke Server...' : 'Publikasikan Semua Paket & Soal ke Server Sekarang'}
              </button>
            </div>
          </div>

          {/* Kolom Kanan: Login Gmail, PIN Admin & Kupon */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <GoogleColorIcon className="w-4 h-4" />
                <h3 className="font-bold text-sm text-slate-900">Pengaturan Login Gmail Peserta</h3>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireGmailLogin}
                  onChange={(e) => {
                    setRequireGmailLogin(e.target.checked);
                    showToast(e.target.checked ? 'Login Gmail diwajibkan sebelum mulai ujian.' : 'Mode tamu tanpa login diaktifkan.');
                  }}
                />
                Wajibkan peserta masuk dengan Gmail sebelum mulai Tryout
              </label>

              <div className="pt-1 space-y-1.5">
                <label className="text-xs text-slate-500 block">
                  Google OAuth Client ID (Opsional — Pop-up Resmi Google)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempClientId}
                    onChange={(e) => setTempClientId(e.target.value)}
                    placeholder="xxxx.apps.googleusercontent.com"
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                  <button
                    onClick={() => {
                      setGoogleClientId(tempClientId.trim());
                      showToast('Google Client ID disimpan!');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="space-y-2">
                <h3 className="font-bold text-sm text-slate-900">Ubah PIN Rahasia Admin</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value)}
                    placeholder={`PIN aktif saat ini: ${adminPin}`}
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (newPinInput.trim().length >= 4) {
                        setAdminPin(newPinInput.trim());
                        setNewPinInput('');
                        showToast('PIN Admin berhasil diperbarui!');
                      } else {
                        showToast('PIN minimal 4 karakter.', 'error');
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    Simpan PIN
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h3 className="font-bold text-sm text-slate-900">Kupon Diskon ({coupons.length})</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    placeholder="KODEBARU"
                    className="flex-1 border border-slate-200 rounded-xl px-3 py-1.5 text-xs uppercase font-bold"
                  />
                  <input
                    type="number"
                    value={newCouponPct}
                    onChange={(e) => setNewCouponPct(Number(e.target.value))}
                    className="w-16 border border-slate-200 rounded-xl px-2 py-1.5 text-xs text-center font-bold"
                  />
                  <button
                    onClick={() => {
                      const clean = newCouponCode.trim().toUpperCase();
                      if (!clean) return;
                      setCoupons(prev => [...prev, { code: clean, discountPercent: newCouponPct, description: `Diskon ${newCouponPct}%` }]);
                      setNewCouponCode('');
                      showToast(`Kupon ${clean} ditambahkan!`);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                  >
                    +
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {coupons.map(c => (
                    <span key={c.code} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold">
                      {c.code} (-{c.discountPercent}%)
                      <button
                        onClick={() => setCoupons(prev => prev.filter(x => x.code !== c.code))}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
