const HABITS_SHEET = 'Habits';
const CHECKS_SHEET = 'Checks';

// --- БАЗОВЫЕ ФУНКЦИИ (setup, getDB, today, normalize) ---
function setupProject() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  let habits = ss.getSheetByName(HABITS_SHEET);
  if (!habits) {
    habits = ss.insertSheet(HABITS_SHEET);
    habits.appendRow(['id', 'name', 'active', 'created_at', 'sphere']);
  }
  let checks = ss.getSheetByName(CHECKS_SHEET);
  if (!checks) {
    checks = ss.insertSheet(CHECKS_SHEET);
    checks.appendRow(['habit_id', 'date', 'done']);
  }
  return 'Готово';
}

function getDB_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return SpreadsheetApp.openById(id);
}

function today_() {
  const db = getDB_();
  return Utilities.formatDate(new Date(), db.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
}

function normalizeDate_(value, timezone) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, timezone, 'yyyy-MM-dd');
  }
  return String(value).trim();
}

// --- СПИСОК ПРИВЫЧЕК ---
// 1. СПИСОК (без сфер)
function getHabits() {
  try {
    const db = getDB_();
    const timezone = db.getSpreadsheetTimeZone();
    const habitsSheet = db.getSheetByName(HABITS_SHEET);
    const checksSheet = db.getSheetByName(CHECKS_SHEET);

    const habitRows = habitsSheet.getDataRange().getValues();
    const checkRows = checksSheet.getDataRange().getValues();
    const date = today_();

    const completed = new Set();
    for (let i = 1; i < checkRows.length; i++) {
      if (normalizeDate_(checkRows[i][1], timezone) === date && checkRows[i][2] === true) {
        completed.add(String(checkRows[i][0]));
      }
    }

    const result = [];
    for (let i = 1; i < habitRows.length; i++) {
      if (habitRows[i][2] !== true) continue;
      result.push({
        id: String(habitRows[i][0]),
        name: String(habitRows[i][1]),
        done: completed.has(String(habitRows[i][0]))
      });
    }
    return result;
  } catch (e) {
    console.error("Ошибка в getHabits:", e);
    throw new Error("Не удалось загрузить привычки: " + e.message);
  }
}

// 2. ДОБАВЛЕНИЕ (без сфер)
function addHabit(name) {
  try {
    name = String(name || '').trim();
    if (!name) throw new Error('Введите название');
    const db = getDB_();
    const sheet = db.getSheetByName(HABITS_SHEET);
    const id = 'H' + Date.now();
    sheet.appendRow([id, name, true, new Date()]);
    return getHabits(); 
  } catch (e) {
    console.error("Ошибка в addHabit:", e);
    throw new Error("Не удалось добавить: " + e.message);
  }
}

// 3. УДАЛЕНИЕ (оставляем!)
function deleteHabit(id) {
  try {
    const db = getDB_();
    const sheet = db.getSheetByName(HABITS_SHEET);
    const rows = sheet.getDataRange().getValues();
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][0]) === String(id)) {
        sheet.deleteRow(i + 1);
        break;
      }
    }
    return getHabits();
  } catch (e) {
    throw new Error("Не удалось удалить: " + e.message);
  }
}

