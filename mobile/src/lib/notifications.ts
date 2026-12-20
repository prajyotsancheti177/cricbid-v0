import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import * as BackgroundTask from "expo-background-task";
import { Platform } from "react-native";
import { get, loadToken } from "./api";

/**
 * Notifications for CricBid activity.
 *
 * These are **local** notifications raised by a background task that polls the
 * activity feed — not remote push. That choice is deliberate and has one real
 * consequence worth knowing: Android decides when a background task runs, and
 * the floor is about 15 minutes, often longer when the phone is idle. So a new
 * tournament or a record sale arrives within roughly a quarter of an hour, not
 * instantly.
 *
 * Instant delivery would need Firebase Cloud Messaging: a free Firebase
 * project, a `google-services.json` in the Android project and a server key.
 * That is a one-time setup only the account holder can do, so it is not wired
 * here. When it is, the server already has the hook — `activityBus.publish`
 * fires on every tracked domain event — and this file can keep doing exactly
 * what it does as the offline fallback.
 *
 * While the app is open none of this matters: the socket delivers events the
 * moment they happen.
 */

const TASK = "cricbid-activity-poll";
const CHANNEL = "cricbid-activity";

const SEEN_KEY = "cricbid_activity_seen_ids";
const RECORD_KEY = "cricbid_activity_record_price";

/** Remember enough ids to recognise a repeat without growing forever. */
const SEEN_LIMIT = 120;

export interface FeedItem {
    id: string;
    at: string;
    type: string;
    title: string;
    detail: string;
    amount: number | null;
    tournamentName: string | null;
    severity: "info" | "milestone" | "breakage";
}

/** Show a notification even with the app in the foreground. */
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

const readSeen = async (): Promise<string[]> => {
    try {
        const raw = await AsyncStorage.getItem(SEEN_KEY);
        return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
        return [];
    }
};

const writeSeen = async (ids: string[]) => {
    try {
        await AsyncStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(0, SEEN_LIMIT)));
    } catch {
        /* a lost cursor costs one duplicate notification, not correctness */
    }
};

const readRecord = async (): Promise<number> => {
    const raw = await AsyncStorage.getItem(RECORD_KEY).catch(() => null);
    return Number(raw || 0) || 0;
};

const pts = (n: number) => new Intl.NumberFormat("en-IN").format(n);

/**
 * Which items are worth waking the phone for.
 *
 * Milestones always; a sale only when it beats the biggest one this phone has
 * seen. Ordinary sales and registrations are not here on purpose — a live
 * auction produces hundreds, and an app that buzzes hundreds of times is an app
 * that gets its notifications switched off.
 *
 * @param items - newest-first feed items not yet seen
 * @param record - the biggest sale price seen so far
 */
const worthNotifying = (items: FeedItem[], record: number) => {
    const out: { item: FeedItem; title: string; body: string }[] = [];
    let highest = record;

    // Oldest first, so a run of rising sales reports the true record once.
    for (const item of [...items].reverse()) {
        if (item.severity === "milestone") {
            out.push({
                item,
                title: item.title,
                body: [item.detail, item.tournamentName].filter(Boolean).join(" · ") || "CricBid",
            });
            continue;
        }

        if (item.type === "auction_player_sold" && item.amount && item.amount > highest) {
            highest = item.amount;
            out.push({
                item,
                title: `Record sale — ${pts(item.amount)} Pts`,
                body: [item.title.replace(/ sold$/, ""), item.detail].filter(Boolean).join(" → "),
            });
        }
    }

    return { notify: out, highest };
};

/**
 * Fetch the feed and raise a notification for anything new that qualifies.
 * Safe to call from the background task or the foreground.
 *
 * @returns the number of notifications raised
 */
export const checkForActivity = async (): Promise<number> => {
    const token = await loadToken();
    if (!token) return 0;

    let items: FeedItem[] = [];
    try {
        const data = await get<{ items: FeedItem[] }>("/activity/feed", { limit: 25 });
        items = data?.items || [];
    } catch {
        // Offline, signed out or the server is down. Nothing to report; the next
        // run picks up whatever was missed because the cursor has not moved.
        return 0;
    }
    if (!items.length) return 0;

    const seen = await readSeen();
    const seenSet = new Set(seen);
    const fresh = items.filter((i) => !seenSet.has(i.id));

    // First run on a fresh install: adopt the current state silently rather
    // than firing 25 notifications about things that already happened.
    if (!seen.length) {
        await writeSeen(items.map((i) => i.id));
        const biggest = Math.max(0, ...items.filter((i) => i.amount).map((i) => Number(i.amount)));
        if (biggest) await AsyncStorage.setItem(RECORD_KEY, String(biggest));
        return 0;
    }

    if (!fresh.length) return 0;

    const record = await readRecord();
    const { notify, highest } = worthNotifying(fresh, record);

    for (const n of notify) {
        await Notifications.scheduleNotificationAsync({
            content: {
                title: n.title,
                body: n.body,
                data: { type: n.item.type, id: n.item.id },
                ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}),
            },
            trigger: null, // now
        });
    }

    await writeSeen([...fresh.map((i) => i.id), ...seen]);
    if (highest > record) await AsyncStorage.setItem(RECORD_KEY, String(highest));

    return notify.length;
};

// Defined at module scope, as TaskManager requires: the OS may start the app
// straight into this task, with no component having rendered.
TaskManager.defineTask(TASK, async () => {
    try {
        const count = await checkForActivity();
        return count > 0
            ? BackgroundTask.BackgroundTaskResult.Success
            : BackgroundTask.BackgroundTaskResult.Success;
    } catch {
        return BackgroundTask.BackgroundTaskResult.Failed;
    }
});

/**
 * Ask for notification permission and start the background poll.
 * Idempotent — safe to call on every app start.
 *
 * @returns whether notifications are permitted
 */
export const setupNotifications = async (): Promise<boolean> => {
    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
            name: "CricBid activity",
            importance: Notifications.AndroidImportance.DEFAULT,
            vibrationPattern: [0, 250, 250, 250],
            lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        });
    }

    const current = await Notifications.getPermissionsAsync();
    let granted = current.granted;
    if (!granted && current.canAskAgain) {
        granted = (await Notifications.requestPermissionsAsync()).granted;
    }
    if (!granted) return false;

    try {
        const already = await TaskManager.isTaskRegisteredAsync(TASK);
        if (!already) {
            // 15 minutes is the floor Android honours; it will often be longer.
            await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
        }
    } catch {
        // Background execution unavailable (battery saver, OEM restriction).
        // The in-app socket still works, so this is degraded, not broken.
    }

    return true;
};

/** For the settings screen: is the background poll actually registered? */
export const notificationStatus = async () => {
    const [perm, registered] = await Promise.all([
        Notifications.getPermissionsAsync().catch(() => ({ granted: false })),
        TaskManager.isTaskRegisteredAsync(TASK).catch(() => false),
    ]);
    return { granted: Boolean(perm.granted), backgroundRegistered: Boolean(registered) };
};
