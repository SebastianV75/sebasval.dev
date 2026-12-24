import type { art } from './art';
import type { Kind as WeatherKind } from './scripts/weather';

export type Lang = 'en' | 'es';

interface Link {
  url: string;
  label: Record<Lang, string>;
}
interface Project {
  id: keyof typeof art;
  name: string;
  /** Main language, shown next to its star. */
  made: 'Rust' | 'TypeScript';
  /** Where its star goes in the sky, in percent of the width and height: wide screens, then narrow ones. */
  star: readonly [x: number, y: number, narrowX: number, narrowY: number];
  /** What it is, what it is made with and its license, in one line. */
  facts: Record<Lang, string>;
  text: Record<Lang, string>;
  /** What the drawing shows, for people who cannot see it. */
  piece: Record<Lang, string>;
  links: Link[];
  /** Has its own page, written in src/stories. */
  story?: boolean;
  /** Has a case study, written in src/cases. */
  case?: boolean;
}

const github = 'https://github.com/SebastianV75';
const open = (url: string): Link => ({ url, label: { en: 'open', es: 'abrir' } });
const download = (repo: string): Link => ({ url: `${github}/${repo}/releases/latest`, label: { en: 'download', es: 'descargar' } });
const code = (repo: string): Link => ({ url: `${github}/${repo}`, label: { en: 'code', es: 'código' } });

export const projects: Project[] = [
  {
    id: 'twoup',
    name: 'Twoup',
    made: 'Rust',
    star: [16, 27, 7, 27],
    facts: {
      en: 'App for Linux and macOS · Rust · MIT',
      es: 'App para Linux y macOS · Rust · MIT',
    },
    text: {
      en: 'Coding agents open pull requests faster than anyone can read them. Mine sends Twoup a before and an after; from there I can merge the pull request or ask for changes, and the agent reads my answer.',
      es: 'Los agentes abren pull requests más rápido de lo que alguien puede leerlos. El mío le manda a Twoup un antes y un después; desde ahí puedo hacer merge del pull request o pedir cambios, y el agente lee mi respuesta.',
    },
    piece: {
      en: 'Sample pull request in Twoup: a cart before and after, with the new pay button marked, and the answer “approved” in the terminal',
      es: 'Pull request de ejemplo en Twoup: un carrito antes y después, con el nuevo botón de pago marcado, y la respuesta “approved” en la terminal',
    },
    links: [
      download('twoup'),
      { url: 'https://twoup.sebasval.dev', label: { en: 'website', es: 'sitio' } },
      code('twoup'),
    ],
    case: true,
  },
  {
    id: 'hushnote',
    name: 'hushnote',
    made: 'Rust',
    star: [26, 43, 11, 49],
    facts: { en: 'Linux app · Rust · MIT', es: 'App para Linux · Rust · MIT' },
    text: {
      en: 'It listens to a meeting and leaves the notes in a Markdown file. The audio stays on your computer, and so do the notes unless you pick Claude, Codex or OpenCode for the summary.',
      es: 'Escucha la junta y deja las notas en un archivo Markdown. El audio no sale de tu computadora, y las notas tampoco, a menos que escojas Claude, Codex u OpenCode para el resumen.',
    },
    piece: { en: 'Markdown notes with decisions and action items', es: 'Notas en Markdown con decisiones y pendientes' },
    links: [download('hushnote'), code('hushnote')],
    story: true,
  },
  {
    id: 'coti',
    name: 'Coti',
    made: 'TypeScript',
    star: [36, 26, 42, 61],
    facts: { en: 'Web app · TypeScript, Next.js · MIT', es: 'App web · TypeScript, Next.js · MIT' },
    text: {
      en: 'A painter or a plumber sends a photo and a voice note about the job, and gets back a quote ready for WhatsApp. We made it at the Deskathon in Guadalajara and came 6th out of 207 teams.',
      es: 'Un pintor o un plomero manda una foto y un audio contando el trabajo, y le regresa la cotización lista para WhatsApp. La hicimos en el Deskathon, en Guadalajara, y quedamos en 6.º de 207 equipos.',
    },
    piece: { en: 'Quote for painting a house, total 29,823.60 pesos', es: 'Cotización para pintar una casa, total de $29,823.60' },
    links: [open('https://coti.sebasval.dev'), code('coti')],
    story: true,
    case: true,
  },
  {
    id: 'ecotienda',
    name: 'EcoTienda',
    made: 'TypeScript',
    star: [71, 37, 68, 25],
    facts: { en: 'Web app · TypeScript, Next.js, Supabase', es: 'App web · TypeScript, Next.js, Supabase' },
    text: {
      en: 'A solar panel company runs its work on this: quotes, site visits and the paperwork for each installation, wiring diagram included. I build it with a teammate, and 10 to 15 people use it every day.',
      es: 'Aquí lleva su trabajo una empresa de paneles solares: cotizaciones, visitas y el papeleo de cada instalación, con todo y diagrama unifilar. La hago con un compañero y la usan a diario de 10 a 15 personas.',
    },
    piece: {
      en: 'Wiring diagram of eight solar panels connected to the grid',
      es: 'Diagrama unifilar de ocho paneles solares conectados a la red de CFE',
    },
    links: [open('https://gestion.ecotienda.mx'), code('EcoTienda')],
    story: true,
    case: true,
  },
  {
    id: 'verbatim',
    name: 'Verbatim',
    made: 'TypeScript',
    star: [85, 27, 73, 38],
    facts: { en: 'Web app · TypeScript, Next.js · MIT', es: 'App web · TypeScript, Next.js · MIT' },
    text: {
      en: 'It reads a pile of legal PDFs and fills in the form a lawyer has to sign. The code looks up every quote on its page, and if it isn’t there, the answer gets flagged. I made this one alone, for a hackathon.',
      es: 'Lee un expediente en PDF y llena el formato que un abogado tiene que firmar. El código busca cada cita en su página y, si no está, marca el dato. Esta la hice solo, para un hackathon.',
    },
    piece: {
      en: 'Clause from a deed with the quoted sentence marked and checked',
      es: 'Cláusula de un acta con la cita marcada y verificada',
    },
    links: [open('https://verbatim-app-ten.vercel.app'), code('verbatim')],
    story: true,
  },
];

