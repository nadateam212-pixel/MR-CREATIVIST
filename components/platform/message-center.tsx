"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { BadgeCheck, FileText, Inbox, Loader2, MessageSquare, Paperclip, Phone, Search, Send, ShieldCheck, UserMinus, UserPlus, UserRound, Video } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Contact = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  profileImage?: string;
  isVerified?: boolean;
  isFollowing?: boolean;
  followerCount?: number;
  source?: string;
  unreadCount?: number;
  lastMessage?: ChatMessage | null;
};

type ChatMessage = {
  id: string;
  senderId: string;
  receiverId: string;
  subject?: string;
  contextType?: string;
  contextId?: string;
  content: string;
  createdAt?: string;
  readAt?: string;
};

function initials(value?: string | null) {
  return (value ?? "MC")
    .split(" ")
    .map((item) => item[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatTime(value?: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function MessageCenter({ recipientId }: { recipientId?: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const initialRecipient = recipientId ?? searchParams.get("to") ?? "";
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedId, setSelectedId] = useState(initialRecipient);
  const [query, setQuery] = useState("");
  const [content, setContent] = useState("");
  const [subject, setSubject] = useState(searchParams.get("subject") ?? "");
  const [contextType, setContextType] = useState(searchParams.get("contextType") ?? "direct");
  const [contextId] = useState(searchParams.get("contextId") ?? "");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [followBusyId, setFollowBusyId] = useState("");
  const currentUserId = session?.user?.id ?? "";

  const selectedContact = useMemo(
    () => contacts.find((contact) => contact.id === selectedId) ?? null,
    [contacts, selectedId]
  );
  const unreadTotal = contacts.reduce((total, contact) => total + Number(contact.unreadCount ?? 0), 0);
  const filteredContacts = contacts.filter((contact) => {
    const target = `${contact.name ?? ""} ${contact.email ?? ""} ${contact.phone ?? ""} ${contact.role ?? ""} ${contact.lastMessage?.content ?? ""} ${contact.lastMessage?.contextType ?? ""}`.toLowerCase();
    const matchesQuery = !query.trim() || target.includes(query.trim().toLowerCase());
    return matchesQuery;
  });
  const recommendedContacts = contacts
    .filter((contact) => contact.id !== selectedId)
    .sort((left, right) => {
      if (left.source === "recommended" && right.source !== "recommended") return -1;
      if (right.source === "recommended" && left.source !== "recommended") return 1;
      return Number(right.followerCount ?? 0) - Number(left.followerCount ?? 0);
    })
    .slice(0, 6);

  const loadMessages = useCallback(
    async (nextSelectedId = selectedId) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nextSelectedId) params.set("userId", nextSelectedId);
        if (query.trim()) params.set("q", query.trim());
        const response = await fetch(`/api/messages?${params.toString()}`, { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok) throw new Error(payload.error ?? "Messages unavailable.");

        setContacts(payload.contacts ?? []);
        setMessages(payload.items ?? []);

        if (!nextSelectedId && payload.contacts?.[0]?.id) {
          setSelectedId(payload.contacts[0].id);
        }
        setStatus("");
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "Messages unavailable.");
      } finally {
        setLoading(false);
      }
    },
    [query, selectedId]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMessages(initialRecipient);
    }, query.trim() ? 300 : 0);

    return () => window.clearTimeout(timer);
  }, [initialRecipient, loadMessages, query]);

  useEffect(() => {
    if (!selectedId) return;
    const interval = window.setInterval(() => {
      void loadMessages(selectedId);
    }, 15000);

    return () => window.clearInterval(interval);
  }, [loadMessages, selectedId]);

  async function selectContact(contactId: string) {
    setSelectedId(contactId);
    router.replace(`/messages/${contactId}`);
    await loadMessages(contactId);
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId || !content.trim()) return;

    setStatus("Sending...");
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId: selectedId,
          subject: subject.trim(),
          contextType,
          contextId: contextId || undefined,
          content: content.trim()
        })
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Message failed.");

      setMessages((current) => [...current, payload]);
      setContent("");
      setStatus("Message sent.");
      toast.success("Private message sent.");
      await loadMessages(selectedId);
    } catch (error) {
      const nextStatus = error instanceof Error ? error.message : "Message failed.";
      setStatus(nextStatus);
      toast.error(nextStatus);
    }
  }

  async function toggleFollow(contact: Contact) {
    const nextAction = contact.isFollowing ? "unfollow" : "follow";
    setFollowBusyId(contact.id);
    try {
      const response = await fetch("/api/social/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId: contact.id, action: nextAction })
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error ?? "Follow action failed.");

      setContacts((current) =>
        current.map((item) =>
          item.id === contact.id
            ? {
                ...item,
                isFollowing: Boolean(payload.following),
                followerCount: Number(payload.followerCount ?? item.followerCount ?? 0)
              }
            : item
        )
      );
      toast.success(payload.following ? "Account followed." : "Account unfollowed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Follow action failed.");
    } finally {
      setFollowBusyId("");
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-10rem)] gap-5 xl:grid-cols-[21rem_minmax(0,1fr)_20rem]">
      <Card className="overflow-hidden shadow-xl shadow-black/5">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Inbox className="size-5 text-[hsl(var(--primary))]" />
            <CardTitle>Messages</CardTitle>
            {unreadTotal ? <Badge>{unreadTotal} unread</Badge> : null}
          </div>
          <div className="relative pt-3">
            <Search className="absolute left-3 top-[1.55rem] size-4 text-[hsl(var(--muted-foreground))]" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
              placeholder="Search names, phone, business, gig, product, or email"
            />
          </div>
        </CardHeader>
        <CardContent className="grid max-h-[calc(100vh-16rem)] gap-2 overflow-y-auto p-3 pt-0">
          {filteredContacts.map((contact) => {
            const active = contact.id === selectedId;

            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => void selectContact(contact.id)}
                className={cn(
                  "grid grid-cols-[2.75rem_1fr] gap-3 rounded-md border p-3 text-left transition-colors",
                  active
                    ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10"
                    : "border-transparent hover:border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]/45"
                )}
              >
                <span className="relative flex size-11 items-center justify-center overflow-hidden rounded-md bg-[hsl(var(--muted))] text-sm font-black">
                  {contact.profileImage ? (
                    <Image src={contact.profileImage} alt={contact.name ?? "User"} fill sizes="44px" className="object-cover" />
                  ) : (
                    initials(contact.name)
                  )}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{contact.name ?? contact.email}</span>
                    {contact.unreadCount ? <Badge>{contact.unreadCount}</Badge> : null}
                  </span>
                  <span className="mt-1 block truncate text-xs text-[hsl(var(--muted-foreground))]">
                    {contact.lastMessage?.content ?? contact.role ?? "Platform user"}
                  </span>
                  {!contact.lastMessage && contact.source ? (
                    <span className="mt-2 inline-flex text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[hsl(var(--primary))]">
                      {contact.source === "recommended" ? "People you may know" : "Search result"}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
          {filteredContacts.length === 0 ? (
            <div className="rounded-md border border-dashed border-[hsl(var(--border))] p-6 text-center text-sm text-[hsl(var(--muted-foreground))]">
              No matching messages or accounts. Search names, phone numbers, businesses, gigs, products, or emails.
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[hsl(var(--border))]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="relative flex size-12 items-center justify-center overflow-hidden rounded-md bg-[hsl(var(--muted))] font-black">
                {selectedContact?.profileImage ? (
                  <Image src={selectedContact.profileImage} alt={selectedContact.name ?? "User"} fill sizes="48px" className="object-cover" />
                ) : (
                  initials(selectedContact?.name)
                )}
              </span>
              <div>
                <CardTitle>{selectedContact?.name ?? "Select a conversation"}</CardTitle>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
                  {selectedContact?.email ?? "Send direct messages, shop questions and offer replies."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" aria-label="Start video call"><Video className="size-4" /></Button>
              <Button type="button" variant="outline" size="sm" aria-label="Start phone call"><Phone className="size-4" /></Button>
              <Badge>
                <ShieldCheck className="mr-1 size-3" />
                Secure thread
              </Badge>
              {selectedContact?.isVerified ? (
                <Badge className="border-emerald-500/45 text-emerald-600">
                  <BadgeCheck className="mr-1 size-3" />
                  Verified
                </Badge>
              ) : null}
              {contextType !== "direct" ? <Badge>{contextType}</Badge> : null}
              {selectedContact ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/profile/${selectedContact.id}`}>
                    <UserRound className="size-4" />
                    Profile
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <div className="flex gap-6 border-b border-[hsl(var(--border))] px-5 text-sm font-bold"><button type="button" className="border-b-2 border-[hsl(var(--primary))] py-3 text-[hsl(var(--primary))]">Chat</button><button type="button" className="py-3 text-[hsl(var(--muted-foreground))]">Files</button><button type="button" className="py-3 text-[hsl(var(--muted-foreground))]">Details</button></div>
        <CardContent className="grid h-full gap-0 p-0">
          <div className="min-h-[26rem] space-y-3 overflow-y-auto p-4 sm:p-6">
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                <Loader2 className="size-4 animate-spin" />
                Loading messages
              </div>
            ) : null}
            {messages.map((message) => {
              const mine = String(message.senderId) === currentUserId;

              return (
                <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[min(34rem,85%)] rounded-2xl border p-4 text-sm shadow-sm",
                      mine
                        ? "rounded-br-sm border-emerald-300/40 bg-emerald-50 text-slate-900 dark:bg-emerald-950/45 dark:text-emerald-50"
                        : "rounded-bl-sm border-[hsl(var(--border))] bg-[hsl(var(--muted))]/55"
                    )}
                  >
                    {message.subject ? <p className="mb-2 text-xs font-black uppercase tracking-[0.14em] opacity-75">{message.subject}</p> : null}
                    <p className="whitespace-pre-wrap leading-6">{message.content}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[0.7rem] opacity-75">
                      {message.contextType && message.contextType !== "direct" ? <span>{message.contextType}</span> : null}
                      <span>{formatTime(message.createdAt)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {!loading && messages.length === 0 ? (
              <div className="rounded-md border border-dashed border-[hsl(var(--border))] p-8 text-center">
                <MessageSquare className="mx-auto mb-3 size-8 text-[hsl(var(--primary))]" />
                <p className="font-semibold">No messages in this thread yet</p>
                <p className="mt-2 text-sm text-[hsl(var(--muted-foreground))]">
                  Start a conversation, reply to an offer, or contact a shop from here.
                </p>
              </div>
            ) : null}
          </div>

          <form className="border-t border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 sm:p-5" onSubmit={sendMessage}>
            <div className="grid gap-3 md:grid-cols-[1fr_12rem]">
              <Input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject or offer title" />
              <select
                value={contextType}
                onChange={(event) => setContextType(event.target.value)}
                className="h-10 rounded-md border border-[hsl(var(--border))] bg-transparent px-3 text-sm"
              >
                {["direct", "offer", "product", "shop", "job", "course", "support", "consulting"].map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto]">
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                disabled={!selectedId}
                placeholder="Write a message..."
                className="min-h-24 rounded-xl border border-[hsl(var(--border))] bg-transparent p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
              />
              <Button type="submit" disabled={!selectedId || !content.trim()} className="h-full min-h-24">
                <Send className="size-4" />
                Send
              </Button>
            </div>
            <div className="mt-2 flex items-center gap-2 text-[hsl(var(--muted-foreground))]"><button type="button" className="rounded-lg p-2 hover:bg-[hsl(var(--muted))]" aria-label="Attach a file"><Paperclip className="size-4" /></button><button type="button" className="rounded-lg p-2 hover:bg-[hsl(var(--muted))]" aria-label="Attach a document"><FileText className="size-4" /></button><span className="ml-auto text-xs">Ctrl + Enter to send</span></div>
            {status ? <p className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">{status}</p> : null}
          </form>
        </CardContent>
      </Card>

      <Card className="mobile-secondary-detail overflow-hidden xl:sticky xl:top-24 xl:self-start">
        <CardHeader>
          <div className="flex items-center gap-3">
            <UserPlus className="size-5 text-[hsl(var(--primary))]" />
            <CardTitle>Conversation details</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3">
          {selectedContact ? <div className="rounded-xl border border-[hsl(var(--border))] p-4 text-center"><span className="relative mx-auto flex size-16 items-center justify-center overflow-hidden rounded-full bg-[hsl(var(--muted))] text-lg font-black">{selectedContact.profileImage ? <Image src={selectedContact.profileImage} alt={selectedContact.name ?? "User"} fill sizes="64px" className="object-cover" /> : initials(selectedContact.name)}</span><p className="mt-3 font-black">{selectedContact.name}</p><p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{selectedContact.role || selectedContact.email}</p><div className="mt-4 grid grid-cols-2 gap-2"><Button asChild size="sm" variant="outline"><Link href={`/profile/${selectedContact.id}`}>Profile</Link></Button><Button size="sm" variant="outline">Files</Button></div></div> : null}
          <p className="text-xs font-black uppercase tracking-[0.14em] text-[hsl(var(--muted-foreground))]">People you may know</p>
          {recommendedContacts.map((contact) => (
            <div key={contact.id} className="rounded-lg border border-[hsl(var(--border))] p-3">
              <div className="flex gap-3">
                <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[hsl(var(--muted))] text-sm font-black">
                  {contact.profileImage ? (
                    <Image src={contact.profileImage} alt={contact.name ?? "User"} fill sizes="44px" className="object-cover" />
                  ) : (
                    initials(contact.name)
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-sm font-semibold">{contact.name ?? contact.email}</p>
                    {contact.isVerified ? <BadgeCheck className="size-3.5 shrink-0 text-emerald-500" /> : null}
                  </div>
                  <p className="mt-1 truncate text-xs capitalize text-[hsl(var(--muted-foreground))]">{contact.role ?? "creator"}</p>
                  <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">
                    {Number(contact.followerCount ?? 0).toLocaleString()} followers
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={contact.isFollowing ? "outline" : "default"}
                  disabled={followBusyId === contact.id}
                  onClick={() => void toggleFollow(contact)}
                >
                  {followBusyId === contact.id ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : contact.isFollowing ? (
                    <UserMinus className="size-4" />
                  ) : (
                    <UserPlus className="size-4" />
                  )}
                  {contact.isFollowing ? "Unfollow" : "Follow"}
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/profile/${contact.id}`}>
                    <UserRound className="size-4" />
                    Profile
                  </Link>
                </Button>
              </div>
            </div>
          ))}
          {recommendedContacts.length === 0 ? (
            <div className="rounded-md border border-dashed border-[hsl(var(--border))] p-5 text-sm text-[hsl(var(--muted-foreground))]">
              Search creators, sellers, freelancers, instructors, or consultants to start building your network.
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
