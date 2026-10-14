import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ sendEmail: vi.fn() }));

vi.mock("@/lib/email", () => ({
  sendEmail: mocks.sendEmail,
  sendNotificationEmail: mocks.sendEmail,
  escapeHtml: (value: unknown) => String(value ?? "").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}));

import {
  sendBookingCreatedEmails,
  sendContactReceivedEmails,
  sendCourseEnrollmentConfirmationEmail,
  sendNewsletterConfirmationEmail
} from "@/lib/transactional-email";

type SentEmailInput = {
  headers: Record<string, string>;
  replyTo?: string;
};

describe("automatic transactional emails", () => {
  beforeEach(() => {
    mocks.sendEmail.mockReset();
    mocks.sendEmail.mockResolvedValue({ ok: true, provider: "smtp", message: "sent" });
  });

  it("emails both the client and consultant for a booking", async () => {
    await sendBookingCreatedEmails(
      {
        clientName: "Client Name",
        clientEmail: "client@example.com",
        sessionType: "Video call",
        scheduledFor: new Date("2026-07-22T10:00:00Z")
      },
      { title: "Business consultation", expertName: "Consultant" },
      { name: "Consultant", email: "consultant@example.com" }
    );

    const calls = mocks.sendEmail.mock.calls as Array<[SentEmailInput]>;
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
    expect(calls.map(([input]) => input.headers["X-MRCreativist-Purpose"])).toEqual([
      "booking-client-confirmation",
      "booking-consultant-notification"
    ]);
  });

  it("acknowledges contact messages and alerts support", async () => {
    await sendContactReceivedEmails({
      name: "Customer",
      email: "customer@example.com",
      subject: "Need help",
      message: "Please help me with my account."
    });

    const calls = mocks.sendEmail.mock.calls as Array<[SentEmailInput]>;
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
    expect(calls[1]?.[0].replyTo).toBe("customer@example.com");
  });

  it("sends newsletter and course enrollment confirmations", async () => {
    await sendNewsletterConfirmationEmail({ email: "reader@example.com", name: "Reader" });
    await sendCourseEnrollmentConfirmationEmail({
      learnerEmail: "learner@example.com",
      learnerName: "Learner",
      courseTitle: "AI Course",
      paidAmount: 1000,
      currency: "FRW"
    });

    const calls = mocks.sendEmail.mock.calls as Array<[SentEmailInput]>;
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
    expect(calls[1]?.[0].headers["X-MRCreativist-Purpose"]).toBe("course-enrollment-confirmation");
  });
});
