import { NativeStackScreenProps } from "@react-navigation/native-stack";

export type RootStackParamList = {
  Tabs: undefined;
  TournamentDetail: { tournamentId: string; name?: string };
  Players: { tournamentId: string; name?: string };
  Teams: { tournamentId: string; name?: string };
  TeamDetail: { teamId: string; name?: string };
  AuctionRoom: { tournamentId: string; name?: string };
  Login: undefined;
};

export type ScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;
