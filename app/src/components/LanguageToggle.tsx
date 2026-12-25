import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { setStoredLang } from "../lib/prefs";

/** Floating EN / हिं switch, pinned to the top-right of every screen. */
export function LanguageToggle() {
  const { i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const lang = (i18n.language || "en").startsWith("hi") ? "hi" : "en";

  const pick = (next: "en" | "hi") => {
    if (next === lang) return;
    i18n.changeLanguage(next);
    setStoredLang(next);
  };

  return (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", top: insets.top + 8, right: 12, zIndex: 100 }}
    >
      <View className="flex-row rounded-full bg-white border border-gray-200 overflow-hidden shadow-sm">
        {(["en", "hi"] as const).map((l) => (
          <Pressable
            key={l}
            onPress={() => pick(l)}
            className={`px-3.5 py-2 ${lang === l ? "bg-primary" : "bg-white"}`}
          >
            <Text
              className={`text-xs font-bold ${lang === l ? "text-white" : "text-gray-400"}`}
            >
              {l === "en" ? "EN" : "हिं"}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
