import { Ionicons } from "@expo/vector-icons";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "./src/lib/auth";
import { colors } from "./src/theme";
import type { RootStackParamList } from "./src/navigation";

import ActivityScreen from "./src/screens/ActivityScreen";
import TournamentsScreen from "./src/screens/TournamentsScreen";
import LiveLobbyScreen from "./src/screens/LiveLobbyScreen";
import AccountScreen from "./src/screens/AccountScreen";
import LoginScreen from "./src/screens/LoginScreen";
import TournamentDetailScreen from "./src/screens/TournamentDetailScreen";
import PlayersScreen from "./src/screens/PlayersScreen";
import TeamsScreen from "./src/screens/TeamsScreen";
import TeamDetailScreen from "./src/screens/TeamDetailScreen";
import AuctionRoomScreen from "./src/screens/AuctionRoomScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

const theme = {
    ...DarkTheme,
    colors: {
        ...DarkTheme.colors,
        background: colors.bg,
        card: colors.card,
        border: colors.border,
        text: colors.text,
        primary: colors.primary,
        notification: colors.danger,
    },
};

const TAB_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
    Activity: "pulse",
    Tournaments: "trophy",
    Live: "radio",
    Account: "person-circle",
};

const Tabs = () => (
    <Tab.Navigator
        screenOptions={({ route }) => ({
            headerStyle: { backgroundColor: colors.bg },
            headerTitleStyle: { color: colors.text },
            headerShadowVisible: false,
            tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.muted,
            tabBarIcon: ({ color, size }) => (
                <Ionicons name={TAB_ICONS[route.name] || "ellipse"} size={size} color={color} />
            ),
        })}
    >
        {/* Activity leads: the app exists to answer "what is happening right now". */}
        <Tab.Screen name="Activity" component={ActivityScreen} />
        <Tab.Screen name="Tournaments" component={TournamentsScreen} />
        <Tab.Screen name="Live" component={LiveLobbyScreen} />
        <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
);

const Root = () => {
    const { user, ready } = useAuth();

    // Until the stored session has been read, showing Login would flash a
    // sign-in screen at someone who is already signed in.
    if (!ready) {
        return (
            <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <Stack.Navigator
            screenOptions={{
                headerStyle: { backgroundColor: colors.bg },
                headerTitleStyle: { color: colors.text },
                headerTintColor: colors.text,
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.bg },
            }}
        >
            {user ? (
                <>
                    <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
                    <Stack.Screen
                        name="TournamentDetail"
                        component={TournamentDetailScreen}
                        options={({ route }) => ({ title: route.params?.name || "Tournament" })}
                    />
                    <Stack.Screen
                        name="Players"
                        component={PlayersScreen}
                        options={({ route }) => ({ title: route.params?.name || "Players" })}
                    />
                    <Stack.Screen
                        name="Teams"
                        component={TeamsScreen}
                        options={({ route }) => ({ title: route.params?.name || "Teams" })}
                    />
                    <Stack.Screen
                        name="TeamDetail"
                        component={TeamDetailScreen}
                        options={({ route }) => ({ title: route.params?.name || "Team" })}
                    />
                    <Stack.Screen
                        name="AuctionRoom"
                        component={AuctionRoomScreen}
                        options={({ route }) => ({ title: route.params?.name || "Auction" })}
                    />
                </>
            ) : (
                <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            )}
        </Stack.Navigator>
    );
};

export default function App() {
    return (
        <SafeAreaProvider>
            <AuthProvider>
                <NavigationContainer theme={theme}>
                    <StatusBar style="light" />
                    <Root />
                </NavigationContainer>
            </AuthProvider>
        </SafeAreaProvider>
    );
}
