import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  FlatList,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,Animated
} from 'react-native';
import axios from 'axios';
import * as Animatable from 'react-native-animatable';
import {Picker} from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {API_URL} from '../../config/constants';
import {sendPushToAdmins} from '../../services/NotificationService';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Ensure this is installed
export const TASK_URL_API =
  'https://script.google.com/macros/s/AKfycbxhFxC3E-FYvgQu_83UAlmQNGRxXaFCpYomApxQm6nUk6HiOpXPOZ24q_XXeQyWktYP/exec';
const COLORS = {
  primary: '#1a237e',
  background: '#f4f7f6',
  white: '#ffffff',
  success: '#2ecc71',
  warning: '#f39c12',
  placeholder: '#94A3B8',
  border: '#cbd5e1',
  text: '#1e293b',
  textGray: '#64748b',
  inputBg: '#f8fafc',
};

const TaskScreen = ({navigation}) => {
  const [activeTab, setActiveTab] = useState('assign'); // 'assign' or 'report'
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('GST');
  const [assignedTo, setAssignedTo] = useState('');
  const [assignedName, setAssignedName] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dateObj, setDateObj] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [status, setStatus] = useState('Assigned');
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [updating, setUpdating] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false); // New State
  const [currentUserMobile, setCurrentUserMobile] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const slideAnim = React.useRef(new Animated.Value(-100)).current;

  const flatListRef = React.useRef(null); // Ref for auto-scroll
  // Function to Update Status

  const showToast = (msg, type = 'success') => {
  setToastMsg(msg);
  setToastType(type);

  Animated.spring(slideAnim, {
    toValue: 60,
    useNativeDriver: true,
    tension: 20,
    friction: 6,
  }).start();

  setTimeout(() => {
    Animated.timing(slideAnim, {
      toValue: -100,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, 3000);
};
  const formatCommentDate = dateString => {
    if (!dateString) return '';
    const date = new Date(dateString);
    // Returns: "10:30 AM, 03 March 2026"
    return date.toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour12: true,
    });
  };
  useEffect(() => {
    const getLocalUser = async () => {
      const mobile = await AsyncStorage.getItem('adminName');
      //alert(mobile)
      setCurrentUserMobile(mobile);
    };
    getLocalUser();
  }, []);
  const sortedComments = [...comments];
  const handleUpdateStatus = async newStatus => {
    if (!selectedTask) return;

    setUpdating(true); // Start loading spinner
    try {
      const res = await axios.post(TASK_URL_API, {
        action: 'updateStatus',
        taskId: selectedTask.TaskID || selectedTask.taskId,
        status: newStatus,
      });

      if (res.data.status === 'success') {
        // 1. Close modal immediately for better UX
        setModalVisible(false);

        // 2. Update local state so the user sees the change instantly
        setTasks(prevTasks =>
          prevTasks.map(t =>
            String(t.TaskID) === String(selectedTask.TaskID)
              ? {...t, Status: newStatus}
              : t,
          ),
        );

        showToast('Status updated successfully', 'success');
      } else {
        //Alert.alert('Error', 'Could not find task in sheet');
        showToast('Could not find task in sheet', 'error');
      }
    } catch (e) {
        showToast('Network error. Please try again.', 'error');
      console.log(e);
    } finally {
      setUpdating(false); // Stop loading spinner
    }
  };

  // Function to Add Comment
  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    const commentText = newComment;
    const sender = currentUserMobile;
    setNewComment('');
    setUpdating(true);

    // Smooth scroll to bottom when user hits send
    flatListRef.current?.scrollToEnd({animated: true});

    try {
      await axios.post(TASK_URL_API, {
        action: 'addComment',
        taskId: selectedTask.TaskID || selectedTask.taskId,
        comment: commentText,
        commentBy: sender,
      });
      await fetchComments(selectedTask.TaskID || selectedTask.taskId);
      await triggerCommentNotification(sender, selectedTask.Title);
      // Scroll again after data refresh
      setTimeout(() => flatListRef.current?.scrollToEnd({animated: true}), 200);
    } catch (e) {
      showToast('Comment failed to send', 'error');
      setNewComment(commentText);
    } finally {
      setUpdating(false);
    }
  };

  const triggerCommentNotification = async (senderName, taskTitle) => {
    try {
      // Fetch all admin tokens from your API
      const res = await fetch(`${API_URL}?type=adminTokens`);
      const json = await res.json();
      
      if (json.status === 'success') {
        const adminTokens = json.tokens
          .map(item => item.fcmToken)
          .filter(Boolean);

        if (adminTokens.length > 0) {
          // Send push to all admins
          await sendPushToAdmins(
            adminTokens, 
            senderName, 
            `commented on ticket: "${taskTitle}"`
          );
        }
      }
    } catch (err) {
      console.log('Comment Push Error:', err);
    }
  };

  const fetchComments = async tid => {
    setCommentsLoading(true); // Start small loader
    try {
      const res = await axios.post(TASK_URL_API, {
        action: 'getComments',
        taskId: tid,
      });
      setComments(res.data.data || []);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({animated: true});
      }, 300);
    } catch (e) {
      console.log('Comment Load Error', e);
    } finally {
      setCommentsLoading(false); // Stop small loader
    }
  };

  useEffect(() => {
    loadUsers();
    loadTasks();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await axios.get(API_URL + '?type=allAdmins');
      setUsers(res.data.admins || []);
    } catch (e) {
      console.log('User Load Error', e);
    }
  };

  const loadTasks = async () => {
    setRefreshing(true);
    try {
      const res = await axios.post(TASK_URL_API, {action: 'getTasks'});

      const allTasks = res.data.data || [];

      // ✅ Sort latest first (optional)
      const sorted = allTasks.sort(
        (a, b) => new Date(b.createdDate) - new Date(a.createdDate),
      );

      // ✅ Take only latest 20
      setTasks(sorted.slice(0, 20));
    } catch (e) {
      console.log('Task Load Error', e);
    }
    setRefreshing(false);
  };

  const formatDate = date => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const triggerNotification = async (taskTitle, assignedToName) => {
    try {
      const res = await fetch(`${API_URL}?type=adminTokens`);
      const json = await res.json();
      if (json.status === 'success') {
        const adminTokens = json.tokens
          .map(item => item.fcmToken)
          .filter(Boolean);
        if (adminTokens.length > 0) {
          await sendPushToAdmins(
            adminTokens,
            assignedToName,
            `New Task: ${taskTitle}`,
          );
        }
      }
    } catch (err) {
      console.log('Push Error:', err);
    }
  };
  const LoadingOverlay = () => (
    <Modal transparent visible={updating || loading} animationType="fade">
      <View style={styles.glassOverlay}>
        <Animatable.View
          animation="pulse"
          iterationCount="infinite"
          style={styles.loaderCard}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Syncing with Sheet...</Text>
        </Animatable.View>
      </View>
    </Modal>
  );
  const addTask = async () => {
    if (!title || !assignedTo || !dueDate) {
    showToast('Please fill Title, Assignee, and Due Date', 'error');
      return;
    }
    setLoading(true);
    try {
      const taskId = new Date().getTime();
      const createdDate = new Date().toISOString();
      //   alert(assignedTo+"=="+assignedName)
      //       setLoading(false);
      //       return true;

      const res = await axios.post(TASK_URL_API, {
        action: 'addTask',
        taskId,
        title,
        type,
        description,
        assignedTo,
        assignedName,
        status,
        createdBy: 'Admin',
        createdDate,
        dueDate,
      });

      if (res.data.status === 'success') {
        await triggerNotification(title, assignedName);
        setTitle('');
        setDescription('');
        setAssignedTo('');
        setAssignedName('');
        setDueDate('');
        setStatus('Assigned');
        loadTasks();
        showToast('Task assigned successfully!', 'success');
        setActiveTab('report');
      }
    } catch (e) {
      showToast('Server Connection Failed', 'error');
    }
    setLoading(false);
  };

  const filteredTasks = tasks.filter(task => {
    // Convert both to lowercase safely. If task.Title is missing, use an empty string.
    const taskTitle = task.Title ? String(task.Title).toLowerCase() : '';
    const search = searchQuery ? searchQuery.toLowerCase() : '';

    const matchesSearch = taskTitle.includes(search);

    const matchesName =
      assignedName === 'All' || assignedName === ''
        ? true
        : task.assignedName === assignedName;

    return matchesSearch && matchesName;
  });
  //alert(filteredTasks)
  const getStatusColor = status => {
    if (status === 'Completed') return COLORS.success;
    if (status === 'In Progress') return COLORS.warning;
    return COLORS.primary;
  };

  // --- VIEWS ---

  const renderAssignView = () => (
    <ScrollView
      style={{flex: 1, padding: 16}}
      keyboardShouldPersistTaps="handled">
      {/* Global Loading Overlay */}
      <Modal transparent={true} visible={updating || loading}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.3)',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <View
            style={{
              backgroundColor: '#fff',
              padding: 20,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{marginLeft: 15, fontWeight: 'bold'}}>
              Processing...
            </Text>
          </View>
        </View>
      </Modal>
      <Animatable.View animation="fadeInUp" style={styles.card}>
        <Text style={styles.label}>Task Title *</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          style={styles.input}
          placeholder="Enter Title"
          placeholderTextColor={COLORS.placeholder}
        />

        <Text style={styles.label}>Task Type</Text>
        <TextInput
          value={type}
          onChangeText={setType}
          style={styles.input}
          placeholder="GST / Bank / Project"
          placeholderTextColor={COLORS.placeholder}
        />

        <Text style={styles.label}>Assign To Employee *</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={assignedTo}
            dropdownIconColor={COLORS.primary}
            style={{color: COLORS.text}}
            onValueChange={value => {
              setAssignedTo(value);
              const selectedUser = users.find(
                u => String(u.AdminMobNo) === String(value),
              );
              setAssignedName(selectedUser?.AdminName || '');
            }}>
            <Picker.Item
              label="Select Employee"
              value=""
              color={COLORS.placeholder}
            />
            {users.map((item, index) => (
              <Picker.Item
                key={index}
                label={item.AdminName}
                value={item.AdminMobNo}
                color={COLORS.text}
              />
            ))}
          </Picker>
        </View>

        <Text style={styles.label}>Description</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          multiline
          style={styles.bigInput}
          placeholder="Add comments/instructions..."
          placeholderTextColor={COLORS.placeholder}
        />

        <Text style={styles.label}>Due Date *</Text>
        <TouchableOpacity
          style={styles.dateInput}
          onPress={() => setShowDatePicker(true)}>
          <Text style={{color: dueDate ? COLORS.text : COLORS.placeholder}}>
            {dueDate || 'Select Due Date'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Status</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={status}
            dropdownIconColor={COLORS.primary}
            onValueChange={value => setStatus(value)}
            style={{color: COLORS.text, height: 50}}>
            <Picker.Item label="Assigned" value="Assigned" />
            <Picker.Item label="In Progress" value="In Progress" />
            <Picker.Item label="Completed" value="Completed" />
          </Picker>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, loading && {opacity: 0.7}]}
          onPress={addTask}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Assign Ticket</Text>
          )}
        </TouchableOpacity>
      </Animatable.View>
      <View style={{height: 100}} />
    </ScrollView>
  );

  // Helper to check if date is overdue
  // Check if date is older than today
  const isOverdue = dateString => {
    if (!dateString) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dateString);
    return due < today;
  };

  const getHeaderColor = item => {
    // Priority: Red if Overdue (and not completed)
    if (isOverdue(item.DueDate) && item.Status !== 'Completed')
      return '#e74c3c'; // Red
    // alert(item.status)
    switch (item.Status) {
      case 'Assigned':
        return '#5c67e0ff'; // Blue
      case 'In Progress':
        return '#f39c12'; // Yellow/Orange
      case 'Completed':
        return '#2ecc71'; // Green
      default:
        return '#8487a9ff';
    }
  };
  const renderReportView = () => {
    const filterOptions = ['All', ...users.map(u => u.AdminName)];

    return (
      <View style={{flex: 1}}>
        {/* 1. Search Box */}
        <View style={styles.searchBox}>
          <Icon name="magnify" size={20} color={COLORS.textGray} />
          <TextInput
            placeholder="Search by Title..."
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.placeholder}
          />
        </View>

        {/* 2. Horizontal Name Filter */}
        <View style={{height: 50, marginBottom: 10}}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{paddingHorizontal: 16}}>
            {filterOptions.map(name => (
              <TouchableOpacity
                key={name}
                onPress={() => setAssignedName(name)}
                style={[
                  styles.nameTab,
                  assignedName === name && styles.activeNameTab,
                ]}>
                <Text
                  style={[
                    styles.nameTabText,
                    assignedName === name && styles.activeNameTabText,
                  ]}>
                  {name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 3. Task List */}
        <FlatList
          data={filteredTasks}
          keyExtractor={(item, index) => index.toString()}
          refreshing={refreshing}
          onRefresh={loadTasks}
          contentContainerStyle={{paddingBottom: 120}}
          renderItem={({item}) => {
            const headerColor = getHeaderColor(item);
            const overdue =
              isOverdue(item.DueDate) && item.Status !== 'Completed';

            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setSelectedTask(item);
                  setComments([]);
                  fetchComments(item.TaskID || item.taskId);
                  setModalVisible(true);
                }}>
                <View style={styles.taskCard}>
                  {/* Colored Header Section */}
                  <View
                    style={[styles.cardHeader, {backgroundColor: headerColor}]}>
                    <Text style={styles.statusText}>
                      {overdue ? '⚠️ OVERDUE - ' : ''}
                      {item.Status}
                    </Text>
                    <Text style={[styles.statusText, {fontSize: 10}]}>
                      ID: {item.TaskID || item.taskId}
                    </Text>
                  </View>

                  {/* Body Content */}
                  <View style={{padding: 15}}>
                    <View
                      style={[
                        styles.statusChip,
                        {backgroundColor: getStatusColor(item.Status) + '20'},
                      ]}>
                      <Icon
                        name="circle"
                        size={8}
                        color={getStatusColor(item.Status)}
                      />
                      <Text
                        style={[
                          styles.statusChipText,
                          {color: getStatusColor(item.Status)},
                        ]}>
                        {item.Status}
                      </Text>
                    </View>
                    <Text style={styles.taskTitle}>
                      {item.Title || 'No Title'}
                    </Text>

                    <View style={styles.divider} />

                    <View style={styles.row}>
                      <View style={{flex: 1}}>
                        <Text style={styles.infoLabel}>Type</Text>
                        <Text style={styles.infoValue}>
                          {item.Type || 'N/A'}
                        </Text>
                      </View>
                      <View style={{flex: 1}}>
                        <Text style={styles.infoLabel}>Assigned To</Text>
                        <Text style={styles.infoValue}>
                          {item.assignedName}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.row, {marginTop: 10}]}>
                      <View style={{flex: 1}}>
                        <Text style={styles.infoLabel}>Due Date</Text>
                        <Text
                          style={[
                            styles.infoValue,
                            overdue && {color: '#e74c3c', fontWeight: 'bold'},
                          ]}>
                          {item.DueDate}
                        </Text>
                      </View>
                      <View style={{flex: 1}}>
                        <Text style={styles.infoLabel}>Created By</Text>
                        <Text style={styles.infoValue}>
                          {item.createdBy || 'Admin'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.divider} />

                    <Text style={styles.infoLabel}>Description</Text>
                    <Text style={styles.descriptionText} numberOfLines={2}>
                      {item.Description || 'No description provided.'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No tickets found.</Text>
          }
        />
      </View>
    );
  };
  return (
    <KeyboardAvoidingView
      style={{flex: 1}}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* 🍞 TOP TOAST */}
