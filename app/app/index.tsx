import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../src/lib/auth";

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#0D6E6E" />
      </View>
    );
  }

  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role === "patient") return <Redirect href="/(patient)/dashboard" />;
  if (user.role === "doctor") return <Redirect href="/(doctor)/dashboard" />;
  return <Redirect href="/(admin)" />;
}
