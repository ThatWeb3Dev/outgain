import { hashStr } from '@/lib/client/hash';

/*
 * Original masked-hero avatars. Every wallet address picks its own sky, suit, cape,
 * chest emblem, hair or helmet, mask and skin tone, so no two players look alike
 * and the same player looks the same everywhere.
 */

const SKIES: [string, string][] = [
  ['#FF8A5B', '#5B1A8C'], ['#4DE1FF', '#0B3D91'], ['#FFD166', '#E5532D'], ['#7CF29C', '#0E6B5C'],
  ['#9AA7FF', '#1B1F7A'], ['#FF7AB6', '#4A1670'], ['#B7F34A', '#1F6E3A'], ['#FFB86B', '#8C1B2F'],
  ['#6EE7F9', '#3B2A8C'], ['#F5E663', '#2E6B5E'], ['#C08BFF', '#1A1446'], ['#FF6B6B', '#20305C'],
];
const SUITS = ['#E5532D', '#2B48F0', '#0C9A63', '#7A1FFF', '#F5B400', '#D3214F', '#1F2937', '#00A3C4', '#F97316', '#10B981'];
const SKINS = ['#F6D2B5', '#EDBB94', '#D49A6A', '#A86F48', '#7A4E33', '#F3C8A2'];
const HAIRS = ['#1B1B1B', '#5A3825', '#E3B23C', '#B23A48', '#2E5BFF', '#EDEDED', '#7C3AED'];
const MASKS = ['#111827', '#1E1B4B', '#7F1D1D', '#064E3B', '#312E81'];

const pick = <T,>(arr: T[], n: number) => arr[n % arr.length];

function Emblem({ kind, color }: { kind: number; color: string }) {
  switch (kind % 6) {
    case 0: return <polygon points="20,31 21,33.6 23.8,33.7 21.6,35.4 22.4,38 20,36.5 17.6,38 18.4,35.4 16.2,33.7 19,33.6" fill={color} />;
    case 1: return <path d="M21.2 30.8 L17.4 35.2 H20 L18.8 39 L22.8 34.2 H20.2 Z" fill={color} />;
    case 2: return <polygon points="20,31 23.4,34.6 20,38.2 16.6,34.6" fill={color} />;
    case 3: return <circle cx="20" cy="34.6" r="2.6" fill="none" stroke={color} strokeWidth="1.4" />;
    case 4: return <polygon points="20,31.2 23.6,37.6 16.4,37.6" fill={color} />;
    default: return <polygon points="20,31 23.1,32.8 23.1,36.4 20,38.2 16.9,36.4 16.9,32.8" fill={color} />;
  }
}

function Hair({ kind, color, accent }: { kind: number; color: string; accent: string }) {
  switch (kind % 7) {
    case 0: // spiky
      return <path d="M12.4 16 L12.6 10 L15.2 12.2 L16.6 7.6 L19.2 10.8 L21.2 6.8 L22.8 10.8 L25.4 8.2 L26.6 12.2 L28 11.2 L27.6 16 Q20 11.4 12.4 16Z" fill={color} />;
    case 1: // helmet with fins
      return (
        <g>
          <path d="M11.8 18 A8.2 8.2 0 0 1 28.2 18 L28.2 15.5 Q20 8 11.8 15.5Z" fill={accent} />
          <path d="M11.9 15.2 L8.2 10.4 L12.6 17.2Z M28.1 15.2 L31.8 10.4 L27.4 17.2Z" fill={accent} />
        </g>
      );
    case 2: // hood
      return <path d="M11.2 21 Q10.6 8.6 20 8.6 Q29.4 8.6 28.8 21 L27.2 21 Q27.2 12.2 20 12.2 Q12.8 12.2 12.8 21Z" fill={accent} />;
    case 3: // mohawk
      return <path d="M18.4 11.2 Q19 3.8 20 3.6 Q21 3.8 21.6 11.2 Q20 10.4 18.4 11.2Z" fill={color} />;
    case 4: // long hair
      return <path d="M12 17 Q12 8.6 20 8.6 Q28 8.6 28 17 L28.4 26 L26 26 L26 15.6 Q20 12.6 14 15.6 L14 26 L11.6 26Z" fill={color} />;
    case 5: // antenna helmet
      return (
        <g>
          <path d="M12 17.4 A8 8 0 0 1 28 17.4Z" fill={accent} />
          <line x1="20" y1="9.4" x2="20" y2="4.6" stroke={accent} strokeWidth="1.2" />
          <circle cx="20" cy="4.2" r="1.6" fill="#fff" />
        </g>
      );
    default: // swept fringe
      return <path d="M12.2 16.4 Q12.6 8.8 20.4 8.8 Q27.6 9 27.8 15.6 Q24 12.4 17 14.4 Q14.4 15.2 12.2 16.4Z" fill={color} />;
  }
}

