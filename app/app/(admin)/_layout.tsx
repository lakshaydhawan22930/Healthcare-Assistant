import { Stack } from "expo-router";
import { RoleGate } from "../../src/lib/RoleGate";

export default function AdminLayout() {
  return (
    <RoleGate role="admin" webOnly>
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGate>
  );
}
