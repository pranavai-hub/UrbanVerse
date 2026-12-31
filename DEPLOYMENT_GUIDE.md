# PROJECT URBANVERSE — Production Deployment & Release Guide

This guide documents build configuration, Netlify hosting, Firebase Auth/Cloud Save setup, Phase 9 Multiplayer activation steps, and security boundaries for **PROJECT URBANVERSE**.

---

## 1. Local Verification Commands

```bash
npm install
npx tsc --noEmit
npx eslint firestore.rules
npx tsx --test src/game/physics/collision.test.ts firestore.rules.test.ts
npm run build
```

Production assets are emitted to `dist/` with separated vendor chunks (`vendor-three`, `vendor-firebase`, `vendor-ui`, and application entry).

---

## 2. Netlify Hosting Configuration

`netlify.toml` is preconfigured:
- **Build Command:** `npm run build`
- **Publish Directory:** `dist`
- **Node Version:** `20`
- **SPA Fallback:** `/* -> /index.html` (`200`)
- **Asset Cache:** `Cache-Control: public, max-age=31536000, immutable` on `/assets/*`
- **Security Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and restrictive `Permissions-Policy`.

No server-side secrets are required for the Vite static bundle. Do **not** embed private API keys or admin credentials in frontend `VITE_*` variables.

---

## 3. Firebase Authentication & Cloud Save Configuration

The Firebase client SDK (`src/services/FirebaseManager.ts`) uses public Web App configuration (`firebase-applet-config.json` / `.env.example` `VITE_FIREBASE_*` keys). Before launching on a custom production domain:

1. **Authorized Domains:** Open **Firebase Console -> Authentication -> Settings -> Authorized domains** and add your Netlify/production domain.
2. **Firestore Security Rules (`firestore.rules`):** Ensure `firestore.rules` is deployed via Firebase CLI from an administrator workstation with project permissions:
   ```bash
   firebase deploy --only firestore:rules
   ```
   *(AI Studio administrative RPCs remain externally restricted and are never invoked automatically from client builds.)*
3. **Rule Boundaries:** `firestore.rules` restricts `player_saves` and `users` documents to authenticated `request.auth.uid == userId` ownership and validates save field bounds.

---

## 4. Phase 9 Multiplayer Activation Gate (Future Production Backend)

Live internet multiplayer is **disabled behind a Backend Approval Gate** in Phase 10. Currently enabled transports are strictly client-local simulation modes:
- `local_loopback` (single-tab state machine verification)
- `broadcast_channel` (same-origin multi-tab sync)

To enable real cross-network multiplayer after explicit project owner backend approval:
1. Provision a dedicated authoritative WebSocket/Colyseus server (`Node.js` / `uWebSockets.js` / `Colyseus` on Cloud Run or similar stateful runtime; **never** use Firestore as a 15–30 Hz real-time transform transport).
2. Enforce server-side Firebase ID token verification on WebSocket handshake (`Authorization: Bearer <idToken>`).
3. Move vehicle locking, mission/co-op reward payouts, and bank/property ledgers onto the authoritative server (`MultiplayerEngine.ts` action arbitration mirrors this protocol).
4. Supply an authenticated `wss://` endpoint implementing the `MultiplayerTransport` interface in `src/game/multiplayer/MultiplayerTransport.ts` and unlock `live_websocket` inside the Backend Approval Gate UI (`src/ui/menus/MultiplayerModal.tsx`).

---

## 5. Security & Trust Boundaries (Honest Client-Side Disclosure)

- **Single-Player Economy & Progression:** Offline/single-player saves (`localStorage` keys `urbanverse_settings_v1`, `urbanverse_phase6_economy_v1`, `urbanverse_phase7_campaign_v1`, `urbanverse_phase8_law_v1`, `urbanverse_inventory_v1`, and `player_saves`) are schema-validated on load against malformed JSON and out-of-range numbers, and duplicate reward payouts are guarded idempotently in state logic. However, because single-player simulation runs client-side in the browser, determined users with browser DevTools can modify local state. Server-authoritative validation requires activating the external authoritative backend described in Section 4.
- **Public Player Identity Sanitization:** `sanitizePublicIdentity()` in `src/game/multiplayer/MultiplayerProtocol.ts` strips emails, UIDs, bank balances, and HTML/script tags before broadcasting multiplayer presence.