function Mask({ kind, color, visor }: { kind: number; color: string; visor: string }) {
  switch (kind % 3) {
    case 0: // domino mask
      return (
        <g>
          <path d="M12.4 16.2 Q20 13.6 27.6 16.2 L27.2 19.8 Q24 21.6 20 19.6 Q16 21.6 12.8 19.8Z" fill={color} />
          <ellipse cx="16.9" cy="17.6" rx="1.7" ry="1.1" fill="#fff" />
          <ellipse cx="23.1" cy="17.6" rx="1.7" ry="1.1" fill="#fff" />
        </g>
      );
    case 1: // visor
      return (
        <g>
          <rect x="12.6" y="15.4" width="14.8" height="4.4" rx="2.2" fill={visor} />
          <rect x="14.4" y="16.2" width="5" height="1" rx=".5" fill="#fff" opacity=".7" />
        </g>
      );
    default: // half cowl
      return (
        <g>
          <path d="M12 18.6 A8 8 0 0 1 28 18.6 L28 20.4 Q20 22.2 12 20.4Z" fill={color} />
          <path d="M15.2 17.8 L18.6 18.2 L18.2 19.2 L15.4 19Z M24.8 17.8 L21.4 18.2 L21.8 19.2 L24.6 19Z" fill="#fff" />
        </g>
      );
  }
}

export function HeroAvatar({ wallet, size = 36 }: { wallet: string; size?: number }) {
  const h = hashStr(wallet);
  const k = hashStr(`${wallet}:hero`);
  const [sky1, sky2] = pick(SKIES, h);
  const suit = pick(SUITS, h >>> 4);
  let cape = pick(SUITS, k >>> 3);
  if (cape === suit) cape = pick(SUITS, (k >>> 3) + 3);
  const skin = pick(SKINS, k >>> 7);
  const hair = pick(HAIRS, h >>> 9);
  const mask = pick(MASKS, k >>> 11);
  const id = `ha${h.toString(36)}`;
  return (
    <svg aria-hidden viewBox="0 0 40 40" width={size} height={size} className="shrink-0">
      <defs>
        <clipPath id={`${id}c`}><circle cx="20" cy="20" r="20" /></clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={sky1} />
          <stop offset="1" stopColor={sky2} />
        </linearGradient>
        <pattern id={`${id}d`} width="3" height="3" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r=".45" fill="#fff" opacity=".22" />
        </pattern>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="40" height="40" fill={`url(#${id}g)`} />
        <rect width="40" height="40" fill={`url(#${id}d)`} />
        {/* cape, suit, emblem */}
        <path d="M3 40 L9 26.6 L31 26.6 L37 40Z" fill={cape} />
        <path d="M5 40 Q6.6 29 20 28.4 Q33.4 29 35 40Z" fill={suit} />
        <path d="M5 40 Q6.6 29 20 28.4 Q33.4 29 35 40Z" fill="none" stroke="#000" strokeOpacity=".12" strokeWidth=".6" />
        <Emblem kind={k >>> 15} color={pick(['#FFFFFF', '#FFD166', '#111827'], k >>> 19)} />
        {/* neck and head */}
        <rect x="17.6" y="23" width="4.8" height="5.2" rx="1.6" fill={skin} />
        <circle cx="20" cy="17.4" r="7.8" fill={skin} />
        <Hair kind={h >>> 13} color={hair} accent={cape} />
        <Mask kind={k >>> 21} color={mask} visor={pick(['#22D3EE', '#F97316', '#A3E635', '#F472B6'], h >>> 17)} />
        <path d="M18 22.2 Q20 23.6 22 22.2" fill="none" stroke="#3B2416" strokeWidth=".8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
