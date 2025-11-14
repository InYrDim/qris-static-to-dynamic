/**
 * qrisConverter.js
 * * Library untuk memanipulasi string QRIS.
 * (DI-REFAKTOR MENJADI ES6 CLASS)
 */

class QrisConverter {
	/**
	 * Menghitung checksum CRC16-CCITT (Poly 0x1021, Init 0xFFFF).
	 * Ini adalah private method, hanya untuk penggunaan internal class.
	 * @param {string} str - String input.
	 * @returns {string} - Checksum CRC16 (4 karakter hex uppercase).
	 */
	#calculateCRC16(str) {
		let crc = 0xffff;
		const strlen = str.length;

		for (let c = 0; c < strlen; c++) {
			crc ^= str.charCodeAt(c) << 8;
			for (let i = 0; i < 8; i++) {
				if (crc & 0x8000) {
					crc = (crc << 1) ^ 0x1021;
				} else {
					crc = crc << 1;
				}
			}
		}
		const hex = (crc & 0xffff).toString(16).toUpperCase();
		return hex.padStart(4, "0");
	}

	/**
	 * Mengonversi string QRIS Statis menjadi Dinamis.
	 * Ini adalah metode publik utama (API).
	 * @param {string} staticQris - String QRIS statis lengkap.
	 * @param {string|number} amount - Nominal transaksi.
	 * @param {object} [feeOptions] - Opsi biaya (opsional).
	 * @param {'r'|'p'} feeOptions.type - Tipe biaya ('r' untuk Rupiah, 'p' untuk Persen).
	 * @param {string|number} feeOptions.value - Nilai biaya.
	 * @returns {string} - String QRIS dinamis yang lengkap.
	 */
	convertStaticToDynamic(staticQris, amount, feeOptions) {
		// 1. Hapus 4 karakter CRC lama
		const basePayload = staticQris.substring(0, staticQris.length - 4);

		// 2. Ganti mode Statis (11) ke Dinamis (12)
		const dynamicPayload = basePayload.replace("010211", "010212");

		// 3. Pisahkan di '5802ID' (Titik penyisipan)
		const parts = dynamicPayload.split("5802ID");
		if (parts.length < 2) {
			throw new Error(
				"Struktur string QRIS tidak valid: '5802ID' tidak ditemukan."
			);
		}

		// 4. Buat Tag 54 (Transaction Amount)
		const amountStr = String(amount);
		const amountTag =
			"54" + amountStr.length.toString().padStart(2, "0") + amountStr;

		// 5. Buat Tag 55 (Fee) jika ada
		let feeTag = "";
		if (feeOptions) {
			const feeValueStr = String(feeOptions.value);
			const feeLength = feeValueStr.length.toString().padStart(2, "0");

			if (feeOptions.type === "r") {
				feeTag = "55020256" + feeLength + feeValueStr; // Prefix Rupiah
			} else if (feeOptions.type === "p") {
				feeTag = "55020357" + feeLength + feeValueStr; // Prefix Persen
			}
		}

		// 6. Rakit kembali payload final
		const finalPayload = parts[0] + amountTag + feeTag + "5802ID" + parts[1];

		// 7. Hitung CRC16 baru menggunakan private method
		const newCRC = this.#calculateCRC16(finalPayload);

		// 8. Kembalikan payload final + CRC baru
		return finalPayload + newCRC;
	}
}
