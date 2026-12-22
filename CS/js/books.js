// Book spines with real titles: Italian, Spanish, Catalan and English poetry, linguistics,
// plus two special books. All spines live in one texture atlas, so every book shares one material.
import * as THREE from 'three';
import { rnd } from './core.js';

// [title, author, spine thickness in m]: Galena is slender, Nuvole Contro four times as thick.
export const FEATURED = [['Galena', '', 0.012], ['Nuvole Contro', '', 0.048]];
export const featuredThickness = name => FEATURED.find(f => f[0] === name)[2];

const TITLES = [
  // Italian poetry
  ['Canti', 'Giacomo Leopardi'], ['Canzoniere', 'Francesco Petrarca'], ['Vita Nova', 'Dante Alighieri'],
  ['Commedia', 'Dante Alighieri'], ['Rime', 'Guido Cavalcanti'], ['Orlando furioso', 'Ludovico Ariosto'],
  ['Myricae', 'Giovanni Pascoli'], ['Canti di Castelvecchio', 'Giovanni Pascoli'], ['Alcyone', "Gabriele D'Annunzio"],
  ['I colloqui', 'Guido Gozzano'], ['Canti orfici', 'Dino Campana'], ["L'allegria", 'Giuseppe Ungaretti'],
  ['Sentimento del tempo', 'Giuseppe Ungaretti'], ['Il Canzoniere', 'Umberto Saba'], ['Ossi di seppia', 'Eugenio Montale'],
  ['Le occasioni', 'Eugenio Montale'], ['La bufera e altro', 'Eugenio Montale'], ['Satura', 'Eugenio Montale'],
  ['Acque e terre', 'Salvatore Quasimodo'], ['Ed è subito sera', 'Salvatore Quasimodo'], ['Lavorare stanca', 'Cesare Pavese'],
  ["Diario d'Algeria", 'Vittorio Sereni'], ['Gli strumenti umani', 'Vittorio Sereni'], ['Le ceneri di Gramsci', 'Pier Paolo Pasolini'],
  ['Il seme del piangere', 'Giorgio Caproni'], ['Il conte di Kevenhüller', 'Giorgio Caproni'], ['La Beltà', 'Andrea Zanzotto'],
  ['Variazioni belliche', 'Amelia Rosselli'], ['Laborintus', 'Edoardo Sanguineti'], ['La Terra Santa', 'Alda Merini'],
  // Spanish poetry
  ['Rimas', 'Gustavo Adolfo Bécquer'], ['Soledades', 'Luis de Góngora'], ['Campos de Castilla', 'Antonio Machado'],
  ['Diario de un poeta recién casado', 'Juan Ramón Jiménez'], ['Romancero gitano', 'Federico García Lorca'],
  ['Poeta en Nueva York', 'Federico García Lorca'], ['Cántico', 'Jorge Guillén'], ['La voz a ti debida', 'Pedro Salinas'],
  ['Sobre los ángeles', 'Rafael Alberti'], ['La realidad y el deseo', 'Luis Cernuda'], ['Hijos de la ira', 'Dámaso Alonso'],
  ['Veinte poemas de amor y una canción desesperada', 'Pablo Neruda'], ['Residencia en la tierra', 'Pablo Neruda'],
  ['Canto general', 'Pablo Neruda'], ['Trilce', 'César Vallejo'], ['Desolación', 'Gabriela Mistral'],
  ['Altazor', 'Vicente Huidobro'], ['Fervor de Buenos Aires', 'Jorge Luis Borges'], ['Piedra de sol', 'Octavio Paz'],
  // Catalan poetry
  ['Poesies', 'Ausiàs March'], ['Visions & cants', 'Joan Maragall'], ['Horacianes', 'Miquel Costa i Llobera'],
  ['Poesies', 'Miquel Costa i Llobera'], ['Cap al tard', 'Joan Alcover'], ['Nabí', 'Josep Carner'],
  ['El poema de la rosa als llavis', 'Joan Salvat-Papasseit'], ['Sol, i de dol', 'J. V. Foix'], ['Elegies de Bierville', 'Carles Riba'],
  ['Cementiri de Sinera', 'Salvador Espriu'], ['La pell de brau', 'Salvador Espriu'], ['Domini màgic', 'Joan Vinyoli'],
  ['Les dones i els dies', 'Gabriel Ferrater'], ['Llibre de meravelles', 'Vicent Andrés Estellés'], ['Cau de llunes', 'Maria-Mercè Marçal'],
  // English poetry
  ['Sonnets', 'William Shakespeare'], ['Paradise Lost', 'John Milton'], ['Songs of Innocence and of Experience', 'William Blake'],
  ['Lyrical Ballads', 'Wordsworth & Coleridge'], ['Leaves of Grass', 'Walt Whitman'], ['Poems', 'Emily Dickinson'],
  ['The Tower', 'W. B. Yeats'], ['The Waste Land', 'T. S. Eliot'], ['Four Quartets', 'T. S. Eliot'], ['Harmonium', 'Wallace Stevens'],
  ['Spring and All', 'William Carlos Williams'], ['Another Time', 'W. H. Auden'], ['Life Studies', 'Robert Lowell'],
  ['The Whitsun Weddings', 'Philip Larkin'], ['Ariel', 'Sylvia Plath'], ['North', 'Seamus Heaney'], ['Geography III', 'Elizabeth Bishop'],
  ['Omeros', 'Derek Walcott'], ['Birthday Letters', 'Ted Hughes'],
  // Linguistics and philosophy of language
  ['Syntactic Structures', 'Noam Chomsky'], ['Aspects of the Theory of Syntax', 'Noam Chomsky'], ['Cartesian Linguistics', 'Noam Chomsky'],
  ['Language and Mind', 'Noam Chomsky'], ['The Sound Pattern of English', 'Chomsky & Halle'], ['Lectures on Government and Binding', 'Noam Chomsky'],
  ['Knowledge of Language', 'Noam Chomsky'], ['Barriers', 'Noam Chomsky'], ['The Minimalist Program', 'Noam Chomsky'],
  ['Cours de linguistique générale', 'Ferdinand de Saussure'], ['Language', 'Leonard Bloomfield'], ['Fundamentals of Language', 'Jakobson & Halle'],
  ['Constraints on Variables in Syntax', 'John R. Ross'], ['Word and Object', 'W. V. O. Quine'], ['How to Do Things with Words', 'J. L. Austin'],
  ['Formal Philosophy', 'Richard Montague'], ['Naming and Necessity', 'Saul Kripke'], ['Studies in the Way of Words', 'Paul Grice'],
  ['From Discourse to Logic', 'Kamp & Reyle'], ['Meaning and Grammar', 'Chierchia & McConnell-Ginet'], ['Semantics in Generative Grammar', 'Heim & Kratzer'],
];

