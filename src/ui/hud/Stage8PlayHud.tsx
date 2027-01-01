import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Car,
  Gamepad2,
  Hand,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  STAGE5_SHOP_DEFS,
  Stage5ShopDef,
  Stage5ShopKey,
} from '../../game/world/stage5BuildingsAndShops';
import {
  Stage8GreetingPayload,
  Stage8WalletState,
  buildStage8ShopDirection,
  createInitialWalletState,
  findNearestStage8Shop,
  purchaseShopItem,
} from '../../game/gameplay/stage8PlaySystem';
import { inputHub } from '../../game/engine/inputHub';
import { useGameStore } from '../../stores/useGameStore';

declare global {
  interface Window {
    __URBANVERSE_STAGE8_EVENT__?: (payload: Stage8GreetingPayload) => void;
    __URBANVERSE_STAGE8_WALLET__?: {
      getState: () => Stage8WalletState;
      buyItem: (shopKey: Stage5ShopKey, itemIdx: number) => { ok: boolean; message: string };
    };
  }
}

export const Stage8WalletBadge: React.FC<{ wallet: Stage8WalletState }> = ({ wallet }) => (
  <div
    data-testid="stage8-wallet-badge"
    className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-300/35 text-amber-100 text-[10px] sm:text-[11px] font-mono-tabular font-semibold shrink-0"
    title="Rupee Wallet & Shopping Bag"
  >
    <span className="text-amber-300 font-bold">₹</span>
    <span data-testid="stage8-wallet-amount">{wallet.walletInr.toLocaleString('en-IN')}</span>
    <span className="h-3 w-px bg-amber-200/25" aria-hidden="true" />
    <ShoppingBag className="w-3 h-3 text-amber-300 shrink-0" />
    <span data-testid="stage8-bag-count">{wallet.bagCount}</span>
  </div>
);

