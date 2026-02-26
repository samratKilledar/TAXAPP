import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  StatusBar,
  ToastAndroid,
  Platform,
  TouchableOpacity,
  TextInput,
  Animated,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { API_URL_SCHEMADETAILS } from '../../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const showToast = msg => {
  if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
};

const ApplicationsHistoryScreen = ({ navigation }) => {
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchApplications();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 700,
      useNativeDriver: true,
    }).start();
  }, []);

  const fetchApplications = async () => {
    try {
      const mobile = await AsyncStorage.getItem('clientMobile');

const url = mobile
  ? `${API_URL_SCHEMADETAILS}?type=applications&mobile=${mobile}`
  : `${API_URL_SCHEMADETAILS}?type=applications`;

const res = await fetch(url);
const json = await res.json();
      if (json.status === 'success') {
        setApplications(json.applications);
        if (json.applications.length === 0)
          showToast('No applications found');
      } else {
        showToast(json.message || 'Error');
      }
    } catch (e) {
      showToast('Server error');
    } finally {
      setLoading(false);
    }
  };

  const filteredApps = applications
    .filter(item =>
      (item.schemeName || item.IndustryActivityName || '')
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      filter === 'RECENT'
        ? new Date(b.dateApplied) - new Date(a.dateApplied)
        : 0,
    );

  const renderItem = ({ item, index }) => {
    const slideAnim = new Animated.Value(60);

    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 500,
      delay: index * 100,
      useNativeDriver: true,
    }).start();

    return (
      <Animated.View style={[styles.card, { transform: [{ translateY: slideAnim }] }]}>
        <Text style={styles.schemeTitle}>
          {item.schemeName || item.IndustryActivityName || 'Scheme'}
        </Text>

        <View style={styles.row}>
          <Icon name="account" size={16} color="#555" />
          <Text style={styles.label}> {item.NameofApplicant}</Text>
        </View>

        <View style={styles.row}>
          <Icon name="map-marker" size={16} color="#555" />
          <Text style={styles.label}> {item.SelectDistrict}</Text>
        </View>

        <View style={styles.row}>
          <Icon name="factory" size={16} color="#555" />
          <Text style={styles.label}> {item.TypeofActivity}</Text>
        </View>

        <Text style={styles.date}>
          Applied: {new Date(item.dateApplied).toLocaleDateString()}
        </Text>
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#eef2f7' }}>
      <StatusBar barStyle="light-content" backgroundColor="#0d47a1" />

      {/* 🔵 HEADER */}
      <View style={styles.headerWrapper}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Applied Schemes</Text>
        </View>
      </View>

      {/* 🔍 SEARCH BAR BELOW HEADER */}
      <Animated.View style={[styles.searchContainer, { opacity: fadeAnim }]}>
        <View style={styles.searchBox}>
          <Icon name="magnify" size={20} color="#777" />
          <TextInput
            placeholder="Search scheme..."
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholderTextColor="#777"
          />
        </View>
      </Animated.View>

      {/* 🎯 FILTER BUTTONS */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterBtn, filter === 'ALL' && styles.activeFilter]}
          onPress={() => setFilter('ALL')}
        >
          <Text style={[styles.filterText, filter === 'ALL' && styles.activeText]}>All</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterBtn, filter === 'RECENT' && styles.activeFilter]}
          onPress={() => setFilter('RECENT')}
        >
          <Text style={[styles.filterText, filter === 'RECENT' && styles.activeText]}>
            Recent First
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#0d47a1" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredApps}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

export default ApplicationsHistoryScreen;

const styles = StyleSheet.create({
  headerWrapper: {
    backgroundColor: '#0d47a1',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingBottom: 25,
    elevation: 10,
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 19,
    fontWeight: 'bold',
    marginLeft: 15,
  },

  searchContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    borderRadius: 14,
    elevation: 5,
  },
  searchInput: { flex: 1, padding: 10, fontSize: 14, color: '#000' },

  filterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 12,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#dfe6f2',
    marginHorizontal: 6,
  },
  activeFilter: { backgroundColor: '#0d47a1' },
  filterText: { color: '#0d47a1', fontWeight: 'bold' },
  activeText: { color: '#fff' },

  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    elevation: 4,
  },
  schemeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0d47a1',
    marginBottom: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: 13, color: '#444' },
  date: { marginTop: 8, fontSize: 12, color: '#888', fontStyle: 'italic' },
});