export const links = {
  github,
  x: 'https://x.com/sebas_vz20',
  email: 'sebasvalop0220@gmail.com',
  unraw: 'https://unraw-web.vercel.app',
  meet2do: 'https://meet2dos.netlify.app',
};

/**
 * The day the "now" line was last written. The month shown comes from here,
 * and after 90 days the line hides itself so it never says something old.
 */
export const nowWritten = '2026-12-17';

export const copy = {
  en: {
    title: 'Sebastián Valenzuela · Software developer in Chihuahua',
    description: 'Software developer in Chihuahua, Mexico. I build tools I wish existed, in Rust and TypeScript, with the code on GitHub.',
    imageAlt: 'The hills of Chihuahua under the moon, drawn with characters, above the name Sebastián Valenzuela',
    intro: 'I build tools I wish existed.',
    what: 'Native apps in Rust and web apps in TypeScript. The code is on',
    pause: 'pause sky',
    resume: 'resume sky',
    status: 'I’m studying systems engineering in Chihuahua, Mexico.',
    nowIn: 'Now, in',
    now: 'I’m still building Coti. Each business now has its own account; next is paying the deposit online.',
    site: 'Site',
    projects: 'Projects',
    story: 'how it was made',
    case: 'case study',
    home: 'Home',
    next: 'Next:',
    also: 'I also worked on',
    unraw: ', which sorts loose notes, and',
    meet2do: ', which came 4th at Innovathon.',
    cv: 'CV',
    cvUrl: '/cv/sebastian-valenzuela-cv-en.pdf',
    uses: 'What I work with',
    usesUrl: '/uses/',
    other: 'Español',
    otherLang: 'es',
    otherUrl: '/es/',
    copy: 'copy',
    copied: 'copied',
    copyLabel: 'Copy email address',
    view: 'This is the sky over Chihuahua right now, seen from downtown: the hills, stars and planets are where they should be. The disc isn’t: I put it in the middle on purpose. At night it’s the Moon in today’s phase, and by day it’s the Sun. If it’s cloudy or raining there, it is here too. The violet stars are my projects.',
    clock: 'Local time there:',
    weatherNow: 'Weather:',
    weather: { clear: 'clear', partly: 'partly cloudy', cloudy: 'cloudy', fog: 'fog', rain: 'rain', snow: 'snow', thunder: 'thunderstorm' },
  },
  es: {
    title: 'Sebastián Valenzuela · Desarrollador de software en Chihuahua',
    description: 'Desarrollador de software en Chihuahua, México. Hago las herramientas que me gustaría que existieran, en Rust y TypeScript, con el código en GitHub.',
    imageAlt: 'Los cerros de Chihuahua bajo la luna, dibujados con caracteres, sobre el nombre Sebastián Valenzuela',
    intro: 'Hago las herramientas que me gustaría que existieran.',
    what: 'Apps nativas en Rust y apps web en TypeScript. El código está en',
    pause: 'pausar cielo',
    resume: 'reanudar cielo',
    status: 'Estudio Ingeniería en Sistemas en Chihuahua.',
    nowIn: 'Ahora, en',
    now: 'sigo con Coti. Ya hay una cuenta para cada negocio y lo que sigue es que el anticipo se pague en línea.',
    site: 'Sitio',
    projects: 'Proyectos',
    story: 'cómo se hizo',
    case: 'caso de estudio',
    home: 'Inicio',
    next: 'Sigue:',
    also: 'También trabajé en',
    unraw: ', que ordena notas sueltas, y en',
    meet2do: ', que quedó en 4.º lugar en Innovathon.',
    cv: 'CV',
    cvUrl: '/cv/sebastian-valenzuela-cv-es.pdf',
    uses: 'Con qué trabajo',
    usesUrl: '/es/uses/',
    other: 'English',
    otherLang: 'en',
    otherUrl: '/',
    copy: 'copiar',
    copied: 'copiado',
    copyLabel: 'Copiar correo',
    view: 'Es el cielo de Chihuahua en este momento, visto desde el centro: los cerros, las estrellas y los planetas están en su lugar. El disco no, ese lo puse en medio a propósito: de noche es la luna con la fase de hoy y de día es el sol. Si allá está nublado o llueve, aquí también. Las estrellas moradas son mis proyectos.',
    clock: 'Hora de allá:',
    weatherNow: 'Clima:',
    weather: { clear: 'despejado', partly: 'medio nublado', cloudy: 'nublado', fog: 'niebla', rain: 'lluvia', snow: 'nieve', thunder: 'tormenta eléctrica' },
  },
} satisfies Record<Lang, Record<string, string | Record<WeatherKind, string>>>;

export type Kind = 'story' | 'case';

/** Path of a project's page, the same in both languages after the /es prefix. */
export const projectPath = (lang: Lang, id: string, kind: Kind) =>
  `${lang === 'es' ? '/es' : ''}/${id}/${kind === 'case' ? 'case-study/' : ''}`;
