// src/model/mihoyo/battle.ts
function battlePeriod(records, previous) {
	return records?.[previous ? 1 : 0];
}
function abyssFloor(text) {
	const floor = text.match(/(9|1[012]|九|十[一二]?)层$/)?.[1];
	return floor ? Number(floor) || 9 + [
		"九",
		"十",
		"十一",
		"十二"
	].indexOf(floor) : void 0;
}
function battleQuery(text) {
	return {
		previous: /上期|往期/.test(text),
		mode: /单人|单挑/.test(text) ? "single" : /组队|多人|合作/.test(text) ? "mp" : "best"
	};
}

export { abyssFloor, battlePeriod, battleQuery };