// 4. СТАТИСТИКА (без сфер)
function getStatistics() {
  try {
    const db = getDB_();
    const timezone = db.getSpreadsheetTimeZone();
    const habitsSheet = db.getSheetByName(HABITS_SHEET);
    const checksSheet = db.getSheetByName(CHECKS_SHEET);

    const habitRows = habitsSheet.getDataRange().getValues();
    const checkRows = checksSheet.getDataRange().getValues();
    const today = today_();

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = Utilities.formatDate(weekAgo, timezone, 'yyyy-MM-dd');

    const habits = [];
    for (let i = 1; i < habitRows.length; i++) {
      if (habitRows[i][2] === true) {
        habits.push({
          id: String(habitRows[i][0]),
          name: String(habitRows[i][1])
        });
      }
    }

    const checksByHabit = {};
    for (let i = 1; i < checkRows.length; i++) {
      const habitId = String(checkRows[i][0]);
      const date = normalizeDate_(checkRows[i][1], timezone);
      if (checkRows[i][2] === true) {
        if (!checksByHabit[habitId]) checksByHabit[habitId] = [];
        checksByHabit[habitId].push(date);
      }
    }

    let doneTodayCount = 0;
    const resultHabits = habits.map(habit => {
      const dates = (checksByHabit[habit.id] || []).sort();
      const isDoneToday = dates.includes(today);
      if (isDoneToday) doneTodayCount++;

      const doneLast7Days = dates.filter(d => d >= weekAgoStr && d <= today).length;

      let streak = 0;
      if (dates.length > 0) {
        const lastDate = dates[dates.length - 1];
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = Utilities.formatDate(yesterday, timezone, 'yyyy-MM-dd');
        if (lastDate === today || lastDate === yesterdayStr) {
          let currentDate = new Date(lastDate);
          while (true) {
            const dateStr = Utilities.formatDate(currentDate, timezone, 'yyyy-MM-dd');
            if (dates.includes(dateStr)) {
              streak++;
              currentDate.setDate(currentDate.getDate() - 1);
            } else break;
          }
        }
      }

      return {
        id: habit.id, name: habit.name,
        doneToday: isDoneToday, streak: streak, doneLast7Days: doneLast7Days
      };
    });

    return { total: habits.length, doneToday: doneTodayCount, habits: resultHabits };
  } catch (e) {
    throw new Error("Ошибка статистики: " + e.message);
  }
}

// --- ПЕРЕКЛЮЧЕНИЕ ГАЛОЧКИ (toggle) ---
function toggleHabit(id) {
  try {
    const db = getDB_();
    const timezone = db.getSpreadsheetTimeZone();
    const sheet = db.getSheetByName(CHECKS_SHEET);
    const rows = sheet.getDataRange().getValues();
    const date = today_();

    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(id) && normalizeDate_(rows[i][1], timezone) === date && rows[i][2] === true) {
        sheet.deleteRow(i + 1);
        return getHabits();
      }
    }
    sheet.appendRow([id, date, true]);
    return getHabits();
  } catch (e) {
    throw new Error("Не удалось переключить: " + e.message);
  }
}

// --- СТАТИСТИКА ---
function getStatistics() {
  try {
    const db = getDB_();
    const timezone = db.getSpreadsheetTimeZone();
    const habitsSheet = db.getSheetByName(HABITS_SHEET);
    const checksSheet = db.getSheetByName(CHECKS_SHEET);

    const habitRows = habitsSheet.getDataRange().getValues();
    const checkRows = checksSheet.getDataRange().getValues();
    const today = today_();

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = Utilities.formatDate(weekAgo, timezone, 'yyyy-MM-dd');

    const habits = [];
    for (let i = 1; i < habitRows.length; i++) {
      if (habitRows[i][2] === true) {
        habits.push({
          id: String(habitRows[i][0]),
          name: String(habitRows[i][1]),
          sphere: String(habitRows[i][4] || 'Разное')
        });
      }
    }

    const checksByHabit = {};
    for (let i = 1; i < checkRows.length; i++) {
      const habitId = String(checkRows[i][0]);
      const date = normalizeDate_(checkRows[i][1], timezone);
      if (checkRows[i][2] === true) {
        if (!checksByHabit[habitId]) checksByHabit[habitId] = [];
        checksByHabit[habitId].push(date);
      }
    }

    let doneTodayCount = 0;
    const spheresStats = {}; 

    const resultHabits = habits.map(habit => {
      const dates = (checksByHabit[habit.id] || []).sort();
      const isDoneToday = dates.includes(today);
      if (isDoneToday) doneTodayCount++;

      const doneLast7Days = dates.filter(d => d >= weekAgoStr && d <= today).length;

      if (!spheresStats[habit.sphere]) spheresStats[habit.sphere] = 0;
      spheresStats[habit.sphere] += doneLast7Days;

      let streak = 0;
      if (dates.length > 0) {
        const lastDate = dates[dates.length - 1];
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = Utilities.formatDate(yesterday, timezone, 'yyyy-MM-dd');
        if (lastDate === today || lastDate === yesterdayStr) {
          let currentDate = new Date(lastDate);
          while (true) {
            const dateStr = Utilities.formatDate(currentDate, timezone, 'yyyy-MM-dd');
            if (dates.includes(dateStr)) {
              streak++;
              currentDate.setDate(currentDate.getDate() - 1);
            } else break;
          }
        }
      }

      return {
        id: habit.id, name: habit.name, sphere: habit.sphere,
        doneToday: isDoneToday, streak: streak, doneLast7Days: doneLast7Days
      };
    });

    return { total: habits.length, doneToday: doneTodayCount, habits: resultHabits, spheres: spheresStats };
  } catch (e) {
    throw new Error("Ошибка статистики: " + e.message);
  }
}

