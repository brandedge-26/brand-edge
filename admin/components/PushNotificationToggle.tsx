"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { isPushSupported, getExistingSubscription, subscribeToPush, unsubscribeFromPush } from "@/lib/push";

const BellIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
  </svg>
);
const BellOffIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    <path d="M18.63 13A17.89 17.89 0 0 1 18 8"/>
    <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/>
    <path d="M18 8a6 6 0 0 0-9.33-5"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

export default function PushNotificationToggle() {
  const { toast } = useToast();
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isPushSupported()) { setChecked(true); return; }
    setSupported(true);
    setPermission(Notification.permission);
    getExistingSubscription()
      .then((sub) => setSubscribed(!!sub))
      .finally(() => setChecked(true));
  }, []);

  if (!checked || !supported) return null;

  const handleClick = async () => {
    if (busy) return;

    if (subscribed) {
      setBusy(true);
      try {
        await unsubscribeFromPush();
        setSubscribed(false);
        toast("Notifications disabled.");
      } catch {
        toast("Failed to disable notifications.", "error");
      } finally {
        setBusy(false);
      }
      return;
    }

    // Must be the first thing in the click handler, synchronously, or the
    // browser silently ignores the permission request.
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") {
      toast("Notifications permission denied.", "error");
      return;
    }
    setBusy(true);
    try {
      await subscribeToPush();
      setSubscribed(true);
      toast("Notifications enabled.");
    } catch {
      toast("Failed to enable notifications.", "error");
    } finally {
      setBusy(false);
    }
  };

  const blocked = permission === "denied";

  return (
    <button
      onClick={handleClick}
      disabled={blocked || busy}
      title={
        blocked
          ? "Notifications blocked — enable in your browser settings"
          : subscribed
          ? "Disable overdue-payment notifications"
          : "Enable overdue-payment notifications"
      }
      style={{
        background: "transparent",
        border: "1px solid var(--border)",
        color: blocked ? "var(--border)" : subscribed ? "#ff6a00" : "var(--muted)",
        cursor: blocked || busy ? "not-allowed" : "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        width: 32, height: 32, borderRadius: 0, flexShrink: 0,
        opacity: busy ? 0.6 : 1,
      }}
    >
      {subscribed ? <BellIcon /> : <BellOffIcon />}
    </button>
  );
}
