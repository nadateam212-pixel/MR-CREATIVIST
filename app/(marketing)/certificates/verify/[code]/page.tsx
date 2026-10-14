import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ShieldCheck,
  XCircle
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  certificatePdfPath,
  normalizeCertificateCode
} from "@/lib/certificate-url";
import connectMongoDB from "@/lib/mongodb";
import CertificateCredential from "@/models/CertificateCredential";

export const metadata: Metadata = {
  title: "Verify Certificate",
  description: "Verify an MR Creativist academic course completion credential."
};

function formatDate(value: unknown) {
  const date = new Date(String(value ?? ""));
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(date);
}

export default async function VerifyCertificatePage({
  params
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const code = normalizeCertificateCode(rawCode);
  await connectMongoDB();
  const credential = code
    ? await CertificateCredential.findOne({ verificationCode: code }).lean()
    : null;
  const verified = String(credential?.status ?? "").toLowerCase() === "issued";

  return (
    <div className="content-frame py-8 sm:py-12">
      <Card className="mx-auto max-w-4xl overflow-hidden">
        <div
          className={`h-2 w-full ${verified ? "bg-emerald-500" : "bg-rose-500"}`}
        />
        <CardHeader className="border-b border-[hsl(var(--border))] bg-[hsl(var(--muted))]/30">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Badge
                className={
                  verified
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-600"
                    : "border-rose-500/35 bg-rose-500/10 text-rose-600"
                }
              >
                {verified ? (
                  <CheckCircle2 className="mr-1 size-3.5" />
                ) : (
                  <XCircle className="mr-1 size-3.5" />
                )}
                {verified ? "Verified credential" : "Credential not verified"}
              </Badge>
              <CardTitle className="mt-4 text-2xl sm:text-3xl">
                Certificate verification
              </CardTitle>
              <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">
                This public record confirms whether a certificate was issued by
                MR Creativist and remains valid.
              </p>
            </div>
            <ShieldCheck
              className={`size-12 ${verified ? "text-emerald-500" : "text-rose-500"}`}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-6 p-5 sm:p-7">
          {credential ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[hsl(var(--border))] p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
                    Learner
                  </p>
                  <p className="mt-2 text-lg font-black">
                    {String(credential.learnerName ?? "Learner")}
                  </p>
                </div>
                <div className="rounded-xl border border-[hsl(var(--border))] p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
                    Credential code
                  </p>
                  <p className="mt-2 font-mono text-lg font-black">{code}</p>
                </div>
                <div className="rounded-xl border border-[hsl(var(--border))] p-4 sm:col-span-2">
                  <div className="flex items-start gap-3">
                    <Award className="mt-0.5 size-5 shrink-0 text-[hsl(var(--primary))]" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
                        Completed course
                      </p>
                      <p className="mt-2 text-xl font-black">
                        {String(
                          credential.courseTitle ??
                            "Professional Learning Program"
                        )}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[hsl(var(--border))] p-4">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <CalendarDays className="size-4 text-[hsl(var(--primary))]" />
                    Issued date
                  </div>
                  <p className="mt-2 text-sm">
                    {formatDate(credential.issuedAt)}
                  </p>
                </div>
                <div className="rounded-xl border border-[hsl(var(--border))] p-4">
                  <p className="text-sm font-bold">Current status</p>
                  <p
                    className={`mt-2 text-sm font-black uppercase ${verified ? "text-emerald-600" : "text-rose-600"}`}
                  >
                    {verified
                      ? "Issued and valid"
                      : String(credential.status ?? "Invalid")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {verified ? (
                  <Button asChild>
                    <Link href={certificatePdfPath(code)} target="_blank">
                      <Award className="size-4" />
                      Open official PDF
                    </Link>
                  </Button>
                ) : null}
                <Button asChild variant="outline">
                  <Link href="/courses">Browse courses</Link>
                </Button>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center">
              <XCircle className="mx-auto size-9 text-rose-500" />
              <h2 className="mt-4 text-xl font-black">Certificate not found</h2>
              <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
                No MR Creativist credential matches code {code || "provided"}.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
