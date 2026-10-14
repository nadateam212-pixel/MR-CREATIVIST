"use client";

import { useState } from "react";
import { LocateFixed, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  emptyBillingAddress,
  type BillingAddressValue
} from "@/lib/billing-address";

export function BillingAddressFields({
  value,
  onChange,
  disabled = false,
  compact = false,
  showPostalCode = true
}: {
  value: BillingAddressValue;
  onChange: (value: BillingAddressValue) => void;
  disabled?: boolean;
  compact?: boolean;
  showPostalCode?: boolean;
}) {
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const address = { ...emptyBillingAddress, ...value };

  function update(field: keyof BillingAddressValue, nextValue: string) {
    onChange({ ...address, [field]: nextValue });
  }

  function useLiveLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("Live location is not supported by this browser.");
      return;
    }

    setLocating(true);
    setLocationMessage("Waiting for location permission...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = Number(position.coords.latitude.toFixed(6));
        const longitude = Number(position.coords.longitude.toFixed(6));
        onChange({
          ...address,
          addressLine1: address.addressLine1 || "Live GPS location",
          city: address.city || "Current location",
          country: address.country || "Rwanda",
          latitude,
          longitude
        });
        setLocationMessage(
          `Live location captured: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
        );
        setLocating(false);
      },
      (error) => {
        setLocationMessage(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Enter your address manually."
            : "Live location could not be captured. Enter your address manually."
        );
        setLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 12_000,
        maximumAge: 60_000
      }
    );
  }

  return (
    <fieldset className="grid gap-2" disabled={disabled}>
      <div className="flex items-center justify-between gap-3">
        <legend className="text-sm font-medium">Billing address</legend>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8"
          onClick={useLiveLocation}
          disabled={locating || disabled}
        >
          {locating ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <LocateFixed className="size-3.5" />
          )}
          {locating ? "Locating..." : "Use live location"}
        </Button>
      </div>
      <Input
        value={address.addressLine1}
        onChange={(event) => update("addressLine1", event.target.value)}
        placeholder="Street, village, or building"
        autoComplete="street-address"
        required
      />
      <div
        className={`grid gap-2 ${compact ? "grid-cols-2" : "sm:grid-cols-2"}`}
      >
        <Input
          value={address.city}
          onChange={(event) => update("city", event.target.value)}
          placeholder="City or district"
          autoComplete="address-level2"
          required
        />
        <Input
          value={address.country}
          onChange={(event) => update("country", event.target.value)}
          placeholder="Country"
          autoComplete="country-name"
          required
        />
      </div>
      {showPostalCode ? (
        <Input
          value={address.postalCode ?? ""}
          onChange={(event) => update("postalCode", event.target.value)}
          placeholder="Postal code (optional)"
          autoComplete="postal-code"
        />
      ) : null}
      {locationMessage ? (
        <p
          role="status"
          className="text-xs leading-5 text-[hsl(var(--muted-foreground))]"
        >
          {locationMessage}
        </p>
      ) : null}
    </fieldset>
  );
}
