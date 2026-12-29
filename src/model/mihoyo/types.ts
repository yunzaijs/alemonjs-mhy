export type MihoyoGame = 'gs' | 'sr' | 'zzz';

export type RecordGame = MihoyoGame | 'bh3';
export type AccountGame = RecordGame | 'bh2' | 'hyg' | 'nxx';
export type AccountUids = Record<MihoyoGame, string[]> & { nxx?: string[]; hyg?: string[]; bh2?: string[]; bh3?: string[] };

export type MihoyoRegionType = 'cn' | 'global';

export interface MihoyoRegionProfile {
  game: RecordGame;
  server: string;
  type: MihoyoRegionType;
}

export interface MihoyoApiRequest {
  api: string;
  game: RecordGame;
  uid: string;
  query?: Record<string, string | number | boolean>;
  body?: Record<string, unknown>;
}

export interface MihoyoApiEndpoint {
  host: string;
  path: string;
  method: 'GET' | 'POST';
  /** POST 时自动将 role_id/server 注入 body */
  includeRoleId?: boolean;
}

export interface MihoyoApiUrlResult {
  url: string;
  method: 'GET' | 'POST';
  /** URL query string（不含 ?），用于 DS 签名 */
  query: string;
  /** POST 端点自动注入的 body 字段 */
  defaultBody: Record<string, unknown>;
}

interface Bh3Challenge {
  is_open?: boolean;
  schedule_end?: number | string;
  cur_reward?: number;
  max_reward?: number;
  cur_sss_reward?: number;
  max_sss_reward?: number;
  group_level?: number;
  challenge_score?: number;
}
interface Bh3Member {
  icon?: string;
  avatar_icon?: string;
  star?: number;
  rarity?: number;
  name?: string;
  level?: number;
}
export interface Bh3Record {
  role?: { nickname?: string; level?: number; region?: string };
  preference?: { comprehensive_rating?: string; comprehensive_score?: number };
  stats?: {
    active_day_number?: number;
    achievement_number?: number;
    suit_number?: number;
    armor_number?: number;
    sss_armor_number?: number;
    elf_number?: number;
    weapon_number?: number;
    five_star_weapon_number?: number;
    stigmata_number?: number;
    five_star_stigmata_number?: number;
    abyss_score?: number;
    abyss_floor?: number;
    new_abyss?: { level?: number | string; cup_number?: number };
    battle_field_score?: number;
    battle_field_ranking_percentage?: number;
    god_war_max_challenge_score?: number;
    god_war_max_punish_level?: number;
  };
  greedy_endless?: Bh3Challenge;
  ultra_endless?: Bh3Challenge;
  battle_field?: Bh3Challenge;
  god_war?: Bh3Challenge;
  current_stamina?: number;
  max_stamina?: number;
  stamina_recover_time?: string | number;
  current_train_score?: number;
  max_train_score?: number;
  characters?: { character?: { avatar?: Bh3Member; weapon?: Bh3Member; elf?: Bh3Member; stigmatas?: Bh3Member[] } }[];
  records?: {
    elf?: Bh3Member;
    level?: number;
    settle_time_second?: string | number;
    main_avatar?: Bh3Member;
    support_avatars?: Bh3Member[];
    punish_level?: number;
    score?: number;
  }[];
  reports?: {
    updated_time_second?: string | number;
    level?: number | string;
    ranking_percentage?: number;
    elf?: Bh3Member;
    boss?: Bh3Member;
    lineup?: Bh3Member[];
    score?: number;
    rank?: number;
    battle_infos?: { elf?: Bh3Member; lineup?: Bh3Member[]; boss?: Bh3Member; score?: number }[];
  }[];
}
export interface GuideIndex {
  schema_version: number;
  generated_at?: string;
  keywords: Record<string, string[]>;
  resources: Record<string, { image: string; last_updated?: string }>;
}

export interface Bh3Armor {
  id: number;
  name: string;
  aliases: string[];
  character: string;
  attribute: string;
  element: string;
  weaponType: string;
  role: string;
  rarity: string;
  icon: string;
  portrait: string;
  background: string;
  baseAttack: number;
  life: number;
  defense: number;
  hexagon: Record<string, number>;
}
export interface Bh3WikiItem {
  id: number;
  title: string;
  summary?: string;
  channels?: { name?: string; parent?: { name?: string } }[];
  contents?: { text?: string }[];
}
export interface Bh3Archive {
  title: string;
  lines: string[];
  ids?: number[];
  choices?: string[];
  armor?: Bh3Armor;
  page?: number;
  pages?: number;
}