<Animated.View
  style={[
    styles.toastContainer,
    {
      transform: [{ translateY: slideAnim }],
      backgroundColor: toastType === 'success'
        ? COLORS.success
        : '#e74c3c',
    },
  ]}
>
  <Icon
    name={toastType === 'success' ? 'check-circle' : 'alert-circle'}
    size={20}
    color="#fff"
  />
  <Text style={styles.toastText}>{toastMsg}</Text>
</Animated.View>
      <LoadingOverlay />

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <Animatable.View
            animation="slideInUp"
            duration={400}
            style={[styles.modalContent, {height: '90%'}]}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Ticket Chat</Text>
                <Text style={styles.modalSubtitle}>
                  Name(User Name) : {currentUserMobile}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Icon name="close-circle" size={32} color={COLORS.textGray} />
              </TouchableOpacity>
            </View>
<View style={styles.statusUpdateBar}>
        <Text style={styles.miniLabel}>Update Status:</Text>
        <View style={styles.chipContainer}>
          {['Assigned', 'In Progress', 'Completed'].map((s) => (
            <TouchableOpacity 
              key={s} 
              onPress={() => handleUpdateStatus(s)}
              disabled={updating}
              style={[
                styles.miniChip, 
                selectedTask?.Status === s && { backgroundColor: getStatusColor(s) }
              ]}
            >
              <Text style={[
                styles.miniChipText, 
                selectedTask?.Status === s && { color: '#fff', fontWeight: 'bold' }
              ]}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.divider} />
            <View style={styles.divider} />

            {/* Chat Container */}
            <View style={styles.chatContainer}>
              {commentsLoading ? (
                <View style={styles.centerLoader}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
              ) : (
                <FlatList
                  ref={flatListRef}
                  data={comments} // Sheet order
                  keyExtractor={(item, index) => index.toString()}
                  contentContainerStyle={{
                    paddingVertical: 20,
                    paddingHorizontal: 10,
                  }}
                  initialNumToRender={15} // Loads enough to scroll
                  onContentSizeChange={() => {
                    // Ensure list exists before scrolling
                    if (comments.length > 0) {
                      flatListRef.current?.scrollToEnd({animated: true});
                    }
                  }}
                  onLayout={() => {
                    if (comments.length > 0) {
                      flatListRef.current?.scrollToEnd({animated: true});
                    }
                  }}
                  renderItem={({item, index}) => {
                    // Logic: Compare sender from sheet (item[3]) with local mobile
                    const isMe = String(item[3]) === String(currentUserMobile);
                    return (
                      <View
                        style={[
                          styles.bubbleWrapper,
                          isMe
                            ? {alignItems: 'flex-end'}
                            : {alignItems: 'flex-start'},
                        ]}>
                        <Animatable.View
                          animation={isMe ? 'fadeInRight' : 'fadeInLeft'}
                          duration={400}
                          style={[
                            styles.chatBubble,
                            isMe ? styles.adminBubble : styles.employeeBubble,
                            {maxWidth: '85%'},
                          ]}>
                          <Text
                            style={[
                              styles.chatUser,
                              isMe
                                ? {color: '#cfd8dc'}
                                : {color: COLORS.primary},
                            ]}>
                            {isMe ? 'You' : item[3]}
                          </Text>
                          <Text
                            style={[
                              styles.chatText,
                              isMe ? {color: '#fff'} : {color: COLORS.text},
                            ]}>
                            {item[2]}
                          </Text>
                          <Text
                            style={[
                              styles.chatTime,
                              isMe
                                ? {color: '#e0e0e0'}
                                : {color: COLORS.textGray},
                            ]}>
                            {formatCommentDate(item[4])}
                          </Text>
                        </Animatable.View>
                      </View>
                    );
                  }}
                  ListEmptyComponent={
                    <Text style={styles.emptyComments}>No messages yet.</Text>
                  }
                />
              )}
            </View>

            {/* Input Section */}
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
              <View style={styles.commentInputRow}>
                <TextInput
                  value={newComment}
                  onChangeText={setNewComment}
                  placeholder="Type a message..."
                  style={styles.commentInput}
                  placeholderTextColor={COLORS.placeholder}
                  multiline
                  editable={!updating}
                />
                <TouchableOpacity
                  onPress={handleAddComment}
                  disabled={updating || !newComment.trim()}
                  style={styles.sendIconBtn}>
                  {updating ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <Icon
                      name="send-circle"
                      size={42}
                      color={
                        !newComment.trim() ? COLORS.placeholder : COLORS.primary
                      }
                    />
                  )}
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          </Animatable.View>
        </View>
      </Modal>
      <View style={{flex: 1, backgroundColor: COLORS.background}}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {activeTab === 'assign' ? 'Task Status' : 'All Assigned Data'}
          </Text>
        </View>

        {activeTab === 'assign' ? renderAssignView() : renderReportView()}

        {/* --- BOTTOM NAVIGATION BAR --- */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab('assign')}>
            <Icon
              name="plus-circle"
              size={26}
              color={
                activeTab === 'assign' ? COLORS.primary : COLORS.placeholder
              }
            />
            <Text
              style={[
                styles.navText,
                {
                  color:
                    activeTab === 'assign'
                      ? COLORS.primary
                      : COLORS.placeholder,
                },
              ]}>
              Assign Ticket
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => setActiveTab('report')}>
            <Icon
              name="file-document-outline"
              size={26}
              color={
                activeTab === 'report' ? COLORS.primary : COLORS.placeholder
              }
            />
            <Text
              style={[
                styles.navText,
                {
                  color:
                    activeTab === 'report'
                      ? COLORS.primary
                      : COLORS.placeholder,
                },
              ]}>
              Ticket Status
            </Text>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={dateObj}
            mode="date"
            display="default"
            onChange={(e, d) => {
              setShowDatePicker(false);
              if (d) {
                setDateObj(d);
                setDueDate(formatDate(d));
              }
            }}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
   header: {
      backgroundColor: COLORS.primary,
      paddingTop: Platform.OS === 'ios' ? 50 : 35,
      paddingBottom: 20,
      paddingHorizontal: 20,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      elevation: 10,
    },  headerTop: {flexDirection: 'row', alignItems: 'center', marginBottom: 15},

  headerTitle: {fontSize: 22, fontWeight: 'bold', color: COLORS.white},
  card: {
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 15,
    elevation: 4,
  },
  label: {
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 5,
    color: COLORS.primary,
    fontSize: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    color: COLORS.text,
  },
  bigInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    borderRadius: 8,
    minHeight: 80,
    backgroundColor: COLORS.inputBg,
    color: COLORS.text,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    overflow: 'hidden',
  },
  dateInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 14,
    backgroundColor: COLORS.inputBg,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  btnText: {color: COLORS.white, fontWeight: 'bold', fontSize: 16},

  // Report Tab Styles
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    paddingHorizontal: 15,
    borderRadius: 10,
    elevation: 2,
  },
  searchInput: {flex: 1, height: 45, marginLeft: 10, color: COLORS.text},
  taskCard: {
    backgroundColor: COLORS.white,
    padding: 15,
    marginHorizontal: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  taskTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 5,
  },
  taskText: {fontSize: 13, color: COLORS.textGray, marginTop: 2},
  statusBadge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12},
  statusText: {color: '#fff', fontSize: 11, fontWeight: 'bold'},
  divider: {height: 1, backgroundColor: '#eee', marginVertical: 8},
  descriptionText: {fontSize: 12, color: COLORS.textGray, fontStyle: 'italic'},
  emptyText: {textAlign: 'center', marginTop: 50, color: COLORS.textGray},

  // Bottom Navigation Styles
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: 70,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingBottom: Platform.OS === 'ios' ? 15 : 5,
  },
  navItem: {alignItems: 'center'},
  navText: {fontSize: 12, fontWeight: '600', marginTop: 2},
  taskIdText: {
    fontSize: 10,
    color: COLORS.textGray,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 11,
    color: COLORS.textGray,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 13,
    color: COLORS.text,
    marginTop: 2,
    fontWeight: '500',
  },
  descriptionText: {
    fontSize: 13,
    color: COLORS.textGray,
    fontStyle: 'italic',
    marginTop: 4,
  },
  // Color Additions
  danger: '#e74c3c', // Add this to your COLORS object at the top

  nameTab: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    marginRight: 10,
    height: 38,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  activeNameTab: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  nameTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textGray,
  },
  activeNameTabText: {
    color: '#fff',
  },
  taskCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 3,
    overflow: 'hidden', // Important for header corners
  },
  cardHeader: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  overdueLabel: {
    color: '#fff',
    fontSize: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 6,
    borderRadius: 4,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },

  chatLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textGray,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  chatContainer: {
    flex: 1,
    //marginVertical: 10,
  },
  bubbleWrapper: {
    width: '100%',
    marginVertical: 6,
  },
  chatBubble: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    // Soft shadow for depth
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  adminBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4, // Sharp corner effect for "Me"
  },
  employeeBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4, // Sharp corner effect for "Others"
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chatTime: {
    fontSize: 9,
    alignSelf: 'flex-end',
    marginTop: 4,
    fontStyle: 'italic',
  },