// --- ОСТАЛЬНЫЕ ФУНКЦИИ ИЗ МЕТОДИЧКИ (TELEGRAM, AI и т.д.) ---
// Если у тебя там были функции telegramToken_, sendTelegram_, doPost, exportForAI и т.д., 
// они должны остаться ниже. Я не включил их сюда, чтобы не перегружать код, 
// но если ты их удалил, их нужно вернуть.

function normalizeDate_(value, timezone) {
  if (value instanceof Date) {
    return Utilities.formatDate(
      value,
      timezone,
      'yyyy-MM-dd'
    );
  }

  return String(value).trim();
}
function clearTodayChecks_(sheet, rows, id, date, timezone) {
  for (let i = rows.length - 1; i >= 1; i--) {
    if (
      String(rows[i][0]) === String(id) &&
      normalizeDate_(rows[i][1], timezone) === date &&
      rows[i][2] === true
    ) {
      sheet.deleteRow(i + 1);
    }
  }
}

function toggleHabit(id) {
  const db = getDB_();
  const timezone = db.getSpreadsheetTimeZone();

  const sheet =
    db.getSheetByName(CHECKS_SHEET);

  const rows =
    sheet.getDataRange().getValues();

  const date = today_();

  for (let i = 1; i < rows.length; i++) {
    if (
      String(rows[i][0]) === String(id) &&
      normalizeDate_(rows[i][1], timezone) === date &&
      rows[i][2] === true
    ) {
      clearTodayChecks_(sheet, rows, id, date, timezone);
      return getHabits();
    }
  }

  sheet.appendRow([
    id,
    date,
    true
  ]);

  return getHabits();
}
function doGet() {
  return HtmlService
    .createHtmlOutputFromFile('Index')
    .setTitle('Smart Tracker');
}
function telegramToken_() {
  return PropertiesService
    .getScriptProperties()
    .getProperty('TELEGRAM_TOKEN');
}

