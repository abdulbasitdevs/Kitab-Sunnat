import { Redirect, useLocalSearchParams } from "expo-router";

import MushafIndexScreen from "../features/mushaf/MushafIndexScreen";

export default function MushafRoute() {
  const { format } = useLocalSearchParams<{
    format?: string;
  }>();

  if (format !== "indopak-15" && format !== "indopak-16") {
    return <Redirect href="/quran-reading-mode" />;
  }

  return <MushafIndexScreen key={format} format={format} />;
}
