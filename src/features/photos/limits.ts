/** Vercel menolak kiriman di atas 4,5 MB, termasuk data form di luar fotonya. */
export const MAX_PHOTO_MB = 4;
export const MAX_PHOTO_BYTES = MAX_PHOTO_MB * 1024 * 1024;
export const PHOTO_TOO_LARGE = `Ukuran foto maksimal ${MAX_PHOTO_MB} MB.`;
