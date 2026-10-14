import { brand } from "@/lib/brand";
import { escapeHtml, sendEmail, sendNotificationEmail, type EmailDeliveryResult } from "@/lib/email";
import { env } from "@/lib/env";
import { absoluteUrl } from "@/lib/site-url";

type RecordLike = Record<string, unknown>;

function text(value: unknown, fallback = "") {
  return String(value ?? fallback).trim();
}

function email(value: unknown) {
  return text(value).toLowerCase();
}

function supportNotificationEmail() {
  return email(env("SUPPORT_NOTIFICATION_EMAIL") || env("EMAIL_REPLY_TO") || brand.email);
}

function formattedDate(value: unknown) {
  const date = value instanceof Date ? value : new Date(String(value ?? ""));
  return Number.isNaN(date.getTime())
    ? "To be confirmed"
    : new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Kigali" }).format(date);
}

function footer() {
  return `<p style="margin-top:24px;font-size:12px;color:#64748b">${escapeHtml(brand.name)} · ${escapeHtml(brand.email)} · ${escapeHtml(brand.phones.join(" / "))}</p>`;
}

export async function sendBookingCreatedEmails(
  booking: RecordLike,
  service: RecordLike,
  expert?: RecordLike | null
) {
  const clientEmail = email(booking.clientEmail);
  const expertEmail = email(expert?.email);
  const clientName = text(booking.clientName, "there");
  const expertName = text(expert?.name ?? service.expertName, "MR Creativist consultant");
  const serviceTitle = text(service.title, "Consulting session");
  const sessionType = text(booking.sessionType, "Consulting session");
  const schedule = formattedDate(booking.scheduledFor);
  const bookingUrl = absoluteUrl("/dashboard/consulting-bookings");

  const client = await sendEmail({
    to: clientEmail,
    subject: `Booking received: ${serviceTitle}`,
    text: `Hi ${clientName}, your ${serviceTitle} booking request with ${expertName} was received for ${schedule}. Session type: ${sessionType}. We will email you when it is confirmed.`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.7;color:#0f172a"><h2>Booking request received</h2><p>Hi ${escapeHtml(clientName)}, we received your booking request.</p><p><strong>Service:</strong> ${escapeHtml(serviceTitle)}<br><strong>Consultant:</strong> ${escapeHtml(expertName)}<br><strong>Session:</strong> ${escapeHtml(sessionType)}<br><strong>Requested time:</strong> ${escapeHtml(schedule)}</p><p><a href="${bookingUrl}">View your bookings</a></p>${footer()}</div>`,
    headers: { "X-MRCreativist-Purpose": "booking-client-confirmation" }
  });

  let consultant: EmailDeliveryResult | null = null;
  if (expertEmail && expertEmail !== clientEmail) {
    consultant = await sendNotificationEmail({
      to: expertEmail,
      replyTo: clientEmail,
      subject: `New consulting booking: ${serviceTitle}`,
      text: `${clientName} (${clientEmail}) requested ${sessionType} for ${schedule}. Open your dashboard to review the booking.`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.7;color:#0f172a"><h2>New consulting booking</h2><p><strong>Client:</strong> ${escapeHtml(clientName)} (${escapeHtml(clientEmail)})<br><strong>Service:</strong> ${escapeHtml(serviceTitle)}<br><strong>Session:</strong> ${escapeHtml(sessionType)}<br><strong>Requested time:</strong> ${escapeHtml(schedule)}</p><p><a href="${bookingUrl}">Review booking</a></p>${footer()}</div>`,
      headers: { "X-MRCreativist-Purpose": "booking-consultant-notification" }
    });
  }

  return { client, consultant };
}

export async function sendContactReceivedEmails(message: RecordLike) {
  const senderEmail = email(message.email);
  const senderName = text(message.name, "there");
  const subject = text(message.subject, "Support request");
  const body = text(message.message);

  const acknowledgement = await sendEmail({
    to: senderEmail,
    subject: `We received your message: ${subject}`,
    text: `Hi ${senderName}, we received your message and will reply as soon as possible. Subject: ${subject}.`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.7;color:#0f172a"><h2>We received your message</h2><p>Hi ${escapeHtml(senderName)}, thank you for contacting ${escapeHtml(brand.name)}. Our team will reply as soon as possible.</p><p><strong>Subject:</strong> ${escapeHtml(subject)}</p>${footer()}</div>`,
    headers: { "X-MRCreativist-Purpose": "contact-acknowledgement" }
  });

  const support = await sendNotificationEmail({
    to: supportNotificationEmail(),
    replyTo: senderEmail,
    subject: `New contact: ${subject}`,
    text: `From: ${senderName} <${senderEmail}>\n\n${body}`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.7;color:#0f172a"><h2>New contact message</h2><p><strong>From:</strong> ${escapeHtml(senderName)} &lt;${escapeHtml(senderEmail)}&gt;<br><strong>Subject:</strong> ${escapeHtml(subject)}</p><div style="white-space:pre-wrap">${escapeHtml(body)}</div>${footer()}</div>`,
    headers: { "X-MRCreativist-Purpose": "contact-support-notification" }
  });

  return { acknowledgement, support };
}

export async function sendNewsletterConfirmationEmail(subscriber: RecordLike) {
  const subscriberEmail = email(subscriber.email);
  const name = text(subscriber.name, subscriberEmail.split("@")[0] || "there");
  return sendEmail({
    to: subscriberEmail,
    subject: `You are subscribed to ${brand.name}`,
    text: `Hi ${name}, your ${brand.name} newsletter subscription is active.`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.7;color:#0f172a"><h2>Subscription confirmed</h2><p>Hi ${escapeHtml(name)}, your ${escapeHtml(brand.name)} newsletter subscription is active.</p><p><a href="${absoluteUrl("/")}">Explore Mr Creativist</a></p>${footer()}</div>`,
    headers: { "X-MRCreativist-Purpose": "newsletter-confirmation" }
  });
}

export async function sendCourseEnrollmentConfirmationEmail(input: {
  learnerEmail: string;
  learnerName: string;
  courseTitle: string;
  paidAmount?: number;
  currency?: string;
}) {
  const courseUrl = absoluteUrl("/dashboard/my-courses");
  const amount = Number(input.paidAmount ?? 0);
  const paymentLine = amount > 0 ? `Payment recorded: ${input.currency ?? "FRW"} ${amount.toLocaleString("en")}.` : "This enrollment is free.";
  return sendEmail({
    to: email(input.learnerEmail),
    subject: `Enrollment confirmed: ${input.courseTitle}`,
    text: `Hi ${input.learnerName}, you are enrolled in ${input.courseTitle}. ${paymentLine} Open your course: ${courseUrl}`,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.7;color:#0f172a"><h2>Course enrollment confirmed</h2><p>Hi ${escapeHtml(input.learnerName)}, you are enrolled in <strong>${escapeHtml(input.courseTitle)}</strong>.</p><p>${escapeHtml(paymentLine)}</p><p><a href="${courseUrl}">Open my courses</a></p>${footer()}</div>`,
    headers: { "X-MRCreativist-Purpose": "course-enrollment-confirmation" }
  });
}
