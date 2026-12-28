// src/response/mihoyo/sensitiveInput.ts
function takeSensitiveInput(event, kind) {
	const original = event.MessageText ?? "";
	event.MessageText = "[米哈游 " + kind + " 已隐藏]";
	return original;
}

export { takeSensitiveInput };