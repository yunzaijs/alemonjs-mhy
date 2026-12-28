import type { MihoyoGame, RecordGame } from '../model/mihoyo/types';

export interface GameInput {
  game: MihoyoGame;
}

export interface UidInput {
  game: RecordGame;
  uid: string;
}

export interface QueryInput {
  game: RecordGame;
  scheduleType?: number;
  month?: number;
}

export type { CookieCheck } from '../model/mihoyo/account';

export interface BirthdayClaim {
  name: string;
  imageUrl: string;
  result: string;
}
