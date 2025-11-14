/**
 * qrScanner.js
 * * Library untuk menangani upload gambar, krop, dan pemindaian QR.
 * Bergantung pada global 'Cropper' (dari cropper.js) dan 'jsQR' (dari jsQR.min.js).
 */

const QrScanner = {
	cropperInstance: null,
	elements: {},
	onScanSuccess: null,
	onScanFailure: null,

	/**
	 * Inisialisasi scanner dengan elemen DOM dan callback.
	 */
	init: function (config) {
		this.elements = {
			fileInput: document.getElementById(config.fileInput),
			dropZone: document.getElementById(config.dropZone),
			uploadStatus: document.getElementById(config.uploadStatus),
			modal: document.getElementById(config.modal),
			image: document.getElementById(config.image),
			cropButton: document.getElementById(config.cropButton),
			cancelButton: document.getElementById(config.cancelButton),
		};
		this.onScanSuccess = config.onScanSuccess;
		this.onScanFailure = config.onScanFailure;

		this.addEventListeners();
	},

	addEventListeners: function () {
		// Listener untuk input file standar
		this.elements.fileInput.addEventListener(
			"change",
			this.handleFileSelect.bind(this)
		);

		// Listener untuk Drag and Drop
		const dropZone = this.elements.dropZone;
		dropZone.addEventListener("dragover", this.handleDragOver.bind(this));
		dropZone.addEventListener("dragleave", this.handleDragLeave.bind(this));
		dropZone.addEventListener("drop", this.handleDrop.bind(this));

		// Listener untuk tombol modal
		this.elements.cropButton.addEventListener(
			"click",
			this.handleCropAndScan.bind(this)
		);
		this.elements.cancelButton.addEventListener(
			"click",
			this.hideModal.bind(this)
		);
	},

	handleDragOver: function (e) {
		e.preventDefault();
		e.stopPropagation();
		this.elements.dropZone.classList.add("bg-indigo-50", "border-indigo-600");
	},

	handleDragLeave: function (e) {
		e.preventDefault();
		e.stopPropagation();
		this.elements.dropZone.classList.remove(
			"bg-indigo-50",
			"border-indigo-600"
		);
	},

	handleDrop: function (e) {
		e.preventDefault();
		e.stopPropagation();
		this.elements.dropZone.classList.remove(
			"bg-indigo-50",
			"border-indigo-600"
		);

		const files = e.dataTransfer.files;
		if (files.length > 0) {
			this.elements.fileInput.files = files; // Assign file ke input
			this.showCropper(files[0]);
		}
	},

	handleFileSelect: function (e) {
		const files = e.target.files;
		if (files.length > 0) {
			this.showCropper(files[0]);
		}
	},

	/**
	 * Membaca file, menampilkannya di modal, dan menginisialisasi Cropper.js
	 */
	showCropper: function (file) {
		const reader = new FileReader();
		reader.onload = (e) => {
			this.elements.image.src = e.target.result;
			this.elements.modal.classList.remove("hidden");

			// Hancurkan instance lama jika ada
			if (this.cropperInstance) {
				this.cropperInstance.destroy();
			}

			// Inisialisasi Cropper
			this.cropperInstance = new Cropper(this.elements.image, {
				aspectRatio: 1, // QR code biasanya persegi
				viewMode: 1,
				background: false,
				movable: true,
				zoomable: true,
				guides: false,
				autoCropArea: 0.8,
			});
		};
		reader.onerror = () => {
			this.onScanFailure("Gagal membaca file gambar.");
		};
		reader.readAsDataURL(file);
	},

	hideModal: function () {
		this.elements.modal.classList.add("hidden");
		if (this.cropperInstance) {
			this.cropperInstance.destroy();
			this.cropperInstance = null;
		}
		// Reset input file agar bisa upload file yang sama lagi
		this.elements.fileInput.value = null;
	},

	/**
	 * Mengambil gambar yang dipotong, memindainya dengan jsQR.
	 */
	handleCropAndScan: function () {
		if (!this.cropperInstance) return;

		// Dapatkan kanvas yang dipotong dari Cropper
		const croppedCanvas = this.cropperInstance.getCroppedCanvas();
		if (!croppedCanvas) {
			this.onScanFailure("Gagal memotong gambar.");
			this.hideModal();
			return;
		}

		const ctx = croppedCanvas.getContext("2d", { willReadFrequently: true });
		const imageData = ctx.getImageData(
			0,
			0,
			croppedCanvas.width,
			croppedCanvas.height
		);

		// Pindai dengan jsQR
		const code = jsQR(imageData.data, imageData.width, imageData.height, {
			inversionAttempts: "dontInvert",
		});

		if (code && code.data) {
			this.onScanSuccess(code.data);
		} else {
			this.onScanFailure(
				"Tidak ada QR code yang ditemukan pada gambar yang dipotong."
			);
		}

		this.hideModal();
	},
};
