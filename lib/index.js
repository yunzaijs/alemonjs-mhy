import { archiveDue } from "./model/mihoyo/monthlyArchive.js";
import { remindersDue } from "./model/mihoyo/subscriptions.js";
import { GAME_ICONS, SR_ICONS, UI_ICONS } from "./assets/img/index.js";
import { mhyExpose } from "./expose/index.js";
import router_default from "./response/router.js";
import { RecordFrame } from "./img/views/RecordFrame.js";
import { characterEntry } from "./model/mihoyo/artworkIndex.js";
import { prepareIcons } from "./model/mihoyo/artwork.js";
import { sendCard, sendPreview } from "./response/mihoyo/cardReply.js";
import { queryPlanet } from "./model/mihoyo/planet.js";
import { resolveGame } from "./model/mw.js";
import { resolveMihoyoRegion } from "./model/mihoyo/region.js";
import { addUserUid, bindUserCookie, deleteUserCookie, getUserCookie, getUserMainUid, getUserUids, removeUserUid } from "./model/mihoyo/account.js";
import { bindStoken, buildStokenCookie, deleteUserStoken, getUserStoken, saveUserStoken } from "./model/mihoyo/stoken.js";
import { performBbsSign, performGameSign, resolveSignGameKey } from "./model/mihoyo/sign.js";
import { queryMihoyoApi } from "./model/mihoyo/query.js";
import { getGsGrowthInventory } from "./model/mihoyo/growthInventory.js";
import { fetchGameRoles, fetchUserFullInfo, mysApiFetch } from "./model/mihoyo/mysApi.js";
import { materials } from "./model/mihoyo/companion.js";
import { refreshOwnCharacters } from "./model/mihoyo/ownCharacters.js";
import { pokeChoice } from "./model/mihoyo/preferences.js";
import { queryBlueprint } from "./model/mihoyo/blueprint.js";
import { materials_exports } from "./model/materials/materials.js";
import materials_default from "./response/mihoyo/materials.js";

// src/index.ts
const mihoyoGuideIcons = Object.freeze({
	gs: GAME_ICONS.gs,
	sr: GAME_ICONS.sr,
	hyg: GAME_ICONS.hyg,
	role: UI_ICONS.role,
	jade: SR_ICONS.jade,
	abyss: UI_ICONS.abyss,
	profile: UI_ICONS.stats,
	wiki: UI_ICONS.guide,
	community: UI_ICONS.team,
	settings: UI_ICONS.help
});
let timer;
let polling = false;
async function poll() {
	if (polling) return;
	polling = true;
	try {
		await Promise.allSettled([archiveDue(), remindersDue()]);
	} finally {
		polling = false;
	}
}
var src_default = defineChildren({
	register() {
		return {
			responseRouter: router_default,
			expose: mhyExpose
		};
	},
	onDispose() {
		clearInterval(timer);
		timer = void 0;
	},
	onCreated() {
		timer ??= setInterval(() => void poll(), 6e4).unref();
		logger.info("Mihoyo API Server Done");
	}
});

export { RecordFrame as MihoyoRecordFrame, addUserUid, bindStoken, bindUserCookie, buildStokenCookie, src_default as default, deleteUserCookie, deleteUserStoken, fetchGameRoles, fetchUserFullInfo, materials as genshinMaterialSchedule, getGsGrowthInventory, getUserCookie, getUserMainUid, getUserStoken, getUserUids, materials_default as handleMihoyoMaterials, mhyExpose, characterEntry as mihoyoCharacterEntry, mihoyoGuideIcons, materials_exports as mihoyoMaterials, mysApiFetch, performBbsSign, performGameSign, pokeChoice, prepareIcons as prepareMihoyoIcons, queryBlueprint, queryMihoyoApi, queryPlanet, refreshOwnCharacters, removeUserUid, resolveGame, resolveMihoyoRegion, resolveSignGameKey, saveUserStoken, sendCard as sendMihoyoCard, sendPreview as sendMihoyoPreview };