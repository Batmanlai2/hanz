// ===== Firebase config =====
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import { getDatabase, ref, set, update, get } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const currentUser = "demoUser";

// ===== DOM =====
let allWords = [];
const tableBody = document.getElementById("tableBody");
const notification = document.getElementById("notification");
const searchInput = document.getElementById("searchInput");
const quizSection = document.getElementById("quizSection");
const quizContainer = document.getElementById("quizContainer");
const submitQuizBtn = document.getElementById("submitQuiz");

// ===== Load words from JSON =====
fetch("words.json")
  .then(res => res.json())
  .then(data => {
    allWords = data;
    showWords(0, 200);
    generateDays();
    requestNotificationPermission();
    checkReminders();
    scheduleEveningQuiz();
    refreshProgress();
  })
  .catch(err => console.error("words.json ачаалахад алдаа гарлаа:", err));

// ===== Functions =====
function showWords(start, end){
  tableBody.innerHTML = "";
  const slice = allWords.slice(start,end);
  slice.forEach((item,index)=>{
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${start+index+1}</td>
      <td>${item.word}</td>
      <td>${item.pinyin}</td>
      <td>${item.pos}</td>
      <td>${item.eng}</td>
      <td>${item.mon}</td>
      <td><button onclick="speak('${item.word}')">🔊</button></td>
    `;
    tableBody.appendChild(row);
  });
}

function speak(text){
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang="zh-CN";
  speechSynthesis.speak(utter);
}

// ===== Search =====
searchInput.addEventListener("input",()=>{
  const keyword = searchInput.value.toLowerCase();
  const filtered = allWords.filter(w =>
    w.word.includes(keyword) || w.pinyin.toLowerCase().includes(keyword) ||
    w.eng.toLowerCase().includes(keyword) || w.mon.toLowerCase().includes(keyword)
  );
  renderFiltered(filtered);
});

function renderFiltered(list){
  tableBody.innerHTML="";
  list.forEach((item,index)=>{
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${index+1}</td>
      <td>${item.word}</td>
      <td>${item.pinyin}</td>
      <td>${item.pos}</td>
      <td>${item.eng}</td>
      <td>${item.mon}</td>
      <td><button onclick="speak('${item.word}')">🔊</button></td>
    `;
    tableBody.appendChild(row);
  });
}

// ===== Daily & HSK buttons =====
document.querySelector(".hsk1").addEventListener("click",()=>showWords(0,200));
document.querySelector(".hsk2").addEventListener("click",()=>showWords(200,500));
document.querySelector(".hsk3").addEventListener("click",()=>showWords(500,1000));
document.querySelector(".hsk4").addEventListener("click",()=>showWords(1000,1200));
document.querySelector(".daily").addEventListener("click",()=>{
  notification.textContent="Доорх өдрүүдээс нэгийг сонгоод суралцаарай 👇";
  notification.classList.remove("hidden");
  generateDays();
});

// ===== Daily words =====
function generateDays(){
  const daysContainer = document.querySelector(".days");
  daysContainer.innerHTML="";
  const totalDays = Math.ceil(allWords.length/10);
  for(let i=1;i<=totalDays;i++){
    const dayDiv = document.createElement("div");
    dayDiv.className="day";
    dayDiv.textContent=`${i}-р өдөр`;
    dayDiv.dataset.day=i;
    if(isDayLearned(i)) dayDiv.style.backgroundColor="#b9f6ca";
    dayDiv.addEventListener("click",()=>showDayWords(i));
    daysContainer.appendChild(dayDiv);
  }
}

function showDayWords(dayNumber){
  const start = (dayNumber-1)*10;
  const end = start+10;
  const slice = allWords.slice(start,end);
  tableBody.innerHTML="";
  slice.forEach((item,index)=>{
    const row = document.createElement("tr");
    row.innerHTML=`
      <td>${start+index+1}</td>
      <td>${item.word}</td>
      <td>${item.pinyin}</td>
      <td>${item.pos}</td>
      <td>${item.eng}</td>
      <td>${item.mon}</td>
      <td><button onclick="speak('${item.word}')">🔊</button></td>
    `;
    tableBody.appendChild(row);
  });
  notification.textContent=`${dayNumber}-р өдрийн 10 ханз`;
  notification.classList.remove("hidden");
  markDayLearned(dayNumber);
  generateDays();
}

function markDayLearned(dayNumber){
  const learned = JSON.parse(localStorage.getItem("learnedDays"))||{};
  const today = new Date().toLocaleDateString("en-CA");
  learned[dayNumber]=today;
  localStorage.setItem("learnedDays",JSON.stringify(learned));
}
function isDayLearned(dayNumber){
  const learned = JSON.parse(localStorage.getItem("learnedDays"))||{};
  return learned[dayNumber]!==undefined;
}

// ===== Notification =====
function requestNotificationPermission(){
  if("Notification" in window) Notification.requestPermission();
}

function checkReminders(){
  const learned = JSON.parse(localStorage.getItem("learnedDays"))||{};
  const today = new Date();
  for(const [day,dateStr] of Object.entries(learned)){
    const learnedDate = new Date(dateStr);
    const diffDays = Math.floor((today-learnedDate)/(1000*60*60*24));
    if([3,7,30].includes(diffDays)) showNotification(day,diffDays);
  }
}

