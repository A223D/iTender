"use client";

import { DatePicker } from "@/components/ui/date-picker";
import { COMPENSATION_TYPES } from "@/lib/campaign-constants";
import { addDays } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type CouponState =
  | { status: "idle" }
  | { status: "validating" }
  | { status: "valid"; discount: number }
  | { status: "invalid"; message: string };

export function Step3Fields({
  compensationType,
  compensationDetails,
  creatorsNeeded,
  deadline,
  couponInput,
  coupon,
  showCoupon,
  setField,
  onCouponInputChange,
  onApplyCoupon,
  onCreatorsNeededKeyDown,
}: {
  compensationType: string;
  compensationDetails: string;
  creatorsNeeded: string;
  deadline: string;
  couponInput: string;
  coupon: CouponState;
  /** Only shown while publishing requires a coupon (NEXT_PUBLIC_PUBLISH_REQUIRES_COUPON). */
  showCoupon: boolean;
  setField: (key: "compensationType" | "compensationDetails" | "creatorsNeeded" | "deadline", value: string) => void;
  onCouponInputChange: (v: string) => void;
  onApplyCoupon: () => void;
  onCreatorsNeededKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="space-y-7">
      {/* Compensation type */}
      <div>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-fg">
          Compensation type <span className="text-fg-muted">*</span>
        </p>
        <div className="space-y-2">
          {COMPENSATION_TYPES.map((ct) => {
            const selected = compensationType === ct.value;
            return (
              <button
                key={ct.value}
                type="button"
                onClick={() => setField("compensationType", ct.value)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  selected
                    ? " border-line-strong bg-tile"
                    : " border-line bg-tile hover:border-line-strong"
                }`}
              >
                <div
                  className={`h-4 w-4 shrink-0 rounded-full border-2 transition ${
                    selected ? "border-fg bg-fg" : " border-line-strong"
                  }`}
                />
                <div>
                  <p className="text-sm font-semibold text-fg">{ct.label}</p>
                  <p className="text-xs text-fg-subtle">{ct.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compensation details */}
      <div>
        <span className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-fg">
          Compensation details{" "}
          <span className="font-normal normal-case tracking-normal text-fg-subtle">· Optional</span>
        </span>
        <Input
          type="text"
          value={compensationDetails}
          onChange={(e) => setField("compensationDetails", e.target.value)}
          placeholder="e.g. Free dinner for 2 + $100 cash"
          className="py-3.5"
        />
      </div>

      {/* Creators needed */}
      <div>
        <span className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-fg">
          Creators needed <span className="text-fg-muted">*</span>
        </span>
        <Input
          type="number"
          min={1}
          value={creatorsNeeded}
          onChange={(e) => setField("creatorsNeeded", e.target.value)}
          onKeyDown={onCreatorsNeededKeyDown}
          className="py-3.5"
        />
      </div>

      {/* Deadline */}
      <div>
        <span className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-fg">
          Application deadline <span className="text-fg-muted">*</span>
        </span>
        <DatePicker
          value={deadline}
          onChange={(v) => setField("deadline", v)}
          min={addDays(1)}
          max={addDays(180)}
          placeholder="Select a deadline"
        />
      </div>

      {/* Coupon code */}
      {showCoupon ? (
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-fg">
            Coupon code <span className="text-fg-muted">*</span>
          </p>
          <div className="flex gap-2">
            <Input
              type="text"
              value={couponInput}
              onChange={(e) => onCouponInputChange(e.target.value)}
              placeholder="e.g. LAUNCH100"
              className="flex-1 py-3.5 uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal"
            />
            <Button
              variant="secondary"
              shape="rounded"
              size="lg"
              onClick={onApplyCoupon}
              disabled={coupon.status === "validating" || !couponInput.trim()}
            >
              {coupon.status === "validating" ? "Checking..." : "Apply"}
            </Button>
          </div>
          {coupon.status === "valid" ? (
            <p className="mt-2 text-sm font-semibold text-fg-muted">
              {coupon.discount === 100
                ? "100% off - campaign will go live for free"
                : "This code doesn't cover the full price, so it can't publish a campaign yet."}
            </p>
          ) : null}
          {coupon.status === "invalid" ? (
            <p className="mt-2 text-sm text-danger">{coupon.message}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
