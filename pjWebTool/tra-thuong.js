// queryRoutes.js
const express = require('express');
const router = express.Router();
const oracledb = require('oracledb');
const { getConnection } = require('../db/dbConnections');
const { Parser } = require('json2csv');

// Menu đơn giản
const menus = [
  { id: "checkReward", name: "Tra cứu trúng thưởng" }
];

// Danh sách trạng thái thưởng
const rewardStatuses = [
  'EXPIRED',
  'WAITING_FOR_CHANGE_DEFAULT_REWARD_ACCOUNT',
  'NEED_TO_PAY',
  'NEED_VERIFY_DEFAULT_REWARD_ACCOUNT',
  'WAITING_FOR_SMS_CONFIRM_HMDT',
  'WAITING_FOR_SMS_CONFIRM_CURRENT_DEFAULT_REWARD_ACCOUNT',
  'PAYMENT_DONE',
  'PAYMENT_PROCESSING',
  'HIGH_WINNING',
  'NEED_TO_PAY_AGAIN'
];

// Danh sách loại game
const gameTypes = ['G535', 'G3D', 'G3D_PLUS', 'G655', 'G645', 'GBINGO', 'G3D_PRO'];

// Danh sách kênh
const channels = ['VNT', 'VNPAY', 'VP_BANK', 'MOMO', 'ZALO_PAY', 'NAPAS', 'MANUAL_BANK', 'VIETTEL_PAY', 'HMDT', 'VNPT_PAY'];

