"use client";

import { useMemo, useState } from "react";
import { Archive, BadgeCheck, CheckCircle2, Edit3, Eye, RotateCcw, Search, Share2, Trash2, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SafeImage } from "@/components/ui/safe-image";
import { AdminActionMenu } from "@/components/admin/admin-action-menu";
import { AdminCourseAccessManager } from "@/components/admin/admin-course-access-manager";

export type AdminContentField = {
  key: string;
  label: string;
  value?: string;
  options?: string[];
};

export type AdminContentRow = {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  kind?: string;
  status: string;
  href?: string;
  apiPath?: string;
  updateMethod?: "PATCH" | "PUT";
  editFields?: AdminContentField[];
  isVerified?: boolean;
  manageCourseAccess?: boolean;
  statusActions?: { label: string; status?: string; patch?: Record<string, unknown> }[];
  details?: Record<string, string>;
};

function statusTone(status: string) {
  const normalized = status.toLowerCase();
  if (["published", "approved", "active", "completed"].includes(normalized)) {
    return "border-[hsl(var(--primary))]/35 text-[hsl(var(--primary))]";
  }
  if (["draft", "pending", "review", "needs_more_info"].includes(normalized)) {
    return "border-amber-500/35 text-amber-500";
  }
  if (["archived", "closed", "rejected", "suspended"].includes(normalized)) {
    return "border-[hsl(var(--destructive))]/35 text-[hsl(var(--destructive))]";
  }

  return "";
}

function normalizeStatus(status: string) {
  return status.replaceAll("_", " ");
}