function sendTelegram_(chatId, text) {
  const token = telegramToken_();

  const url =
    `https://api.telegram.org/bot${token}/sendMessage`;

  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: chatId,
      text: text
    })
  });
}
function hasSeenTelegramUpdate_(updateId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const key = 'telegram_update_' + updateId;
    if (cache.get(key)) return true;
    cache.put(key, '1', 21600);
    return false;
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  try {
    const update =
      JSON.parse(e.postData.contents);

    if (hasSeenTelegramUpdate_(update.update_id)) {
      return HtmlService.createHtmlOutput('ok');
    }

    if (!update.message) {
      return HtmlService
        .createHtmlOutput('ok');
    }

    const chatId =
      update.message.chat.id;

    const text =
      String(update.message.text || '')
        .trim();

    if (text === '/start') {
      sendTelegram_(
        chatId,
        '🔥 Smart Tracker\n\n' +
        '/list — список\n' +
        '/add текст — добавить\n' +
        '/done номер — выполнить\n' +
        '/ai — экспорт для AI'
      );
    }

       else if (text === '/list' || text.startsWith('/list ')) {
      const parts = text.split(' ');
      let sortType = 'created'; // по умолчанию
      if (parts[1] === 'name') sortType = 'name';
      else if (parts[1] === 'done') sortType = 'done_count';
      
      sendHabitList_(chatId, sortType);
    }
    

    else if (text.startsWith('/add ')) {
      const name =
        text.substring(5).trim();

      addHabit(name);

      sendTelegram_(
        chatId,
        '✅ Добавлено:\n' + name
      );
    }

    else if (text.startsWith('/done ')) {
      const number =
        Number(text.substring(6).trim());

      toggleHabitByNumber_(number);
      sendHabitList_(chatId);
    }
    

    else if (text === '/ai') {
      sendTelegram_(
        chatId,
        exportForAI()
      );
    }

    else {
      sendTelegram_(
        chatId,
        'Не понимаю команду.\nИспользуйте /start'
      );
    }
  } catch (error) {
    console.error(error.stack || error);
  }

  return HtmlService
    .createHtmlOutput('ok');
}
function sendHabitList_(chatId, sortBy) {
  const habits = getHabits(sortBy); // передаём сортировку
  if (habits.length === 0) {
    sendTelegram_(chatId, 'Список пока пуст.');
    return;
  }
  let text = '🔥 Сегодня\n\n';
  habits.forEach((habit, index) => {
    text += `${habit.done ? '✅' : '⬜'} ${index + 1}. ${habit.name}\n`;
  });
  text += '\n/done номер\n/list name — по алфавиту\n/list done — по выполнению';
  sendTelegram_(chatId, text);
}

function toggleHabitByNumber_(number) {
  const habits = getHabits();

  if (
    !number ||
    number < 1 ||
    number > habits.length
  ) {
    throw new Error('Нет такой привычки');
  }

  const habit =
    habits[number - 1];

  return toggleHabit(habit.id);
}
function checkTelegramWebhook() {
  const token = telegramToken_();
  const response = UrlFetchApp.fetch(
    `https://api.telegram.org/bot${token}/getWebhookInfo`
  );
  const info = JSON.parse(response.getContentText()).result;
  console.log(JSON.stringify({
    url: info.url,
    pending_update_count: info.pending_update_count,
    last_error_date: info.last_error_date || null,
    last_error_message: info.last_error_message || null
  }, null, 2));
}

