import { officialArtwork } from "../../model/mihoyo/artworkIndex.js";
import { validImage } from "../../model/mihoyo/artwork.js";
import { GameScene } from "./GameScene.js";
import HTML from "./HTML.js";
import { BG_IMAGES, CHARACTER_ICONS, GAME_ICONS, UI_ICONS } from "../../assets/img/index.js";
import { formatDate } from "./shared.js";
import { emptyArt } from "../../assets/img/stickers.js";
import React from "react";

// src/img/views/RecordFrame.tsx
const EmptyArt = React.createContext(void 0);
const themes = {
	mhy: [
		UI_ICONS.miyoushe,
		"米游社",
		"米游社"
	],
	nxx: [
		GAME_ICONS.nxx,
		"未定事件簿",
		"未定"
	],
	hyg: [
		GAME_ICONS.hyg,
		"星布谷地",
		"星布"
	],
	bh2: [
		GAME_ICONS.bh2,
		"崩坏学园2",
		"崩坏2"
	],
	bh3: [
		GAME_ICONS.bh3,
		"崩坏3",
		"崩三"
	],
	hna: [
		GAME_ICONS.hna,
		"崩坏：因缘精灵",
		"因缘精灵"
	],
	gs: [
		CHARACTER_ICONS.paimon,
		"原神",
		"原神"
	],
	sr: [
		CHARACTER_ICONS.march7,
		"崩坏：星穹铁道",
		"星铁"
	],
	zzz: [
		CHARACTER_ICONS.zzz,
		"绝区零",
		"绝区零"
	]
};
const styles = `
.rec{--ink:#384359;--muted:#776d62;--accent:#865f3b;--fill:#c39b60;--line:#dfd4c1;--paper:#fff;--tile:#f5f0e8;--radius:15px;--on:#efe3cb;overflow:hidden;text-align:left;color:var(--ink);background:#18253a;font-size:22px;line-height:1.38}
.rec.nxx{background:repeating-linear-gradient(115deg,transparent 0 72px,#f8e5b912 73px 74px),radial-gradient(ellipse at 82% 15%,#897171,#354465 45%,#202d48);--accent:#805441;--tile:#f8f3ef;--line:#e2d3c7;--fill:#b18a6c;--muted:#756668;--radius:7px}
.rec.hyg{background:radial-gradient(circle at 84% 6%,#ffdf96 0 55px,transparent 56px),linear-gradient(145deg,#287e82,#8fdac0);--accent:#22776d;--tile:#f0faf3;--line:#dbeee3;--fill:#54ba97}
.rec.bh2{background:linear-gradient(125deg,#39397d,#ad5389);--accent:#693e88;--tile:#f7f1ff;--line:#e4daf3;--fill:#b77eda;--muted:#70637c}
.rec.mhy,.rec.bh3{background:linear-gradient(130deg,#15528c,#309ed6);--accent:#146da3;--tile:#eff7fd;--line:#cee4f1;--fill:#48aeed;--muted:#536a81}
.rec.sr{--ink:#202023;--accent:#875d26;--fill:#ffb94f;--line:#d7d6d4;--muted:#656363;--tile:#f0f0f0;--radius:5px;background:#181314}
.rec.zzz{--ink:white;--muted:#c1c1c1;--accent:#ffdf00;--fill:#ffdf00;--line:#484848;--paper:#1e1f20;--tile:#323334;--on:#ffdf00;background:radial-gradient(#ffffff11 1px,transparent 1.6px) 0 0/6px 6px,#101010}
.rec *{box-sizing:border-box;min-width:0}
.rec header{position:relative;overflow:hidden;color:white;padding:24px 30px 51px;isolation:isolate}
.rec .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 34%;z-index:-2}
.gs header:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0f1a32c9,transparent 94%),linear-gradient(transparent 30%,#121826c9);z-index:-1}
.sr header{background:radial-gradient(ellipse at 80% 50%,#90603666,transparent 53%),linear-gradient(145deg,#0c0c0e,#291d17)}
.rec .cosmos{position:absolute;inset:0;z-index:-1}
.rec .planet{position:absolute;right:83px;top:23px;width:178px;height:178px;border-radius:50%;background:radial-gradient(circle at 15% 82%,#100b11 4%,#240f1199 49%,#ffdf77aa 80%,#fffad4),linear-gradient(18deg,#331f20 18%,#ae7641 26%,#5c3232 33%,#39202c 42%,#9c6851 45%,#6f4b42 50%,#ffd88a 81%);box-shadow:0 -6px 32px #ffc65588}
.rec .planet:before{position:absolute;content:'';inset:-11px;border:1px solid #ffde8799;border-radius:50%;box-shadow:0 0 0 5px #ffd66c18,0 0 0 12px #ffbd4612}
.rec .planet:after{content:'';position:absolute;inset:46px -102px;transform:rotate(17deg);border-radius:50%;border:13px solid #c39d59;border-top-color:transparent;box-shadow:0 4px 0 -2px #35291b,0 7px 0 -3px #d3ae71,0 13px 0 -6px #634522,0 17px 0 -8px #ecc375;mask-image:linear-gradient(transparent 8%,black 52%)}
.zzz header:before{content:'NEW ERIDU';position:absolute;right:-23px;top:-26px;color:#ffffff14;transform:rotate(-9deg);font:1000 99px/1 Arial;z-index:-1}
.rec .brand,.rec .identity{display:flex;gap:12px;align-items:center;position:relative}
.rec .brand{font-weight:700;font-size:24px;text-shadow:0 1px 5px #0007}
.rec .brand img{width:39px;height:39px;border-radius:10px;object-fit:cover;background:#faf1dc}
.rec .identity{margin-top:21px;gap:18px}
.rec h1{font-size:39px;line-height:1.32;font-weight:900;margin:0;text-shadow:0 2px 8px #0006}
.rec h1{display:flex;align-items:center;gap:16px;max-width:526px}
.rec h1 b{background:#b6966e;color:white;padding:2px 10px;font-size:21px;border-radius:8px;white-space:nowrap;text-shadow:none}
.sr h1 b{background:#efac55}
.zzz h1 b{background:#ffe100;color:#080808}
.rec .sub{font-size:20px;color:#ffffffd4;letter-spacing:1px;margin-top:4px}
.rec .identity>img{width:81px;height:81px;border-radius:50%;object-fit:cover;background:#e3cfac;border:3px solid #fbf6ee}
.zzz .identity{border:11px solid #444;border-radius:24px 24px 41px 41px;padding:17px 24px;background:linear-gradient(171deg,#303233 38%,#161617 41%);box-shadow:inset 0 0 0 5px #080808,0 4px 0 #000}
.rec main{position:relative;margin-top:-25px;padding:28px 30px 10px;background:var(--paper);border-radius:27px 27px 0 0}
.zzz main{box-shadow:0 -4px 0 #070707,inset 0 4px #393939}
.rec h2{display:flex;align-items:center;gap:10px;color:#202124;font-size:28px;font-weight:850;margin:26px 0 16px}
.rec h2:first-child{margin-top:0}
.rec h2:before{content:'✦';color:var(--fill);font-size:31px}
.zzz h2{color:white;transform:skew(-7deg)}
.zzz h2:before{content:'';width:25px;height:26px;background:repeating-linear-gradient(-60deg,#aaa 0 6px,transparent 6px 9px)}
.rec .box{position:relative;background:var(--tile);border:1px solid var(--line);border-radius:var(--radius);padding:19px;overflow:hidden}
.gs .box{outline:1px solid #d6c4a77a;outline-offset:-7px;background:radial-gradient(circle at top left,transparent 16px,#ddcdb3 17px,transparent 18px),radial-gradient(circle at bottom right,transparent 16px,#ddcdb3 17px,transparent 18px),var(--tile)}
.sr .box{outline:1px dashed #0002;outline-offset:-7px;background:radial-gradient(circle at 100% 0,transparent 112px,#0001 113px,transparent 114px),var(--tile);box-shadow:4px 3px #938c80}
.sr main>.box:before{content:'';position:absolute;right:-10px;top:11px;width:64px;height:11px;transform:rotate(45deg);background:#cbb58c}
.zzz .box{border:3px solid #0e0f10;box-shadow:inset 0 2px #ffffff20;background:linear-gradient(122deg,#ffffff09 22%,transparent 22%),var(--tile)}
.zzz.hasStats .identity{z-index:1;margin-bottom:9px;border-bottom-width:16px}
.rec .overview{margin-top:20px}
.rec .overview .box{background:#0b0c10df;outline:none;box-shadow:none;border:0;border-radius:16px;padding:19px 10px;--line:#ffffff38;--accent:white;--muted:#cbcbce}
.rec.zzz .overview{margin:0 18px -26px;padding:20px 22px 43px;background:repeating-linear-gradient(#00000005 0 1px,transparent 1px 4px),linear-gradient(#ffea11,#ffd900);border-top:9px solid black;box-shadow:0 -8px 0 17px #383838,0 -8px 0 20px #121212,inset 0 8px 8px #0002}
.zzz .overview .box{--accent:#ffdf00;--muted:#ffdf00;background:#090909}
.rec .region{padding:20px;color:white;border-radius:10px;position:relative;isolation:isolate;overflow:hidden;--line:#11264566;--fill:#fff;--accent:white;--muted:white;box-shadow:inset 0 0 0 5px #ffffff22}
.rec .region:before{position:absolute;content:'';inset:0;background:url('${BG_IMAGES.bgGs}') center 64%/cover;opacity:.24;mix-blend-mode:luminosity;z-index:-1}
.rec .region:after{position:absolute;content:'';inset:7px;border:1px solid #fff4;border-radius:12px 3px;z-index:-1}
.rec .region:nth-child(3n+1){background-color:#237d91!important}
.rec .region:nth-child(3n+2){background-color:#906344!important}
.rec .region:nth-child(3n){background-color:#544c93!important}
.rec .battle{--ink:#fff;--muted:#e2dced;--tile:#ffffff13;--accent:#ffe3ae;--line:#ffffff33;color:white;padding:26px;border-radius:12px 64px 12px 12px;background:radial-gradient(ellipse at top right,#8a527c66,transparent 52%),linear-gradient(142deg,#382044,#16162f)}
.rec .battle h2{color:white}
.rec .battle .box{outline:none;box-shadow:none;background:#ffffff10}
.rec .calendar{padding:35px 15px 15px;background:var(--tile);border:1px solid var(--line);border-radius:14px;position:relative;margin-top:15px}
.rec .calendar:before{content:'';position:absolute;top:-12px;left:6%;width:88%;height:35px;background:repeating-linear-gradient(90deg,#666 0,#ddd 4px,#eee 9px,#666 13px,transparent 14px 98px);filter:drop-shadow(1px 3px 1px #0006)}
.rec .calendar .item{padding:14px;background:var(--paper);border-left:5px solid var(--fill);margin:6px 0}
.rec .grid{display:grid;gap:12px}
.rec .row{display:flex;align-items:center;gap:14px}
.rec .split{display:flex;align-items:center;justify-content:space-between;gap:10px}
.rec .muted,.rec small{color:var(--muted);font-size:19px}
.rec .accent{color:var(--accent)}
.rec .big{font-size:52px;font-weight:800;line-height:1.22}

.rec .note{display:flex;align-items:center;gap:26px;padding:23px}
.gs .note{background:radial-gradient(circle at 76% 0,transparent 84px,#b69e7710 85px 94px,transparent 95px 106px,#b69e7710 107px 110px,transparent 111px),var(--tile)}
.gs .note .item{padding:13px 0}
.gs .note .item b.accent{font-size:24px}
.sr .note .item b:first-child{font-weight:500}
.gs .resource{text-align:center;padding:24px 10px;background:#ece4d6;border-radius:10px;width:216px}
.gs .charge img{display:block;margin:0 auto 12px;background:#fffaf6;border:4px double #dfd3c1;border-radius:50%;width:107px;height:107px;padding:10px}
.sr .resource{border-right:1px dashed #bbb;padding-right:17px;width:290px}
.sr .charge{display:flex;gap:14px;align-items:center}
.sr .charge+.charge{margin-top:22px}
.sr .charge+.charge img{background:radial-gradient(circle at 40% 35%,#65ccda,#286c8a);padding:8px;border-radius:50%;border:3px double white;margin:0 6px}
.sr .charge small{color:#a25309}
.sr .charge .accent{color:#111}
.sr .note:after{content:'';position:absolute;left:12px;bottom:10px;background:repeating-linear-gradient(90deg,#8887 0 3px,transparent 3px 5px,#8887 5px 6px,transparent 6px 9px);width:65px;height:10px}
.sr .note{mask:radial-gradient(circle 10px at 0 50%,transparent 96%,black),radial-gradient(circle 10px at 100% 50%,transparent 96%,black);mask-composite:intersect}
.rec .income{border:1px solid var(--line);border-radius:35px;background:var(--paper);padding:0 24px 0 0;margin-top:8px}
.rec .income strong{font-size:34px;margin-left:auto;background:linear-gradient(transparent 70%,#dbba7a 70% 88%,transparent 88%)}
.sr .invoice{background:#fafafa;border:12px solid #eee;box-shadow:5px -4px #dedede;outline:none}
.rec .tear{position:relative;border-top:2px dashed #c49e17;margin:21px -22px 10px}
.rec .tear:before,.rec .tear:after{content:'';position:absolute;border-radius:50%;background:#222;width:18px;height:18px;top:-10px}
.rec .tear:before{left:-9px}
.rec .tear:after{right:-9px}
.rec .battery{color:#111;padding:8px 14px}
.rec .agent{text-align:center;border-radius:12px;overflow:hidden;background:#080808;border:3px solid #414141;position:relative;padding-bottom:6px;--portrait:#292929}
.rec .agent .portrait{margin:auto}
.rec .agent .rank{position:absolute;top:0;left:0;background:black;font-size:32px;font-weight:950;padding:0 9px;border-radius:0 0 12px}
.rec .agent small{font-size:17px}
.rec .faces{display:flex;gap:5px;align-items:center;padding:5px 0 22px 6px}
.rec .faces .portrait{border-radius:50%;overflow:hidden;--portrait:#e6dcc9;background:var(--portrait)}
.rec .faces .portrait:first-child{outline:3px solid #bc9061;outline-offset:2px;margin-right:5px}
.sr .faces .portrait:first-child{outline:3px dotted #999}
.rec .focusRole{padding:21px 24px}
.rec .focusRole .tag{background:#ffffffba;color:var(--accent)}
.sr .focusRole .tag{background:#e3d5bb;color:#222;border-radius:0}
.rec .equipment{margin:13px 0 0;padding:8px 0;border-top:1px solid var(--line);color:var(--accent)}
.rec .equipment .portrait{--portrait:#b8854e;border-radius:10px;overflow:hidden}
.rec .listSheet{display:grid;grid-template-columns:1fr 1fr;column-gap:22px;margin-top:13px}
.rec .listSheet>div{display:flex;align-items:center;gap:8px;border-top:1px solid var(--line);padding:12px 0;font-size:18px;white-space:nowrap}
.rec .listSheet b{flex:1;font-size:19px;white-space:normal;overflow-wrap:anywhere}
.rec .listSheet small{font-size:16px}
.rec .listSheet span{color:var(--accent)}
.rec .unit .portrait img{transform:scale(1.13);transform-origin:50% 20%}
.rec .unit .rank{font:1000 35px/1 Arial;padding:3px 7px 5px;letter-spacing:-1px}
.rec .cinema{position:absolute;top:5px;right:4px;font-size:16px;padding:1px 6px;border-radius:6px;background:#111c}
.rec .unitName{display:flex;gap:5px;align-items:center;justify-content:space-between;background:black;position:relative;padding:7px 8px 0;font-size:19px}
.rec .unitName small{white-space:nowrap}
.rec .invoice .item{padding:10px 18px;border-radius:27px;background:var(--paper);margin-top:10px;border:1px solid var(--line)}
.rec .invoice .item b{background:linear-gradient(transparent 74%,#d1aa615c 74%)}

.rec .metric{text-align:center;flex:1;padding:0 5px}
.rec .metric+.metric{border-left:1px solid var(--line)}
.rec .metric strong{display:block;font-size:29px;color:var(--accent);overflow-wrap:anywhere}
.rec .meter{height:12px;background:var(--line);border-radius:9px;overflow:hidden;margin:10px 0 3px}
.rec .meter div{height:100%;background:var(--fill);border-radius:inherit}
.rec.zzz .meter{border-radius:0;transform:skew(-12deg);mask-image:repeating-linear-gradient(90deg,black 0 22px,transparent 22px 26px)}
.rec .item{padding:14px 0}
.rec .item+.item{border-top:1px solid var(--line)}
.rec .tag{font-size:19px;padding:3px 10px;border-radius:8px;background:var(--on);color:#302938;white-space:nowrap;font-weight:bold}
.rec .cut{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.rec footer{display:flex;justify-content:space-between;align-items:center;padding:18px 30px 21px;font-size:18px;color:var(--muted);background:var(--paper)}
.rec footer b{color:var(--accent)}
.rec.hna{background:#47489b;--accent:#5246a3;--fill:#7182e8;--tile:#f1f3ff;--line:#dfe3fa;--muted:#555d84}
.rec.bh3{--ink:#123b62;--on:#c9edff;--fill:#008bd2;--tile:#ecf7ff;--radius:5px}
.rec.bh2{--on:#efe2ff;--ink:#3c285b}
.rec.hyg{--on:#d6f2da;--ink:#234941;--radius:22px}
.rec:is(.hyg,.nxx,.hna,.bh3,.bh2) header{min-height:196px}
.rec:is(.hyg,.nxx,.hna,.bh3,.bh2) h1{max-width:470px}
.rec:is(.hyg,.nxx,.hna,.bh3,.bh2) .sub{max-width:465px;overflow-wrap:anywhere}
.rec.bh3 h2:before{content:'';width:9px;height:25px;background:#ffa82e;transform:skew(-14deg);box-shadow:6px 0 #21bfff}
.rec.bh3 h2{gap:17px;font-style:italic}
.rec.bh3 .box{border-left:5px solid #36ade8}
.rec.bh2 h2:before{content:'★';color:#fa70a1}
.rec.bh2 .box{box-shadow:0 4px #d5c3ed;border:2px solid #ddccfa}
.rec.hyg h2:before{content:'✿';color:#e3913f}
.rec.hyg .box{border:2px solid #d2eddd}
.rec .guideEntry{display:flex;gap:8px;flex-direction:column;justify-content:center;align-items:flex-start;padding:14px 17px;overflow-wrap:anywhere}
.rec .guideEntry b{color:var(--accent);font-size:22px}
.rec .guideEntry small{font-size:20px}
.rec.bh3 .guideEntry{padding:12px 15px;gap:4px}

`;
const portraitScript = `
document.querySelectorAll('img[data-optional-image]').forEach(image => {
  function finish() {
    clearTimeout(timer);
    image.onload = image.onerror = null;
    if (!image.complete || !image.naturalWidth) {
      image.removeAttribute('src');
      image.remove();
    }
  }
  const timer = setTimeout(finish, 3500);
  image.onload = image.onerror = finish;
  if (image.complete) finish();
});
`;
function RecordFrame({ game, title, uid, caption, overview, portrait, level, server, guide = false, children }) {
	const illustrated = game === "hyg" || game === "bh3" || game === "bh2" || game === "hna" || game === "nxx";
	const [logo, brand, prefix] = themes[game];
	return /* @__PURE__ */ React.createElement(HTML, { style: {
		width: "760px",
		margin: 0
	} }, /* @__PURE__ */ React.createElement("style", { dangerouslySetInnerHTML: { __html: styles } }), /* @__PURE__ */ React.createElement("div", { className: "rec " + game + (overview ? " hasStats" : "") }, /* @__PURE__ */ React.createElement("header", null, illustrated && /* @__PURE__ */ React.createElement(GameScene, { game }), game === "gs" && /* @__PURE__ */ React.createElement("img", {
		className: "art",
		src: BG_IMAGES.bgGs
	}), game === "sr" && /* @__PURE__ */ React.createElement("div", { className: "cosmos" }, /* @__PURE__ */ React.createElement("svg", {
		width: "760",
		height: "300"
	}, Array.from({ length: 195 }, (_, i) => /* @__PURE__ */ React.createElement("circle", {
		key: i,
		cx: i * 373 % 763,
		cy: i * i * 37 % 299,
		r: i % 9 === 1 ? 2 : .85,
		fill: "#ffd584",
		opacity: .28 + i % 7 / 11
	})), [
		120,
		180,
		285,
		440
	].map((r) => /* @__PURE__ */ React.createElement("ellipse", {
		key: r,
		cx: "583",
		cy: "112",
		rx: r,
		ry: r * .42,
		stroke: "#f3ce883f",
		fill: "none",
		transform: "rotate(-13 583 112)"
	}))), /* @__PURE__ */ React.createElement("div", { className: "planet" })), /* @__PURE__ */ React.createElement("div", { className: "brand" }, /* @__PURE__ */ React.createElement("img", { src: logo }), brand), /* @__PURE__ */ React.createElement("div", { className: "identity" }, portrait && isPortrait(portrait) && /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: portrait
	}), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, /* @__PURE__ */ React.createElement("span", { className: "cut" }, title), typeof level === "number" && /* @__PURE__ */ React.createElement("b", null, "Lv.", level)), /* @__PURE__ */ React.createElement("div", { className: "sub" }, server && server + " ｜ ", uid ? "UID " + uid : caption === brand ? null : caption))), overview && /* @__PURE__ */ React.createElement("div", { className: "overview" }, overview)), /* @__PURE__ */ React.createElement("main", null, /* @__PURE__ */ React.createElement(EmptyArt.Provider, { value: emptyArt[game] }, children)), /* @__PURE__ */ React.createElement("footer", null, /* @__PURE__ */ React.createElement("b", null, guide ? "/米哈游帮助" : "/" + prefix + "帮助"), /* @__PURE__ */ React.createElement("span", null, guide ? game === "hna" ? "米游社社区" : "/米游社帮助" : formatDate())), /* @__PURE__ */ React.createElement("script", { dangerouslySetInnerHTML: { __html: portraitScript } })));
}
function Grid({ cols = 2, children }) {
	return /* @__PURE__ */ React.createElement("div", {
		className: "grid",
		style: { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }
	}, children);
}
function Metrics({ items }) {
	return /* @__PURE__ */ React.createElement("div", { className: "box row" }, items.map(([key, value]) => /* @__PURE__ */ React.createElement("div", {
		key,
		className: "metric"
	}, /* @__PURE__ */ React.createElement("strong", null, value ?? "—"), /* @__PURE__ */ React.createElement("small", null, key))));
}
function Meter({ value, max = 100 }) {
	return /* @__PURE__ */ React.createElement("div", { className: "meter" }, /* @__PURE__ */ React.createElement("div", { style: { width: (max > 0 ? Math.max(0, Math.min(100, 100 * value / max)) : 0) + "%" } }));
}
function Empty({ children }) {
	const icon = React.useContext(EmptyArt);
	return /* @__PURE__ */ React.createElement("div", {
		className: "box muted",
		style: {
			textAlign: "center",
			padding: 28
		}
	}, icon && /* @__PURE__ */ React.createElement("img", {
		src: icon,
		alt: "",
		style: {
			display: "block",
			width: 112,
			height: 112,
			objectFit: "contain",
			margin: "0 auto 12px"
		}
	}), children);
}
function isPortrait(src) {
	const data = /^data:(image\/(?:png|webp|jpeg));base64,([a-z0-9+/]+=*)$/i.exec(src);
	return data ? validImage(data[1].toLowerCase(), Buffer.from(data[2], "base64")) : officialArtwork(src);
}
function Portrait({ src, fallback, size = 64 }) {
	const remote = src && isPortrait(src);
	return /* @__PURE__ */ React.createElement("div", {
		className: "portrait",
		style: {
			position: "relative",
			width: size,
			height: size,
			flexShrink: 0
		}
	}, typeof fallback === "string" ? /* @__PURE__ */ React.createElement("img", {
		src: fallback,
		style: {
			width: size,
			height: size,
			objectFit: "contain"
		}
	}) : fallback, remote && /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src,
		style: {
			position: "absolute",
			inset: 0,
			width: size,
			height: size,
			objectFit: "contain",
			background: "var(--portrait,var(--tile))",
			borderRadius: "inherit"
		}
	}));
}
function NameBadge({ name, high }) {
	return /* @__PURE__ */ React.createElement("b", { style: {
		display: "grid",
		height: "100%",
		width: "100%",
		placeItems: "center",
		fontSize: 31,
		color: "white",
		background: high ? "linear-gradient(140deg,#9e6640,#e3b273)" : "linear-gradient(140deg,#5b4c78,#ab92ce)",
		border: "3px double #fffa"
	} }, Array.from(name?.trim() || "?")[0]);
}
function UnitBadge({ name, high, size, buddy = false }) {
	const color = high ? "#ffbe4b" : "#dcb4ff";
	return /* @__PURE__ */ React.createElement("div", { style: {
		height: size,
		width: size,
		display: "grid",
		placeItems: "center",
		background: "repeating-linear-gradient(120deg,#0001 0 4px,transparent 4px 9px),linear-gradient(145deg,#424244,#171718)",
		borderBottom: "5px solid " + color,
		borderRadius: buddy ? "50%" : 0
	} }, /* @__PURE__ */ React.createElement("b", { style: {
		fontSize: size * .46,
		transform: "skew(-10deg)",
		color,
		textShadow: "4px 4px #111"
	} }, Array.from(name?.trim() || "?")[0]));
}

export { Empty, Grid, Meter, Metrics, NameBadge, Portrait, RecordFrame, UnitBadge };