// Cover colour, lettering colour.
const STYLES = [
  ['#1f3550', '#e2c27a'], ['#6e2521', '#e8cf8f'], ['#2c5238', '#e5cd8b'], ['#5b3d28', '#ead7a4'], ['#e6dcc4', '#3a2a1e'],
  ['#18263a', '#d9c07c'], ['#8a6a2f', '#f6ecd2'], ['#ece4d0', '#7b2c24'], ['#3e3a5c', '#e7d7a8'], ['#a4472f', '#f8ecd6'],
  ['#2d4f5e', '#f0e2b6'], ['#d9cba6', '#1f3550'],
];

const CW = 64, CH = 512, COLS = 32, ROWS = 4, AW = CW * COLS, AH = CH * ROWS;
const PLAIN = 26;               // bottom strip of each cell without lettering, used for the covers
const ALL = [...FEATURED, ...TITLES];
const NDECOR = COLS * ROWS - 1 - ALL.length;   // the rest are untitled bindings with gilt bands; last cell = page edges

function drawAtlas() {
  const c = document.createElement('canvas'); c.width = AW; c.height = AH;
  const g = c.getContext('2d');
  const cells = [...ALL.map((t, i) => ({ t, s: STYLES[i % STYLES.length] })), ...Array.from({ length: NDECOR }, (_, i) => ({ t: null, s: STYLES[(i * 5 + 3) % STYLES.length] }))];
  cells.forEach(({ t, s }, i) => {
    const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
    g.fillStyle = s[0]; g.fillRect(x, y, CW, CH);
    // leather grain
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.05})`; g.fillRect(x + Math.random() * CW, y + Math.random() * CH, 2, 6); }
    // gilt bands top and bottom
    g.fillStyle = s[1];
    for (const by of [18, 30, CH - PLAIN - 40, CH - PLAIN - 28]) g.fillRect(x + 4, y + by, CW - 8, 3);
    if (!t) { for (const by of [140, 152, 330, 342]) g.fillRect(x + 4, y + by, CW - 8, 3); return; }
    const [title, author] = t;
    g.save(); g.translate(x + CW / 2, y + 48); g.rotate(Math.PI / 2);
    const room = CH - PLAIN - 48 - 60;
    const auth = !author ? '' : author.includes('&') ? author : author.endsWith('Llobera') ? 'Costa i Llobera' : author.split(' ').pop();
    g.fillStyle = s[1]; g.textBaseline = 'middle';
    let aSize = 17; g.font = `italic ${aSize}px Georgia, serif`;
    while (g.measureText(auth).width > 170 && aSize > 12) { aSize -= 1; g.font = `italic ${aSize}px Georgia, serif`; }
    const aw = auth ? g.measureText(auth).width + 18 : 0, free = room - aw;
    if (auth) { g.textAlign = 'right'; g.fillText(auth, room, 0); g.textAlign = 'left'; }
    // title: one line if it fits at a readable size, else two lines
    let size = 30, lines = [title];
    const fit = () => Math.max(...lines.map(l => g.measureText(l).width)) <= free;
    g.font = `600 ${size}px Georgia, serif`;
    while (!fit() && size > 21) { size -= 1; g.font = `600 ${size}px Georgia, serif`; }
    if (!fit()) {
      const w = title.split(' '), half = Math.ceil(w.length / 2);
      lines = [w.slice(0, half).join(' '), w.slice(half).join(' ')];
      size = 23; g.font = `600 ${size}px Georgia, serif`;
      while (!fit() && size > 12) { size -= 1; g.font = `600 ${size}px Georgia, serif`; }
    }
    lines.forEach((l, k) => g.fillText(l, 0, lines.length === 1 ? 0 : (k - 0.5) * size * 1.08));
    g.restore();
  });
  // page edges (cream with fine lines)
  const i = COLS * ROWS - 1, x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
  g.fillStyle = '#efe6d0'; g.fillRect(x, y, CW, CH);
  g.fillStyle = 'rgba(120,100,70,0.25)'; for (let k = 0; k < CW; k += 3) g.fillRect(x + k, y, 1, CH);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export const bookMat = new THREE.MeshLambertMaterial({ map: drawAtlas() });

const cellUV = (i, plain = false) => {
  const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
  const u0 = (x + 1) / AW, u1 = (x + CW - 1) / AW, vTop = 1 - (y + (plain ? CH - PLAIN + 2 : 1)) / AH, vBot = 1 - (y + CH - 1) / AH;
  return [u0, u1, vBot, vTop];
};

// A book box (spine on +z) whose faces map to its atlas cell.
const geoCache = new Map();
export function bookGeo(w, h, d, cell) {
  const key = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${cell}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const spine = cellUV(cell), cover = cellUV(cell, true), pages = cellUV(COLS * ROWS - 1);
  // face order: +x, -x, +y, -y, +z (spine), -z (fore-edge)
  [cover, cover, pages, pages, spine, pages].forEach(([u0, u1, v0, v1], f) => {
    for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); }
  });
  geoCache.set(key, g);
  return g;
}

// Titles are dealt from a shuffled deck, so the same title rarely sits twice on one shelf.
let deck = [];
export function nextCell() {
  if (!deck.length) {
    deck = [...ALL.keys()].slice(FEATURED.length).concat(Array.from({ length: 12 }, (_, i) => ALL.length + (i % NDECOR)));
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  }
  return deck.pop();
}
export const featuredCell = name => FEATURED.findIndex(f => f[0] === name);

// Front cover of a book lying flat, for the featured titles.
export function coverMat(title, bg = '#1f3550', fg = '#e2c27a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 360);
  g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(14, 14, 228, 332); g.lineWidth = 1; g.strokeRect(22, 22, 212, 316);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = title.split(' ');
  g.font = `600 ${words.length > 1 ? 40 : 46}px Georgia, serif`;
  words.forEach((w, k) => g.fillText(w, 128, 150 + (k - (words.length - 1) / 2) * 48));
  // a small ornament
  g.beginPath(); g.arc(128, 262, 10, 0, 7); g.stroke(); g.beginPath(); g.moveTo(70, 262); g.lineTo(112, 262); g.moveTo(144, 262); g.lineTo(186, 262); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map: t });
}
