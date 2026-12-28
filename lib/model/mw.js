import { gameCommand, gameNames } from "../constants/mihoyo.js";

// src/model/mw.ts
const bh3 = new RegExp("^" + gameNames.bh3, "i");
const sr = new RegExp("^" + gameNames.sr + "$", "i");
const zzz = new RegExp("^" + gameNames.zzz + "$", "i");
const resolveGame = (text) => {
	const name = gameCommand.exec(text)?.[1] ?? text;
	return bh3.test(name) ? "bh3" : sr.test(name) ? "sr" : zzz.test(name) ? "zzz" : "gs";
};

export { resolveGame };