import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  StatusBar,
  TouchableOpacity,
  TextInput,
  Animated,
  Platform,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { API_URL } from '../config/constants';

const COLORS = {
  primary: '#1a237e',
  background: '#f4f7f6',
  white: '#ffffff',
  text: '#2c3e50',
  muted: '#7f8c8d',
  accent: '#f39c12',
  success: '#2ecc71',
  danger: '#e74c3c',
};

const SchemesScreen = ({ navigation, route }) => {
  const fromApply = route?.params?.fromApply || false;
  const [schemes, setSchemes] = useState([]);
  const [filteredSchemes, setFilteredSchemes] = useState([]); // ✅ NEW: For Search
  const [searchQuery, setSearchQuery] = useState(''); // ✅ NEW: For Search
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // 🍞 Toast Animation Logic
  const [toastMsg, setToastMsg] = useState('');
  const slideAnim = useRef(new Animated.Value(-100)).current;
  

  const showToast = (msg) => {
    setToastMsg(msg);
    Animated.spring(slideAnim, { toValue: 50, useNativeDriver: true, tension: 20, friction: 5 }).start();
    setTimeout(() => {
      Animated.timing(slideAnim, { toValue: -100, duration: 300, useNativeDriver: true }).start();
    }, 2500);
  };

  const fetchSchemes = async () => {
    try {
      const res = await fetch(`${API_URL}?type=schemes`);
      const json = await res.json();
      if (json.status === 'success') {
        setSchemes(json.schemes || []);
        setFilteredSchemes(json.schemes || []);
      } else {
        showToast('Failed to load schemes');
      }
    } catch (err) {
      showToast('Network error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSchemes();
  }, []);

  // 🔍 SEARCH LOGIC
  const handleSearch = (text) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setFilteredSchemes(schemes);
      return;
    }
    const filtered = schemes.filter((item) => {
      const titleMatch = item.governmentschemes?.toLowerCase().includes(text.toLowerCase());
      const descMatch = item.governmentschemesNameInDetails?.toLowerCase().includes(text.toLowerCase());
      return titleMatch || descMatch;
    });
    setFilteredSchemes(filtered);
  };

  const renderItem = ({ item, index }) => (
    <Animatable.View 
      animation="fadeInUp" 
      delay={index * 100} 
      duration={500} 
      useNativeDriver
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() =>
          navigation.navigate('SchemeDetailsScreen', {
            scheme: item,
            fromApply: fromApply, // 🔥 PASS AGAIN
          })
        }
        style={styles.cardContainer}
      >
        <View style={styles.card}>
          <View style={styles.cardAccent} />
          <View style={styles.cardBody}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.title} numberOfLines={1}>{item.governmentschemes}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Active</Text>
              </View>
            </View>

            <Text style={styles.desc} numberOfLines={2}>
              {item.governmentschemesNameInDetails}
            </Text>

            <View style={styles.footerRow}>
              <View style={styles.infoGroup}>
                <Icon name="bank-outline" size={16} color={COLORS.primary} />
                <Text style={styles.footerMainText}>Government Scheme</Text>
              </View>
              <Icon name="arrow-right-circle" size={24} color={COLORS.primary} />
            </View>

            {item.createdAt && (
              <View style={styles.dateRow}>
                <Icon name="calendar-clock" size={12} color={COLORS.muted} />
                <Text style={styles.date}>
                  {new Date(item.createdAt).toDateString()}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animatable.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />

      {/* 🍞 TOP TOAST */}
      <Animated.View style={[styles.toast, { transform: [{ translateY: slideAnim }] }]}>
        <Icon name="information" size={18} color="#fff" />
        <Text style={styles.toastText}>{toastMsg}</Text>
      </Animated.View>

      {/* 🔷 COMPACT HEADER WITH SEARCH */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="chevron-left" size={32} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>Total Schemes</Text>
            <Text style={styles.headerSubtitle}>{filteredSchemes.length} Plans Available</Text>
          </View>
        </View>

        {/* 🔍 SEARCH BAR */}
        <Animatable.View animation="fadeIn" delay={300} style={styles.searchSection}>
          <Icon name="magnify" size={20} color={COLORS.muted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search schemes..."
            placeholderTextColor="#95a5a6"
            value={searchQuery}
            onChangeText={handleSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Icon name="close-circle" size={18} color="#bdc3c7" />
            </TouchableOpacity>
          )}
        </Animatable.View>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Fetching Schemes...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredSchemes}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchSchemes(); }}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="text-search-variant" size={80} color="#ddd" />
              <Text style={styles.empty}>No Schemes Found</Text>
              <Text style={styles.emptySub}>Try searching for a different keyword</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

export default SchemesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  toast: {
    position: 'absolute', top: 0, left: 20, right: 20, zIndex: 9999,
    backgroundColor: '#323232', padding: 15, borderRadius: 12, elevation: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  toastText: { color: '#fff', fontWeight: 'bold', marginLeft: 10 },
  
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 35,
    paddingBottom: 20, paddingHorizontal: 20,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 10,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  backBtn: { marginLeft: -10, marginRight: 5 },
  headerTextGroup: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  headerSubtitle: { fontSize: 12, color: '#c5cae9' },

  searchSection: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    borderRadius: 12, paddingHorizontal: 12, height: 45,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14 },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderText: { marginTop: 10, color: COLORS.muted, fontSize: 12 },

  cardContainer: { marginBottom: 15 },
  card: {
    backgroundColor: COLORS.white, borderRadius: 18,
    flexDirection: 'row', overflow: 'hidden', elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10,
  },
  cardAccent: { width: 6, backgroundColor: COLORS.primary },
  cardBody: { flex: 1, padding: 16 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: 'bold', color: COLORS.text, flex: 1, marginRight: 10 },
  badge: { backgroundColor: 'rgba(46, 204, 113, 0.1)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { color: COLORS.success, fontSize: 10, fontWeight: 'bold' },
  desc: { fontSize: 13, color: COLORS.muted, marginTop: 8, lineHeight: 18 },
  footerRow: { 
    flexDirection: 'row', justifyContent: 'space-between', 
    alignItems: 'center', marginTop: 15, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: '#f0f2f5'
  },
  infoGroup: { flexDirection: 'row', alignItems: 'center' },
  footerMainText: { marginLeft: 8, fontSize: 14, fontWeight: 'bold', color: COLORS.primary },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  date: { fontSize: 11, color: '#bdc3c7', marginLeft: 5 },

  emptyContainer: { alignItems: 'center', marginTop: 100 },
  empty: { fontSize: 18, fontWeight: 'bold', color: COLORS.muted, marginTop: 15 },
  emptySub: { color: '#bdc3c7', fontSize: 13, marginTop: 5 },
});