function setTelegramWebhook() {
  const token =
    telegramToken_();

  const webAppUrl =
    PropertiesService
      .getScriptProperties()
      .getProperty('WEB_APP_URL');

  const url =
    `https://api.telegram.org/bot${token}/setWebhook`;

  const response =
    UrlFetchApp.fetch(url, {
      method: 'post',
      payload: {
        url: webAppUrl,
        max_connections: 1
      }
    });

  console.log(
    response.getContentText()
  );
}function exportForAI() {

  const db = getDB_();

  const habitsSheet =
    db.getSheetByName(HABITS_SHEET);

  const checksSheet =
    db.getSheetByName(CHECKS_SHEET);

  const habits =
    habitsSheet.getDataRange().getValues();

  const checks =
    checksSheet.getDataRange().getValues();

  const timezone =
    db.getSpreadsheetTimeZone();

  // Сегодня
  const today = new Date();

  // Дата 6 дней назад = период из 7 дней
  const start = new Date();
  start.setDate(start.getDate() - 6);

  const counts = {};

  // Создаём список активных привычек
  for (let i = 1; i < habits.length; i++) {

    if (habits[i][2] !== true) {
      continue;
    }

    const id =
      String(habits[i][0]);

    counts[id] = {
      name: String(habits[i][1]),
      count: 0
    };
  }

  // Считаем выполнения
  for (let i = 1; i < checks.length; i++) {

    if (checks[i][2] !== true) {
      continue;
    }

    const id =
      String(checks[i][0]);

    if (!counts[id]) {
      continue;
    }

    let date = checks[i][1];

    // Google Sheets обычно возвращает дату как Date
    if (!(date instanceof Date)) {
      date = new Date(date);
    }

    if (isNaN(date.getTime())) {
      continue;
    }

    // Проверяем последние 7 дней
    if (
      date >= new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate()
      )
      &&
      date <= new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
        23, 59, 59
      )
    ) {

      counts[id].count++;
    }
  }

  // Формируем prompt
  let text =
    'Проанализируй мои привычки ' +
    'за последние 7 дней.\n\n';

  Object.values(counts)
    .forEach(item => {

      text +=
        `${item.name}: ${item.count}/7\n`;

    });

  text +=
    '\nОтветь кратко:\n' +
    '1. Что получается лучше всего?\n' +
    '2. Где есть проблемы?\n' +
    '3. Какой один небольшой шаг ' +
    'стоит попробовать на следующей неделе?';

  return text;
}
/**
 * Считает статистику по всем привычкам.
 * Возвращает объект: { total, doneToday, habits: [{id, name, streak, totalDone}] }
 */
function getStatistics() {
  const db = getDB_();
  const timezone = db.getSpreadsheetTimeZone();
  const habitsSheet = db.getSheetByName(HABITS_SHEET);
  const checksSheet = db.getSheetByName(CHECKS_SHEET);

  const habitRows = habitsSheet.getDataRange().getValues();
  const checkRows = checksSheet.getDataRange().getValues();
  const today = today_();

  // 1. Собираем все активные привычки
  const habits = [];
  for (let i = 1; i < habitRows.length; i++) {
    if (habitRows[i][2] === true) {
      habits.push({
        id: String(habitRows[i][0]),
        name: String(habitRows[i][1]),
        created_at: habitRows[i][3] // дата создания
      });
    }
  }

  // 2. Группируем отметки выполнения по habit_id
  const checksByHabit = {};
  for (let i = 1; i < checkRows.length; i++) {
    const habitId = String(checkRows[i][0]);
    const date = normalizeDate_(checkRows[i][1], timezone);
    const done = checkRows[i][2] === true;

    if (!checksByHabit[habitId]) {
      checksByHabit[habitId] = [];
    }
    if (done) {
      checksByHabit[habitId].push(date);
    }
  }

  // 3. Считаем статистику для каждой привычки
  let doneTodayCount = 0;
  const resultHabits = habits.map(habit => {
    const dates = (checksByHabit[habit.id] || []).sort(); // сортируем по возрастанию
    const totalDone = dates.length;
    const isDoneToday = dates.includes(today);
    if (isDoneToday) doneTodayCount++;

    // Считаем стрик (серию подряд идущих дней)
    let streak = 0;
    if (dates.length > 0) {
      // Проверяем, была ли выполнена сегодня или вчера (чтобы стрик не сгорал, если сегодня ещё не отметили)
      const lastDate = dates[dates.length - 1];
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = Utilities.formatDate(yesterday, timezone, 'yyyy-MM-dd');

      if (lastDate === today || lastDate === yesterdayStr) {
        // Идём назад по датам
        let currentDate = new Date(lastDate);
        while (true) {
          const dateStr = Utilities.formatDate(currentDate, timezone, 'yyyy-MM-dd');
          if (dates.includes(dateStr)) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
          } else {
            break;
          }
        }
      }
    }

    return {
      id: habit.id,
      name: habit.name,
      doneToday: isDoneToday,
      totalDone: totalDone,
      streak: streak
    };
  });

  return {
    total: habits.length,
    doneToday: doneTodayCount,
    habits: resultHabits
  };
}

