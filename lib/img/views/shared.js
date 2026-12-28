// src/img/views/shared.ts
function formatDate() {
	const now = /* @__PURE__ */ new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}
function paginate(items, command, limit = 12) {
	const pages = Math.max(1, Math.ceil(items.length / limit));
	const page = Math.min(pages, Math.max(1, Number(command.match(/\d+$/)?.[0]) || 1));
	return {
		page,
		pages,
		items: items.slice((page - 1) * limit, page * limit)
	};
}

export { formatDate, paginate };