export function AdminContentTable({
  title,
  rows: initialRows,
  emptyMessage = "No records found."
}: {
  title: string;
  rows: AdminContentRow[];
  emptyMessage?: string;
}) {
  const [rows, setRows] = useState(initialRows);
  const [editingId, setEditingId] = useState("");
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedRow, setSelectedRow] = useState<AdminContentRow | null>(initialRows[0] ?? null);
  const [accessRow, setAccessRow] = useState<AdminContentRow | null>(null);

  const editingRow = rows.find((row) => row.id === editingId);
  const statuses = useMemo(() => Array.from(new Set(rows.map((row) => row.status))).sort(), [rows]);
  const visibleRows = useMemo(
    () =>
      rows.filter((row) => {
        const haystack = `${row.title} ${row.subtitle ?? ""} ${row.kind ?? ""} ${row.status}`.toLowerCase();
        const matchesSearch = !query.trim() || haystack.includes(query.trim().toLowerCase());
        const matchesStatus = statusFilter === "all" || row.status === statusFilter;

        return matchesSearch && matchesStatus;
      }),
    [query, rows, statusFilter]
  );

  function startEdit(row: AdminContentRow) {
    const fields = row.editFields?.length
      ? row.editFields
      : [
          { key: "title", label: "Title", value: row.title },
          { key: "status", label: "Status", value: row.status, options: ["draft", "published", "archived"] }
        ];

    setEditingId(row.id);
    setEditForm(Object.fromEntries(fields.map((field) => [field.key, field.value ?? ""])));
  }

  function updateLocalRow(row: AdminContentRow, patch: Record<string, unknown>) {
    const nextTitle = String(patch.title ?? patch.name ?? row.title);
    const nextSubtitle = patch.category || patch.role ? String(patch.category ?? patch.role) : row.subtitle;
    const nextStatus = patch.status ? String(patch.status) : row.status;
    const nextVerified =
      typeof patch.isVerified === "string"
        ? patch.isVerified === "true"
        : typeof patch.isVerified === "boolean"
          ? patch.isVerified
          : row.isVerified;

    setRows((current) =>
      current.map((item) =>
        item.id === row.id
          ? {
              ...item,
              title: nextTitle,
              subtitle: nextSubtitle,
              status: nextStatus,
              isVerified: nextVerified,
              editFields: item.editFields?.map((field) => ({
                ...field,
                value: patch[field.key] === undefined ? field.value : String(patch[field.key])
              }))
            }
          : item
      )
    );
  }

  async function saveEdit() {
    if (!editingRow?.apiPath) return;

    setBusy("edit");
    try {
      const response = await fetch(editingRow.apiPath, {
        method: editingRow.updateMethod ?? "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm)
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Update failed.");

      const item = payload.item ?? payload;
      updateLocalRow(editingRow, {
        ...editForm,
        title: item.title ?? editForm.title,
        name: item.name ?? editForm.name,
        category: item.category ?? editForm.category,
        role: item.role ?? editForm.role,
        status: item.status ?? editForm.status
      });
      setEditingId("");
      toast.success("Record updated successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed.");
    } finally {
      setBusy("");
    }
  }

  async function runAction(row: AdminContentRow, action: { label: string; status?: string; patch?: Record<string, unknown> }) {
    if (!row.apiPath) return;

    const status = action.status ?? row.status;
    const body: Record<string, unknown> = {
      ...(action.status ? { status: action.status } : {}),
      ...(action.patch ?? {})
    };

    setBusy(`${row.id}:${status}`);
    try {
      const response = await fetch(row.apiPath, {
        method: row.updateMethod ?? "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Action failed.");

      const item = (payload.item ?? payload) as { status?: string; isVerified?: boolean };
      updateLocalRow(row, {
        status: item.status ?? action.status ?? row.status,
        isVerified: item.isVerified ?? body.isVerified
      });
      toast.success(`${action.label} saved.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed.");
    } finally {
      setBusy("");
    }
  }

  async function archiveRow(row: AdminContentRow) {
    if (!row.apiPath || !window.confirm(`Archive ${row.title}?`)) return;

    setBusy(`${row.id}:archive`);
    try {
      const response = await fetch(row.apiPath, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Archive failed.");

      const item = (payload.item ?? {}) as { status?: string; isVerified?: boolean };
      updateLocalRow(row, { status: item.status ?? "archived" });
      toast.success("Record archived successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Archive failed.");
    } finally {
      setBusy("");
    }
  }

  async function deleteRow(row: AdminContentRow) {
    if (!row.apiPath || !window.confirm(`Permanently delete ${row.title}? This cannot be undone.`)) return;

    setBusy(`${row.id}:delete`);
    try {
      const separator = row.apiPath.includes("?") ? "&" : "?";
      const response = await fetch(`${row.apiPath}${separator}hard=1`, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Delete failed.");

      setRows((current) => current.filter((item) => item.id !== row.id));
      setSelectedRow((current) => (current?.id === row.id ? null : current));
      toast.success("Record deleted successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed.");
    } finally {
      setBusy("");
    }
  }

  function shareRow(row: AdminContentRow) {
    const href = row.href
      ? row.href.startsWith("/")
        ? `${window.location.origin}${row.href}`
        : row.href
      : row.apiPath ?? "";
    const text = href ? href : `${row.title} - ${row.apiPath ?? ""}`;
    void navigator.clipboard?.writeText(text);
    toast.success(row.href ? "Public link copied." : "Share summary copied.");
  }

  return (
    <div className="space-y-5">
      {editingRow ? (
        <Card>
          <CardHeader>
            <CardTitle>Edit {editingRow.title}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
            {(editingRow.editFields ?? []).map((field) =>
              field.options?.length ? (
                <select
                  key={field.key}
                  value={editForm[field.key] ?? ""}
                  onChange={(event) => setEditForm((current) => ({ ...current, [field.key]: event.target.value }))}
                  className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3 text-sm"
                  aria-label={field.label}
                >
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {normalizeStatus(option)}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  key={field.key}
                  value={editForm[field.key] ?? ""}
                  onChange={(event) => setEditForm((current) => ({ ...current, [field.key]: event.target.value }))}
                  placeholder={field.label}
                />
              )
            )}
            <div className="flex gap-2">
              <Button onClick={() => void saveEdit()} disabled={busy === "edit"}>
                <CheckCircle2 className="size-4" />
                Save
              </Button>
              <Button variant="outline" onClick={() => setEditingId("")}>
                <X className="size-4" />
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <CardTitle>{title}</CardTitle>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,20rem)_12rem]">
              <label className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="pl-9"
                  placeholder="Search records"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3 text-sm"
                aria-label="Filter by status"
              >
                <option value="all">All statuses</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {normalizeStatus(status)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[64rem] text-left text-sm">
            <thead className="border-y border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]">
              <tr>
                <th className="p-4 font-medium">Record</th>
                <th className="p-4 font-medium">Kind</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[hsl(var(--border))]">
              {visibleRows.length ? (
                visibleRows.map((row) => (
                  <tr key={row.id}>
                    <td className="p-4">
                      <div className="flex min-w-64 items-center gap-3">
                        {row.image ? (
                          <span className="relative block size-14 overflow-hidden rounded-md border border-[hsl(var(--border))]">
                            <SafeImage src={row.image} alt={row.title} fill sizes="56px" className="object-cover" />
                          </span>
                        ) : (
                          <span className="grid size-14 place-items-center rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/50 text-xs font-black">
                            {row.title.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{row.title}</span>
                          {row.subtitle ? <span className="mt-1 block truncate text-xs text-[hsl(var(--muted-foreground))]">{row.subtitle}</span> : null}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge>{row.kind ?? "record"}</Badge>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">
                        <Badge className={statusTone(row.status)}>{normalizeStatus(row.status)}</Badge>
                        {row.isVerified ? (
                          <Badge className="border-sky-500/35 text-sky-500">
                            <BadgeCheck className="size-3" />
                            verified
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <AdminActionMenu label={`Actions for ${row.title}`}>
                        <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => setSelectedRow(row)}>
                          <Eye className="size-4" />
                          View
                        </Button>
                        {row.apiPath ? (
                          <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => startEdit(row)}>
                            <Edit3 className="size-4" />
                            Edit
                          </Button>
                        ) : null}
                        {row.manageCourseAccess ? (
                          <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => setAccessRow(row)}>
                            <UsersRound className="size-4" />
                            Manage students
                          </Button>
                        ) : null}
                        {(row.statusActions ?? (row.status !== "published" ? [{ label: "Publish", status: "published" }] : [])).map((action) => (
                          row.apiPath ? (
                            <Button
                              key={`${action.label}:${action.status ?? JSON.stringify(action.patch ?? {})}`}
                              size="sm"
                              variant="ghost"
                              className="w-full justify-start"
                              onClick={() => void runAction(row, action)}
                              disabled={busy === `${row.id}:${action.status ?? row.status}` || (Boolean(action.status) && row.status === action.status)}
                            >
                              {action.patch?.isVerified ? <BadgeCheck className="size-4" /> : <CheckCircle2 className="size-4" />}
                              {action.label}
                            </Button>
                          ) : null
                        ))}
                        <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => shareRow(row)}>
                          <Share2 className="size-4" />
                          Share
                        </Button>
                        {row.apiPath ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="w-full justify-start"
                            onClick={() =>
                              row.status === "archived"
                                ? void runAction(row, { label: "Unarchive", status: "published" })
                                : void archiveRow(row)
                            }
                            disabled={busy === `${row.id}:archive` || busy === `${row.id}:published`}
                          >
                            {row.status === "archived" ? <RotateCcw className="size-4" /> : <Archive className="size-4" />}
                            {row.status === "archived" ? "Unarchive" : "Archive"}
                          </Button>
                        ) : null}
                        {row.apiPath ? (
                          <Button size="sm" variant="ghost" className="w-full justify-start text-[hsl(var(--destructive))]" onClick={() => void deleteRow(row)} disabled={busy === `${row.id}:delete`}>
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
                  <td colSpan={4} className="p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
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
          <CardTitle>Record details</CardTitle>
        </CardHeader>
        <CardContent>
          {selectedRow ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Object.entries({
                title: selectedRow.title,
                subtitle: selectedRow.subtitle ?? "Not recorded",
                kind: selectedRow.kind ?? "record",
                status: normalizeStatus(selectedRow.status),
                publicPath: selectedRow.href ?? "Not linked",
                ...(selectedRow.details ?? {})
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
            <p className="text-sm text-[hsl(var(--muted-foreground))]">Select a record to view details inside the admin dashboard.</p>
          )}
        </CardContent>
      </Card>
      {accessRow ? (
        <AdminCourseAccessManager
          course={{ id: accessRow.id, title: accessRow.title }}
          onClose={() => setAccessRow(null)}
        />
      ) : null}
    </div>
  );
}
