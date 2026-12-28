import { gameCommand, gameNames } from "../constants/mihoyo.js";

// src/model/mw.ts
const sr = new RegExp("^" + gameNames.sr + "$", "i");
const zzz = new RegExp("^" + gameNames.zzz + "$", "i");
const resolveGame = (text) => {
	const name = gameCommand.exec(text)?.[1] ?? text;
	return sr.test(name) ? "sr" : zzz.test(name) ? "zzz" : "gs";
};

export { resolveGame };