export const Stage8PlayOverlay: React.FC<{
  onWalletChange: (w: Stage8WalletState) => void;
  wallet: Stage8WalletState;
}> = ({ wallet, onWalletChange }) => {
  const playerPos = useGameStore((s) => s.playerPos);
  const screen = useGameStore((s) => s.screen);
  const [greeting, setGreeting] = useState<Stage8GreetingPayload | null>(null);
  const [shopToast, setShopToast] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);

  const nearbyShop: Stage5ShopDef | null =
    screen === 'playing' ? findNearestStage8Shop(playerPos.x, playerPos.z, 7.2) : null;

  useEffect(() => {
    window.__URBANVERSE_STAGE8_EVENT__ = (payload: Stage8GreetingPayload) => {
      setGreeting(payload);
    };
    window.__URBANVERSE_STAGE8_WALLET__ = {
      getState: () => wallet,
      buyItem: (shopKey: Stage5ShopKey, itemIdx: number) => {
        const shop = STAGE5_SHOP_DEFS.find((s) => s.key === shopKey);
        const item = shop?.goods[itemIdx];
        if (!shop || !item) return { ok: false, message: 'Item not found.' };
        const res = purchaseShopItem(wallet, shop.key, item.name, item.priceInr);
        if (res.ok) onWalletChange(res.nextState);
        setShopToast(res.message);
        return { ok: res.ok, message: res.message };
      },
    };
    return () => {
      delete window.__URBANVERSE_STAGE8_EVENT__;
      delete window.__URBANVERSE_STAGE8_WALLET__;
    };
  }, [wallet, onWalletChange]);

  useEffect(() => {
    if (!shopToast) return;
    const t = window.setTimeout(() => setShopToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [shopToast]);

  const handleBuy = (shop: Stage5ShopDef, itemName: string, priceInr: number) => {
    const res = purchaseShopItem(wallet, shop.key, itemName, priceInr);
    if (res.ok) onWalletChange(res.nextState);
    setShopToast(res.message);
  };

  const holdKey = (code: string, down: boolean) => {
    if (down) {
      inputHub.keysHeld.add(code);
      inputHub.keysJustPressed.add(code);
    } else {
      inputHub.keysHeld.delete(code);
    }
  };

  if (screen !== 'playing') return null;

  return (
    <>
      {/* Compact Shop Buy Strip when inside/at any Stage 5 shop */}
      {nearbyShop && (
        <div
          data-testid="stage8-shop-panel"
          className="pointer-events-auto fixed bottom-24 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,440px)] rounded-xl bg-slate-950/90 backdrop-blur-md border border-amber-400/40 p-3 shadow-2xl text-white"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-bold tracking-wider uppercase text-amber-200">
                {nearbyShop.label}
              </span>
            </div>
            <span className="text-[11px] font-mono-tabular text-amber-300">
              ₹{wallet.walletInr.toLocaleString('en-IN')} · Bag {wallet.bagCount}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            {nearbyShop.goods.map((g) => (
              <button
                key={g.name}
                type="button"
                onClick={() => handleBuy(nearbyShop, g.name, g.priceInr)}
                className="flex flex-col items-start rounded-lg bg-white/8 hover:bg-amber-500/25 border border-white/15 hover:border-amber-300/60 px-2.5 py-1.5 text-left transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-medium text-white truncate w-full">{g.name}</span>
                <span className="text-[10px] font-mono-tabular text-amber-300 font-bold">
                  Buy · ₹{g.priceInr}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* NPC Greeting + Ask Directions Speech Card (triggered by I key or Greet button) */}
      {greeting && (
        <div
          data-testid="stage8-greeting-card"
          className="pointer-events-auto fixed top-20 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,420px)] rounded-xl bg-slate-950/92 backdrop-blur-md border border-sky-400/45 p-3 shadow-2xl text-white space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                {greeting.speakerName}
              </div>
              <p className="text-xs text-slate-100 mt-0.5">{greeting.line}</p>
            </div>
            <button
              type="button"
              aria-label="Close greeting"
              onClick={() => setGreeting(null)}
              className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {STAGE5_SHOP_DEFS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() =>
                  setGreeting(
                    buildStage8ShopDirection(playerPos.x, playerPos.z, greeting.speakerName, s.key)
                  )
                }
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                  greeting.targetShopKey === s.key
                    ? 'bg-sky-500/35 border-sky-300/70 text-sky-100'
                    : 'bg-white/8 hover:bg-white/15 border-white/15 text-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Brief purchase feedback toast */}
      {shopToast && (
        <div
          data-testid="stage8-shop-toast"
          className="pointer-events-none fixed bottom-44 left-1/2 -translate-x-1/2 z-40 rounded-lg bg-emerald-950/92 border border-emerald-400/50 px-3 py-1.5 text-xs font-medium text-emerald-100 shadow-lg"
        >
          {shopToast}
        </div>
      )}

      {/* Toggleable Compact On-Screen Buttons (WASD + Shift Run + C Sit/Car + I Greet) */}
      <div className="pointer-events-auto fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
        {controlsOpen && (
          <div
            data-testid="stage8-onscreen-controls"
            className="flex items-end gap-2.5 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/15 p-2.5 shadow-2xl"
          >
            {/* WASD Pad */}
            <div className="grid grid-cols-3 gap-1">
              <div />
              <button
                type="button"
                aria-label="Move Forward (W)"
                onPointerDown={() => holdKey('KeyW', true)}
                onPointerUp={() => holdKey('KeyW', false)}
                onPointerLeave={() => holdKey('KeyW', false)}
                className="w-9 h-9 rounded-lg bg-white/12 active:bg-sky-500/45 border border-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Left (A)"
                onPointerDown={() => holdKey('KeyA', true)}
                onPointerUp={() => holdKey('KeyA', false)}
                onPointerLeave={() => holdKey('KeyA', false)}
                className="w-9 h-9 rounded-lg bg-white/12 active:bg-sky-500/45 border border-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move Back (S)"
                onPointerDown={() => holdKey('KeyS', true)}
                onPointerUp={() => holdKey('KeyS', false)}
                onPointerLeave={() => holdKey('KeyS', false)}
                className="w-9 h-9 rounded-lg bg-white/12 active:bg-sky-500/45 border border-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Move Right (D)"
                onPointerDown={() => holdKey('KeyD', true)}
                onPointerUp={() => holdKey('KeyD', false)}
                onPointerLeave={() => holdKey('KeyD', false)}
                className="w-9 h-9 rounded-lg bg-white/12 active:bg-sky-500/45 border border-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            {/* Action buttons: Run / C Sit-Car / I Greet */}
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onPointerDown={() => {
                  inputHub.touchSprint = true;
                  holdKey('ShiftLeft', true);
                }}
                onPointerUp={() => {
                  inputHub.touchSprint = false;
                  holdKey('ShiftLeft', false);
                }}
                onPointerLeave={() => {
                  inputHub.touchSprint = false;
                  holdKey('ShiftLeft', false);
                }}
                className="px-2.5 h-8 rounded-lg bg-amber-500/20 active:bg-amber-500/45 border border-amber-300/40 text-[10px] font-bold text-amber-100 cursor-pointer"
              >
                RUN
              </button>
              <button
                type="button"
                onClick={() => inputHub.keysJustPressed.add('KeyC')}
                className="flex items-center justify-center gap-1 px-2.5 h-8 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/40 text-[10px] font-bold text-emerald-100 cursor-pointer"
              >
                <Car className="w-3 h-3" /> C
              </button>
              <button
                type="button"
                onClick={() => inputHub.keysJustPressed.add('KeyI')}
                className="flex items-center justify-center gap-1 px-2.5 h-8 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-300/40 text-[10px] font-bold text-sky-100 cursor-pointer"
              >
                <Hand className="w-3 h-3" /> I
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          data-testid="stage8-controls-toggle"
          onClick={() => setControlsOpen((v) => !v)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-900/90 border border-white/20 text-[10px] font-semibold text-slate-100 shadow-lg cursor-pointer"
        >
          <Gamepad2 className="w-3.5 h-3.5 text-sky-300" />
          <span>Controls</span>
        </button>
      </div>
    </>
  );
};

export function useStage8Wallet(): [Stage8WalletState, (next: Stage8WalletState) => void] {
  const [wallet, setWallet] = useState<Stage8WalletState>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('urbanverse_stage8_wallet_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as Stage8WalletState;
          if (typeof parsed.walletInr === 'number' && typeof parsed.bagCount === 'number') {
            return parsed;
          }
        }
      } catch {
        // fallback cleanly to ₹2000 start
      }
    }
    return createInitialWalletState();
  });

  const update = (next: Stage8WalletState) => {
    setWallet(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('urbanverse_stage8_wallet_v1', JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    }
  };

  return [wallet, update];
}