function showNotification(day,diff){
  if(Notification.permission==="granted"){
    const notif = new Notification("⏰ Давтлага сануулга",{
      body:`${day}-р өдрийн үгсийг ${diff} хоногийн өмнө үзсэн байна. Давтана уу!`,
      icon:"https://cdn-icons-png.flaticon.com/512/992/992700.png"
    });
    notif.onclick=()=>{window.focus(); showDayWords(Number(day));};
  }
}

// ===== Quiz =====
function scheduleEveningQuiz(){
  const now = new Date();
  const next21 = new Date();
  next21.setHours(21,0,0,0);
  if(now>next21) next21.setDate(next21.getDate()+1);
  setTimeout(()=>{
    launchEveningQuiz();
    setInterval(launchEveningQuiz,24*60*60*1000);
  }, next21-now);
}

let todayQuiz=[];
function launchEveningQuiz(){
  const learned = JSON.parse(localStorage.getItem("learnedDays"))||{};
  const days = Object.keys(learned).map(Number);
  if(days.length===0) return;
  const lastDay = Math.max(...days);
  const start = (lastDay-1)*10;
  const slice = allWords.slice(start,start+10);
  todayQuiz=getRandomQuestions(slice,5);
  quizContainer.innerHTML="";
  quizSection.classList.remove("hidden");
  todayQuiz.forEach((item,i)=>{
    const answers = shuffle([item.mon,"саравч","цэцэг","ном"]);
    const qDiv = document.createElement("div");
    qDiv.innerHTML=`
      <b>${i+1}. ${item.word} (${item.pinyin})</b><br>
      ${answers.map(a=>`<label><input type="radio" name="q${i}" value="${a}"> ${a}</label><br>`).join("")}
    `;
    quizContainer.appendChild(qDiv);
  });
}

submitQuizBtn.addEventListener("click",async()=>{
  const formAnswers=[];
  todayQuiz.forEach((q,i)=>{
    const selected = document.querySelector(`input[name='q${i}']:checked`);
    if(selected) formAnswers.push(selected.value===q.mon);
  });
  const score=Math.round((formAnswers.filter(Boolean).length/todayQuiz.length)*100);
  const quizScores = JSON.parse(localStorage.getItem("quizScores"))||[];
  quizScores.push(score);
  localStorage.setItem("quizScores",JSON.stringify(quizScores));
  
  // Firebase-д хадгалах
  const userRef = ref(db,`users/${currentUser}`);
  await update(userRef,{ quizScores });

  alert(`✅ Шалгалт дууслаа! Таны оноо: ${score}%`);
  quizSection.classList.add("hidden");
  refreshProgress();
});

// ===== Utils =====
function getRandomQuestions(arr,n){return arr.sort(()=>0.5-Math.random()).slice(0,n);}
function shuffle(arr){return arr.sort(()=>Math.random()-0.5);}

// ===== Level & Badge & Stats =====
function getLevel(avgScore,totalDays){
  if(totalDays<3) return "🌱 Beginner";
  if(avgScore<50) return "🥉 Novice";
  if(avgScore<75) return "🥈 Intermediate";
  if(avgScore<90) return "🥇 Advanced";
  return "🏆 Master";
}
function getBadge(totalDays,avgScore){
  if(totalDays>=30 && avgScore>=90) return "🔥 Perfect Streak";
  if(totalDays>=15 && avgScore>=80) return "💪 Consistent Learner";
  if(totalDays>=7 && avgScore>=70) return "🌟 Weekly Star";
  if(totalDays>=3) return "📘 Quick Starter";
  return "🎈 Newbie";
}
function updateStats(){
  const learned = JSON.parse(localStorage.getItem("learnedDays"))||{};
  const quizScores = JSON.parse(localStorage.getItem("quizScores"))||[];
  const totalDays = Object.keys(learned).length;
  const totalWords = totalDays*10;
  const avgScore = quizScores.length?Math.round(quizScores.reduce((a,b)=>a+b,0)/quizScores.length):0;
  const statsList = document.getElementById("statsList");
  statsList.innerHTML=`
    <li>📅 Нийт сургасан өдөр: ${totalDays}</li>
    <li>📘 Нийт үг сурсан: ${totalWords}</li>
    <li>🏆 Дундаж оноо: ${avgScore}%</li>
    <li>⏳ Сүүлд шалгалт өгсөн: ${quizScores.length?new Date().toLocaleDateString():"Мэдээлэл байхгүй"}</li>
  `;
  document.getElementById("statsPanel").classList.remove("hidden");
}
function updateLevelAndBadge(){
  const learned = JSON.parse(localStorage.getItem("learnedDays"))||{};
  const quizScores = JSON.parse(localStorage.getItem("quizScores"))||[];
  const totalDays = Object.keys(learned).length;
  const avgScore = quizScores.length?Math.round(quizScores.reduce((a,b)=>a+b,0)/quizScores.length):0;
  document.getElementById("levelPanel").classList.remove("hidden");
  document.getElementById("levelName").textContent=`🎯 ${getLevel(avgScore,totalDays)}`;
  document.getElementById("badgeName").textContent=`🏅 ${getBadge(totalDays,avgScore)}`;
}
function refreshProgress(){updateStats(); updateLevelAndBadge();}
window.refreshProgress = refreshProgress;

// ===== Expose speak function globally =====
window.speak = speak;