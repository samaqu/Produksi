/** Server Vercel memakai UTC; tanggal dan jam di aplikasi ini memakai jam server. */
export function register() {
  process.env.TZ = "Asia/Jakarta";
  console.log(`Jam server: ${new Date().toString()}`);
}
