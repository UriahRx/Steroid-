# Steroid-
Steroid 計算機 for notion
<!doctype html>
<html lang="zh-Hant">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width,initial-scale=1">
	<title>類固醇劑量換算計算機</title>
	<style>
		:root{--bg:#0e0f13;--panel:#151821;--text:#e8ecf1;--muted:#98a2b3;--accent:#53b2ff;--warn:#f9c74f;--err:#f94144;--ok:#43aa8b}
		html,body{margin:0;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans TC","PingFang TC","Heiti TC",Arial,sans-serif}
		.container{max-width:900px;margin:24px auto;padding:16px}
		h1{font-size:1.4rem;margin:0 0 8px}
		.card{background:var(--panel);border:1px solid #22293a;border-radius:12px;padding:16px}
		.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
		@media (max-width:720px){.row{grid-template-columns:1fr}}
		label{font-size:.9rem;color:var(--muted)}
		select,input{width:100%;padding:12px 12px;border:1px solid #2a3142;border-radius:10px;background:#0f1320;color:var(--text);font-size:1rem}
		.help{font-size:.85rem;color:var(--muted);margin-top:4px}
		.result{margin-top:16px;padding:14px;border-radius:10px;background:#0f1629;border:1px dashed #2b3a55}
		.result .big{font-size:1.6rem;font-weight:700;color:#e6f1ff}
		.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.75rem;margin-left:8px;background:#16324a;color:#bfe3ff}
		.hint{margin-top:10px;font-size:.9rem;color:#cfe7ff}
		.warn{color:var(--warn)}
		.err{color:var(--err)}
		.table{margin-top:18px;border-collapse:collapse;width:100%;font-size:.92rem}
		.table th,.table td{border-bottom:1px solid #243049;padding:8px 6px;text-align:left}
		.table th{color:#c4d1e1;font-weight:600}
		kbd{background:#111827;border:1px solid #374151;border-radius:6px;padding:0 6px;font-family:ui-monospace, SFMono-Regular, Menlo, monospace;font-size:.85rem}
		footer{margin-top:16px;font-size:.8rem;color:var(--muted)}
		.btn{margin-top:8px;padding:10px 12px;border-radius:8px;border:1px solid #284a72;background:#0f2540;color:#d9edff;cursor:pointer}
		.btn:hover{filter:brightness(1.1)}
	</style>
</head>
<body>
	<div class="container">
		<h1>類固醇劑量換算計算機 <span class="badge">等效劑量基準：Hydrocortisone 20 mg</span></h1>
		<div class="card">
			<div class="row">
				<div>
					<label for="fromDrug">目前使用藥物</label>
					<select id="fromDrug"></select>
				</div>
				<div>
					<label for="fromDose">目前每日總劑量（mg）</label>
					<input id="fromDose" type="number" inputmode="decimal" min="0" step="0.1" placeholder="例如 40">
					<div class="help">若為每次劑量與次數，先自行相乘為「每日總劑量」。</div>
				</div>
			</div>
			<div class="row" style="margin-top:12px">
				<div>
					<label for="toDrug">欲換算目標藥物</label>
					<select id="toDrug"></select>
				</div>
				<div>
					<label for="rounding">四捨五入</label>
					<select id="rounding">
						<option value="0.01">到 0.01 mg</option>
						<option value="0.1" selected>到 0.1 mg</option>
						<option value="0.5">到 0.5 mg</option>
						<option value="1">到 1 mg</option>
					</select>
				</div>
			</div>

			<div class="result" id="resultBox" hidden>
				<div class="big" id="resultText"></div>
				<div class="hint" id="hintText"></div>
			</div>

			<button class="btn" id="copyBtn" hidden>複製結果</button>

			<table class="table" aria-label="等效劑量一覽">
				<thead>
				<tr><th>Steroid</th><th>Equivalent Dose (mg)</th><th>備註</th></tr>
				</thead>
				<tbody id="eqTableBody"></tbody>
			</table>

			<footer>
				說明：以 Hydrocortisone 20 mg 為 1 倍等效劑量。臨床調整仍需依適應症、治療反應、併用藥、腎肝功能與不良反應評估。
			</footer>
		</div>
	</div>

	<script>
	// 等效表：每個值代表「與 Hydrocortisone 20 mg 等效所需之 mg」
	// 來源依你頁面當前表格設定
	const STEROIDS = [
		{ key:"hydrocortisone", name:"Hydrocortisone", eq:20, note:"參考基準" },
		{ key:"cortisone", name:"Cortisone", eq:25, note:"效力較低" },
		{ key:"prednisone", name:"Prednisone", eq:5, note:"口服常用" },
		{ key:"prednisolone", name:"Prednisolone", eq:5, note:"Prednisone 之活性型" },
		{ key:"methylprednisolone", name:"Methylprednisolone", eq:4, note:"較 Prednisone 強" },
		{ key:"deflazacort", name:"Deflazacort", eq:6, note:"5 mg Prednisolone ≈ 6 mg Deflazacort" },
		{ key:"triamcinolone", name:"Triamcinolone", eq:4, note:"中效" },
		{ key:"betamethasone", name:"Betamethasone", eq:0.6, note:"長效" },
		{ key:"dexamethasone", name:"Dexamethasone", eq:0.75, note:"長效，高效力" },
		{ key:"fludrocortisone", name:"Fludrocortisone", eq:2, note:"礦物皮質素作用強" },
	];

	const fromSel = document.getElementById('fromDrug');
	const toSel   = document.getElementById('toDrug');
	const doseInp = document.getElementById('fromDose');
	const roundSel= document.getElementById('rounding');
	const resBox  = document.getElementById('resultBox');
	const resTxt  = document.getElementById('resultText');
	const hintTxt = document.getElementById('hintText');
	const copyBtn = document.getElementById('copyBtn');
	const tableBody = document.getElementById('eqTableBody');

	function populateOptions() {
		for (const s of STEROIDS) {
			const o1 = document.createElement('option');
			o1.value = s.key; o1.textContent = s.name;
			fromSel.appendChild(o1);
			const o2 = document.createElement('option');
			o2.value = s.key; o2.textContent = s.name;
			toSel.appendChild(o2);
		}
		fromSel.value = "prednisolone"; // 常見預設
		toSel.value   = "dexamethasone"; // 常見換算目標
	}
	function populateTable() {
		tableBody.innerHTML = '';
		for (const s of STEROIDS) {
			const tr = document.createElement('tr');
			tr.innerHTML = `<td>${s.name}</td><td>${s.eq}</td><td>${s.note||''}</td>`;
			tableBody.appendChild(tr);
		}
	}
	function roundTo(x, step) {
		step = Number(step)||0.1;
		return Math.round(x/step)*step;
	}
	function formatMg(x) {
		return (Math.abs(x) < 0.01 ? x.toExponential(2) : x.toLocaleString(undefined,{maximumFractionDigits:3})) + " mg";
	}
	function calc() {
		const from = STEROIDS.find(s=>s.key===fromSel.value);
		const to   = STEROIDS.find(s=>s.key===toSel.value);
		const dose = Number(doseInp.value);
		if (!from || !to || !isFinite(dose) || dose<=0) {
			resBox.hidden = true; copyBtn.hidden = true; return;
		}
		// 換算邏輯：
		// 從「目前劑量（mg）」轉為 hydrocortisone 等效倍數，再換到目標藥物。
		// hydrocortisone 等效倍數 = dose / from.eq * 20 / 20 = dose * (20/from.eq) / 20 其實可化簡
		// 實務上：目標劑量 = dose * (to.eq / from.eq)
		const raw = dose * (to.eq / from.eq);
		const rounded = roundTo(raw, Number(roundSel.value));
		const txt = `${from.name} ${formatMg(dose)} ≈ ${to.name} ${formatMg(rounded)}`;
		resTxt.textContent = txt;
		resBox.hidden = false;
		copyBtn.hidden = false;

		// 臨床提示
		let tips = [];
		// 長效類固醇
		if (["dexamethasone","betamethasone"].includes(to.key)) {
			tips.push("長效類固醇不建議作為長期維持的首選，注意失眠、情緒變化、高血糖風險。");
		}
		if (from.key==="fludrocortisone" || to.key==="fludrocortisone") {
			tips.push("Fludrocortisone 主要為礦物皮質素作用，僅在特殊適應症（如腎上腺功能不全）換算時使用。");
		}
		if (dose >= 40 && ["prednisone","prednisolone","methylprednisolone","triamcinolone"].includes(from.key)) {
			tips.push("屬中高劑量，需評估胃保護、骨質疏鬆預防與感染風險。");
		}
		tips.push("換藥時應考量適應症、療程與個別化調整；長期使用需規畫漸進減量。");
		hintTxt.innerHTML = tips.join("<br>");
	}
	function copyResult() {
		const text = resTxt.textContent + (hintTxt.textContent?("\n\n備註：\n"+hintTxt.textContent):"");
		navigator.clipboard?.writeText(text)
			.then(()=>{ copyBtn.textContent = "已複製"; setTimeout(()=>copyBtn.textContent="複製結果",1200); })
			.catch(()=>{ copyBtn.textContent = "無法複製，請手動選取"; setTimeout(()=>copyBtn.textContent="複製結果",1500); });
	}

	populateOptions();
	populateTable();
	fromSel.addEventListener('change', calc);
	toSel.addEventListener('change', calc);
	doseInp.addEventListener('input', calc);
	roundSel.addEventListener('change', calc);
	document.getElementById('copyBtn').addEventListener('click', copyResult);

	// 首次試算
	calc();
	</script>
</body>
</html>
