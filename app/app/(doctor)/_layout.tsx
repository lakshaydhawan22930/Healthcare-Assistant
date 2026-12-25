import { Stack } from "expo-router";
import { RoleGate } from "../../src/lib/RoleGate";

export default function DoctorLayout() {
  return (
    <RoleGate role="doctor">
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGate>
  );
}
