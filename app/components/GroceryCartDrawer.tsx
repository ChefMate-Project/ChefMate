"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUpRightFromSquare,
  faBolt,
  faCartShopping,
  faCheck,
  faCopy,
  faLocationDot,
  faMinus,
  faPlus,
  faTrash,
  faXmark,
  faTag,
} from "@fortawesome/free-solid-svg-icons";
import { useCart } from "../context/CartContext";
import type { QuickCommerceStore } from "../lib/groceryCatalog";

const QUICK_ADD_STAPLES = [
  "Paneer 200g",
  "Tomatoes",
  "Onions",
  "Ginger & Garlic",
  "Fresh Coriander",
  "Curd (Dahi)",
  "Amul Butter",
  "Desi Ghee",
  "Milk 500ml",
  "Green Peas",
];

const HIDDEN_PATH_PREFIXES = ["/login", "/privacy", "/terms"];

export function GroceryCartDrawer() {
  const pathname = usePathname() || "/";
  const {
    items,
    comparedItems,
    summary,
    isComparingAi,
    isCartOpen,
    openCart,
    closeCart,
    pincode,
    setPincode,
    addItem,
    removeItem,
    updateQuantity,
    markItemOrdered,
    clearCart,
    toastMessage,
  } = useCart();

  const [quickInput, setQuickInput] = useState("");
  const [copiedList, setCopiedList] = useState(false);
  const [popupNotice, setPopupNotice] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCartOpen) closeCart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isCartOpen, closeCart]);

  const hideFloatingUi = HIDDEN_PATH_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  if (hideFloatingUi) return null;

  const handleQuickAdd = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parts = quickInput
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    for (const part of parts) {
      addItem({ name: part, sourceRecipe: "Pantry Top-up" });
    }
    setQuickInput("");
  };

  const handleCopyShoppingList = async () => {
    if (comparedItems.length === 0) return;
    const text = [
      `ChefMate Smart Grocery Cart (${comparedItems.length} items${pincode ? ` · Pincode ${pincode}` : ""}):`,
      ...comparedItems.map(
        (item) =>
          `- ${item.displayName} (${item.packSize}) ×${item.quantity} — Blinkit ~₹${item.blinkitTotal} | Zepto ~₹${item.zeptoTotal}`
      ),
      "",
      `Est. Total: Blinkit ₹${summary.blinkitGrandTotal} | Zepto ₹${summary.zeptoGrandTotal}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedList(true);
      setTimeout(() => setCopiedList(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const openSingleItemOnStore = (
    id: string,
    url: string,
    store: QuickCommerceStore
  ) => {
    markItemOrdered(id, store);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleOrderNextItem = (store: QuickCommerceStore) => {
    const nextPending =
      comparedItems.find((item) => !item.cartItem.orderedOn) || comparedItems[0];
    if (!nextPending) return;
    const url = store === "blinkit" ? nextPending.blinkitUrl : nextPending.zeptoUrl;
    openSingleItemOnStore(nextPending.cartItem.id, url, store);
  };

  const handleOpenAllOnStore = (store: QuickCommerceStore) => {
    if (comparedItems.length === 0) return;
    setPopupNotice(null);

    const targets = comparedItems.slice(0, 6);
    let blocked = false;
    targets.forEach((item, index) => {
      const url = store === "blinkit" ? item.blinkitUrl : item.zeptoUrl;
      const win = window.open(url, `_blank`, "noopener,noreferrer");
      if (!win && index > 0) {
        blocked = true;
      } else {
        markItemOrdered(item.cartItem.id, store);
      }
    });

    if (blocked) {
      setPopupNotice(
        `Browser ne multiple tabs block kiye hain — neeche "${
          store === "blinkit" ? "Order Next on Blinkit" : "Order Next on Zepto"
        }" ya har item ke Blinkit/Zepto button par click karke 1-tap order karein!`
      );
    } else if (comparedItems.length > 6) {
      setPopupNotice(
        "Pehle 6 items khule hain; baaki items ke liye neeche 1-tap button use karein."
      );
    }
  };

  const unorderedCount = comparedItems.filter((i) => !i.cartItem.orderedOn).length;
  const preferredStore: QuickCommerceStore =
    summary.recommendedStore === "tie" ? "zepto" : summary.recommendedStore;

  return (
    <>
      {/* Toast Notification when an ingredient is added */}
      {toastMessage && !isCartOpen && (
        <div className="fixed bottom-20 right-4 z-[55] max-w-xs rounded-2xl bg-stone-900 text-white px-4 py-2.5 text-xs font-semibold shadow-xl border border-amber-400/40 flex items-center gap-2.5 animate-fade-in">
          <FontAwesomeIcon icon={faCheck} className="text-emerald-400 shrink-0" />
          <span className="truncate">{toastMessage}</span>
          <button
            type="button"
            onClick={openCart}
            className="text-amber-300 hover:text-amber-200 underline shrink-0 ml-1"
          >
            View Cart
          </button>
        </div>
      )}

      {/* Floating Grocery Cart Pill */}
      <button
        type="button"
        onClick={openCart}
        aria-label="Open ChefMate Grocery Cart"
        className="fixed bottom-4 right-4 z-[45] flex items-center gap-2.5 rounded-full bg-amber-950 hover:bg-amber-900 text-white px-4 py-2.5 shadow-xl border border-amber-500/40 transition-all hover:scale-[1.02]"
      >
        <div className="relative">
          <FontAwesomeIcon icon={faCartShopping} className="text-amber-300 text-sm" />
          {items.length > 0 && (
            <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold flex items-center justify-center">
              {items.length}
            </span>
          )}
        </div>
        <span className="text-xs sm:text-sm font-bold">
          {items.length > 0 ? `Grocery Cart (${items.length})` : "Grocery Cart"}
        </span>
        {items.length > 0 && (
          <span className="hidden sm:inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
            Best ~₹{Math.min(summary.blinkitGrandTotal, summary.zeptoGrandTotal)}
          </span>
        )}
      </button>

      {/* Slide-Over Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[70] flex justify-end bg-stone-950/65 backdrop-blur-xs">
          <div
            className="flex-1"
            onClick={closeCart}
            aria-label="Close grocery cart overlay"
          />

          <aside className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-amber-200 flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-amber-50 via-white to-emerald-50 border-b border-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-xs">
                  <FontAwesomeIcon icon={faCartShopping} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-amber-950 leading-tight">
                    Smart Grocery Cart ({comparedItems.length})
                  </h2>
                  <p className="text-[11px] text-stone-600">
                    Blinkit vs Zepto price comparison &amp; direct 10-min order
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {comparedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-50"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeCart}
                  className="w-8 h-8 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-950 flex items-center justify-center"
                  aria-label="Close cart drawer"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>
            </div>

            {/* Pincode & Quick Add Item Bar */}
            <div className="px-5 py-3 bg-amber-50/50 border-b border-amber-100 space-y-2.5">
              <form onSubmit={handleQuickAdd} className="flex gap-2">
                <input
                  type="text"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  placeholder="Koi item kam hai? Add karein (e.g. Paneer, Dhaniya)"
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-amber-200 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shrink-0 flex items-center gap-1"
                >
                  <FontAwesomeIcon icon={faPlus} />
                  <span>Add</span>
                </button>
              </form>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-stone-600">
                  <FontAwesomeIcon icon={faLocationDot} className="text-amber-600" />
                  <span>Pincode:</span>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="e.g. 400001"
                    maxLength={6}
                    className="w-20 px-2 py-0.5 rounded-lg bg-white border border-amber-200 text-[11px] font-semibold text-stone-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                {comparedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyShoppingList}
                    className="text-[11px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1"
                  >
                    <FontAwesomeIcon icon={copiedList ? faCheck : faCopy} />
                    <span>{copiedList ? "Copied!" : "Copy List"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {comparedItems.length === 0 ? (
                <div className="text-center py-8 space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl">
                    <FontAwesomeIcon icon={faCartShopping} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-stone-900 text-base">
                      Aapka Grocery Cart abhi khali hai
                    </h3>
                    <p className="text-xs text-stone-500 max-w-xs mx-auto leading-relaxed">
                      Kitchen Assistant, Patient Diet, ya Recipe page me kisi bhi missing ingredient par{" "}
                      <strong>+ Cart</strong> dabayein, ya neeche se quick-add karein:
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {QUICK_ADD_STAPLES.map((staple) => (
                      <button
                        key={staple}
                        type="button"
                        onClick={() =>
                          addItem({ name: staple, sourceRecipe: "Quick Staple" })
                        }
                        className="px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-semibold text-amber-950 transition-colors"
                      >
                        + {staple}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Blinkit vs Zepto Price Comparison Card */}
                  <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-purple-50/50 p-4 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                        <FontAwesomeIcon icon={faTag} className="text-amber-600" />
                        <span>Blinkit vs Zepto Price Comparison</span>
                      </span>
                      {isComparingAi && (
                        <span className="text-[11px] font-semibold text-amber-700">
                          Updating estimates...
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {/* Blinkit Card */}
                      <div
                        className={`rounded-2xl p-3 border-2 transition-all space-y-2 ${
                          summary.recommendedStore === "blinkit"
                            ? "bg-[#FFFBEB] border-[#F8CB46] shadow-sm"
                            : "bg-white border-stone-200"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-extrabold text-sm text-stone-900">
                            blink<span className="text-emerald-700">it</span>
                          </span>
                          {summary.recommendedStore === "blinkit" && (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold">
                              BEST PRICE
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="text-xl font-extrabold text-stone-950">
                            ₹{summary.blinkitGrandTotal}
                          </div>
                          <div className="text-[11px] text-stone-500">
                            Items ₹{summary.blinkitSubtotal} +{" "}
                            {summary.blinkitDeliveryFee === 0
                              ? "FREE delivery"
                              : `₹${summary.blinkitDeliveryFee} fee`}
                          </div>
                          <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                            ⚡ 10–14 mins est.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenAllOnStore("blinkit")}
                          className="w-full py-2 px-2.5 rounded-xl bg-[#F8CB46] hover:bg-[#f2be22] text-stone-950 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                        >
                          <span>Order on Blinkit</span>
                          <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-[10px]" />
                        </button>
                      </div>

                      {/* Zepto Card */}
                      <div
                        className={`rounded-2xl p-3 border-2 transition-all space-y-2 ${
                          summary.recommendedStore === "zepto"
                            ? "bg-purple-50/70 border-purple-500 shadow-sm"
                            : "bg-white border-stone-200"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-extrabold text-sm text-[#4B1377]">
                            zepto
                          </span>
                          {summary.recommendedStore === "zepto" && (
                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold">
                              BEST PRICE
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="text-xl font-extrabold text-stone-950">
                            ₹{summary.zeptoGrandTotal}
                          </div>
                          <div className="text-[11px] text-stone-500">
                            Items ₹{summary.zeptoSubtotal} +{" "}
                            {summary.zeptoDeliveryFee === 0
                              ? "FREE delivery"
                              : `₹${summary.zeptoDeliveryFee} fee`}
                          </div>
                          <div className="text-[10px] text-purple-700 font-semibold mt-0.5">
                            ⚡ 10–12 mins est.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenAllOnStore("zepto")}
                          className="w-full py-2 px-2.5 rounded-xl bg-[#5A189A] hover:bg-[#48127c] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                        >
                          <span>Order on Zepto</span>
                          <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-[10px]" />
                        </button>
                      </div>
                    </div>

                    {/* Recommendation & Sequential 1-Tap Order Queue */}
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-950 space-y-1.5">
                      <div className="font-bold flex items-center gap-1.5">
                        <FontAwesomeIcon icon={faBolt} className="text-emerald-600" />
                        {summary.recommendedStore === "tie" ? (
                          <span>
                            Blinkit aur Zepto dono par lagbhag same total (₹{summary.blinkitGrandTotal}) hai.
                          </span>
                        ) : (
                          <span>
                            {summary.recommendedStore === "zepto" ? "Zepto" : "Blinkit"} par{" "}
                            <strong>₹{summary.savingsAmount} sasta</strong> padega
                            {summary.splitSavingsVsRecommended > 4
                              ? ` (split order se ₹${summary.splitSavingsVsRecommended} aur bach sakte hain)`
                              : ""}
                            .
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleOrderNextItem(preferredStore)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs"
                        >
                          <span>
                            1-Tap Add Next ({unorderedCount > 0 ? `${unorderedCount} left` : "All opened"}) on{" "}
                            {preferredStore === "zepto" ? "Zepto" : "Blinkit"}
                          </span>
                          <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-[9px]" />
                        </button>
                      </div>
                    </div>

                    {popupNotice && (
                      <div className="rounded-xl bg-amber-100 border border-amber-300 px-3 py-2 text-[11px] font-medium text-amber-950">
                        {popupNotice}
                      </div>
                    )}

                    <p className="text-[10px] text-stone-500 leading-snug">
                      Note: Ye estimated Indian retail prices (₹) hain. Kisi bhi Blinkit/Zepto button par click karke aap seedha live store page par confirm price dekh kar 1-tap order kar sakte hain{pincode ? ` (Pincode: ${pincode})` : ""}.
                    </p>
                  </div>

                  {/* Individual Cart Items */}
                  <div className="space-y-2.5">
                    {comparedItems.map((item) => {
                      const orderedOn = item.cartItem.orderedOn;
                      return (
                        <div
                          key={item.cartItem.id}
                          className={`rounded-2xl border p-3.5 transition-all space-y-2.5 ${
                            orderedOn
                              ? "bg-emerald-50/40 border-emerald-200"
                              : "bg-white border-amber-200/80 shadow-xs"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="font-bold text-sm text-stone-900 truncate">
                                  {item.displayName}
                                </h4>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                                  {item.packSize}
                                </span>
                                {orderedOn && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                    ✓ Opened on {orderedOn === "blinkit" ? "Blinkit" : "Zepto"}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-500 mt-0.5">
                                {item.cartItem.neededAmount
                                  ? `Recipe needs: ${item.cartItem.neededAmount}`
                                  : item.category}
                                {item.cartItem.sourceRecipe
                                  ? ` · from ${item.cartItem.sourceRecipe}`
                                  : ""}
                              </div>
                            </div>

                            {/* Quantity Stepper & Delete */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <div className="flex items-center border border-amber-200 rounded-lg bg-amber-50/60">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.cartItem.id, -1)}
                                  className="w-6 h-6 text-amber-900 hover:bg-amber-100 flex items-center justify-center rounded-l-lg"
                                  aria-label={`Decrease quantity for ${item.displayName}`}
                                >
                                  <FontAwesomeIcon icon={faMinus} className="text-[10px]" />
                                </button>
                                <span className="w-6 text-center text-xs font-extrabold text-amber-950">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.cartItem.id, 1)}
                                  className="w-6 h-6 text-amber-900 hover:bg-amber-100 flex items-center justify-center rounded-r-lg"
                                  aria-label={`Increase quantity for ${item.displayName}`}
                                >
                                  <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(item.cartItem.id)}
                                className="w-7 h-7 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                                aria-label={`Remove ${item.displayName}`}
                              >
                                <FontAwesomeIcon icon={faTrash} className="text-xs" />
                              </button>
                            </div>
                          </div>

                          {/* Item-Level Direct Blinkit & Zepto Price + Order Links */}
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openSingleItemOnStore(
                                  item.cartItem.id,
                                  item.blinkitUrl,
                                  "blinkit"
                                )
                              }
                              className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                                item.cheaperStore === "blinkit"
                                  ? "bg-[#FFFBEB] border-[#F8CB46] text-stone-950 hover:bg-[#fef3c7]"
                                  : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-amber-50"
                              }`}
                            >
                              <span className="flex items-center gap-1">
                                <span>Blinkit</span>
                                <span className="font-extrabold">₹{item.blinkitTotal}</span>
                                {item.cheaperStore === "blinkit" && item.savingsPerUnit > 0 && (
                                  <span className="text-[9px] text-emerald-700 font-extrabold">
                                    (-₹{item.savingsPerUnit * item.quantity})
                                  </span>
                                )}
                              </span>
                              <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-[10px] opacity-70" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                openSingleItemOnStore(
                                  item.cartItem.id,
                                  item.zeptoUrl,
                                  "zepto"
                                )
                              }
                              className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                                item.cheaperStore === "zepto"
                                  ? "bg-purple-50 border-purple-400 text-[#4B1377] hover:bg-purple-100"
                                  : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-purple-50/50"
                              }`}
                            >
                              <span className="flex items-center gap-1">
                                <span>Zepto</span>
                                <span className="font-extrabold">₹{item.zeptoTotal}</span>
                                {item.cheaperStore === "zepto" && item.savingsPerUnit > 0 && (
                                  <span className="text-[9px] text-emerald-700 font-extrabold">
                                    (-₹{item.savingsPerUnit * item.quantity})
                                  </span>
                                )}
                              </span>
                              <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-[10px] opacity-70" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
