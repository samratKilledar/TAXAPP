import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Image, Alert, StatusBar
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { API_URL } from '../../config/constants';
import { useNavigation } from '@react-navigation/native';

const COLORS = {
  primary: '#1a237e',
  bg: '#f4f7f6',
  card: '#fff',
  danger: '#e74c3c'
};

/* ✅ GOOGLE DRIVE IMAGE FIX */
const fixDriveUrl = (url) => {
  if (!url) return url;
  if (url.includes('uc?export=view')) return url;

  const match = url.match(/\/d\/(.*?)\//);
  if (match && match[1]) {
    return `https://drive.google.com/uc?export=view&id=${match[1]}`;
  }
  return url;
};

const VisitPlaceScreenList = () => {
  const navigation = useNavigation();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => { fetchVisits(); }, []);

  const fetchVisits = async () => {
    try {
      const res = await fetch(`${API_URL}?type=visitLogs`);
      const data = await res.json();

      const formattedVisits = (data.visits || []).map(v => ({
        ...v,
        images: (v.images || []).map(img => fixDriveUrl(img.trim()))
      }));

      setVisits(formattedVisits);

    } catch (e) {
      console.log("Fetch Error", e);
      Alert.alert("Error", "Failed to load visits");
    }
    setLoading(false);
  };

  /* ================= DELETE VISIT ================= */
  const deleteVisit = (rowId) => {
    Alert.alert("Delete Visit", "Are you sure you want to delete this visit?", [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            setDeletingId(rowId);

            const res = await fetch(API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ type: 'deleteVisit', rowId })
            });

            const result = await res.json();

            if (result.status === 'success') {
              setVisits(prev => prev.filter(v => v.rowId !== rowId));
            } else {
              Alert.alert("Error", "Delete failed");
            }
          } catch (err) {
            Alert.alert("Error", "Server error while deleting");
          } finally {
            setDeletingId(null);
          }
        }
      }
    ]);
  };

  /* ✅ EMPTY LIST UI */
  const EmptyList = () => (
    <View style={styles.emptyWrap}>
      <Icon name="map-marker-off-outline" size={70} color="#c5cae9" />
      <Text style={styles.emptyTitle}>No Visits Available</Text>
      <Text style={styles.emptySub}>Your field visit history will appear here</Text>
    </View>
  );

  const renderItem = ({ item }) => (
    <Animatable.View animation="fadeInUp" style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.title}>{item.title}</Text>

        <TouchableOpacity
          disabled={deletingId === item.rowId}
          onPress={() => deleteVisit(item.rowId)}
        >
          {deletingId === item.rowId ? (
            <ActivityIndicator size="small" color={COLORS.danger} />
          ) : (
            <Icon name="delete" size={22} color={COLORS.danger} />
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.desc}>{item.description}</Text>

      <View style={styles.infoBox}>
        <Text style={styles.info}>📍 {item.address}</Text>
        <Text style={styles.info}>🌐 {item.latitude}, {item.longitude}</Text>
        <Text style={styles.info}>📅 {new Date(item.date).toLocaleDateString()}</Text>
      </View>

      {item.images?.length > 0 ? (
        <FlatList
          data={item.images.filter(Boolean)}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, i) => i.toString()}
          renderItem={({ item }) => (
            <Image
              source={{ uri: item }}
              style={styles.image}
              resizeMode="cover"
              onError={(e) =>
                console.log("Image Load Error:", item, e.nativeEvent)
              }
            />
          )}
          contentContainerStyle={{ marginTop: 12 }}
        />
      ) : (
        <Text style={styles.noImage}>No Images</Text>
      )}
    </Animatable.View>
  );

  if (loading)
    return <ActivityIndicator style={{ flex: 1 }} size="large" color={COLORS.primary} />;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      <Animatable.View animation="slideInDown" style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="chevron-left" size={32} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Visited Places</Text>
          <Text style={styles.headerSub}>Your Field Visit History</Text>
        </View>
      </Animatable.View>

      <FlatList
        data={visits}
        keyExtractor={(item) => item.rowId.toString()}
        renderItem={renderItem}
        contentContainerStyle={[
          { padding: 15 },
          visits.length === 0 && { flex: 1, justifyContent: 'center' }
        ]}
        ListEmptyComponent={!loading && <EmptyList />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 25,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  headerSub: { color: '#c5cae9', fontSize: 13, marginTop: 2 },

  card: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 18,
    marginBottom: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }
  },

  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '700', color: COLORS.primary },
  desc: { fontSize: 14, color: '#444', marginTop: 6, lineHeight: 20 },

  infoBox: { marginTop: 10, backgroundColor: '#f1f3f8', padding: 10, borderRadius: 10 },
  info: { fontSize: 13, color: '#555', marginBottom: 3 },

  image: {
    width: 110,
    height: 110,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: '#eee'
  },

  noImage: { marginTop: 10, fontSize: 12, color: '#999', fontStyle: 'italic' },

  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 15
  },
  emptySub: {
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    marginTop: 6
  }
});

export default VisitPlaceScreenList;
