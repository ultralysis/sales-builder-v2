// Dev proxy for `pnpm start`: forwards the comphp API and the legacy Sales Builder pages to a remote host.
// Sign in by opening a legacy Sales Builder portal link with its host replaced by http://localhost:4200;
// the remote host then sets PHPSESSID for localhost, and proxied /comphp calls carry it.
const target = process.env.SB2_API_TARGET ?? 'https://staging.ultralysis.com';

if (/insight\d*\.ultralysis\.com/i.test(target)) {
  throw new Error(`SB2_API_TARGET must not point at live (${target}). Use staging.`);
}

const forward = { target, secure: true, changeOrigin: true, logLevel: 'warn' };

export default {
  '/comphp': forward,
  '/sales-builder': forward,
  // Customer logos on the store cards (by GID), as legacy Sales Builder shows them.
  '/assets/img/apk-group-logo': forward,
};