// =======================
// Route chính
// =======================
router.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  // Tạo HTML cho checkbox (JS dùng trong browser)
  const channelCheckboxes = channels.map(ch =>
    `<label><input type="checkbox" class="channelCheckbox" value="${ch}"/> ${ch}</label><br>`
  ).join('');

  const rewardCheckboxes = rewardStatuses.map(rs =>
    `<label><input type="checkbox" class="rewardOption" value="${rs}" checked/> ${rs}</label><br>`
  ).join('');

  const gameCheckboxes = gameTypes.map(gt =>
    `<label><input type="checkbox" class="gameOption" value="${gt}" checked/> ${gt}</label><br>`
  ).join('');

  res.send(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<title>Tra cứu trúng thưởng</title>
<style>
  body { font-family: Arial, sans-serif; margin:0; background:#f0f0f0; }
  .navbar { background:#333; color:white; padding:10px; display:flex; gap:10px; }
  .navbar button { background:none; border:none; color:white; cursor:pointer; font-size:14px; }
  .content { padding:20px; }
  table { border-collapse:collapse; width:100%; background:white; margin-top:20px; }
  th, td { border:1px solid #ccc; padding:8px; text-align:left; }
  th { background:#eee; }
  input, select, button { padding:6px; margin:4px 0; }
</style>
</head>
<body>
<div class="navbar" id="navbar">Đang tải menu...</div>
<div class="content" id="content"></div>

<script>
const channels = ${JSON.stringify(channels)};
const rewardStatuses = ${JSON.stringify(rewardStatuses)};
const gameTypes = ${JSON.stringify(gameTypes)};

async function loadMenus() {
  const res = await fetch('/menus');
  const data = await res.json();
  const nav = document.getElementById('navbar');
  nav.innerHTML = '';
  data.forEach(m => {
    const btn = document.createElement('button');
    btn.textContent = m.name;
    btn.onclick = () => handleMenu(m.id);
    nav.appendChild(btn);
  });
}

function handleMenu(id) {
  if(id === 'checkReward') showCheckReward();
}

function showCheckReward() {
  const channelCheckboxes = channels.map(ch => \`<label><input type="checkbox" class="channelCheckbox" value="\${ch}"/> \${ch}</label><br>\`).join('');
  const rewardCheckboxes = rewardStatuses.map(rs => \`<label><input type="checkbox" class="rewardOption" value="\${rs}" checked/> \${rs}</label><br>\`).join('');
  const gameCheckboxes = gameTypes.map(gt => \`<label><input type="checkbox" class="gameOption" value="\${gt}" checked/> \${gt}</label><br>\`).join('');

  document.getElementById('content').innerHTML = \`
    <h2>Tra cứu trúng thưởng</h2>
    <label><b>Chọn Site:</b></label>
    <select id="dbName">
      <option value="VTEL">VTEL</option>
      <option value="VNP">VNP</option>
      <option value="MBF">MBF</option>
      <option value="all">Tất cả</option>
    </select><br><br>

    <label><b>SĐT:</b></label>
    <input id="phone" type="text"/><br>

    <label><b>VT_ID1:</b></label>
    <input id="vtId1" type="text"/><br>
    
    <label class="date-range"><b>Ngày trúng thưởng:</b>
      <input type="date" id="fromDate"/> - <input type="date" id="toDate"/>
    </label><br><br>

    <label><b>Kênh:</b></label><br>
    <label><input type="checkbox" id="selectAllChannels"/> Chọn tất cả</label><br>
    ${channelCheckboxes}<br>

    <label><b>Kỳ quay:</b></label> <p style="color: #555;">VD:01297,01134</p>
    <input id="draws" type="text"/><br>

    <label><b>Trạng thái trả thưởng:</b></label><br>
    <label><input type="checkbox" id="selectAllRewards" checked/> Chọn tất cả</label><br>
    ${rewardCheckboxes}<br>

    <label><b>Loại game:</b></label><br>
    <label><input type="checkbox" id="selectAllGames" checked/> Chọn tất cả</label><br>
    ${gameCheckboxes}<br>

    <button onclick="checkReward()">Tra cứu</button>
    <button onclick="downloadCSV()">Xuất CSV</button>
    <div id="result"></div>
  \`;

  document.getElementById('selectAllChannels').addEventListener('change', function() {
    document.querySelectorAll('.channelCheckbox').forEach(cb => cb.checked = this.checked);
  });
  document.getElementById('selectAllRewards').addEventListener('change', function() {
    document.querySelectorAll('.rewardOption').forEach(cb => cb.checked = this.checked);
  });
  document.getElementById('selectAllGames').addEventListener('change', function() {
    document.querySelectorAll('.gameOption').forEach(cb => cb.checked = this.checked);
  });
}

async function checkReward() {
  const dbName = document.getElementById('dbName').value;
  const phone = document.getElementById('phone').value.trim();
  const vtId1 = document.getElementById('vtId1').value.trim();
  const fromDate = document.getElementById('fromDate').value;
  const toDate = document.getElementById('toDate').value;
  const channel = Array.from(document.querySelectorAll('.channelCheckbox:checked')).map(cb => cb.value);
  const draws = document.getElementById('draws').value.trim();
  const rewardStatus = Array.from(document.querySelectorAll('.rewardOption:checked')).map(cb => cb.value);
  const gameType = Array.from(document.querySelectorAll('.gameOption:checked')).map(cb => cb.value);
  const resultDiv = document.getElementById('result');

  if(!phone && !vtId1 && !draws && channel.length === 0 && rewardStatus.length === 0 && gameType.length === 0 && !fromDate && !toDate) {
    resultDiv.innerHTML = '<p style="color:red;">Vui lòng nhập ít nhất một trường để tra cứu!</p>';
    return;
  }

  resultDiv.innerHTML = 'Đang tra cứu...';
  try {
    const res = await fetch('/check-reward', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({dbName, phone, vtId1, fromDate, toDate, channel, draws, rewardStatus, gameType})
    });
    const data = await res.json();
    if(data.success) {
      if(data.rows.length > 0) {
        let html = '<table><tr>';
        for(const col in data.rows[0]) html += '<th>' + col + '</th>';
        html += '</tr>';
        data.rows.forEach(r => {
          html += '<tr>';
          for(const c in r) html += '<td>' + (r[c] ?? '') + '</td>';
          html += '</tr>';
        });
        html += '</table>';
        resultDiv.innerHTML = html;
      } else resultDiv.innerHTML = '<p>Không có dữ liệu phù hợp.</p>';
    } else resultDiv.innerHTML = '<p style="color:red;">' + data.error + '</p>';
  } catch(err) {
    resultDiv.innerHTML = '<p style="color:red;">' + err.message + '</p>';
  }
}

function downloadCSV() {
  const dbName = document.getElementById('dbName').value;
  const phone = document.getElementById('phone').value.trim();
  const vtId1 = document.getElementById('vtId1').value.trim();
  const fromDate = document.getElementById('fromDate').value;
  const toDate = document.getElementById('toDate').value;
  const channel = Array.from(document.querySelectorAll('.channelCheckbox:checked')).map(cb => cb.value);
  const draws = document.getElementById('draws').value.trim();
  const rewardStatus = Array.from(document.querySelectorAll('.rewardOption:checked')).map(cb => cb.value);
  const gameType = Array.from(document.querySelectorAll('.gameOption:checked')).map(cb => cb.value);
  const params = {dbName, phone, vtId1, channel, draws, rewardStatus, gameType};
  const queryString = new URLSearchParams();
  for(const k in params) {
    if(Array.isArray(params[k])) queryString.append(k, JSON.stringify(params[k]));
    else queryString.append(k, params[k]);
  }
  window.open('/download-csv?' + queryString.toString(), '_blank');
}

loadMenus();
</script>
</body>
</html>`);
});


// =======================
// API menus
// =======================
router.get('/menus', (req,res)=>{
  res.json(menus);
});

// =======================
// API check reward
// =======================
router.post('/check-reward', async (req, res) => {
  let { dbName, phone, vtId1, channel, draws, rewardStatus, gameType, fromDate, toDate } = req.body;
  const sites = ['VTEL', 'VNP', 'MBF'];
  let allRows = [];

  const parseArray = val => val?.length ? val : [];

  channel = parseArray(channel);
  rewardStatus = parseArray(rewardStatus);
  gameType = parseArray(gameType);
  const drawArr = draws ? draws.split(',').map(d => d.trim()) : [];

  try {
    const dbsToQuery = dbName === 'all' ? sites : [dbName];

    for (const site of dbsToQuery) {
      let conn;
      try {
        conn = await getConnection(site);

        let whereClause = 'WHERE 1=1';
        const binds = {};

        if (phone) { whereClause += ' AND b.PHONE_NUMBER = :phone'; binds.phone = phone; }
        if (vtId1) { whereClause += ' AND t.VT_ID1 = :vtId1'; binds.vtId1 = vtId1; }
        if (fromDate) { whereClause += ' AND a.CREATED_AT >= TO_DATE(:fromDate, \'YYYY-MM-DD\')'; binds.fromDate = fromDate; }
        if (toDate) { whereClause += ' AND a.CREATED_AT <= TO_DATE(:toDate, \'YYYY-MM-DD\')'; binds.toDate = toDate; }

      if(channel.length){ 
  whereClause += ` AND (${channel.map((_,i)=> channel[i]==='VNT' ? 'a.REWARD_PAYMENT_CHANNEL LIKE :ch'+i : 'a.REWARD_PAYMENT_CHANNEL = :ch'+i).join(' OR ')})`;
  channel.forEach((ch,i)=> {
    if(ch === 'VNT') binds['ch'+i] = `%${ch}%`;
    else binds['ch'+i] = ch;
  });
}

        if (drawArr.length) {
          whereClause += ` AND a.DRAW_ID IN (${drawArr.map((_,i)=>':d'+i).join(',')})`;
          drawArr.forEach((d,i)=> binds['d'+i] = d);
        }

        if (rewardStatus.length) {
          whereClause += ` AND a.REWARD_STATUS IN (${rewardStatus.map((_,i)=>':rs'+i).join(',')})`;
          rewardStatus.forEach((s,i)=> binds['rs'+i] = s);
        }

        if (gameType.length) {
          whereClause += ` AND t.GAME_TYPE IN (${gameType.map((_,i)=>':gt'+i).join(',')})`;
          gameType.forEach((g,i)=> binds['gt'+i] = g);
        }

        const sql = `
          SELECT TO_CHAR(a.CREATED_AT,'dd/mm/yyyy hh24:mi:ss') AS CREATED_AT,
                 a.DRAW_ID, t.VT_ID1, b.PHONE_NUMBER, t.GAME_TYPE,
                 a.REWARD_STATUS, a.REWARD_PAYMENT_CHANNEL, a.WINNING_AMOUNT
          FROM WINNING_RESULT a
          JOIN TICKET t ON a.TICKET_ID = t.ID
          JOIN CUSTOMER_ACCOUNT b ON t.CUSTOMER_ACCOUNT_ID = b.ID
          ${whereClause}
          ORDER BY a.CREATED_AT ASC
        `;

        const result = await conn.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        const rowsWithSite = result.rows.map(r => ({ ...r, SITE: site }));
        allRows.push(...rowsWithSite);

      } finally {
        if (conn) try { await conn.close(); } catch (e) {}
      }
    }

    res.json({ success: true, rows: allRows });

  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

// =======================
// API download CSV
// =======================
router.get('/download-csv', async (req, res) => {
  const { dbName, phone, vtId1, channel, draws, rewardStatus, gameType, fromDate, toDate } = req.query;

  const parseArray = val => {
    if (!val) return [];
    try { return JSON.parse(val); } catch(e){ return []; }
  };

  const channelsArr = parseArray(channel);
  const rewardStatusArr = parseArray(rewardStatus);
  const gameTypeArr = parseArray(gameType);
  const drawArr = draws ? draws.split(',').map(d => d.trim()) : [];
  const sites = dbName === 'all' ? ['VTEL','VNP','MBF'] : [dbName];
  let allRows = [];

  try {
    for (const site of sites) {
      const conn = await getConnection(site);

      let sql = `SELECT TO_CHAR(a.CREATED_AT,'dd/mm/yyyy hh24:mi:ss') AS CREATED_AT,
                        a.DRAW_ID, t.VT_ID1, b.PHONE_NUMBER, t.GAME_TYPE,
                        a.REWARD_STATUS, a.REWARD_PAYMENT_CHANNEL, a.WINNING_AMOUNT
                 FROM WINNING_RESULT a
                 JOIN TICKET t ON a.TICKET_ID = t.ID
                 JOIN CUSTOMER_ACCOUNT b ON t.CUSTOMER_ACCOUNT_ID = b.ID
                 WHERE 1=1`;

      const binds = {};

      if (phone) { sql += ` AND b.PHONE_NUMBER = :phone`; binds.phone = phone; }
      if (vtId1) { sql += ` AND t.VT_ID1 = :vtId1`; binds.vtId1 = vtId1; }
      if (fromDate) { sql += ' AND a.CREATED_AT >= TO_DATE(:fromDate, \'YYYY-MM-DD\')'; binds.fromDate = fromDate; }
      if (toDate) { sql += ' AND a.CREATED_AT <= TO_DATE(:toDate, \'YYYY-MM-DD\')'; binds.toDate = toDate; }

    if (channelsArr.length) {
  sql += ` AND (${channelsArr.map((_,i)=> channelsArr[i]==='VNT' ? 'a.REWARD_PAYMENT_CHANNEL LIKE :ch'+i : 'a.REWARD_PAYMENT_CHANNEL = :ch'+i).join(' OR ')})`;
  channelsArr.forEach((ch,i)=> {
    if(ch === 'VNT') binds['ch'+i] = `%${ch}%`;
    else binds['ch'+i] = ch;
  });
}

      if (drawArr.length) {
        sql += ` AND a.DRAW_ID IN (${drawArr.map((_,i)=>':d'+i).join(',')})`;
        drawArr.forEach((d,i)=> binds['d'+i] = d);
      }

      if (rewardStatusArr.length) {
        sql += ` AND a.REWARD_STATUS IN (${rewardStatusArr.map((_,i)=>':rs'+i).join(',')})`;
        rewardStatusArr.forEach((s,i)=> binds['rs'+i] = s);
      }

      if (gameTypeArr.length) {
        sql += ` AND t.GAME_TYPE IN (${gameTypeArr.map((_,i)=>':gt'+i).join(',')})`;
        gameTypeArr.forEach((g,i)=> binds['gt'+i] = g);
      }

      sql += ' ORDER BY a.CREATED_AT ASC';

      const result = await conn.execute(sql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      const rowsWithSite = result.rows.map(r => ({ ...r, SITE: site }));
      allRows.push(...rowsWithSite);

      await conn.close();
    }

    if (!allRows.length) return res.status(400).send('Không có dữ liệu để xuất CSV');

    const today = new Date();
    const filename = `DANH_SACH_TRA_THUONG_${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}${String(today.getDate()).padStart(2,'0')}.csv`;

    const { Parser } = require('json2csv');
    const fields = Object.keys(allRows[0] || {});
    const parser = new Parser({ fields });
    const csv = parser.parse(allRows);

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'text/csv;charset=utf-8');
    res.send(csv);

  } catch (err) {
    res.status(500).send('Error: ' + err.message);
  }
});



module.exports = router;
