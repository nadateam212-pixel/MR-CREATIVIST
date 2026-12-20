import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuthStore } from "../auth/store";
import { apiFetch } from "../api/client";
import { AppHeader, Button, Card, Chip, RemoteImage, Screen, SearchBar, SectionHeader, StateView } from "../components/ui";
import { usePalette } from "../theme";
import type { RootStackParamList } from "../navigation/types";

type Person = { id: string; name: string; role: string; image?: string; bio?: string; isVerified?: boolean };
const roleLabels = { seller: "Sellers", instructor: "Instructors", freelancer: "Freelancers", consultant: "Consultants" };
type PublicPerson = Person & {
  followerCount: number; followingCount: number; isFollowing: boolean; location?: string;
  posts: { id: string; title: string; slug: string; image?: string; kind: "course" | "product" | "gig" }[];
};

export function PeopleScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "People">) {
  const colors = usePalette();
  const [q, setQ] = useState("");
  const role = route.params.role;
  const result = useInfiniteQuery({
    queryKey: ["people", role, q], initialPageParam: 1,
    queryFn: ({ pageParam }) => apiFetch<{ items: Person[]; total: number }>(`/api/mobile/people?role=${role}&q=${encodeURIComponent(q)}&limit=24&page=${pageParam}`),
    getNextPageParam: (last, pages) => pages.reduce((count, page) => count + page.items.length, 0) < last.total ? pages.length + 1 : undefined
  });
  const items = result.data?.pages.flatMap((page) => page.items) ?? [];
  return <Screen>
    <AppHeader title={roleLabels[role]} subtitle="Discover MR Creativist professionals" onBack={navigation.goBack} />
    <SearchBar value={q} onChangeText={setQ} placeholder="Search by name" />
    {result.isLoading || result.error || !items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty="No matching profiles." onRetry={() => void result.refetch()} /> :
      items.map((person) => <Card key={person.id} onPress={() => navigation.navigate("PublicProfile", { id: person.id })}>
        <View className="flex-row items-center gap-4">
          <RemoteImage uri={person.image} style={{ width: 58, height: 58, borderRadius: 29 }} accessibilityLabel={person.name} />
          <View className="flex-1 gap-1">
            <View className="flex-row items-center gap-1"><Text className="shrink text-base font-extrabold text-mr-ink">{person.name}</Text>{person.isVerified ? <MaterialCommunityIcons name="check-decagram" color={colors.primary} size={16} /> : null}</View>
            <Text className="text-sm capitalize text-mr-muted">{person.role}</Text>
            {person.bio ? <Text numberOfLines={2} className="text-sm text-mr-text">{person.bio}</Text> : null}
          </View>
          <MaterialCommunityIcons name="chevron-right" color={colors.muted} size={22} />
        </View>
      </Card>)}
    {result.hasNextPage ? <Button title="Load more" tone="ghost" loading={result.isFetchingNextPage} onPress={() => void result.fetchNextPage()} /> : null}
  </Screen>;
}

