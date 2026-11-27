import { StyleSheet } from "react-native";
import { AppFonts, BrandColors } from "../../constants/theme";

const COLORS = {
  ...BrandColors,
  gold: BrandColors.lightGold,
};

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    minHeight: 0,
    backgroundColor: COLORS.primary,
  },

  container: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    backgroundColor: COLORS.background,
    overflow: "hidden",
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 40,
  },

  backButton: {
    paddingVertical: 8,
    paddingRight: 10,
  },

  backText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.gold,
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.white,
  },

  arabicTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: COLORS.gold,
  },

  content: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 12,
    paddingTop: 8,
  },

  tabs: {
    flexDirection: "row",
    backgroundColor: "#E5EDE2",
    borderRadius: 10,
    padding: 3,
    gap: 4,
    marginBottom: 5,
  },

  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },

  activeTab: {
    backgroundColor: COLORS.primary,
  },

  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },

  activeTabText: {
    color: COLORS.white,
  },

  scrollableList: {
    flex: 1,
    minHeight: 0,
  },

  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 8,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },

  countText: {
    fontSize: 12,
    color: COLORS.muted,
  },

  listContent: {
    paddingBottom: 20,
  },

  surahCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 13,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },

  surahRowContent: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  bookmarkButton: {
    width: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  numberBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "#E5EDE2",
    justifyContent: "center",
    alignItems: "center",
  },

  numberText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primary,
  },

  surahInfo: {
    flex: 1,
  },

  surahName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },

  surahMeaning: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },

  surahMeta: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },

  surahArabic: {
    fontFamily: AppFonts.quran,
    fontSize: 26,
    fontWeight: "400",
    color: COLORS.primary,
    textAlign: "right",
    writingDirection: "rtl",
    lineHeight: 44,
    paddingVertical: 2,
  },

  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 18,
  },

  emptyText: {
    fontSize: 14,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 12,
  },

  notice: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#E5EDE2",
    padding: 9,
    borderRadius: 8,
    marginTop: 5,
    marginBottom: 5,
    gap: 8,
  },

  noticeText: {
    color: COLORS.primary,
    fontSize: 12,
    flexShrink: 1,
  },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 8,
    flexShrink: 0,
  },

  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minHeight: 44,
  },

  navLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: COLORS.muted,
  },

  activeNavLabel: {
    color: COLORS.primary,
    fontWeight: "700",
  },
});
