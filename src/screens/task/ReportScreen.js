import React, {useEffect, useState} from 'react';
import {
  View, Text, FlatList, StyleSheet
} from 'react-native';
import axios from 'axios';
import * as Animatable from 'react-native-animatable';

const SCRIPT_URL = "YOUR_WEB_APP_URL";

export default function ReportScreen() {

  const [tasks,setTasks] = useState([]);
  const [report,setReport] = useState([]);

  useEffect(()=>{
    loadTasks();
  },[]);

  const loadTasks = async()=>{
    const res = await axios.post(SCRIPT_URL,{
      action:"getTasks"
    });

    const taskData = res.data.slice(1);
    setTasks(taskData);
    generateReport(taskData);
  };

  const generateReport = (taskList)=>{
    let reportObj = {};

    taskList.forEach(t=>{
      const assignedTo = t[4];  // AssignedTo column
      const status = t[5];      // Status column

      if(!reportObj[assignedTo]){
        reportObj[assignedTo] = {
          total:0,
          inProgress:0,
          completed:0
        };
      }

      reportObj[assignedTo].total++;

      if(status === "Completed"){
        reportObj[assignedTo].completed++;
      }else{
        reportObj[assignedTo].inProgress++;
      }
    });

    const formatted = Object.keys(reportObj).map(key=>({
      mobile:key,
      ...reportObj[key]
    }));

    setReport(formatted);
  };

  return(
    <View style={styles.container}>
      <Animatable.Text animation="fadeInDown" style={styles.header}>
        Task Report
      </Animatable.Text>

      <FlatList
        data={report}
        keyExtractor={(item)=>item.mobile}
        renderItem={({item})=>(
          <Animatable.View animation="fadeInUp" style={styles.card}>
            <Text style={styles.name}>
              Admin: {item.mobile}
            </Text>

            <Text>Total Tasks: {item.total}</Text>
            <Text>In Progress: {item.inProgress}</Text>
            <Text>Completed: {item.completed}</Text>
          </Animatable.View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:{flex:1,padding:20,backgroundColor:"#f3f0ff"},
  header:{fontSize:22,fontWeight:"bold",marginBottom:15},
  card:{
    backgroundColor:"#fff",
    padding:15,
    borderRadius:12,
    marginBottom:12,
    elevation:3
  },
  name:{fontWeight:"bold",marginBottom:5}
});