export function PublicProfileScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "PublicProfile">) {
  const colors = usePalette();
  const user = useAuthStore((state) => state.user);
  const id = route.params.id;
  const key = ["public-profile", id, user?.id];
  const profile = useQuery({ queryKey: key, queryFn: () => apiFetch<PublicPerson>(`/api/mobile/people/${encodeURIComponent(id)}`, {}, Boolean(user)) });
  const data = profile.data;
  const follow = useMutation({
    mutationFn: () => apiFetch("/api/social/follow", { method: "POST", body: JSON.stringify({ targetUserId: id, action: data?.isFollowing ? "unfollow" : "follow" }) }, true),
    onSuccess: () => void profile.refetch()
  });
  return <Screen>
    <AppHeader title="Creator profile" onBack={navigation.goBack} />
    {profile.isLoading || profile.error || !data ? <StateView loading={profile.isLoading} error={profile.error?.message} onRetry={() => void profile.refetch()} /> : <>
      <Card className="items-center gap-4 py-6">
        <RemoteImage uri={data.image} style={{ width: 96, height: 96, borderRadius: 48 }} accessibilityLabel={data.name} />
        <View className="items-center gap-1">
          <View className="flex-row items-center gap-2"><Text className="text-2xl font-extrabold text-mr-ink">{data.name}</Text>{data.isVerified ? <MaterialCommunityIcons name="check-decagram" color={colors.primary} size={23} /> : null}</View>
          <Chip label={data.role} selected />
          {data.location ? <Text className="text-sm text-mr-muted">{data.location}</Text> : null}
        </View>
        <View className="w-full flex-row justify-around border-y border-mr-border py-4">
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate("Connections", { id, kind: "followers" })} className="items-center gap-1"><Text className="text-xl font-extrabold text-mr-ink">{data.followerCount}</Text><Text className="text-xs text-mr-primary font-bold">Followers</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => navigation.navigate("Connections", { id, kind: "following" })} className="items-center gap-1"><Text className="text-xl font-extrabold text-mr-ink">{data.followingCount}</Text><Text className="text-xs text-mr-primary font-bold">Following</Text></Pressable>
          <View className="items-center gap-1"><Text className="text-xl font-extrabold text-mr-ink">{data.posts.length}</Text><Text className="text-xs text-mr-muted">Listings</Text></View>
        </View>
        {data.bio ? <Text selectable className="text-center text-[15px] leading-6 text-mr-text">{data.bio}</Text> : null}
      </Card>
      {user?.id !== data.id ? <View className="flex-row gap-3">
        <View className="flex-1"><Button title={data.isFollowing ? "Following" : "Follow"} loading={follow.isPending} onPress={() => user ? follow.mutate() : navigation.navigate("Auth", { mode: "login" })} /></View>
        <View className="flex-1"><Button title="Message" icon="message-outline" tone="ghost" onPress={() => user ? navigation.navigate("Conversation", { userId: data.id, name: data.name }) : navigation.navigate("Auth", { mode: "login" })} /></View>
      </View> : <Button title="My profile" onPress={() => navigation.navigate("Tabs", { screen: "Profile" })} />}
      {follow.error ? <Text className="text-mr-danger">{follow.error.message}</Text> : null}
      <SectionHeader title="Published work" />
      {data.posts.length ? <View className="flex-row flex-wrap gap-3">{data.posts.map((post) => <Card key={`${post.kind}-${post.id}`} className="w-[48%] gap-2 p-2" onPress={() => navigation.navigate(post.kind === "course" ? "CourseDetail" : post.kind === "product" ? "ProductDetail" : "GigDetail", { id: post.id })}>
        <RemoteImage uri={post.image} style={{ width: "100%", aspectRatio: 1.35, borderRadius: 12 }} accessibilityLabel={post.title} />
        <Text className="text-xs font-semibold capitalize text-mr-primary">{post.kind}</Text><Text numberOfLines={2} className="font-extrabold text-mr-ink">{post.title}</Text>
      </Card>)}</View> : <StateView empty="No published listings yet." />}
    </>}
  </Screen>;
}


export function ConnectionsScreen({ route, navigation }: NativeStackScreenProps<RootStackParamList, "Connections">) {
  const palette = usePalette();
  const [kind, setKind] = useState(route.params.kind);
  const result = useInfiniteQuery({
    queryKey: ["connections", route.params.id, kind], initialPageParam: 1,
    queryFn: ({ pageParam }) => apiFetch<{ items: Person[]; total: number }>(`/api/mobile/people/${encodeURIComponent(route.params.id)}/connections?kind=${kind}&page=${pageParam}`),
    getNextPageParam: (last, pages) => pages.reduce((count, page) => count + page.items.length, 0) < last.total ? pages.length + 1 : undefined
  });
  const items = result.data?.pages.flatMap((page) => page.items) ?? [];
  return <Screen><AppHeader title="Connections" onBack={navigation.goBack} />
    <View className="flex-row gap-2">{(["followers", "following"] as const).map((item) => <View className="flex-1" key={item}><Button title={item === "followers" ? "Followers" : "Following"} tone={kind === item ? "primary" : "ghost"} onPress={() => setKind(item)} /></View>)}</View>
    {result.isLoading || result.error || !items.length ? <StateView loading={result.isLoading} error={result.error?.message} empty={kind === "followers" ? "No followers yet" : "No following yet"} onRetry={() => void result.refetch()} /> : items.map((person) => <Card key={person.id} className="flex-row items-center gap-3" onPress={() => navigation.push("PublicProfile", { id: person.id })}><RemoteImage uri={person.image} accessibilityLabel={person.name} style={{ width: 54, height: 54, borderRadius: 27 }} /><View className="flex-1"><Text className="text-mr-ink text-base font-extrabold">{person.name}{person.isVerified ? " ?" : ""}</Text><Text className="text-mr-muted capitalize text-sm">{person.role}</Text></View><MaterialCommunityIcons name="chevron-right" color={palette.muted} size={22} /></Card>)}
    {result.hasNextPage ? <Button title="Load more" tone="ghost" loading={result.isFetchingNextPage} onPress={() => void result.fetchNextPage()} /> : null}
  </Screen>;
}
