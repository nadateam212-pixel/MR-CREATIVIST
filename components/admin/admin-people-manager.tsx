"use client";

import { useState } from "react";
import Link from "next/link";
import { Archive, BadgeCheck, CheckCircle2, ExternalLink, Eye, MessageSquare, RotateCcw, Share2, ShieldOff, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminActionMenu } from "@/components/admin/admin-action-menu";

export type AdminPersonRow = {
  id: string;
  userId?: string;
  name: string;
  email?: string;
  role: string;
  title?: string;
  status: "active" | "review" | "suspended" | "draft" | "submitted" | "changes_requested" | "approved" | "published" | "archived";
  isVerified?: boolean;
  metric?: string;
  href?: string;
  publicHref?: string;
  archivePath?: string;
  updatePath?: string;
};

function statusTone(status: string) {
  if (status === "active" || status === "published") return "border-[hsl(var(--primary))]/35 text-[hsl(var(--primary))]";
  if (status === "review" || status === "draft") return "border-amber-500/35 text-amber-500";
  return "border-[hsl(var(--destructive))]/35 text-[hsl(var(--destructive))]";
}

export function AdminPeopleManager({
  title,
  rows: initialRows,
  emptyMessage = "No people found."
}: {
  title: string;
  rows: AdminPersonRow[];
  emptyMessage?: string;
}) {
  const [rows, setRows] = useState(initialRows);
  const [busy, setBusy] = useState("");
  const [selectedRow, setSelectedRow] = useState<AdminPersonRow | null>(initialRows[0] ?? null);

  function updateRow(id: string, patch: Partial<AdminPersonRow>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  async function setAccountStatus(row: AdminPersonRow, accountStatus: "active" | "suspended" | "review") {
    if (!row.userId) return;

    setBusy(`${row.id}:${accountStatus}`);
    try {
      const response = await fetch(`/api/admin/users/${row.userId}/roles`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountStatus })
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "User update failed.");

      updateRow(row.id, { status: payload.user?.accountStatus ?? accountStatus });
      toast.success(accountStatus === "suspended" ? "User blocked successfully." : "User activated successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "User update failed.");
    } finally {
      setBusy("");
    }
  }

  async function archiveProfile(row: AdminPersonRow) {
    if (!row.archivePath || !window.confirm(`Archive ${row.name}?`)) return;

    setBusy(`${row.id}:archive`);
    try {
      const response = await fetch(row.archivePath, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Archive failed.");

      updateRow(row.id, { status: "archived" });
      toast.success("Profile archived successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Archive failed.");
    } finally {
      setBusy("");
    }
  }

  async function deleteProfile(row: AdminPersonRow) {
    if (!row.archivePath || !window.confirm(`Permanently delete ${row.name}? This cannot be undone.`)) return;

    setBusy(`${row.id}:delete`);
    try {
      const separator = row.archivePath.includes("?") ? "&" : "?";
      const response = await fetch(`${row.archivePath}${separator}hard=1`, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Delete failed.");

      setRows((current) => current.filter((item) => item.id !== row.id));
      setSelectedRow((current) => (current?.id === row.id ? null : current));
      toast.success("Profile deleted successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed.");
    } finally {
      setBusy("");
    }
  }

  async function updateProfile(row: AdminPersonRow, patch: Record<string, unknown>, label: string) {
    if (!row.updatePath) return;

    setBusy(`${row.id}:${label}`);
    try {
      const response = await fetch(row.updatePath, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? `${label} failed.`);

      updateRow(row.id, {
        status: payload.status ?? payload.item?.status ?? (typeof patch.status === "string" ? patch.status : row.status),
        isVerified: Boolean(payload.isVerified ?? payload.item?.isVerified ?? patch.isVerified ?? row.isVerified)
      });
      toast.success(`${label} saved.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `${label} failed.`);
    } finally {
      setBusy("");
    }
  }

  function sharePerson(row: AdminPersonRow) {
    const text = `${row.name} - ${row.title ?? row.role} - ${row.publicHref ?? row.href ?? ""}`;
    void navigator.clipboard?.writeText(text);
    toast.success("Share summary copied.");
  }

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[64rem] text-left text-sm">
          <thead className="border-y border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]">
            <tr>
              <th className="p-4 font-medium">Person</th>
              <th className="p-4 font-medium">Role</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium">Metric</th>
              <th className="p-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[hsl(var(--border))]">
            {rows.length ? (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-md bg-[hsl(var(--muted))]">
                        <UserRound className="size-5 text-[hsl(var(--primary))]" />
                      </span>
                      <div>
                        <p className="font-semibold">{row.name}</p>
                        <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{row.email ?? row.title ?? "No email recorded"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <Badge>{row.role}</Badge>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-2">
                      <Badge className={statusTone(row.status)}>{row.status}</Badge>
                      {row.isVerified ? (
                        <Badge className="border-sky-500/35 text-sky-500">
                          <BadgeCheck className="size-3" />
                          verified
                        </Badge>
                      ) : null}
                    </div>
                  </td>
                  <td className="p-4 text-[hsl(var(--muted-foreground))]">{row.metric ?? "Ready"}</td>
                  <td className="p-4 text-right">
                    <AdminActionMenu label={`Actions for ${row.name}`}>
                      {row.href ? (
                        <Button asChild size="sm" variant="ghost" className="w-full justify-start">
                          <Link href={row.href}>
                            <ExternalLink className="size-4" />
                            Edit
                          </Link>
                        </Button>
                      ) : null}
                      <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => setSelectedRow(row)}>
                        <Eye className="size-4" />
                        View
                      </Button>
                      {row.userId ? (
                        <Button asChild size="sm" variant="ghost" className="w-full justify-start">
                          <Link href={`/messages/${row.userId}`}>
                            <MessageSquare className="size-4" />
                            Message
                          </Link>
                        </Button>
                      ) : null}
                      {row.updatePath ? (
                        <>
                          <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => void updateProfile(row, { status: "published" }, "Publish")} disabled={busy === `${row.id}:Publish` || row.status === "published"}>
                            <CheckCircle2 className="size-4" />
                            Publish
                          </Button>
                          <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => void updateProfile(row, { isVerified: true }, "Verify")} disabled={busy === `${row.id}:Verify` || row.isVerified}>
                            <BadgeCheck className="size-4" />
                            Verify
                          </Button>
                        </>
                      ) : null}
                      {row.userId ? (
                        row.status === "suspended" ? (
                          <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => void setAccountStatus(row, "active")} disabled={busy === `${row.id}:active`}>
                            <CheckCircle2 className="size-4" />
                            Activate
                          </Button>
                        ) : (
                          <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => void setAccountStatus(row, "suspended")} disabled={busy === `${row.id}:suspended`}>
                            <ShieldOff className="size-4" />
                            Block
                          </Button>
                        )
                      ) : null}
                      <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => sharePerson(row)}>
                        <Share2 className="size-4" />
                        Share
                      </Button>
                      {row.archivePath ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="w-full justify-start"
                          onClick={() =>
                            row.status === "archived"
                              ? void updateProfile(row, { status: "published" }, "Unarchive")
                              : void archiveProfile(row)
                          }
                          disabled={busy === `${row.id}:archive` || busy === `${row.id}:Unarchive`}
                        >
                          {row.status === "archived" ? <RotateCcw className="size-4" /> : <Archive className="size-4" />}
                          {row.status === "archived" ? "Unarchive" : "Archive"}
                        </Button>
                      ) : null}
                      {row.archivePath ? (
                        <Button size="sm" variant="ghost" className="w-full justify-start text-[hsl(var(--destructive))]" onClick={() => void deleteProfile(row)} disabled={busy === `${row.id}:delete`}>
                          <Trash2 className="size-4" />
                          Delete
                        </Button>
                      ) : null}
                    </AdminActionMenu>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
          </table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Person details</CardTitle>
        </CardHeader>
        <CardContent>
          {selectedRow ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Object.entries({
                name: selectedRow.name,
                email: selectedRow.email ?? "Not recorded",
                role: selectedRow.role,
                title: selectedRow.title ?? "Not recorded",
                status: selectedRow.status,
                metric: selectedRow.metric ?? "Ready",
                adminPath: selectedRow.href ?? "Not linked",
                publicPath: selectedRow.publicHref ?? "Not linked"
              }).map(([key, value]) => (
                <div key={`${selectedRow.id}:${key}`} className="rounded-md border border-[hsl(var(--border))] p-3">
                  <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
                    {key.replace(/([A-Z])/g, " $1")}
                  </p>
                  <p className="mt-1 break-words text-sm leading-6">{String(value)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[hsl(var(--muted-foreground))]">Select a person or profile to view details inside the admin dashboard.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
