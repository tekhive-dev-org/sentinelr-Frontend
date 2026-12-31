import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useDevice } from '../context/DeviceContext';
import NavigationHeader from '../components/NavigationHeader';
import GlassCard from '../components/GlassCard';
import { typography } from '../utils/typography';


export default function ParentalControlScreen({ navigation }) {
  const { colors } = useTheme();
  const { syncParentalControls } = useDevice();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await syncParentalControls().catch(() => {});
    setRefreshing(false);
  };

  const loading = isPaired && controls === null && parentalSyncError === null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
        <NavigationHeader
          title="Parental Controls"
          subtitle="Protection status"
          onBack={() => navigation.goBack()}
          backLabel="Settings"
          showMenu={false}
        />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          <ParentalControlsContent embedded />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/**
 * ParentalControlsContent – the core controls UI without outer chrome.
 * Can be embedded in SettingsScreen or used standalone via ParentalControlScreen.
 * @param {object} props
 * @param {boolean} [props.embedded] – when true, the loading/empty states render inline
 *   instead of as full-screen placeholders (avoids nested centering)
 */
export function ParentalControlsContent({ embedded = false }) {
  const { colors } = useTheme();
  const { parentalControls: controls, parentalSyncError, syncParentalControls, isPaired } = useDevice();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await syncParentalControls().catch(() => {});
    setRefreshing(false);
  };

  const loading = isPaired && controls === null && parentalSyncError === null;

  const appBlocking = controls?.appBlocking;
  const webFilter = controls?.webFiltering;

  // ── Section Label ──────────────────────────────────────────────────────
  const SectionLabel = ({ label }) => (
    <View style={s.sectionLabelRow}>
      <View style={s.sectionLabelBar} />
      <Text style={s.sectionLabel}>{label}</Text>
    </View>
  );

  // ── Status Pill ────────────────────────────────────────────────────────
  const StatusPill = ({ active, label }) => (
    <View style={[
      s.statusPill,
      active
        ? { backgroundColor: '#fff8e8', borderColor: '#f3d476' }
        : { backgroundColor: '#fff0f1', borderColor: '#f4a6ad' },
    ]}>
      <View style={[s.statusDot, { backgroundColor: active ? '#e6ae12' : '#dc323f' }]} />
      <Text style={[s.statusPillText, { color: active ? '#b98b0e' : '#a92731' }]}>{label}</Text>
    </View>
  );

  if (loading) {
    if (embedded) {
      return (
        <View style={s.inlineState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[s.loadingText, { color: colors.textMuted }]}>Loading controls…</Text>
        </View>
      );
    }
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
          <NavigationHeader title="Parental Controls" subtitle="Protection status" showMenu={false} />
          <View style={s.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[s.loadingText, { color: colors.textMuted }]}>Loading controls…</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  if (!controls) {
    if (embedded) {
      return (
        <View style={s.inlineState}>
          {parentalSyncError === 'auth' ? (
            <>
              <Ionicons name="key-outline" size={36} color="#e6ae12" />
              <Text style={[s.emptyTitle, { color: colors.text }]}>Session Expired</Text>
              <Text style={[s.emptySubtitleSmall, { color: colors.textSecondary }]}>
                Your device session has expired. Ask a parent to unpair and re-pair this device.
              </Text>
            </>
          ) : parentalSyncError === 'sync' ? (
            <>
              <Ionicons name="cloud-offline-outline" size={36} color="#dc323f" />
              <Text style={[s.emptyTitle, { color: colors.text }]}>Unable to Sync</Text>
              <Text style={[s.emptySubtitleSmall, { color: colors.textSecondary }]}>
                Pull down to try fetching the latest parental controls again.
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="shield-outline" size={36} color={colors.textMuted} />
              <Text style={[s.emptyTitle, { color: colors.text }]}>No Controls Active</Text>
              <Text style={[s.emptySubtitleSmall, { color: colors.textSecondary }]}>
                Parental controls haven&apos;t been set up for this device yet.
              </Text>
            </>
          )}
        </View>
      );
    }
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
          <NavigationHeader title="Parental Controls" subtitle="Protection status" showMenu={false} />
          <View style={s.centered}>
            {parentalSyncError === 'auth' ? (
              <>
                <Ionicons name="key-outline" size={56} color="#e6ae12" />
                <Text style={[s.emptyTitle, { color: colors.text }]}>Session Expired</Text>
                <Text style={[s.emptySubtitle, { color: colors.textSecondary }]}>
                  Your device session has expired. Ask a parent to unpair and re-pair this device to restore parental control visibility.
                </Text>
              </>
            ) : parentalSyncError === 'sync' ? (
              <>
                <Ionicons name="cloud-offline-outline" size={56} color="#dc323f" />
                <Text style={[s.emptyTitle, { color: colors.text }]}>Unable to Sync</Text>
                <Text style={[s.emptySubtitle, { color: colors.textSecondary }]}>
                  We couldn&apos;t fetch the latest parental controls. Pull down to try again.
                </Text>
              </>
            ) : (
              <>
                <Ionicons name="shield-outline" size={56} color={colors.textMuted} />
                <Text style={[s.emptyTitle, { color: colors.text }]}>No Controls Active</Text>
                <Text style={[s.emptySubtitle, { color: colors.textSecondary }]}>
                  Parental controls haven&apos;t been set up for this device yet.
                </Text>
              </>
            )}
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <>

          {/* ── Monitoring Status ─────────────────────────────────────────── */}
          <SectionLabel label="STATUS" />
          <GlassCard>
            <View style={s.statusRow}>
              <Text style={[s.statusLabel, { color: colors.text }]}>Monitoring</Text>
              <StatusPill active={controls.isMonitoring} label={controls.isMonitoring ? 'Active' : 'Inactive'} />
            </View>
          </GlassCard>


          {/* ── App Restrictions ──────────────────────────────────────────── */}
          {appBlocking?.enabled && (
            <>
              <SectionLabel label="APP RESTRICTIONS" />
              <GlassCard noPadding>
                {(appBlocking.categoryBlocked || []).map((cat, idx) => (
                  <View
                    key={cat.category}
                    style={[
                      s.appCategoryRow,
                      idx < (appBlocking.categoryBlocked.length - 1) && {
                        borderBottomWidth: 1,
                        borderColor: colors.borderLight,
                      },
                    ]}
                  >
                    <View style={s.appCategoryLeft}>
                      <View style={[s.categoryDot, { backgroundColor: cat.enabled ? '#dc323f' : '#e6ae12' }]} />
                      <View>
                        <Text style={[s.categoryName, { color: colors.text }]}>{cat.category}</Text>
                        <Text style={[s.categoryMeta, { color: colors.textMuted }]}>
                          {cat.appsDetected} apps · {cat.enabled ? 'Blocked' : 'Allowed'}
                        </Text>
                      </View>
                    </View>
                    <View style={[s.categoryStatusBadge, { backgroundColor: cat.enabled ? '#fff0f1' : '#fff8e8' }]}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: cat.enabled ? '#dc323f' : '#e6ae12', letterSpacing: 0.3 }}>
                        {cat.enabled ? 'BLOCKED' : 'OK'}
                      </Text>
                    </View>
                  </View>
                ))}
              </GlassCard>
            </>
          )}

          {/* ── Web Filtering ─────────────────────────────────────────────── */}
          {webFilter?.enabled && webFilter.blockedSites?.length > 0 && (
            <>
              <SectionLabel label="BLOCKED WEBSITES" />
              <GlassCard noPadding>
                {webFilter.blockedSites.map((site, idx) => (
                  <View
                    key={site}
                    style={[
                      s.blockedSiteRow,
                      idx < webFilter.blockedSites.length - 1 && {
                        borderBottomWidth: 1,
                        borderColor: colors.borderLight,
                      },
                    ]}
                  >
                    <Ionicons name="ban" size={16} color="#dc323f" />
                    <Text style={[s.blockedSiteText, { color: colors.text }]}>{site}</Text>
                  </View>
                ))}
              </GlassCard>
            </>
          )}


    </>
  );
}


// ── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  loadingText: {
    ...typography.bodyMedium,
    fontSize: 13,
    marginTop: 8,
  },
  emptyTitle: {
    ...typography.heading,
    fontSize: 18,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptySubtitleSmall: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  inlineState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    gap: 10,
  },


  // Status
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: {
    ...typography.bodyBold,
    fontSize: 15,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusPillText: {
    ...typography.bodyBold,
    fontSize: 12,
  },

  // Section label
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 10,
    paddingLeft: 2,
    gap: 7,
  },
  sectionLabelBar: {
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: '#e06f29',
  },
  sectionLabel: {
    ...typography.bodyBold,
    fontSize: 11,
    letterSpacing: 1.3,
    color: '#e06f29',
  },


  // App restrictions
  appCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  appCategoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '700',
  },
  categoryMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  categoryStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },

  // Blocked sites
  blockedSiteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  blockedSiteText: {
    fontSize: 14,
    fontWeight: '500',
  },

});