//   commentInputRow: {
//     flexDirection: 'row',
//     alignItems: 'flex-end',
//     paddingVertical: 10,
//     borderTopWidth: 1,
//     borderTopColor: '#E2E8F0',
//     backgroundColor: '#F8F9FB',
//   },
  commentInput: {
    flex: 1,
    minHeight: 45,
    maxHeight: 120,
    backgroundColor: '#fff',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    marginRight: 8,
    color: '#000',
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  sendIconBtn: {
    justifyContent: 'center',
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '700',
  },
 
  modalTitle: {fontSize: 18, fontWeight: 'bold', color: COLORS.primary},
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statusBtn: {padding: 10, borderRadius: 8, flex: 0.31, alignItems: 'center'},
  statusBtnText: {color: '#fff', fontSize: 11, fontWeight: 'bold'},
  commentItem: {
    backgroundColor: '#f1f5f9',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  commentUser: {fontSize: 11, fontWeight: 'bold', color: COLORS.primary},
  commentText: {fontSize: 13, color: COLORS.text},
  commentInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    paddingHorizontal: 15,
    marginRight: 10,
  },
  statusBtn: {
    padding: 10,
    borderRadius: 8,
    flex: 0.31,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  commentsContainer: {
    flex: 1, // This makes the height dynamic
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
    minHeight: 150, // Ensures it doesn't disappear if empty
  },
  centerLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniText: {
    fontSize: 10,
    color: COLORS.textGray,
    marginTop: 5,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentTime: {
    fontSize: 9,
    color: COLORS.textGray,
  },
  commentUser: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  emptyComments: {
    textAlign: 'center',
    color: COLORS.placeholder,
    marginTop: 20,
    fontSize: 12,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start', // Keeps the badge small
    marginBottom: 8,
    gap: 5,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  glassOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 35, 126, 0.2)', // Tinted primary color
    justifyContent: 'center',
    alignItems: 'center',
    backdropFilter: 'blur(10px)', // Only works on some platforms, use rgba for others
  },
  loaderCard: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  loaderText: {
    marginTop: 15,
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  commentItem: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    // Add shadow to comments
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  modalSubtitle: {
    fontSize: 12,
    color: COLORS.textGray,
    fontWeight: '600',
    marginTop: -2,
  },
  commentInput: {
    flex: 1,
    height: 45,
    backgroundColor: '#f1f5f9',
    borderRadius: 25,
    paddingHorizontal: 18,
    marginRight: 10,
    color: COLORS.text, // Fix: Ensures typing text is visible
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sendIconBtn: {
    width: 45,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 22,
    elevation: 2,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 0.5,
    borderTopColor: 'gray',
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10, // Extra padding for iPhone notches
    backgroundColor: 'transparent',
  },
  modalContent: {
    backgroundColor: '#e2eaf7ff', // Slightly darker light grey for bubble contrast
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 10,
    elevation: 20,
  },
  statusUpdateBar: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '',
    borderRadius:10,
    borderBottomWidth: 1,
    borderBottomColor: '#84a2c2ff',
  },
  miniLabel: {
    fontSize: 11,
    color: COLORS.textGray,
    marginBottom: 5,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  chipContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  miniChip: {
    flex: 1,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  miniChipText: {
    fontSize: 12,
    color: COLORS.textGray,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
   // backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  modalSubtitle: {
    fontSize: 13,
    color: COLORS.textGray,
  },
  // 🍞 Toast Styles
toastContainer: {
  position: 'absolute',
  top: 0,
  left: 20,
  right: 20,
  zIndex: 9999,
  flexDirection: 'row',
  alignItems: 'center',
  padding: 15,
  borderRadius: 12,
  elevation: 10,
  shadowColor: '#000',
  shadowOpacity: 0.3,
  shadowRadius: 5,
},

toastText: {
  color: '#fff',
  fontWeight: 'bold',
  marginLeft: 10,
  fontSize: 14,
},
});

export default TaskScreen;
