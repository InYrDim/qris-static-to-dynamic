/**
 * main.js
 * * Skrip utama untuk menginisialisasi aplikasi, menangani event UI,
 * dan menghubungkan library QrisConverter dan QrScanner.
 * (Diperbarui untuk UI baru + Fitur History & Download)
 */

document.addEventListener("DOMContentLoaded", () => {
	// (BARU) Buat instansiasi dari class QrisConverter
	const converter = new QrisConverter();

	// --- Mengambil Elemen DOM (UI Baru) ---
	// Tab
	const tabUpload = document.getElementById("tab-upload");
	const tabString = document.getElementById("tab-string");
	const contentUpload = document.getElementById("content-upload");
	const contentString = document.getElementById("content-string");

	// Input
	const staticQrisInput = document.getElementById("qris-statis");
	const amountInput = document.getElementById("nominal");
	const feeTypeInput = document.getElementById("tipe-biaya");
	const feeValueGroup = document.getElementById("fee-value-group");
	const feeValueInput = document.getElementById("fee-value");
	const feeValueLabel = document.getElementById("fee-value-label");
	const uploadStatus = document.getElementById("upload-status");

	// Tombol
	const generateBtn = document.getElementById("generate-btn");
	const copyBtn = document.getElementById("copy-btn");
	const downloadBtn = document.getElementById("download-btn"); // BARU
	const clearHistoryBtn = document.getElementById("clear-history-btn"); // BARU

	// Output
	const outputSection = document.getElementById("output-section");
	const statusMessage = document.getElementById("status-message");
	const qrCanvas = document.getElementById("qr-canvas");
	const dynamicQrisOutput = document.getElementById("dynamic-string");

	// History (BARU)
	const historyList = document.getElementById("history-list");
	const historyPlaceholder = document.getElementById("history-placeholder");
	const HISTORY_KEY = "qrisConverterHistory"; // Kunci localStorage

	// --- Inisialisasi QrScanner ---
	QrScanner.init({
		fileInput: "qr-image-input",
		dropZone: "drop-zone",
		uploadStatus: "upload-status",
		modal: "crop-modal",
		image: "crop-image",
		cropButton: "crop-done-btn",
		cancelButton: "crop-cancel-btn",

		onScanSuccess: (scannedData) => {
			staticQrisInput.value = scannedData;
			uploadStatus.textContent = "Gambar QRIS berhasil dipindai!";
			uploadStatus.className = "text-sm mt-2 text-center text-green-600";
			showTab("string");
		},

		onScanFailure: (errorMessage) => {
			uploadStatus.textContent = `Gagal: ${errorMessage}`;
			uploadStatus.className = "text-sm mt-2 text-center text-red-600";
		},
	});

	// --- Logika Tab ---
	function showTab(tabName) {
		if (tabName === "upload") {
			contentUpload.classList.remove("hidden");
			contentString.classList.add("hidden");
			tabUpload.classList.add("tab-active");
			tabUpload.classList.remove("tab-inactive");
			tabString.classList.add("tab-inactive");
			tabString.classList.remove("tab-active");
		} else if (tabName === "string") {
			contentUpload.classList.add("hidden");
			contentString.classList.remove("hidden");
			tabUpload.classList.add("tab-inactive");
			tabUpload.classList.remove("tab-active");
			tabString.classList.add("tab-active");
			tabString.classList.remove("tab-inactive");
		}
	}

	tabUpload.addEventListener(
		"click",
		(e) => e.preventDefault() || showTab("upload")
	);
	tabString.addEventListener(
		"click",
		(e) => e.preventDefault() || showTab("string")
	);

	// --- Logika History (BARU) ---

	// Mengambil history dari localStorage
	function getHistory() {
		return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
	}

	// Menyimpan history ke localStorage
	function saveHistory(history) {
		localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
	}

	// Menampilkan atau menyembunyikan placeholder
	function updateHistoryPlaceholder() {
		const history = getHistory();
		if (history.length === 0) {
			historyPlaceholder.classList.remove("hidden");
			historyList.classList.add("hidden");
		} else {
			historyPlaceholder.classList.add("hidden");
			historyList.classList.remove("hidden");
		}
	}

	// Merender satu item history
	function renderHistoryItem(item, prepend = false) {
		const feeTypeText =
			{
				none: "Tanpa Biaya",
				p: `Persen (${item.feeValue}%)`,
				r: `Tetap (Rp ${item.feeValue})`,
			}[item.feeType] || "N/A";

		const itemEl = document.createElement("div");
		itemEl.className =
			"flex items-center gap-4 p-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer";
		itemEl.innerHTML = `
            <img alt="QR Code" class="w-16 h-16 rounded-md object-cover" src="${
							item.qrImageDataUrl
						}">
            <div class="flex-grow grid grid-cols-2 sm:grid-cols-3 gap-4 items-center">
                <div>
                    <p class="text-sm font-medium text-[#5E6C84] dark:text-gray-400">Nominal</p>
                    <p class="text-base font-bold text-[#172B4D] dark:text-white">Rp ${new Intl.NumberFormat(
											"id-ID"
										).format(item.amount)}</p>
                </div>
                <div>
                    <p class="text-sm font-medium text-[#5E6C84] dark:text-gray-400">Tipe Biaya</p>
                    <p class="text-base font-bold text-[#172B4D] dark:text-white">${feeTypeText}</p>
                </div>
                <div class="col-span-2 sm:col-span-1">
                    <p class="text-sm font-medium text-[#5E6C84] dark:text-gray-400">Timestamp</p>
                    <p class="text-base font-bold text-[#172B4D] dark:text-white">${new Date(
											item.timestamp
										).toLocaleString("id-ID")}</p>
                </div>
            </div>
        `;

		// Klik untuk memuat ulang data ke form
		itemEl.addEventListener("click", () => {
			staticQrisInput.value = item.staticQris;
			amountInput.value = item.amount;
			feeTypeInput.value = item.feeType;
			feeValueInput.value = item.feeValue || "";
			feeTypeInput.dispatchEvent(new Event("change")); // Trigger event untuk tampilkan/sembunyikan feeValue
			showTab("string");
			window.scrollTo(0, 0); // Gulir ke atas
		});

		if (prepend) {
			historyList.prepend(itemEl);
		} else {
			historyList.appendChild(itemEl);
		}
	}

	// Memuat semua history saat halaman dibuka
	function loadHistory() {
		historyList.innerHTML = ""; // Kosongkan dulu
		const history = getHistory();
		history.forEach((item) => renderHistoryItem(item, false)); // Render dari lama ke baru
		updateHistoryPlaceholder();
	}

	// Menghapus history
	clearHistoryBtn.addEventListener("click", () => {
		if (confirm("Apakah Anda yakin ingin menghapus semua history?")) {
			localStorage.removeItem(HISTORY_KEY);
			loadHistory();
		}
	});

	// --- Event Listener UI Lainnya ---

	feeTypeInput.addEventListener("change", () => {
		const feeType = feeTypeInput.value;
		if (feeType === "none") {
			feeValueGroup.classList.add("hidden");
			feeValueInput.value = "";
		} else {
			feeValueGroup.classList.remove("hidden");
			feeValueLabel.textContent =
				feeType === "r" ? "Nilai Biaya (Rupiah)" : "Nilai Biaya (Persen)";
			feeValueInput.placeholder =
				feeType === "r" ? "Contoh: 2000" : "Contoh: 2.5";
		}
	});

	// Tombol "Buat QRIS"
	generateBtn.addEventListener("click", () => {
		let currentQrImageDataUrl = null; // Simpan data URL QR untuk history

		try {
			statusMessage.textContent = "";
			statusMessage.className = "text-center font-medium";
			outputSection.classList.add("hidden");
			uploadStatus.textContent = "";

			const staticQris = staticQrisInput.value.trim();
			const amount = amountInput.value.trim();
			const feeType = feeTypeInput.value;
			const feeValue = feeValueInput.value.trim();

			if (!staticQris)
				throw new Error("String QRIS Statis tidak boleh kosong.");
			if (!amount || parseFloat(amount) <= 0)
				throw new Error("Nominal tidak boleh kosong dan harus lebih dari 0.");
			if (feeType !== "none" && (!feeValue || parseFloat(feeValue) < 0))
				throw new Error("Nilai Biaya tidak boleh kosong atau negatif.");

			let feeOptions = undefined;
			if (feeType === "r") feeOptions = { type: "r", value: feeValue };
			if (feeType === "p") feeOptions = { type: "p", value: feeValue };

			// (MODIFIKASI) Panggil method dari instansi 'converter', bukan dari objek statis
			const dynamicQris = converter.convertStaticToDynamic(
				staticQris,
				amount,
				feeOptions
			);

			dynamicQrisOutput.value = dynamicQris;
			statusMessage.textContent = "QRIS Dinamis berhasil dibuat!";
			statusMessage.classList.add("text-green-600");
			outputSection.classList.remove("hidden");

			// 7. Buat QR Code dengan qrious
			const qr = new QRious({
				element: qrCanvas,
				value: dynamicQris,
				size: 224, // Ukuran sudah benar agar pas di dalam kontainer
				// padding: 10, // DIHAPUS: Baris ini adalah penyebab masalah
				level: "H",
				foreground: "#101622",
				background: "#ffffff",
			});

			// 8. (BARU) Simpan data URL gambar untuk history & download
			currentQrImageDataUrl = qr.toDataURL();

			// 9. (BARU) Simpan ke history
			const history = getHistory();
			const newHistoryItem = {
				staticQris,
				amount,
				feeType,
				feeValue,
				timestamp: new Date().toISOString(),
				qrImageDataUrl: currentQrImageDataUrl,
			};
			history.unshift(newHistoryItem); // Tambah ke awal array
			saveHistory(history);

			// 10. (BARU) Render item baru di history list
			renderHistoryItem(newHistoryItem, true); // 'true' untuk prepend
			updateHistoryPlaceholder();
		} catch (error) {
			statusMessage.textContent = `Error: ${error.message}`;
			statusMessage.classList.add("text-red-600");
			outputSection.classList.add("hidden");
			console.error("QRIS Conversion Error:", error);
		}
	});

	// Tombol "Salin"
	copyBtn.addEventListener("click", () => {
		dynamicQrisOutput.select();
		try {
			document.execCommand("copy");
			const icon = copyBtn.querySelector("span");
			const originalIcon = icon.textContent;
			icon.textContent = "check";
			copyBtn.classList.add("text-primary");
			setTimeout(() => {
				icon.textContent = originalIcon;
				copyBtn.classList.remove("text-primary");
			}, 2000);
		} catch (err) {
			console.error("Gagal menyalin teks:", err);
		}
	});

	// (BARU) Tombol "Download"
	downloadBtn.addEventListener("click", () => {
		try {
			const dataUrl = qrCanvas.toDataURL("image/png");
			const link = document.createElement("a");
			link.href = dataUrl;
			const amount = amountInput.value.trim() || "0";
			link.download = `qris_dinamis_Rp${amount}.png`;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
		} catch (error) {
			console.error("Gagal men-download QR:", error);
			statusMessage.textContent = "Gagal men-download QR Code.";
			statusMessage.className = "text-center font-medium text-red-600";
		}
	});

	// --- Inisialisasi Awal ---
	loadHistory(); // (BARU) Muat history saat halaman dibuka
});
