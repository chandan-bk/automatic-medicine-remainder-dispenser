import { useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { careStore } from "@/lib/care-store";
import { sendCaregiverAlert } from "@/lib/caregiver-alert.functions";

export type AlertPayload = {
  kind: "missed" | "refill";
  medName: string;
  message: string;
  channels?: string[];
};

export function useCaregiverAlert() {
  const sendEmail = useServerFn(sendCaregiverAlert);

  const logAndNotify = useCallback(
    async (payload: AlertPayload) => {
      // Record the alert in the local app log first
      const alert = careStore.logAlert({
        kind: payload.kind,
        medName: payload.medName,
        message: payload.message,
        channels: payload.channels ?? ["email"],
      });

      // Attempt to send a real email to the caregiver via Resend
      const { caregiver } = careStore.getState();
      if (!caregiver.email) return alert;

      try {
        const result = await sendEmail({
          data: {
            to: caregiver.email,
            caregiverName: caregiver.name,
            medName: payload.medName,
            message: payload.message,
            kind: payload.kind,
          },
        });

        if (!result.ok) {
          console.error("Caregiver email failed:", result.error);
        }
      } catch (err) {
        console.error("Caregiver email exception:", err);
      }

      return alert;
    },
    [sendEmail],
  );

  return { logAndNotify };
}
