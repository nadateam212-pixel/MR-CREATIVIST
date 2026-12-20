import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms and Conditions" };
const sections = [
  ["Accounts", "Provide accurate account information and maintain the security of your credentials. Different platform roles may require application, review or verification."],
  ["Learning and content", "Use learning materials and creator tools within the permissions granted. Uploaded or published content must respect applicable law, intellectual property rights and community safety. Users are responsible for content they submit."],
  ["Marketplace and work", "Sellers and providers are responsible for accurate listing descriptions, fulfillment and communication. Buyers should review prices, terms, delivery information and purchase details before confirming an order. Job, consulting and freelance opportunities are subject to their specific arrangements."],
  ["Payments and refunds", "The payment method, price and applicable fees are displayed before confirmation. Payment processing and refunds follow the relevant provider terms and the platform refund policy. Wallet functionality is available on the website."],
  ["AI tools", "AI-generated results may contain inaccuracies. Review results before using or publishing them and avoid submitting confidential information without authorization."],
  ["Acceptable use and service availability", "Do not use MR Creativist for unlawful, deceptive, abusive or infringing activity. We may restrict access when needed to protect users or the service. Features may change and availability depends on service and provider conditions."],
  ["Ending use and support", "You may stop using MR Creativist and request account deletion. Contact support about payments, disputes, access or these terms."]
];
export default function TermsPage() {
  return <article className="mx-auto max-w-3xl space-y-6 px-4 py-8"><h1 className="text-3xl font-black">MR Creativist Terms and Conditions</h1><p className="text-sm text-[hsl(var(--muted-foreground))]">Effective December 20, 2026</p>{sections.map(([title,text]) => <section key={title} className="space-y-2"><h2 className="text-lg font-bold">{title}</h2><p className="text-sm leading-7">{text}</p></section>)}<div className="flex flex-wrap gap-4 text-sm font-semibold"><Link href="/privacy" className="underline">Privacy policy</Link><Link href="/refund-policy" className="underline">Refund policy</Link><Link href="/delete-account" className="underline">Delete account</Link><Link href="/contact" className="underline">Contact support</Link></div></article>;
}
