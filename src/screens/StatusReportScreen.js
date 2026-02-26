import React, { useEffect, useState, useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Platform,
  FlatList
} from 'react-native';
import Collapsible from 'react-native-collapsible';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import FastImage from 'react-native-fast-image'; // High-performance caching

const COLORS = {
  primary: '#1a237e',
  secondary: '#5c6bc0',
  background: '#f4f7f6',
  white: '#ffffff',
  text: '#2c3e50',
  muted: '#7f8c8d'
};

/* ---------------- OPTIMIZED DRIVE URL ---------------- */
const convertDriveUrl = (url, isThumbnail = false) => {
  if (!url) return null;
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match) {
    const id = match[1];
    // sz=w300 requests a small 300px version from Google to prevent lagging
    return isThumbnail 
      ? `https://drive.google.com/thumbnail?id=${id}&sz=w300` 
      : `https://drive.google.com/uc?export=view&id=${id}`;
  }
  return url;
};

/* ---------------- MEMOIZED CARD COMPONENT ---------------- */
// This prevents the whole list from lagging when scrolling
const ProjectCard = memo(({ item, index, isExpanded, onToggle }) => {
  const renderImages = () => {
    const images = [
      ['AadharCardPhoto', 'Aadhar'], ['RationCardPhoto', 'Ration'],
      ['PanCard', 'PAN'], ['BankSavingCheque', 'Cheque'],
      ['BusinessPhoto', 'Business'], ['UDYAMRegistration', 'UDYAM']
    ];

    return (
      <View style={styles.imageGrid}>
        {images.map(([key, label]) =>
          item[key] ? (
            <View key={key} style={styles.imageCard}>
              <Text style={styles.imageTitle}>{label}</Text>
              <FastImage
                style={styles.image}
                source={{
                  uri: convertDriveUrl(item[key], true), // Load small thumbnail
                  priority: FastImage.priority.normal,
                  cache: FastImage.cacheControl.immutable,
                }}
                resizeMode={FastImage.resizeMode.cover}
              />
            </View>
          ) : null
        )}
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity 
        style={styles.cardHeader} 
        onPress={() => onToggle(index)}
        activeOpacity={0.7}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{item.projectName || 'Unnamed Project'}</Text>
          <Text style={styles.cardSubtitle}>ID: {item['Sr. No.'] || 'N/A'}</Text>
        </View>
        <Icon 
          name={isExpanded ? "chevron-up" : "chevron-down"} 
          size={28} 
          color={COLORS.primary} 
        />
      </TouchableOpacity>

      <Collapsible collapsed={!isExpanded} renderChildrenCollapsed={false}>
        <View style={styles.divider} />
        <View style={styles.infoBox}>
          <Info label="Aadhar Name" value={item.AddharCard} />
          <Info label="Aadhar No" value={item.AddharCardNO} />
          <Info label="Mobile" value={item.AddharLinkMobileNo} />
          <Info label="Loan Amount" value={item.LoanAmount} />
          <Info label="Bank" value={item.BankNameForLoan} />
          
          <Text style={[styles.sectionTitle, { marginTop: 15 }]}>Documents (Thumbnails)</Text>
          {renderImages()}
        </View>
      </Collapsible>
    </View>
  );
});

/* ---------------- MAIN SCREEN ---------------- */
const StatusReportScreen = ({ navigation }) => {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [activeSections, setActiveSections] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('https://docs.google.com/spreadsheets/d/1kX9n3cfAq_xY2bQCurE80ICHjpwz1tg4Lq-67TwD15M/gviz/tq?tqx=out:json');
      const text = await res.text();
      const json = JSON.parse(text.substring(47).slice(0, -2));
      const headers = json.table.cols.map(col => col.label);
      const rows = json.table.rows.map(row => {
        const obj = {};
        row.c.forEach((cell, i) => { obj[headers[i]] = cell?.v || ''; });
        return obj;
      });
      setData(rows);
      setFilteredData(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const toggleSection = useCallback((index) => {
    setActiveSections(prev => ({ ...prev, [index]: !prev[index] }));
  }, []);

  const renderItem = ({ item, index }) => (
    <ProjectCard 
      item={item} 
      index={index} 
      isExpanded={activeSections[index]} 
      onToggle={toggleSection}
    />
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />

      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="chevron-left" size={35} color={COLORS.white} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Status Report</Text>
            <Text style={styles.subtitle}>Track all project applications</Text>
          </View>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Icon name="magnify" size={24} color={COLORS.muted} style={{ marginLeft: 10 }} />
        <TextInput
          placeholder="Search by Project Name..."
          style={styles.searchInput}
          value={searchText}
          onChangeText={(txt) => {
            setSearchText(txt);
            const result = data.filter(item =>
              item.projectName?.toLowerCase().includes(txt.toLowerCase())
            );
            setFilteredData(result);
          }}
        />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ marginTop: 10, color: COLORS.primary }}>Syncing Database...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredData}
          renderItem={renderItem}
          keyExtractor={(item, index) => index.toString()}
          initialNumToRender={4} // Lazy loading: only 4 cards first
          maxToRenderPerBatch={2}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'} // Massive RAM optimization
          onRefresh={onRefresh}
          refreshing={refreshing}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={
            <View style={styles.noData}>
              <Icon name="file-search-outline" size={60} color={COLORS.muted} />
              <Text style={styles.noDataText}>No projects found</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const Info = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}:</Text>
    <Text style={styles.infoValue}>{value || '—'}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'center' },
  backButton: { marginRight: 10 },
  headerTitle: { color: COLORS.white, fontSize: 22, fontWeight: 'bold' },
  subtitle: { color: '#bdc3c7', fontSize: 13 },
  searchBox: {
    flexDirection: 'row',
    margin: 15,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    alignItems: 'center',
    elevation: 4,
    height: 50,
    paddingHorizontal: 5,
  },
  searchInput: { flex: 1, paddingHorizontal: 10, fontSize: 15, color: COLORS.text },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noData: { marginTop: 100, alignItems: 'center' },
  noDataText: { fontSize: 16, color: COLORS.muted, marginTop: 10 },
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 15,
    marginVertical: 8,
    borderRadius: 20,
    elevation: 3,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    backgroundColor: COLORS.white,
  },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.primary },
  cardSubtitle: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginHorizontal: 18 },
  infoBox: { padding: 18, paddingTop: 10 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  infoLabel: { fontSize: 13, color: COLORS.muted, fontWeight: '600' },
  infoValue: { fontSize: 13, color: COLORS.text, fontWeight: '700', flex: 1, textAlign: 'right', marginLeft: 10 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.primary, marginBottom: 10, borderLeftWidth: 3, borderLeftColor: COLORS.primary, paddingLeft: 8 },
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  imageCard: {
    width: '48%',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  imageTitle: { fontSize: 10, fontWeight: 'bold', color: COLORS.primary, textAlign: 'center', marginBottom: 4 },
  image: { width: '100%', height: 110, borderRadius: 8, backgroundColor: '#ddd' },
});

export default StatusReportScreen;