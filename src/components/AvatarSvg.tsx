import { ITEM_BY_ID } from '../game/data';
import type { AvatarConfig, Gender } from '../game/types';

interface AvatarSvgProps {
  avatar: AvatarConfig;
  itemLevels?: Record<string, number>;
  overrideCostumeLevel?: number;
  size?: number;
  variant?: 'portrait' | 'full';
  className?: string;
  facing?: 'left' | 'right';
  pose?: 'idle' | 'punch' | 'kick' | 'block' | 'hurt';
}

export function FighterSvg({
  gender,
  skinTone,
  hairColor,
  outfitColor,
  trimColor,
  facing = 'left',
  pose = 'idle',
  size = 150,
  gloveColor = '#B83630',
}: {
  gender: Gender;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  trimColor: string;
  facing?: 'left' | 'right';
  pose?: 'idle' | 'punch' | 'kick' | 'block' | 'hurt';
  size?: number;
  gloveColor?: string;
}) {
  const flip = facing === 'left' ? 'scale(-1, 1)' : '';
  const bodyLean =
    pose === 'punch'
      ? 'rotate(7 70 110)'
      : pose === 'hurt'
      ? 'rotate(-10 70 110)'
      : pose === 'block'
      ? 'translate(-2, 2)'
      : '';
  const armExtend = pose === 'punch' ? 28 : pose === 'block' ? -6 : 0;
  const armLift = pose === 'block' ? -18 : pose === 'punch' ? -4 : 0;
  const legKick = pose === 'kick' ? 'rotate(-58 76 116)' : '';

  return (
    <svg
      width={size}
      height={size * 1.15}
      viewBox="0 0 140 160"
      className="overflow-visible select-none"
      aria-hidden="true"
    >
      <g transform={`translate(${facing === 'left' ? 140 : 0}, 0) ${flip}`}>
        <g transform={bodyLean} style={{ transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
          <ellipse cx="66" cy="150" rx="34" ry="7" fill="rgba(23,33,46,0.18)" />
          <path d="M54 114 L46 146" stroke={outfitColor} strokeWidth="13" strokeLinecap="round" />
          <path d="M40 147 L52 147" stroke="#1E2733" strokeWidth="8" strokeLinecap="round" />
          <g transform={legKick} style={{ transition: 'transform 140ms ease-out' }}>
            <path d="M74 114 L84 146" stroke={outfitColor} strokeWidth="13" strokeLinecap="round" />
            <path d="M78 147 L92 147" stroke="#1E2733" strokeWidth="8" strokeLinecap="round" />
          </g>
          {gender === 'female' ? (
            <path
              d="M52 68 Q65 64 78 68 L74 96 L79 116 L51 116 L56 96 Z"
              fill={outfitColor}
              stroke="#17212E"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M46 67 Q65 62 84 67 L81 116 L49 116 Z"
              fill={outfitColor}
              stroke="#17212E"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          )}
          <rect x="49" y="96" width="32" height="8" rx="3" fill={trimColor} stroke="#17212E" strokeWidth="1.8" />
          <path d="M73 102 L79 120 L71 120 Z" fill={trimColor} />
          <rect x="59" y="53" width="12" height="15" rx="5" fill={skinTone} stroke="#17212E" strokeWidth="2" />
          <circle cx="66" cy="39" r="19" fill={skinTone} stroke="#17212E" strokeWidth="2.4" />
          <path
            d={
              gender === 'female'
                ? 'M47 39 C45 18 85 16 86 38 C82 28 57 26 47 39 Z'
                : 'M46 37 C46 19 86 18 86 36 C77 28 56 28 46 37 Z'
            }
            fill={hairColor}
            stroke="#17212E"
            strokeWidth="2"
          />
          {gender === 'female' && (
            <path d="M48 34 Q36 42 38 60 Q45 55 50 45 Z" fill={hairColor} stroke="#17212E" strokeWidth="1.8" />
          )}
          <circle cx="72" cy="38" r="2.2" fill="#17212E" />
          <circle cx="79" cy="38" r="2" fill="#17212E" />
          <path d="M68 33 L76 34.5" stroke={hairColor} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M76 34.5 L83 33" stroke={hairColor} strokeWidth="2" strokeLinecap="round" />
          <path d={pose === 'hurt' ? 'M71 47 Q75 43 79 47' : 'M71 46 L79 45'} stroke="#6C3B2A" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path
            d={`M54 74 Q42 84 ${52 + (pose === 'block' ? 14 : 0)} ${82 + armLift}`}
            stroke={skinTone}
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx={56 + (pose === 'block' ? 14 : 0)}
            cy={79 + armLift}
            r="9.5"
            fill={gloveColor}
            stroke="#17212E"
            strokeWidth="2.2"
          />
          <path
            d={`M75 73 L${92 + armExtend} ${77 + armLift}`}
            stroke={skinTone}
            strokeWidth="9.5"
            strokeLinecap="round"
            style={{ transition: 'all 120ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          <circle
            cx={96 + armExtend}
            cy={77 + armLift}
            r={pose === 'punch' ? 11.5 : 10}
            fill={gloveColor}
            stroke="#17212E"
            strokeWidth="2.2"
            style={{ transition: 'all 120ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          <path
            d={`M${91 + armExtend} ${72 + armLift} L${98 + armExtend} ${72 + armLift}`}
            stroke={trimColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ transition: 'all 120ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </g>
      </g>
    </svg>
  );
}

export function AvatarSvg({
  avatar,
  itemLevels,
  overrideCostumeLevel,
  size = 160,
  variant = 'full',
  className = '',
  facing = 'right',
  pose = 'idle',
}: AvatarSvgProps) {
  const costume = ITEM_BY_ID[avatar.equippedCostumeId];
  const mod = ITEM_BY_ID[avatar.equippedModId];
  const tool = ITEM_BY_ID[avatar.equippedToolId];

  const cLvl = Math.max(
    1,
    Math.min(5, overrideCostumeLevel ?? itemLevels?.[avatar.equippedCostumeId] ?? 1)
  );
  const mLvl = Math.max(1, Math.min(5, itemLevels?.[avatar.equippedModId] ?? 1));
  const tLvl = Math.max(1, Math.min(5, itemLevels?.[avatar.equippedToolId] ?? 1));

  const basePrimary = costume?.primaryColor ?? '#36587C';
  const baseSecondary = costume?.secondaryColor ?? '#EFEBE1';
  const accent = costume?.accentColor ?? '#C9821E';
  const styleTag = costume?.styleTag ?? 'street';
  const modTag = mod?.styleTag ?? 'none';
  const toolTag = tool?.styleTag ?? 'book';
  const isFemale = avatar.gender === 'female';

  // At Lv.4-5, garments visibly shift toward metallic cyber armor tones while retaining theme identity!
  const isCyberForm = cLvl >= 4;
  const isApexCyborg = cLvl >= 5;
  const primary =
    cLvl >= 5
      ? styleTag === 'angel'
        ? '#CFD8E2'
        : styleTag === 'devil'
        ? '#2B1B1F'
        : styleTag === 'animal_ghost'
        ? '#2B4452'
        : styleTag === 'skeleton'
        ? '#1F242C'
        : styleTag === 'zombie'
        ? '#26322B'
        : styleTag === 'bear'
        ? '#39322F'
        : basePrimary
      : basePrimary;
  const secondary = isCyberForm ? '#BAC5D1' : baseSecondary;

  const skinFill =
    styleTag === 'zombie' && cLvl <= 2
      ? '#9DB296'
      : styleTag === 'animal_ghost' && cLvl <= 2
      ? '#CFE1E8'
      : avatar.skinTone;

  const glowColor =
    styleTag === 'devil'
      ? '#E04841'
      : styleTag === 'angel'
      ? '#E5B241'
      : styleTag === 'animal_ghost'
      ? '#62C0D9'
      : styleTag === 'zombie'
      ? '#7ED96E'
      : styleTag === 'skeleton'
      ? '#E3A73B'
      : accent;

  const viewBox = variant === 'portrait' ? '20 0 100 104' : '-14 -10 172 196';
  const height = variant === 'portrait' ? size : Math.round(size * 1.18);
  const flipTransform = facing === 'left' ? 'translate(140, 0) scale(-1, 1)' : '';
  const bodyTransform =
    pose === 'punch'
      ? 'rotate(6 70 112)'
      : pose === 'hurt'
      ? 'rotate(-8 70 112)'
      : pose === 'block'
      ? 'translate(-2, 3)'
      : '';
  const punchOffset = pose === 'punch' ? 24 : pose === 'block' ? -8 : 0;
  const punchLift = pose === 'block' ? -18 : pose === 'punch' ? -6 : 0;

  return (
    <svg
      width={size}
      height={height}
      viewBox={viewBox}
      className={`select-none overflow-visible ${className}`}
      role="img"
      aria-label={`${avatar.name} avatar`}
    >
      <g transform={flipTransform}>
        <g transform={bodyTransform} style={{ transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
          {/* === THEME BACK WINGS / TAIL / SPIRIT AURA === */}
          {/* ANGEL WINGS (Feathered → Metal Cyber Wings at Lv.4-5) */}
          {styleTag === 'angel' && variant === 'full' && (
            <g>
              <path
                d={`M54 78 Q${18 - cLvl * 4} ${52 - cLvl * 4} ${6 - cLvl * 2} ${68 - cLvl * 2} Q18 96 42 108 L54 96 Z`}
                fill={isCyberForm ? '#CFD8E2' : '#FFFFFF'}
                stroke={isCyberForm ? '#17212E' : '#B7C0CC'}
                strokeWidth="2.2"
              />
              <path
                d={`M86 78 Q${122 + cLvl * 4} ${52 - cLvl * 4} ${134 + cLvl * 2} ${68 - cLvl * 2} Q122 96 98 108 L86 96 Z`}
                fill={isCyberForm ? '#CFD8E2' : '#FFFFFF'}
                stroke={isCyberForm ? '#17212E' : '#B7C0CC'}
                strokeWidth="2.2"
              />
              {cLvl >= 3 && (
                <g stroke={glowColor} strokeWidth="2.4" strokeLinecap="round">
                  <line x1="12" y1="68" x2="46" y2="82" />
                  <line x1="18" y1="84" x2="48" y2="92" />
                  <line x1="128" y1="68" x2="94" y2="82" />
                  <line x1="122" y1="84" x2="92" y2="92" />
                </g>
              )}
            </g>
          )}

          {/* DEVIL WINGS & FORKED TAIL (Bat → Metal Cyber Blade Wings at Lv.4-5) */}
          {styleTag === 'devil' && variant === 'full' && (
            <g>
              <path
                d={`M52 80 L${12 - cLvl * 3} ${50 - cLvl * 3} L${18} 82 L${28} 76 L${26} 102 L52 98 Z`}
                fill={isCyberForm ? '#2B313B' : '#4D171C'}
                stroke="#17212E"
                strokeWidth="2.2"
              />
              <path
                d={`M88 80 L${128 + cLvl * 3} ${50 - cLvl * 3} L${122} 82 L${112} 76 L${114} 102 L88 98 Z`}
                fill={isCyberForm ? '#2B313B' : '#4D171C'}
                stroke="#17212E"
                strokeWidth="2.2"
              />
              {/* Forked tail */}
              <path
                d="M84 118 Q114 134 118 110"
                fill="none"
                stroke={isCyberForm ? '#8A94A3' : '#7D1E23'}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <polygon points="118,104 111,115 124,113" fill={glowColor} stroke="#17212E" strokeWidth="1.5" />
            </g>
          )}

          {/* ANIMAL GHOST SPIRIT TAILS */}
          {styleTag === 'animal_ghost' && variant === 'full' && (
            <g opacity={isCyberForm ? 0.95 : 0.78}>
              <path
                d="M52 108 Q18 106 10 78 Q30 74 42 94"
                fill={isCyberForm ? '#364E5E' : '#B7DAE6'}
                stroke={glowColor}
                strokeWidth="2.2"
              />
              <path
                d="M88 108 Q122 106 130 78 Q110 74 98 94"
                fill={isCyberForm ? '#364E5E' : '#B7DAE6'}
                stroke={glowColor}
                strokeWidth="2.2"
              />
            </g>
          )}

          {/* LV.4-5 CYBER SWORDSMAN BACK BLADE FINS (Skeleton, Zombie, Bear, Modern, Mod) */}
          {variant === 'full' &&
            cLvl >= 4 &&
            !['angel', 'devil', 'animal_ghost'].includes(styleTag) && (
              <g>
                <path
                  d="M48 76 L6 42 L18 82 L46 96 Z"
                  fill={isApexCyborg ? '#2B333E' : secondary}
                  stroke="#17212E"
                  strokeWidth="2.2"
                />
                <path
                  d="M92 76 L134 42 L122 82 L94 96 Z"
                  fill={isApexCyborg ? '#2B333E' : secondary}
                  stroke="#17212E"
                  strokeWidth="2.2"
                />
                <line x1="14" y1="54" x2="42" y2="82" stroke={glowColor} strokeWidth="3" />
                <line x1="126" y1="54" x2="98" y2="82" stroke={glowColor} strokeWidth="3" />
              </g>
            )}

          {/* Lv.3+ Glowing Halo / Cyber Ring */}
          {(cLvl >= 3 || mLvl >= 4) && (
            <circle
              cx="70"
              cy="44"
              r={cLvl >= 5 ? 39 : cLvl >= 4 ? 35 : 31}
              fill="none"
              stroke={glowColor}
              strokeWidth={cLvl >= 5 ? 3.2 : 2.1}
              strokeDasharray={styleTag === 'gypsy_mummy' ? '6 5' : styleTag === 'skeleton' ? '8 5' : undefined}
              opacity={cLvl >= 5 ? 0.85 : 0.65}
            />
          )}

          {/* Ground shadow & Legs */}
          {variant === 'full' && (
            <>
              <ellipse cx="70" cy="167" rx="34" ry="6.5" fill="rgba(23,33,46,0.18)" />
              {cLvl >= 2 && (styleTag === 'postmortem' || styleTag === 'postmortem_royal' || styleTag === 'modern_rig' || styleTag === 'street' || styleTag === 'zombie') && (
                <path
                  d="M48 112 L34 150 L54 146 L70 128 L86 146 L106 150 L92 112 Z"
                  fill={primary}
                  stroke="#17212E"
                  strokeWidth="2.2"
                />
              )}

              {styleTag === 'gypsy_dress' ? (
                <>
                  <rect x="57" y="132" width="10" height="27" rx="5" fill={skinFill} stroke="#17212E" strokeWidth="2" />
                  <rect x="73" y="132" width="10" height="27" rx="5" fill={skinFill} stroke="#17212E" strokeWidth="2" />
                </>
              ) : (
                <>
                  <rect
                    x="53"
                    y="114"
                    width="14"
                    height="44"
                    rx="6"
                    fill={styleTag === 'gypsy_mummy' ? primary : isCyberForm ? '#28313D' : '#222831'}
                    stroke="#17212E"
                    strokeWidth="2.2"
                  />
                  <rect
                    x="73"
                    y="114"
                    width="14"
                    height="44"
                    rx="6"
                    fill={styleTag === 'gypsy_mummy' ? primary : isCyberForm ? '#28313D' : '#222831'}
                    stroke="#17212E"
                    strokeWidth="2.2"
                  />
                  {styleTag === 'skeleton' && (
                    <g stroke="#E5DFD2" strokeWidth="3.2" strokeLinecap="round">
                      <line x1="60" y1="120" x2="60" y2="148" />
                      <line x1="80" y1="120" x2="80" y2="148" />
                    </g>
                  )}
                  {(isCyberForm || styleTag === 'human_mod') && (
                    <g fill={glowColor} stroke="#17212E" strokeWidth="1.4">
                      <circle cx="60" cy="134" r="3.8" />
                      <circle cx="80" cy="134" r="3.8" />
                    </g>
                  )}
                </>
              )}
              <path d="M47 158 Q58 151 69 158 L69 165 L47 165 Z" fill="#17212E" stroke="#17212E" strokeWidth="2" />
              <path d="M71 158 Q82 151 93 158 L93 165 L71 165 Z" fill="#17212E" stroke="#17212E" strokeWidth="2" />
            </>
          )}

          {/* Hair back layer */}
          {isFemale && (avatar.hairStyle === 'waves' || avatar.hairStyle === 'ponytail') && (
            <path
              d={
                avatar.hairStyle === 'ponytail'
                  ? 'M45 36 Q29 44 33 73 Q44 68 48 48 Z'
                  : 'M43 39 Q38 66 44 82 Q70 86 96 82 Q102 66 97 39 Z'
              }
              fill={avatar.hairColor}
              stroke="#17212E"
              strokeWidth="2.2"
            />
          )}
          {!isFemale && avatar.hairStyle === 'long' && (
            <path d="M45 38 Q39 58 43 74 L56 68 L52 44 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2" />
          )}

          {/* === TORSO / COSTUME === */}
          {styleTag === 'gypsy_dress' ? (
            <>
              <path
                d="M52 74 Q70 67 88 74 L82 101 L101 144 Q70 151 39 144 L58 101 Z"
                fill={primary}
                stroke="#17212E"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M49 124 Q70 132 91 124" fill="none" stroke={secondary} strokeWidth="6" />
              <path d="M58 101 L82 101" stroke={glowColor} strokeWidth="6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path
                d={
                  isFemale
                    ? 'M50 74 Q70 67 90 74 L85 118 L55 118 Z'
                    : 'M45 73 Q70 66 95 73 L91 120 L49 120 Z'
                }
                fill={primary}
                stroke="#17212E"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />

              {/* Skeleton Ribcage (shifts to Metal Robot Ribs at Lv.4-5) */}
              {styleTag === 'skeleton' && (
                <g>
                  <line x1="70" y1="74" x2="70" y2="112" stroke={isCyberForm ? '#BAC5D1' : '#E5DFD2'} strokeWidth="3.5" />
                  {[80, 89, 98, 107].map((yy) => (
                    <path
                      key={yy}
                      d={`M54 ${yy} Q70 ${yy + 5} 86 ${yy}`}
                      fill="none"
                      stroke={isCyberForm ? '#BAC5D1' : '#E5DFD2'}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  ))}
                  {cLvl >= 3 && <circle cx="70" cy="90" r="6" fill={glowColor} stroke="#17212E" strokeWidth="1.6" />}
                </g>
              )}

              {/* Bear Fur Chest Plate */}
              {styleTag === 'bear' && (
                <g>
                  <ellipse cx="70" cy="94" rx="16" ry="18" fill={isCyberForm ? '#6C7886' : '#855C46'} stroke="#17212E" strokeWidth="1.8" />
                  {cLvl >= 3 && (
                    <path d="M56 80 L84 80 L78 104 L62 104 Z" fill="none" stroke={glowColor} strokeWidth="2.4" />
                  )}
                </g>
              )}

              {/* Zombie Stitched + Cyber Core */}
              {styleTag === 'zombie' && (
                <g>
                  <path d="M52 75 L90 112" stroke="#17212E" strokeWidth="2.2" />
                  <path d="M62 84 L58 88 M72 94 L68 98 M82 104 L78 108" stroke={glowColor} strokeWidth="2.2" />
                  {cLvl >= 3 && (
                    <polygon points="70,79 81,90 70,103 59,90" fill="#1D2621" stroke={glowColor} strokeWidth="2.4" />
                  )}
                </g>
              )}

              {/* Angel Gold Chest Crest */}
              {styleTag === 'angel' && (
                <g>
                  <path d="M54 74 L70 98 L86 74" fill="none" stroke={glowColor} strokeWidth="3.5" strokeLinejoin="round" />
                  <polygon points="70,82 76,92 70,106 64,92" fill={glowColor} stroke="#17212E" strokeWidth="1.5" />
                </g>
              )}

              {/* Devil Armored Rib Harness */}
              {styleTag === 'devil' && (
                <g>
                  <polygon points="70,76 88,92 70,114 52,92" fill="#231215" stroke={glowColor} strokeWidth="2.4" />
                  <circle cx="70" cy="94" r="5" fill={glowColor} />
                </g>
              )}

              {/* Animal Ghost Spectral Core */}
              {styleTag === 'animal_ghost' && (
                <g>
                  <path d="M56 76 L70 110 L84 76" fill="none" stroke={glowColor} strokeWidth="2.8" />
                  <circle cx="70" cy="92" r="5.5" fill={glowColor} opacity="0.9" />
                </g>
              )}

              {/* Gypsy Mummy wraps */}
              {styleTag === 'gypsy_mummy' && (
                <g>
                  <path d="M47 80 L93 90 L91 98 L49 88 Z" fill="#EFE4CC" stroke="#8F7C63" strokeWidth="1.4" />
                  <path d="M93 80 L47 96 L49 104 L91 88 Z" fill="#EFE4CC" stroke="#8F7C63" strokeWidth="1.4" />
                </g>
              )}

              {/* Lv.3+ Universal Cyber Armor Chest Overlay */}
              {cLvl >= 3 && (
                <g>
                  <rect x="55" y="75" width="30" height="4" rx="1" fill={secondary} stroke="#17212E" strokeWidth="1.2" />
                  <circle cx="70" cy="88" r={isApexCyborg ? 6.5 : 4.5} fill={glowColor} stroke="#17212E" strokeWidth="1.5" />
                </g>
              )}

              {/* Lv.2+ Shoulder Armor Pauldrons */}
              {cLvl >= 2 && (
                <>
                  <path
                    d={cLvl >= 4 ? 'M32 82 L44 60 L58 72 L52 88 Z' : 'M40 80 Q46 66 56 74 L52 84 Z'}
                    fill={cLvl >= 4 ? secondary : accent}
                    stroke="#17212E"
                    strokeWidth="2"
                  />
                  <path
                    d={cLvl >= 4 ? 'M108 82 L96 60 L82 72 L88 88 Z' : 'M100 80 Q94 66 84 74 L88 84 Z'}
                    fill={cLvl >= 4 ? secondary : accent}
                    stroke="#17212E"
                    strokeWidth="2"
                  />
                </>
              )}
            </>
          )}

          {/* === ARMS + SHARP FINGER BLADE CLAWS (Lv.4-5 Cyborg Swordsman!) === */}
          <path
            d={`M${isFemale ? 51 : 47} 78 L34 105`}
            stroke={isCyberForm ? '#8A96A6' : primary}
            strokeWidth={isFemale ? 10 : 12}
            strokeLinecap="round"
          />
          <circle
            cx="33"
            cy="108"
            r={isCyberForm ? 7.5 : toolTag === 'gloves' ? 8 + tLvl * 0.8 : 5.8}
            fill={isCyberForm ? '#2B333E' : toolTag === 'gloves' ? '#B83630' : skinFill}
            stroke="#17212E"
            strokeWidth="2"
          />
          {/* Left Hand Razor Finger Blade Claws (at Lv.5 OR Bear/Zombie/Devil Lv.3+) */}
          {(isApexCyborg || (cLvl >= 3 && ['bear', 'zombie', 'devil', 'skeleton'].includes(styleTag))) && (
            <g stroke={glowColor} strokeWidth={isApexCyborg ? 2.6 : 2} strokeLinecap="round">
              <line x1="27" y1="108" x2="10" y2="104" />
              <line x1="28" y1="112" x2="9" y2="115" />
              <line x1="30" y1="115" x2="14" y2="126" />
            </g>
          )}

          {/* Right Arm */}
          <path
            d={`M${isFemale ? 89 : 93} 78 L${105 + punchOffset} ${104 + punchLift}`}
            stroke={isCyberForm ? '#8A96A6' : primary}
            strokeWidth={isFemale ? 10 : 12}
            strokeLinecap="round"
            style={{ transition: 'all 130ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          <circle
            cx={106 + punchOffset}
            cy={107 + punchLift}
            r={isCyberForm ? 8 : toolTag === 'gloves' ? 8.5 + tLvl * 0.8 : 6}
            fill={isCyberForm ? '#2B333E' : toolTag === 'gloves' ? '#B83630' : skinFill}
            stroke="#17212E"
            strokeWidth="2"
          />
          {/* Right Hand Razor Finger Blade Claws */}
          {(isApexCyborg || (cLvl >= 3 && ['bear', 'zombie', 'devil', 'skeleton'].includes(styleTag))) && (
            <g stroke={glowColor} strokeWidth={isApexCyborg ? 2.6 : 2} strokeLinecap="round">
              <line x1={112 + punchOffset} y1={105 + punchLift} x2={130 + punchOffset} y2={99 + punchLift} />
              <line x1={113 + punchOffset} y1={109 + punchLift} x2={132 + punchOffset} y2={111 + punchLift} />
              <line x1={111 + punchOffset} y1={113 + punchLift} x2={127 + punchOffset} y2={124 + punchLift} />
            </g>
          )}

          {/* === LV.4-5 HUMANOID CYBORG SWORDSMAN KATANA BLADE! === */}
          {variant === 'full' && cLvl >= 4 && (
            <g transform={`translate(${108 + punchOffset}, ${105 + punchLift}) rotate(${isApexCyborg ? -32 : -22})`}>
              {/* Hilt */}
              <rect x="-3" y="-6" width="6" height="24" rx="2" fill="#1E242C" stroke="#17212E" strokeWidth="1.5" />
              <rect x="-11" y="-9" width="22" height="5" rx="1" fill={glowColor} stroke="#17212E" strokeWidth="1.4" />
              {/* Long glowing metallic cyber sword */}
              <polygon
                points={`-4,-9 4,-9 2,${isApexCyborg ? -92 : -72} -3,${isApexCyborg ? -82 : -62}`}
                fill="#E2E8F0"
                stroke="#17212E"
                strokeWidth="1.8"
              />
              <line
                x1="0"
                y1="-10"
                x2="0"
                y2={isApexCyborg ? -84 : -64}
                stroke={glowColor}
                strokeWidth="2.4"
              />
            </g>
          )}

          {/* Additional Equipped Weapon Props (for Lv.1-3 or stacked alongside) */}
          {variant === 'full' && cLvl < 4 && toolTag === 'hammer' && (
            <g transform={`translate(${104 + punchOffset}, ${105 + punchLift}) rotate(-24)`}>
              <rect x="-3" y={-28 - tLvl * 3} width="6" height={34 + tLvl * 3} rx="2" fill="#4E5B69" stroke="#17212E" strokeWidth="1.8" />
              <rect x={-12 - tLvl * 1.5} y={-36 - tLvl * 3} width={24 + tLvl * 3} height="12" rx="2" fill="#C9821E" stroke="#17212E" strokeWidth="1.8" />
            </g>
          )}
          {variant === 'full' && cLvl < 4 && toolTag === 'scythe' && (
            <g transform={`translate(${104 + punchOffset}, ${98 + punchLift}) rotate(14)`}>
              <rect x="-3.5" y="-58" width="7" height="116" rx="3" fill="#252B34" stroke="#17212E" strokeWidth="1.8" />
              <path d="M0 -54 Q-36 -56 -42 -24 Q-18 -38 0 -36 Z" fill={tLvl >= 3 ? '#B83630' : '#CFD6DE'} stroke="#17212E" strokeWidth="2" />
            </g>
          )}
          {variant === 'full' && cLvl < 4 && toolTag === 'wrist_blade' && (
            <g transform={`translate(${105 + punchOffset}, ${105 + punchLift}) rotate(-10)`}>
              <polygon points={`0,-4 ${28 + tLvl * 7},2 0,8`} fill="#E6AF48" stroke="#17212E" strokeWidth="2" />
            </g>
          )}

          {/* === HEAD (Human Male / Female Silhouette preserved up to Lv.5!) === */}
          <rect x="63" y="59" width="14" height="15" rx="5" fill={skinFill} stroke="#17212E" strokeWidth="2" />
          <circle cx="47" cy="46" r="4.8" fill={skinFill} stroke="#17212E" strokeWidth="1.8" />
          <circle cx="93" cy="46" r="4.8" fill={skinFill} stroke="#17212E" strokeWidth="1.8" />
          <ellipse cx="70" cy="44" rx="22" ry="22" fill={skinFill} stroke="#17212E" strokeWidth="2.4" />

          {/* Cyborg Jaw Seam Plates at Lv.4-5 */}
          {cLvl >= 4 && (
            <g stroke="#17212E" strokeWidth="1.4" opacity="0.72">
              <path d="M49 48 L57 58" fill="none" />
              <path d="M91 48 L83 58" fill="none" />
              <line x1="48" y1="45" x2="54" y2="45" stroke={glowColor} strokeWidth="2" />
              <line x1="92" y1="45" x2="86" y2="45" stroke={glowColor} strokeWidth="2" />
            </g>
          )}

          {/* Theme Head Accessories: Horns, Bear Ears, Ghost Fox Ears, Halo */}
          {styleTag === 'angel' && (
            <ellipse
              cx="70"
              cy="12"
              rx={16 + cLvl}
              ry="4.5"
              fill="none"
              stroke={glowColor}
              strokeWidth={isCyberForm ? 3.2 : 2.6}
            />
          )}
          {styleTag === 'devil' && (
            <g>
              <path d="M52 29 L40 8 L60 22 Z" fill={isCyberForm ? '#8A94A3' : '#7D1E23'} stroke="#17212E" strokeWidth="2" />
              <path d="M88 29 L100 8 L80 22 Z" fill={isCyberForm ? '#8A94A3' : '#7D1E23'} stroke="#17212E" strokeWidth="2" />
            </g>
          )}
          {styleTag === 'bear' && (
            <g>
              <circle cx="51" cy="24" r="9.5" fill={isCyberForm ? '#6C7886' : '#5C3D2E'} stroke="#17212E" strokeWidth="2" />
              <circle cx="51" cy="24" r="4.5" fill={glowColor} opacity="0.85" />
              <circle cx="89" cy="24" r="9.5" fill={isCyberForm ? '#6C7886' : '#5C3D2E'} stroke="#17212E" strokeWidth="2" />
              <circle cx="89" cy="24" r="4.5" fill={glowColor} opacity="0.85" />
            </g>
          )}
          {styleTag === 'animal_ghost' && (
            <g>
              <polygon points="48,30 44,6 63,22" fill={isCyberForm ? '#486272' : '#B7DAE6'} stroke="#17212E" strokeWidth="2" />
              <polygon points="92,30 96,6 77,22" fill={isCyberForm ? '#486272' : '#B7DAE6'} stroke="#17212E" strokeWidth="2" />
            </g>
          )}
          {styleTag === 'skeleton' && cLvl >= 2 && (
            <path d="M54 54 L86 54" stroke="#17212E" strokeWidth="1.5" strokeDasharray="3 3" />
          )}

          {/* Eyes (glowing at Lv.4-5 Cyborg Swordsman!) */}
          <circle cx="61" cy="45" r="3.2" fill={isApexCyborg ? glowColor : avatar.eyeColor} />
          <circle cx="79" cy="45" r="3.2" fill={isApexCyborg ? glowColor : avatar.eyeColor} />
          <circle cx="62" cy="44" r="1.1" fill="#FFFFFF" />
          <circle cx="80" cy="44" r="1.1" fill="#FFFFFF" />
          <path d="M54 38.5 Q61 36 66 39" stroke={avatar.hairColor} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M74 39 Q79 36 86 38.5" stroke={avatar.hairColor} strokeWidth="2.4" strokeLinecap="round" fill="none" />

          {/* Mouth + FIERCE BITING FANGS (Zombie, Devil, Bear, Skeleton & ANY Lv.5 Cyborg!) */}
          {isApexCyborg || ['zombie', 'devil', 'bear'].includes(styleTag) && cLvl >= 2 ? (
            <g>
              <path d="M60 54 Q70 59.5 80 54" fill="#2A1215" stroke="#17212E" strokeWidth="1.8" />
              {/* Sharp upper fangs */}
              <polygon points="62,54.5 64.5,60 66.5,55" fill="#FFFFFF" />
              <polygon points="73.5,55 75.5,60 78,54.5" fill="#FFFFFF" />
              {isApexCyborg && (
                <>
                  <polygon points="67,55 68.5,58.5 70,55" fill="#FFFFFF" />
                  <polygon points="70,55 71.5,58.5 73,55" fill="#FFFFFF" />
                </>
              )}
            </g>
          ) : (
            <path
              d={pose === 'hurt' ? 'M64 56 Q70 52 76 56' : pose === 'punch' ? 'M64 55 L76 54' : 'M63 54 Q70 59.5 77 54'}
              stroke="#6B3C2B"
              strokeWidth="2.1"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Hair Front */}
          {!isFemale && avatar.hairStyle === 'crop' && (
            <path d="M47 41 C46 18 94 18 93 41 C84 29 58 29 47 41 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
          )}
          {!isFemale && avatar.hairStyle === 'quiff' && (
            <path d="M47 41 C46 21 63 11 91 20 C97 26 95 36 92 41 C82 28 58 30 47 41 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
          )}
          {!isFemale && avatar.hairStyle === 'dread' && (
            <path d="M46 39 C47 17 93 17 94 39 C88 28 82 32 76 27 C70 33 63 27 56 32 C51 28 49 34 46 39 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
          )}
          {!isFemale && avatar.hairStyle === 'long' && (
            <path d="M47 40 C48 16 92 16 93 40 C83 28 57 28 47 40 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
          )}
          {isFemale && avatar.hairStyle === 'bob' && (
            <path d="M45 45 C43 16 97 16 95 45 L93 60 L87 56 L88 38 C78 27 60 28 52 38 L53 56 L47 60 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
          )}
          {isFemale && avatar.hairStyle === 'ponytail' && (
            <path d="M47 41 C47 17 93 17 93 41 C81 28 58 28 47 41 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
          )}
          {isFemale && avatar.hairStyle === 'waves' && (
            <path d="M46 42 C46 16 94 16 94 42 C82 29 58 29 46 42 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
          )}
          {isFemale && avatar.hairStyle === 'bun' && (
            <>
              <circle cx="70" cy="18" r="10.5" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
              <path d="M47 41 C48 19 92 19 93 41 C82 29 58 29 47 41 Z" fill={avatar.hairColor} stroke="#17212E" strokeWidth="2.2" />
            </>
          )}

          {/* Extra Modifications Overlay */}
          {modTag === 'mummy_face' && (
            <path d="M49 51 Q70 59 91 51 L89 61 Q70 67 51 61 Z" fill="#EFE4CC" stroke="#8F7C63" strokeWidth="1.6" />
          )}
          {modTag === 'postmortem_mask' && (
            <g>
              <path d="M70 26 Q91 28 92 48 Q88 62 70 64 Z" fill="#E6DFD3" opacity="0.88" stroke="#1D1C22" strokeWidth="1.8" />
              {mLvl >= 3 && <circle cx="79" cy="45" r="3.8" fill="#B83630" />}
            </g>
          )}
          {modTag === 'optic_mod' && (
            <path d="M48 40 L92 40 L89 49 L51 49 Z" fill="#1C3E63" opacity="0.86" stroke="#E6AF48" strokeWidth="2" />
          )}
          {modTag === 'halo_crest' && (
            <path d="M47 34 Q55 18 70 22 Q85 18 93 34" fill="none" stroke="#D6992A" strokeWidth="3" strokeLinecap="round" />
          )}
        </g>
      </g>
    </svg>
  );
}
