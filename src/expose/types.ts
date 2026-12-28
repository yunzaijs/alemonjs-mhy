import type { MihoyoGame } from '../model/mihoyo/types';

export interface GameInput {
  game: MihoyoGame;
}

export interface UidInput extends GameInput {
  uid: string;
}

export interface QueryInput extends GameInput {
  scheduleType?: number;
  month?: number;
}

export type { CookieCheck } from '../model/mihoyo/account';

export interface BirthdayClaim {
  name: string;
  imageUrl: string;
  result: string;
}
